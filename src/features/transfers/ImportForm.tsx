import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, Copy, FileSpreadsheet, FileUp, ListChecks, RefreshCw, SlidersHorizontal, Upload, Users, X } from 'lucide-react';
import Alert from '@mui/material/Alert';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Button from '@/src/components/common/Button';
import { Autocomplete } from '@/src/components/common/Autocomplete';
import { FormField } from '@/src/components/common/FormField';
import { useToast } from '@/src/components/common/Toast';
import { useCrmsInfiniteQuery, useStepsQuery } from '@/src/features/crm/hooks';
import { useUsersQuery } from '@/src/features/team/hooks';
import { importFieldsFor, missingImportFields } from './fields';
import { useStartImportMutation } from './hooks';
import { columnLetter, detectCsvColumns, genericColumns, suggestMapping, type DetectedColumn } from './lib/columns';
import type { DataTransfer, ImportOptions } from './types';
import { getApiErrorMessage } from '@/src/lib/formErrors';
import { cn } from '@/src/lib/cn';

const MAX_FILE_BYTES = 50 * 1024 * 1024;

type ImportEntity = 'leads' | 'agenda_events';

const ENTITY_TILES: { value: ImportEntity; label: string; hint: string; icon: typeof Users }[] = [
  { value: 'leads', label: 'Leads', hint: 'Contatos, valores e pipeline', icon: Users },
  { value: 'agenda_events', label: 'Agenda', hint: 'Compromissos com lead vinculado', icon: CalendarDays },
];

interface Props {
  onStarted: (transfer: DataTransfer) => void;
}

/**
 * Upload + mapeamento de colunas + padrões da importação.
 *
 * O mapeamento é campo→coluna: para CSV o cabeçalho é lido no navegador e já vem
 * sugerido; para XLSX a tela oferece as **letras** das colunas (A, B, C…), como no
 * exemplo da spec. Quem lê e valida linha a linha é o backend no job — aqui a
 * prévia é só para não mandar mapeamento incompleto à toa.
 */
export function ImportForm({ onStarted }: Props) {
  const { toast } = useToast();
  const startMutation = useStartImportMutation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [entity, setEntity] = useState<ImportEntity>('leads');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [columns, setColumns] = useState<DetectedColumn[]>([]);
  /** Campo canônico → índice da coluna ("0", "1", …). */
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [duplicateMode, setDuplicateMode] = useState<'ignore' | 'update'>('ignore');
  const [defaultPipelineId, setDefaultPipelineId] = useState('');
  const [defaultStageId, setDefaultStageId] = useState('');
  const [defaultOwnerId, setDefaultOwnerId] = useState('');
  const [defaultType, setDefaultType] = useState('');

  const [ownersRequested, setOwnersRequested] = useState(false);
  const usersQuery = useUsersQuery(1, 10, ownersRequested);
  const crmsQuery = useCrmsInfiniteQuery(true);
  const stepsQuery = useStepsQuery(defaultPipelineId ? Number(defaultPipelineId) : 0);

  const fields = useMemo(() => importFieldsFor(entity), [entity]);

  /** Backend espera coluna → campo; a tela guarda campo → coluna. */
  const payloadMapping = useMemo(() => {
    const inverted: Record<string, string> = {};

    for (const [canonical, index] of Object.entries(mapping)) {
      if (index !== '') {
        inverted[index] = canonical;
      }
    }

    return inverted;
  }, [mapping]);

  const missing = useMemo(
    () => missingImportFields(entity, payloadMapping),
    [entity, payloadMapping],
  );

  const mappedCount = useMemo(
    () => fields.filter((field) => (mapping[field.canonical] ?? '') !== '').length,
    [fields, mapping],
  );

  // Sugestão nova a cada arquivo/entidade: trocar manualmente um campo não entra
  // nas dependências, então o ajuste do usuário não é sobrescrito a cada tecla.
  useEffect(() => {
    if (columns.length > 0) {
      setMapping(suggestMapping(fields, columns));
    }
  }, [columns, fields]);

  const crmOptions = useMemo(
    () => [
      { value: '', label: 'Nenhuma — usar a da planilha' },
      ...(crmsQuery.items ?? []).map((crm) => ({ value: String(crm.id), label: crm.name })),
    ],
    [crmsQuery.items],
  );

  const stageOptions = useMemo(
    () => [
      { value: '', label: 'Nenhuma — primeira etapa da pipeline' },
      ...(stepsQuery.items ?? []).map((step) => ({ value: String(step.id), label: step.name })),
    ],
    [stepsQuery.items],
  );

  const ownerOptions = useMemo(
    () => [
      { value: '', label: 'Nenhum padrão' },
      ...(usersQuery.data?.data ?? []).map((user) => ({ value: String(user.id), label: user.name })),
    ],
    [usersQuery.data],
  );

  const columnOptions = useMemo(
    () => [
      { value: '', label: 'Não importar' },
      ...columns.map((column) => ({
        value: String(column.index),
        label: column.header
          ? `${columnLetter(column.index)} — ${column.header}`
          : `Coluna ${columnLetter(column.index)}`,
      })),
    ],
    [columns],
  );

  async function handleFileChange(next: File | null) {
    setFileError(null);
    setIsDragging(false);

    if (!next) {
      setFile(null);
      setColumns([]);
      setMapping({});
      return;
    }

    const extension = next.name.split('.').pop()?.toLowerCase();

    if (extension !== 'csv' && extension !== 'xlsx') {
      setFileError('Envie um arquivo .csv ou .xlsx.');
      return;
    }

    if (next.size > MAX_FILE_BYTES) {
      setFileError('O arquivo passa de 50 MB — o limite da importação.');
      return;
    }

    setFile(next);

    try {
      setColumns(extension === 'csv' ? await detectCsvColumns(next) : genericColumns());
    } catch {
      setColumns(genericColumns());
    }
  }

  function handleEntityChange(next: ImportEntity) {
    setEntity(next);
    setDefaultStageId('');
  }

  function buildOptions(): ImportOptions {
    const options: ImportOptions = { duplicate_mode: duplicateMode };

    if (entity === 'leads') {
      if (defaultPipelineId) options.default_pipeline_id = Number(defaultPipelineId);
      if (defaultStageId) options.default_stage_id = Number(defaultStageId);
      if (defaultOwnerId) options.default_owner_id = Number(defaultOwnerId);
    } else {
      if (defaultOwnerId) options.default_assigned_to = Number(defaultOwnerId);
      if (defaultType) {
        options.default_type = defaultType as ImportOptions['default_type'];
      }
    }

    return options;
  }

  async function handleSubmit() {
    if (!file) {
      return;
    }

    try {
      const transfer = await startMutation.mutateAsync({
        file,
        entity,
        mapping: payloadMapping,
        options: buildOptions(),
      });
      onStarted(transfer);
      toast.success('Importação iniciada', 'Acompanhe o progresso abaixo. Linhas com erro geram um relatório para corrigir e reenviar.');
      setFile(null);
      setColumns([]);
      setMapping({});
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      toast.error('Não foi possível iniciar a importação.', getApiErrorMessage(error));
    }
  }

  const canSubmit = file !== null && missing.length === 0 && !startMutation.isPending;

  return (
    <section className="card overflow-hidden">
      <div className="flex items-start gap-3.5 px-6 pt-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/[0.12] text-teal-600 ring-1 ring-inset ring-teal-500/20 dark:bg-teal-400/[0.12] dark:text-teal-300 dark:ring-teal-400/20">
          <FileUp className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">Importar planilha</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            Traga leads ou compromissos por CSV/XLSX. Linhas inválidas não interrompem o
            lote: elas voltam num relatório de erros para corrigir e reenviar.
          </p>
        </div>
      </div>

      <div className="space-y-5 px-6 pb-6 pt-5">
        <div>
          <p className="eyebrow text-zinc-400 dark:text-zinc-500">O que importar</p>
          <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="O que importar">
            {ENTITY_TILES.map((tile) => {
              const Icon = tile.icon;
              const selected = entity === tile.value;

              return (
                <button
                  key={tile.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleEntityChange(tile.value)}
                  className={cn(
                    'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-150',
                    'focus-visible:outline-2 focus-visible:outline-blue-600',
                    selected
                      ? 'border-teal-600/40 bg-teal-50/70 ring-2 ring-teal-600/20 dark:border-teal-400/30 dark:bg-teal-400/[0.08] dark:ring-teal-400/15'
                      : 'border-zinc-950/[0.08] bg-white hover:border-zinc-950/[0.16] hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                  )}
                >
                  <Icon className={cn('mt-0.5 h-4.5 w-4.5 shrink-0', selected ? 'text-teal-600 dark:text-teal-300' : 'text-zinc-400')} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">{tile.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">{tile.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="eyebrow text-zinc-400 dark:text-zinc-500">Arquivo</p>
          <input
            ref={fileInputRef}
            id="import-file"
            type="file"
            accept=".csv,.xlsx"
            className="hidden"
            onChange={(event) => void handleFileChange(event.target.files?.[0] ?? null)}
          />

          {file ? (
            <div className="mt-2 flex items-center gap-3 rounded-xl border border-teal-600/25 bg-teal-50/60 px-4 py-3 dark:border-teal-400/20 dark:bg-teal-400/[0.07]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-teal-600 shadow-sm ring-1 ring-inset ring-teal-600/15 dark:bg-white/[0.08] dark:text-teal-300">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-50">{file.name}</p>
                <p className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                  {(file.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB · {file.name.split('.').pop()?.toUpperCase()}
                </p>
              </div>
              <Button
                type="button"
                variant="outlined"
                color="inherit"
                size="small"
                onClick={() => fileInputRef.current?.click()}
              >
                Trocar
              </Button>
              <button
                type="button"
                aria-label="Remover arquivo"
                title="Remover arquivo"
                onClick={() => void handleFileChange(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/10 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                void handleFileChange(event.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                'mt-2 flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all duration-150',
                'focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2',
                isDragging
                  ? 'border-teal-500 bg-teal-50/80 dark:border-teal-400 dark:bg-teal-400/[0.08] dark:hover:bg-teal-400/[0.08]'
                  : 'border-zinc-950/[0.14] bg-zinc-50/60 hover:border-zinc-950/[0.24] hover:bg-zinc-50 dark:border-white/[0.14] dark:bg-white/[0.02] dark:hover:border-white/[0.24] dark:hover:bg-white/[0.05]',
              )}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-zinc-500 shadow-sm ring-1 ring-inset ring-zinc-950/[0.07] dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.09]">
                <Upload className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
                Arraste a planilha aqui ou <span className="font-semibold text-teal-700 underline underline-offset-2 dark:text-teal-300">clique para selecionar</span>
              </span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500">CSV ou XLSX · até 50 MB</span>
            </button>
          )}

          {fileError && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {fileError}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-zinc-50/80 p-4 ring-1 ring-inset ring-zinc-950/[0.05] dark:bg-white/[0.03] dark:ring-white/[0.06]">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Comportamento e padrões
          </p>

          <div className="mt-3 space-y-4">
            <FormField label="Duplicados" dense floatingLabel={false}>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={duplicateMode}
                onChange={(_, next: 'ignore' | 'update' | null) => {
                  if (next) setDuplicateMode(next);
                }}
                aria-label="Comportamento com duplicados"
                sx={{
                  width: '100%',
                  '& .MuiToggleButton-root': {
                    flex: 1,
                    textTransform: 'none',
                    fontWeight: 600,
                    gap: 0.75,
                    borderColor: 'divider',
                  },
                }}
              >
                <ToggleButton value="ignore" aria-label="Ignorar duplicados">
                  <Copy className="h-4 w-4" /> Ignorar duplicados
                </ToggleButton>
                <ToggleButton value="update" aria-label="Atualizar duplicados">
                  <RefreshCw className="h-4 w-4" /> Atualizar existentes
                </ToggleButton>
              </ToggleButtonGroup>
            </FormField>
            <p className="mt-1.5 text-xs text-zinc-400 dark:text-zinc-500">
              {duplicateMode === 'ignore'
                ? 'Registros que já existem são pulados e contados no resumo.'
                : 'Registros que já existem têm nome, valor e etapa atualizados pela planilha.'}
            </p>

            {entity === 'leads' ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Pipeline padrão" htmlFor="import-pipeline" hint="Quando a planilha não trouxer a pipeline." dense>
                  <Autocomplete
                    id="import-pipeline"
                    value={defaultPipelineId}
                    onChange={(value) => {
                      setDefaultPipelineId(value);
                      setDefaultStageId('');
                    }}
                    options={crmOptions}
                    loading={crmsQuery.isPending}
                  />
                </FormField>

                <FormField label="Etapa padrão" htmlFor="import-stage" dense>
                  <Autocomplete
                    id="import-stage"
                    value={defaultStageId}
                    onChange={setDefaultStageId}
                    options={stageOptions}
                    disabled={!defaultPipelineId}
                    loading={stepsQuery.isPending}
                  />
                </FormField>

                <FormField label="Responsável padrão" htmlFor="import-owner" dense>
                  <Autocomplete
                    id="import-owner"
                    value={defaultOwnerId}
                    onChange={setDefaultOwnerId}
                    options={ownerOptions}
                    onOpen={() => setOwnersRequested(true)}
                    loading={usersQuery.isFetching}
                  />
                </FormField>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Responsável padrão" htmlFor="import-assigned" hint="Quando a planilha não trouxer o responsável." dense>
                  <Autocomplete
                    id="import-assigned"
                    value={defaultOwnerId}
                    onChange={setDefaultOwnerId}
                    options={ownerOptions}
                    onOpen={() => setOwnersRequested(true)}
                    loading={usersQuery.isFetching}
                  />
                </FormField>

                <FormField label="Tipo padrão" htmlFor="import-type" dense>
                  <Autocomplete
                    id="import-type"
                    value={defaultType}
                    onChange={setDefaultType}
                    options={[
                      { value: '', label: 'Reunião (padrão)' },
                      { value: 'meeting', label: 'Reunião' },
                      { value: 'call', label: 'Ligação' },
                      { value: 'follow_up', label: 'Acompanhamento' },
                    ]}
                  />
                </FormField>
              </div>
            )}
          </div>
        </div>

        {file && (
          <div className="rounded-xl bg-zinc-50/80 p-4 ring-1 ring-inset ring-zinc-950/[0.05] dark:bg-white/[0.03] dark:ring-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                  <ListChecks className="h-3.5 w-3.5" />
                  Mapeamento de colunas
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Qual coluna da planilha alimenta cada campo. Campos com * são obrigatórios.
                </p>
              </div>
              <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[11px] font-medium tabular-nums text-white dark:bg-white dark:text-zinc-900">
                {mappedCount} de {fields.length} mapeados
              </span>
            </div>

            <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
              {fields.map((field) => {
                const mapped = (mapping[field.canonical] ?? '') !== '';

                return (
                  <div key={field.canonical} className="relative">
                    <FormField
                      label={field.label}
                      htmlFor={`import-map-${field.canonical}`}
                      required={field.required}
                      dense
                    >
                      <Autocomplete
                        id={`import-map-${field.canonical}`}
                        value={mapping[field.canonical] ?? ''}
                        onChange={(value) => setMapping((prev) => ({ ...prev, [field.canonical]: value }))}
                        options={columnOptions}
                      />
                    </FormField>
                    {mapped && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-11 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-teal-500 text-white"
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {missing.length > 0 && (
              <Alert severity="warning" sx={{ mt: 3 }}>
                Mapeie também: {missing.join(', ')}.
              </Alert>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-zinc-950/[0.07] pt-4 dark:border-white/[0.07] sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            {file
              ? entity === 'leads' ? 'Leads · até 250 mil linhas por arquivo' : 'Agenda · o lead é localizado pelo telefone ou e-mail'
              : 'Selecione a planilha para mapear as colunas.'}
          </p>
          <Button
            onClick={() => void handleSubmit()}
            disabled={!canSubmit}
            startIcon={<Upload className="h-4 w-4" />}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            {startMutation.isPending ? 'Enviando…' : 'Iniciar importação'}
          </Button>
        </div>
      </div>
    </section>
  );
}
