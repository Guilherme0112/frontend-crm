import { useMemo, useState } from 'react';
import { CalendarDays, FileDown, FileSpreadsheet, Lock, MessageSquareText, SlidersHorizontal, Users } from 'lucide-react';
import Alert from '@mui/material/Alert';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Button from '@/src/components/common/Button';
import { Autocomplete } from '@/src/components/common/Autocomplete';
import { DateInput } from '@/src/components/common/DateInput';
import { FormField } from '@/src/components/common/FormField';
import { useToast } from '@/src/components/common/Toast';
import { useCrmsInfiniteQuery, useStepsQuery } from '@/src/features/crm/hooks';
import { useGroupsQuery } from '@/src/features/groups/hooks';
import { useUsersQuery } from '@/src/features/team/hooks';
import { useStartExportMutation } from './hooks';
import type { DataTransfer, ExportFilters, TransferEntity, TransferFormat } from './types';
import { getApiErrorMessage } from '@/src/lib/formErrors';
import { cn } from '@/src/lib/cn';

const LEAD_STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'open', label: 'Em aberto' },
  { value: 'won', label: 'Ganho' },
  { value: 'lost', label: 'Perdido' },
];

const AGENDA_STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'scheduled', label: 'Agendados' },
  { value: 'completed', label: 'Concluídos' },
  { value: 'canceled', label: 'Cancelados' },
  { value: 'no_show', label: 'Faltou' },
];

const DELIVERY_STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'pending', label: 'Pendente' },
  { value: 'sent', label: 'Enviado' },
  { value: 'failed', label: 'Falhou' },
  { value: 'skipped', label: 'Pulado' },
  { value: 'queued', label: 'Na fila' },
];

const CHANNEL_OPTIONS = [
  { value: '', label: 'Todos os canais' },
  { value: 'whatsapp', label: 'WhatsApp oficial' },
  { value: 'whatsapp_unofficial', label: 'WhatsApp não oficial' },
  { value: 'email', label: 'E-mail' },
];

const ENTITY_TILES: { value: TransferEntity; label: string; hint: string; icon: typeof Users }[] = [
  { value: 'leads', label: 'Leads', hint: 'Funil, contatos e valores', icon: Users },
  { value: 'agenda_events', label: 'Agenda', hint: 'Compromissos e responsáveis', icon: CalendarDays },
  { value: 'dispatch_logs', label: 'Logs de disparo', hint: 'WhatsApp e e-mail enviados', icon: MessageSquareText },
];

interface Props {
  canExport: boolean;
  onStarted: (transfer: DataTransfer) => void;
}

/**
 * Formulário de exportação. A seção inteira some para `member`: o backend exige
 * `permission:reports` para iniciar, e oferecer o botão seria oferecer um 403.
 * Os filtros vão no payload como o backend os espera — campo vazio nem entra.
 */
export function ExportForm({ canExport, onStarted }: Props) {
  const { toast } = useToast();
  const startMutation = useStartExportMutation();

  const [entity, setEntity] = useState<TransferEntity>('leads');
  const [format, setFormat] = useState<TransferFormat>('csv');
  const [scope, setScope] = useState('all');
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [groupId, setGroupId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [ownersRequested, setOwnersRequested] = useState(false);
  const usersQuery = useUsersQuery(1, 10, ownersRequested);
  const crmsQuery = useCrmsInfiniteQuery(canExport);
  const stepsQuery = useStepsQuery(pipelineId ? Number(pipelineId) : 0, entity === 'leads' && scope === 'pipeline');
  const groupsQuery = useGroupsQuery();

  const crmOptions = useMemo(
    () => (crmsQuery.items ?? []).map((crm) => ({ value: String(crm.id), label: crm.name })),
    [crmsQuery.items],
  );

  const ownerOptions = useMemo(
    () => [
      { value: '', label: 'Todos os responsáveis' },
      ...(usersQuery.data?.data ?? []).map((user) => ({ value: String(user.id), label: user.name })),
    ],
    [usersQuery.data],
  );

  const stageOptions = useMemo(
    () => [
      { value: '', label: 'Todas as etapas' },
      ...(stepsQuery.items ?? []).map((step) => ({ value: String(step.id), label: step.name })),
    ],
    [stepsQuery.items],
  );

  const groupOptions = useMemo(
    () => [
      { value: '', label: 'Todos os grupos' },
      ...(groupsQuery.data?.data ?? []).map((group) => ({ value: String(group.id), label: group.name })),
    ],
    [groupsQuery.data],
  );

  const needsPipeline = entity === 'leads' && scope === 'pipeline';
  const canSubmit = !needsPipeline || pipelineId !== '';

  const activeFilterCount = [pipelineId, stageId, ownerId, status, channel, groupId, dateFrom, dateTo]
    .filter((value) => value !== '').length;

  function handleEntityChange(next: TransferEntity) {
    setEntity(next);
    setStatus('');
    setStageId('');
    setChannel('');
    setGroupId('');
  }

  function buildFilters(): ExportFilters {
    const filters: ExportFilters = {};

    if (entity === 'leads') {
      filters.scope = scope === 'pipeline' ? 'pipeline' : 'all';
      if (pipelineId) filters.pipeline_id = Number(pipelineId);
      if (stageId) filters.stage_ids = [Number(stageId)];
      if (ownerId) filters.owner_ids = [Number(ownerId)];
      if (status) filters.status = status;
      if (dateFrom) filters.created_from = dateFrom;
      if (dateTo) filters.created_to = dateTo;
    } else if (entity === 'agenda_events') {
      if (ownerId) filters.user_id = Number(ownerId);
      if (status) filters.status = status;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo;
    } else {
      if (channel) filters.channel = channel;
      if (groupId) filters.group_id = Number(groupId);
      if (status) filters.delivery_status = status;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo;
    }

    return filters;
  }

  async function handleSubmit() {
    try {
      const transfer = await startMutation.mutateAsync({
        entity,
        format,
        filters: buildFilters(),
      });
      onStarted(transfer);
      toast.success('Exportação iniciada', 'O arquivo fica pronto em instantes — acompanhe abaixo.');
    } catch (error) {
      toast.error('Não foi possível iniciar a exportação.', getApiErrorMessage(error));
    }
  }

  const selectedEntity = ENTITY_TILES.find((tile) => tile.value === entity);

  return (
    <section className="card overflow-hidden">
      <div className="flex items-start gap-3.5 px-6 pt-6">
        <span className="saldup-gradient-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm">
          <FileDown className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">Exportar dados</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            Gera um arquivo com os registros da sua empresa. O processamento roda em segundo
            plano e o download fica disponível por 7 dias.
          </p>
        </div>
      </div>

      {!canExport ? (
        <div className="px-6 pb-6 pt-4">
          <div className="flex items-start gap-3 rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-zinc-950/[0.06] dark:bg-white/[0.03] dark:ring-white/[0.07]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-500 shadow-sm ring-1 ring-inset ring-zinc-950/[0.06] dark:bg-white/[0.06] dark:text-zinc-300 dark:ring-white/[0.08]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Exportação restrita</p>
              <p className="mt-0.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                Tirar os dados da empresa exige perfil de proprietário ou administrador.
                Você pode importar planilhas normalmente ao lado.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5 px-6 pb-6 pt-5">
          <div>
            <p className="eyebrow text-zinc-400 dark:text-zinc-500">O que exportar</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="O que exportar">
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
                      'flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all duration-150',
                      'focus-visible:outline-2 focus-visible:outline-blue-600',
                      selected
                        ? 'border-blue-600/50 bg-blue-50/70 ring-2 ring-blue-600/25 dark:border-blue-400/40 dark:bg-blue-500/[0.08] dark:ring-blue-400/20'
                        : 'border-zinc-950/[0.08] bg-white hover:border-zinc-950/[0.16] hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                    )}
                  >
                    <Icon className={cn('h-4.5 w-4.5', selected ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400')} />
                    <span>
                      <span className="block text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">{tile.label}</span>
                      <span className="mt-0.5 hidden text-[11px] leading-snug text-zinc-500 dark:text-zinc-400 sm:block">{tile.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <FormField label="Formato do arquivo" dense floatingLabel={false}>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={format}
              onChange={(_, next: TransferFormat | null) => {
                if (next) setFormat(next);
              }}
              aria-label="Formato do arquivo"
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
              <ToggleButton value="csv" aria-label="CSV">
                <FileSpreadsheet className="h-4 w-4" /> CSV
              </ToggleButton>
              <ToggleButton value="xlsx" aria-label="XLSX">
                <FileSpreadsheet className="h-4 w-4" /> XLSX
              </ToggleButton>
            </ToggleButtonGroup>
          </FormField>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 dark:text-zinc-500">
            {format === 'csv'
              ? 'Universal e leve — abre no Excel com colunas separadas por “;”.'
              : 'Planilha do Excel, com o mesmo conteúdo do CSV.'}
          </p>

          <div className="rounded-xl bg-zinc-50/80 p-4 ring-1 ring-inset ring-zinc-950/[0.05] dark:bg-white/[0.03] dark:ring-white/[0.06]">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filtros
              </p>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white dark:bg-white dark:text-zinc-900">
                  {activeFilterCount} ativo{activeFilterCount > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="mt-3 space-y-4">
              {entity === 'leads' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Escopo" htmlFor="export-scope" dense>
                      <Autocomplete
                        id="export-scope"
                        value={scope}
                        onChange={(value) => {
                          setScope(value || 'all');
                          setStageId('');
                        }}
                        clearable={false}
                        options={[
                          { value: 'all', label: 'Todos os pipelines' },
                          { value: 'pipeline', label: 'Pipeline específica' },
                        ]}
                      />
                    </FormField>

                    <FormField
                      label="Status"
                      htmlFor="export-lead-status"
                      hint="O status é o tipo da etapa atual do lead (aberto, ganho ou perdido)."
                      dense
                    >
                      <Autocomplete
                        id="export-lead-status"
                        value={status}
                        onChange={setStatus}
                        options={LEAD_STATUS_OPTIONS}
                      />
                    </FormField>
                  </div>

                  {needsPipeline && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        label="Pipeline"
                        htmlFor="export-pipeline"
                        required
                        hint={pipelineId ? undefined : 'Obrigatória no escopo de pipeline específica.'}
                        dense
                      >
                        <Autocomplete
                          id="export-pipeline"
                          value={pipelineId}
                          onChange={setPipelineId}
                          options={crmOptions}
                          loading={crmsQuery.isPending}
                        />
                      </FormField>

                      <FormField label="Etapa" htmlFor="export-stage" dense>
                        <Autocomplete
                          id="export-stage"
                          value={stageId}
                          onChange={setStageId}
                          options={stageOptions}
                          disabled={!pipelineId}
                          loading={stepsQuery.isPending}
                        />
                      </FormField>
                    </div>
                  )}

                  <FormField label="Responsável" htmlFor="export-owner" dense>
                    <Autocomplete
                      id="export-owner"
                      value={ownerId}
                      onChange={setOwnerId}
                      options={ownerOptions}
                      onOpen={() => setOwnersRequested(true)}
                      loading={usersQuery.isFetching}
                    />
                  </FormField>
                </>
              )}

              {entity === 'agenda_events' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Status" htmlFor="export-agenda-status" dense>
                    <Autocomplete
                      id="export-agenda-status"
                      value={status}
                      onChange={setStatus}
                      options={AGENDA_STATUS_OPTIONS}
                    />
                  </FormField>
                  <FormField label="Responsável" htmlFor="export-agenda-owner" dense>
                    <Autocomplete
                      id="export-agenda-owner"
                      value={ownerId}
                      onChange={setOwnerId}
                      options={ownerOptions}
                      onOpen={() => setOwnersRequested(true)}
                      loading={usersQuery.isFetching}
                    />
                  </FormField>
                </div>
              )}

              {entity === 'dispatch_logs' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Canal" htmlFor="export-channel" dense>
                    <Autocomplete
                      id="export-channel"
                      value={channel}
                      onChange={setChannel}
                      options={CHANNEL_OPTIONS}
                    />
                  </FormField>
                  <FormField label="Status de entrega" htmlFor="export-delivery-status" dense>
                    <Autocomplete
                      id="export-delivery-status"
                      value={status}
                      onChange={setStatus}
                      options={DELIVERY_STATUS_OPTIONS}
                    />
                  </FormField>
                  <FormField label="Grupo" htmlFor="export-group" dense>
                    <Autocomplete
                      id="export-group"
                      value={groupId}
                      onChange={setGroupId}
                      options={groupOptions}
                      loading={groupsQuery.isPending}
                    />
                  </FormField>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={entity === 'leads' ? 'Criado de' : 'De'} htmlFor="export-from" dense>
                  <DateInput id="export-from" value={dateFrom} max={dateTo} onChange={setDateFrom} />
                </FormField>
                <FormField label={entity === 'leads' ? 'Criado até' : 'Até'} htmlFor="export-to" dense>
                  <DateInput id="export-to" value={dateTo} min={dateFrom} onChange={setDateTo} />
                </FormField>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-zinc-950/[0.07] pt-4 dark:border-white/[0.07] sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              {selectedEntity?.label} · {format.toUpperCase()}
              {activeFilterCount > 0 && ` · ${activeFilterCount} filtro${activeFilterCount > 1 ? 's' : ''} ativo${activeFilterCount > 1 ? 's' : ''}`}
            </p>
            <Button
              onClick={() => void handleSubmit()}
              disabled={!canSubmit || startMutation.isPending}
              startIcon={<FileDown className="h-4 w-4" />}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {startMutation.isPending ? 'Iniciando…' : 'Iniciar exportação'}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
