import { useMemo, useState } from 'react';
import { FileDown } from 'lucide-react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Modal } from '@/src/components/common/Modal';
import { ModalActions } from '@/src/components/common/ModalActions';
import { Autocomplete } from '@/src/components/common/Autocomplete';
import { DateInput } from '@/src/components/common/DateInput';
import { FormField } from '@/src/components/common/FormField';
import { Skeleton } from '@/src/components/common/Skeleton';
import { ErrorState } from '@/src/components/common/ErrorState';
import { RatioValue } from '@/src/components/dashboards/RatioValue';
import { MetricHelp } from '@/src/components/dashboards/MetricHelp';
import { RefreshingBadge } from '@/src/components/dashboards/RefreshingBadge';
import { formatCents, formatDuration } from '@/src/lib/format';
import { openLeadsReportPdf } from '@/src/lib/reports';
import { useUsersQuery } from '@/src/features/team/hooks';
import { useCrmsInfiniteQuery } from '@/src/features/crm/hooks';
import { useToast } from '@/src/components/common/Toast';
import type { LeadsReportParams, OmittedBlock } from '@/src/lib/types';
import { useLeadsReportPreview } from './hooks';

/**
 * Rótulos dos blocos omitidos.
 *
 * Ficam no front porque são nomes de seção do documento, não regra de negócio:
 * a API manda a chave e o motivo, e a tradução para "Funil por etapa" é
 * apresentação. Chave desconhecida cai no próprio código, em vez de sumir.
 */
const BLOCK_LABEL: Record<OmittedBlock['block'], string> = {
  funnel: 'Funil por etapa',
  progression: 'Progressão por etapa',
  money: 'Ganho e perda',
  loss_reasons: 'Motivos de perda',
};

const REASON_LABEL: Record<OmittedBlock['reason'], string> = {
  requires_crm_id: 'exige um pipeline selecionado',
  setup_required: 'exige etapas marcadas como ganho e perda',
  cohort_not_mature: 'a coorte ainda está em andamento',
};

/** `2026-11-26` a partir de um deslocamento em dias, no fuso do navegador. */
function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);

  return date.toISOString().slice(0, 10);
}

const PRESETS = [
  { label: 'Últimos 7 dias', days: 7 },
  { label: 'Últimos 30 dias', days: 30 },
  { label: 'Últimos 90 dias', days: 90 },
] as const;

function Card({
  label,
  value,
  hint,
  help,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  help: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-950/[0.07] bg-white p-3 dark:border-white/[0.07] dark:bg-[#17171a]">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
        <span className="min-w-0 truncate">{label}</span>
        {/* Toda métrica do produto tem o "?" explicando como ler o número —
            quase todas têm uma armadilha de leitura (denominador que não é o
            que parece, janela por fechamento em vez de criação). */}
        <MetricHelp label={label}>{help}</MetricHelp>
      </p>
      <p className="mt-1 font-mono text-base font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
        {value}
      </p>
      <p className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">{hint}</p>
    </div>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Pipeline da tela de onde o diálogo foi aberto; pode ser limpo aqui dentro. */
  crmId?: number;
  crmName?: string;
}

/**
 * Diálogo do relatório exportável.
 *
 * **A prévia existe para o `omitted_blocks` aparecer antes da exportação.**
 * Descobrir que o funil ficou de fora depois de mandar o PDF para o chefe é o
 * pior momento possível — e um documento com um bloco faltando, sem aviso, se
 * lê como "não houve nada no período".
 *
 * Nenhum número é calculado aqui: taxa vem como `RatioMetric` e passa pelo
 * `RatioValue`, dinheiro vem em centavos e passa pelo `formatCents`. O front é
 * só apresentação — é o que mantém a tela e o PDF dizendo a mesma coisa.
 */
export function LeadsReportDialog({ open, onClose, crmId, crmName }: Props) {
  const { toast } = useToast();

  const [from, setFrom] = useState(() => isoDaysAgo(29));
  const [to, setTo] = useState(() => isoDaysAgo(0));
  const [pipeline, setPipeline] = useState(crmId ? String(crmId) : '');
  const [owner, setOwner] = useState('');
  const [compare, setCompare] = useState(false);
  const [exporting, setExporting] = useState(false);

  // A lista de responsáveis só é buscada quando o usuário abre o seletor.
  // Filtrar por responsável é o caso raro — a maioria exporta a empresa
  // inteira —, então carregar a equipe ao abrir a modal gasta uma requisição
  // que quase ninguém usa. `openOnFocus` do `Autocomplete` faz o foco pelo
  // teclado contar como abrir, então quem navega por Tab também recebe a lista.
  const [ownersRequested, setOwnersRequested] = useState(false);
  const usersQuery = useUsersQuery(1, 10, ownersRequested);

  // Carregado com o diálogo aberto: o seletor precisa dos nomes para o usuário
  // poder trocar de pipeline, e a tela que abriu o diálogo não tem essa lista.
  const crmsQuery = useCrmsInfiniteQuery(open);

  const params: LeadsReportParams = useMemo(
    () => ({
      from,
      to,
      crm_id: pipeline ? Number(pipeline) : undefined,
      owner_id: owner ? Number(owner) : undefined,
      compare,
    }),
    [from, to, pipeline, owner, compare],
  );

  const preview = useLeadsReportPreview(params, open);

  /**
   * "Todos os pipelines" é a primeira opção, e é ela que produz a visão que
   * nenhuma tela de hoje cobre. A lista vem da API; o pipeline da tela entra
   * como fallback enquanto ela carrega, para o seletor não nascer vazio
   * mostrando "Todos" quando o filtro na verdade está aplicado.
   */
  const pipelineOptions = useMemo(() => {
    const crms = crmsQuery.items ?? [];

    if (crms.length === 0 && crmId) {
      return [
        { value: '', label: 'Todos os pipelines' },
        { value: String(crmId), label: crmName ?? `Pipeline ${crmId}` },
      ];
    }

    return [
      { value: '', label: 'Todos os pipelines' },
      ...crms.map((crm) => ({ value: String(crm.id), label: crm.name })),
    ];
  }, [crmsQuery.items, crmId, crmName]);

  const ownerOptions = useMemo(
    () => [
      { value: '', label: 'Todos os responsáveis' },
      ...(usersQuery.data?.data ?? []).map((user) => ({
        value: String(user.id),
        label: user.name,
      })),
    ],
    [usersQuery.data],
  );

  async function handleExport() {
    setExporting(true);

    try {
      await openLeadsReportPdf(params);
    } catch {
      toast.error('Não foi possível gerar o PDF. Tente de novo em instantes.');
    } finally {
      setExporting(false);
    }
  }

  const data = preview.data?.data;
  const omitted = preview.data?.meta.omitted_blocks ?? [];

  /** Recarregando por cima de números que já estão na tela. */
  const isRefreshing = preview.isFetching && !preview.isPending;

  /** Atalho correspondente ao período atual, ou `null` se foi digitado à mão. */
  const activePreset =
    PRESETS.find((preset) => from === isoDaysAgo(preset.days - 1) && to === isoDaysAgo(0))?.days ?? null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Relatório do período"
      description="Escolha o período e os filtros. Os números abaixo são os que vão para o PDF."
      size="xl"
    >
      <Stack
        component="form"
        spacing={2.5}
        onSubmit={(event: React.FormEvent) => {
          event.preventDefault();
          void handleExport();
        }}
      >
        {/* `exclusive` com valor possivelmente nulo: datas digitadas à mão
            desmarcam todos os atalhos, em vez de deixar um aceso mentindo
            sobre o período selecionado. */}
        <ToggleButtonGroup
          exclusive
          size="small"
          value={activePreset}
          onChange={(_, days: number | null) => {
            if (days === null) return;

            setFrom(isoDaysAgo(days - 1));
            setTo(isoDaysAgo(0));
          }}
          aria-label="Períodos sugeridos"
          /*
            No celular os três atalhos ocupam a largura toda, em partes iguais:
            lado a lado num grupo de 360px eles encolhem até o rótulo quebrar em
            duas linhas, e o alvo de toque fica estreito demais. A partir de
            `sm` voltam ao tamanho do conteúdo, alinhados à esquerda.
          */
          sx={{
            width: { xs: '100%', sm: 'auto' },
            alignSelf: { xs: 'stretch', sm: 'flex-start' },
            '& .MuiToggleButton-root': {
              flex: { xs: 1, sm: 'none' },
              textTransform: 'none',
              px: 1.5,
              whiteSpace: 'nowrap',
            },
          }}
        >
          {PRESETS.map((preset) => (
            <ToggleButton key={preset.days} value={preset.days} aria-label={preset.label}>
              {/* Rótulo curto no celular ("7 dias"), por extenso a partir de
                  `sm` ("Últimos 7 dias"). O `aria-label` acima mantém o nome
                  completo para quem usa leitor de tela nos dois casos. */}
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {preset.label}
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                {preset.days} dias
              </Box>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <FormField label="De" htmlFor="report-from" dense>
            {/* `max`/`min` cruzados: o calendário desabilita os dias que
                formariam um intervalo invertido, antes de a requisição sair e
                voltar 422. */}
            <DateInput id="report-from" value={from} max={to} onChange={setFrom} />
          </FormField>

          <FormField label="Até" htmlFor="report-to" dense>
            <DateInput id="report-to" value={to} min={from} onChange={setTo} />
          </FormField>

          <FormField
            label="Pipeline"
            htmlFor="report-crm"
            hint="Sem pipeline, o relatório atravessa todos — e o funil por etapa fica de fora."
            dense
          >
            <Autocomplete
              id="report-crm"
              value={pipeline}
              onChange={setPipeline}
              clearable
              options={pipelineOptions}
              loading={crmsQuery.isPending}
            />
          </FormField>

          <FormField label="Responsável" htmlFor="report-owner" dense>
            <Autocomplete
              id="report-owner"
              value={owner}
              onChange={setOwner}
              clearable
              options={ownerOptions}
              onOpen={() => setOwnersRequested(true)}
              // `isFetching`, não `isPending`: com a query desabilitada o
              // estado é "pending" para sempre, e o campo nasceria com
              // "Carregando..." sem nada carregando.
              loading={usersQuery.isFetching}
            />
          </FormField>
        </Box>

        <FormControlLabel
          control={<Checkbox checked={compare} onChange={(event) => setCompare(event.target.checked)} />}
          sx={{ alignItems: 'flex-start', m: 0, '& .MuiCheckbox-root': { pt: 0.25 } }}
          label={
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Typography variant="body2">Comparar com o período anterior</Typography>
                {/*
                  O "?" vive dentro de um `<label>`, e clique em qualquer lugar
                  de um label ativa o controle associado: sem o `preventDefault`
                  abaixo, abrir a explicação marcaria ou desmarcaria a opção que
                  ela está explicando.
                */}
                <Box
                  component="span"
                  sx={{ display: 'inline-flex' }}
                  onClick={(event: React.MouseEvent) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                >
                  <MetricHelp label="Comparar com o período anterior">
                    Apura de novo o mesmo intervalo logo antes deste, com a mesma duração e os mesmos
                    filtros: 01/11 a 30/11 compara com 02/10 a 31/10 — são 30 dias contra 30 dias, não
                    "o mês passado" do calendário. A variação entra no PDF, em verde ou vermelho, nos
                    cartões "Leads novos" e "Ganho". O percentual some quando o período anterior teve
                    menos de 10 leads: "+300%" sobre 1 lead é ruído com cara de tendência. "Em
                    negociação" fica de fora — é o estoque de hoje, e não existe histórico dele para
                    comparar.
                  </MetricHelp>
                </Box>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Mesma duração, imediatamente antes.
              </Typography>
            </Box>
          }
        />

        <Box component="section" sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em' }}
            >
              Prévia
            </Typography>

            {/*
              Mesmo aviso dos dashboards: trocar a data mantém os números
              anteriores na tela (`placeholderData`), e sem ele parecem já ser
              do novo período. O esqueleto abaixo só cobre a primeira carga,
              quando não há o que manter.
            */}
            <RefreshingBadge show={isRefreshing} />
          </Box>

          {/*
            Barra do MUI logo abaixo do título: é o sinal de "tem requisição
            em voo", e vale para as duas esperas — primeira carga e recarga.

            A caixa de 3px fica reservada mesmo parada, e só a barra entra e
            sai: montar e desmontar os 3px faria a prévia inteira pular a cada
            tecla no campo de data. Reservar com `visibility` resolveria o
            pulo também, mas deixaria a animação do MUI rodando à toa o tempo
            todo, com a barra invisível.
          */}
          <Box sx={{ mt: 1, height: 3 }}>
            {preview.isFetching && <LinearProgress sx={{ height: 3, borderRadius: 1 }} />}
          </Box>

          {/* Esmaecido durante a recarga: a barra e o texto avisam, mas é o
              contraste que impede alguém de ler como novo o número velho que
              ainda está na tela. */}
          <Stack
            spacing={1.5}
            sx={{ mt: 1.5, opacity: isRefreshing ? 0.5 : 1, transition: 'opacity 120ms' }}
          >
            {preview.isPending && (
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </Box>
            )}

            {preview.isError && (
              <ErrorState
                title="Não foi possível apurar o período"
                error={preview.error}
                onRetry={() => void preview.refetch()}
              />
            )}

            {data && (
              <>
                <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
                  <Card
                    label="Leads novos"
                    value={String(data.cohort.entered)}
                    hint="criados no período"
                    help="Leads cadastrados dentro da janela, pela data de criação. É volume de entrada: não diz nada sobre o que foi ganho ou perdido no mesmo período."
                  />
                  <Card
                    label="Ganho"
                    value={formatCents(data.money.won.value_cents)}
                    hint={`${data.money.won.count} fechado(s) no período`}
                    help="Soma do valor dos negócios cuja data de fechamento caiu na janela. Ganho sem valor preenchido conta como negócio e fica fora da soma — por isso o número é um piso."
                  />
                  <Card
                    label="Perdido"
                    value={formatCents(data.money.lost.value_cents)}
                    hint={`${data.money.lost.count} perdido(s) no período`}
                    help="Mesmo recorte do ganho: a data de fechamento dentro da janela, não a de criação."
                  />
                  <Card
                    label="Em negociação"
                    value={formatCents(data.money.open.value_cents)}
                    hint={`${data.money.open.count} em aberto hoje`}
                    help="Estoque de agora, não fluxo do período. Lead aberto não tem data de fechamento, então ele não se encaixa em janela nenhuma — e por isso este número não soma com ganho e perdido."
                  />
                  <Card
                    label="Taxa de fechamento"
                    value={<RatioValue metric={data.money.win_rate} />}
                    hint="ganhos ÷ (ganhos + perdidos)"
                    help="Quem ainda está negociando fica fora do denominador. Incluí-lo faria a taxa cair sozinha em mês de muita entrada e subir sozinha em mês parado."
                  />
                  <Card
                    label="Ciclo mediano"
                    value={formatDuration(data.money.cycle_seconds_median)}
                    hint={`${data.money.cycle_sample_size} ganho(s) com data real`}
                    help="Tempo entre a entrada no funil e o fechamento, em mediana. Só entram ganhos com evento de entrada registrado; os que tiveram a data preenchida por aproximação ficam de fora e são contados à parte."
                  />
                </Box>

                {/*
                  Avisos atrás do "?", no mesmo padrão das métricas, em vez de
                  dois balões ocupando meia modal. O de blocos omitidos continua
                  sendo o motivo de a prévia existir — por isso ele é um texto
                  visível com o "?" ao lado, e não só um ícone solto: quem vai
                  exportar precisa **ver** que falta algo, mesmo sem clicar.
                */}
                {(omitted.length > 0 || data.quality.warnings.length > 0) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {omitted.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                        {omitted.length === 1
                          ? '1 bloco fora do documento'
                          : `${omitted.length} blocos fora do documento`}
                        <MetricHelp label="Blocos fora do documento">
                          {omitted.map((block) => (
                            <span key={`${block.block}-${block.reason}`} className="block">
                              {BLOCK_LABEL[block.block] ?? block.block}:{' '}
                              {REASON_LABEL[block.reason] ?? block.reason}
                            </span>
                          ))}
                        </MetricHelp>
                      </span>
                    )}

                    {data.quality.warnings.length > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        Como ler estes números
                        <MetricHelp label="Como ler estes números">
                          {data.quality.warnings.map((warning) => (
                            <span key={warning} className="mb-1 block last:mb-0">
                              {warning}
                            </span>
                          ))}
                        </MetricHelp>
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </Stack>
        </Box>

        <ModalActions
          onCancel={onClose}
          submitLabel={
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
              <FileDown className="h-4 w-4" />
              Exportar PDF
            </Box>
          }
          isPending={exporting}
          pendingLabel="Gerando..."
          disabled={preview.isPending || preview.isError}
        />
      </Stack>
    </Modal>
  );
}
