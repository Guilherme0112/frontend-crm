import { Fragment, useState } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Alert } from '@mui/material';
import { Modal } from '@/src/components/common/Modal';
import ActionButton from '@/src/components/common/Button';
import { Autocomplete, type AutocompleteOption } from '@/src/components/common/Autocomplete';
import { FormField } from '@/src/components/common/FormField';
import { SearchField } from '@/src/components/common/SearchField';
import { StatusIndicator } from '@/src/components/common/StatusBadge';
import { Pagination } from '@/src/components/common/Pagination';
import { TableRowsSkeleton } from '@/src/components/common/Skeleton';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { useToast } from '@/src/components/common/Toast';
import { getApiErrorMessage } from '@/src/lib/formErrors';
import { formatDateTime } from '@/src/lib/format';
import { RotateCcw } from 'lucide-react';
import type { WebhookDeliveryStatus, WebhookEndpoint } from './types';
import { webhookEventLabel } from './lib/events';
import { useRetryWebhookDeliveryMutation, useWebhookDeliveriesQuery, type WebhookDeliveryFilters } from './hooks';

const TONE: Record<WebhookDeliveryStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  success: 'success',
  retrying: 'warning',
  pending: 'neutral',
  failed: 'danger',
};

const LABEL: Record<WebhookDeliveryStatus, string> = {
  success: 'Sucesso',
  retrying: 'Aguardando retry',
  pending: 'Pendente',
  failed: 'Falhou',
};

const STATUS_OPTIONS: AutocompleteOption[] = [
  { value: 'pending', label: LABEL.pending },
  { value: 'retrying', label: LABEL.retrying },
  { value: 'success', label: LABEL.success },
  { value: 'failed', label: LABEL.failed },
];

interface WebhookDeliveriesModalProps {
  endpoint: WebhookEndpoint;
  open: boolean;
  onClose: () => void;
}
export function WebhookDeliveriesModal({ endpoint, open, onClose }: WebhookDeliveriesModalProps) {
  const { toast } = useToast();
  const [filters, setFilters] = useState<WebhookDeliveryFilters>({ page: 1, per_page: 10 });
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data, isLoading, isError, error, refetch } = useWebhookDeliveriesQuery(
    endpoint.id,
    filters,
    open,
  );
  const retry = useRetryWebhookDeliveryMutation();

  const changeFilter = (patch: Partial<WebhookDeliveryFilters>) => {
    setFilters((current) => ({ ...current, ...patch, page: 1 }));
  };

  const handleRetry = (deliveryId: number) => {
    retry.mutate(deliveryId, {
      onSuccess: () => {
        toast.success('Reenvio enfileirado', 'Uma nova entrega foi criada para este evento.');
        setExpandedId(null);
      },
      onError: (err) => {
        toast.error('Não foi possível reenviar', getApiErrorMessage(err));
      },
    });
  };

  const deliveries = data?.data ?? [];
  const meta = data?.meta;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Entregas do webhook"
      description={`${endpoint.name} · ${endpoint.url}`}
      size="2xl"
    >
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <div className="sm:w-56 sm:shrink-0">
            <FormField label="Status" htmlFor="wh-delivery-status" floatingLabel={false} dense>
              <Autocomplete
                id="wh-delivery-status"
                value={filters.status ?? ''}
                options={STATUS_OPTIONS}
                onChange={(value) => changeFilter({ status: value || undefined })}
                placeholder="Todos os status"
                ariaLabel="Filtrar entregas por status"
                size="small"
              />
            </FormField>
          </div>
          <div className="flex-1">
            <FormField label="Evento" floatingLabel={false} dense>
              <SearchField
                value={filters.event_type ?? ''}
                onChange={(value) => changeFilter({ event_type: value || undefined })}
                placeholder="Filtrar por evento (ex.: lead.created)"
                ariaLabel="Filtrar entregas por evento"
              />
            </FormField>
          </div>
        </Stack>

        {isError && (
          <ErrorState title="Erro ao carregar entregas" error={error} onRetry={() => void refetch()} />
        )}

        {isLoading && <TableRowsSkeleton rows={5} cols={5} />}

        {!isLoading && !isError && deliveries.length === 0 && (
          <EmptyState
            icon={<RotateCcw className="h-5 w-5" />}
            title="Nenhuma entrega encontrada"
            description="As entregas aparecem aqui após a ocorrência de um evento monitorado ou após um teste."
          />
        )}

        {!isError && deliveries.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-zinc-950/[0.07] dark:border-white/[0.07]">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400">
                <tr>
                  <th className="px-3 py-2 font-semibold">Evento</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">HTTP</th>
                  <th className="px-3 py-2 font-semibold">Tentativas</th>
                  <th className="px-3 py-2 font-semibold">Criada em</th>
                  <th className="px-3 py-2 font-semibold" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-950/[0.06] dark:divide-white/[0.06]">
                {deliveries.map((delivery) => {
                  const status = delivery.status as WebhookDeliveryStatus;
                  const expanded = expandedId === delivery.id;
                  const canRetry = status !== 'pending' && status !== 'retrying';

                  return (
                    <Fragment key={delivery.id}>
                      <tr className="align-top hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]">
                      <td className="px-3 py-2">
                        <ActionButton
                          variant="text"
                          size="small"
                          color="primary"
                          aria-label={`${expanded ? 'Recolher' : 'Expandir'} detalhes da entrega ${delivery.public_id}`}
                          aria-expanded={expanded}
                          onClick={() => setExpandedId(expanded ? null : delivery.id)}
                          className="font-mono text-xs normal-case"
                          sx={{ px: 0, minWidth: 0, justifyContent: 'flex-start' }}
                        >
                          {webhookEventLabel(delivery.event_type)}
                        </ActionButton>
                        <span className="mt-0.5 block font-mono text-[10px] text-zinc-400">
                          {delivery.public_id.slice(0, 8)}…
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <StatusIndicator tone={TONE[status] ?? 'neutral'} label={LABEL[status] ?? delivery.status} />
                      </td>
                      <td className="px-3 py-2 font-mono">{delivery.http_status_code ?? '—'}</td>
                      <td className="px-3 py-2">{delivery.attempt_count}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        {formatDateTime(delivery.created_at)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <ActionButton
                          variant="text"
                          size="small"
                          color="primary"
                          startIcon={<RotateCcw className="h-3.5 w-3.5" />}
                          disabled={!canRetry || retry.isPending}
                          onClick={() => handleRetry(delivery.id)}
                        >
                          Reenviar
                        </ActionButton>
                      </td>
                    </tr>
                    {expanded && (
                      <tr>
                        <td colSpan={6} className="bg-zinc-50/70 px-3 py-3 dark:bg-white/[0.02]">
                          <Stack spacing={1}>
                            {delivery.status === 'retrying' && delivery.next_retry_at && (
                              <Alert severity="info" variant="outlined" sx={{ py: 0.5 }}>
                                Próxima tentativa automática: {formatDateTime(delivery.next_retry_at)}
                              </Alert>
                            )}
                            {delivery.response_body && (
                              <Typography variant="caption" component="pre" className="whitespace-pre-wrap break-all font-mono">
                                Resposta: {delivery.response_body.slice(0, 1000)}
                              </Typography>
                            )}
                            <Typography variant="caption" component="pre" className="whitespace-pre-wrap break-all font-mono">
                              Payload: {JSON.stringify(delivery.payload, null, 2)}
                            </Typography>
                          </Stack>
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.total > 0 && (
          <Pagination
            page={meta.current_page}
            lastPage={meta.last_page}
            total={meta.total}
            from={meta.from}
            to={meta.to}
            onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
            ariaLabel="Paginação das entregas"
          />
        )}
      </Stack>
    </Modal>
  );
}