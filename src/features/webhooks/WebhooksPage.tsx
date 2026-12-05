import { useState } from 'react';
import { Chip, Stack, Typography } from '@mui/material';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { MetricHelp } from '@/src/components/dashboards/MetricHelp';
import ActionButton from '@/src/components/common/Button';
import { TableActionsMenu, type TableMenuAction } from '@/src/components/common/TableActionsMenu';
import { StatusIndicator } from '@/src/components/common/StatusBadge';
import { Modal } from '@/src/components/common/Modal';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { TableRowsSkeleton } from '@/src/components/common/Skeleton';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ErrorState } from '@/src/components/common/ErrorState';
import { useToast } from '@/src/components/common/Toast';
import { getApiErrorMessage } from '@/src/lib/formErrors';
import { formatDate } from '@/src/lib/format';
import {
  Activity,
  Clipboard,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Webhook,
} from 'lucide-react';
import type {
  CreateWebhookInput,
  UpdateWebhookInput,
  WebhookEndpoint,
  WebhookEventType,
} from './types';
import {
  useCreateWebhookMutation,
  useDeleteWebhookMutation,
  useRotateWebhookSecretMutation,
  useTestWebhookMutation,
  useUpdateWebhookMutation,
  useWebhooksQuery,
} from './hooks';
import { WebhookForm, type WebhookFormValues } from './WebhookForm';
import { WebhookDeliveriesModal } from './WebhookDeliveriesModal';
import { webhookEventLabel } from './lib/events';
export function WebhooksPage() {
  const { toast } = useToast();
  const endpointsQuery = useWebhooksQuery();
  const createMutation = useCreateWebhookMutation();
  const updateMutation = useUpdateWebhookMutation();
  const deleteMutation = useDeleteWebhookMutation();
  const rotateMutation = useRotateWebhookSecretMutation();
  const testMutation = useTestWebhookMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<WebhookEndpoint | null>(null);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [deleting, setDeleting] = useState<WebhookEndpoint | null>(null);
  const [rotating, setRotating] = useState<WebhookEndpoint | null>(null);
  const [toggling, setToggling] = useState<WebhookEndpoint | null>(null);
  const [testing, setTesting] = useState<WebhookEndpoint | null>(null);
  const [secret, setSecret] = useState<{ name: string; value: string } | null>(null);
  const [deliveriesEndpoint, setDeliveriesEndpoint] = useState<WebhookEndpoint | null>(null);

  const openCreate = () => {
    setEditing(null);
    setSubmitError(null);
    setFormOpen(true);
  };

  const openEdit = (endpoint: WebhookEndpoint) => {
    setEditing(endpoint);
    setSubmitError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (values: WebhookFormValues) => {
    const headers: Record<string, string> = {};
    if (values.replaceHeaders) {
      values.headers.forEach(({ key, value }) => {
        const name = key.trim();
        if (name) headers[name] = value.trim();
      });
    }

    const events = values.events as WebhookEventType[];

    try {
      if (editing) {
        const payload: UpdateWebhookInput = {
          name: values.name,
          url: values.url,
          events,
          is_active: values.is_active,
          ...(values.replaceHeaders ? { headers } : {}),
        };
        await updateMutation.mutateAsync({ id: editing.id, payload });
        toast.success('Webhook atualizado');
      } else {
        const payload: CreateWebhookInput = {
          name: values.name,
          url: values.url,
          events,
          is_active: values.is_active,
          headers,
        };
        const created = await createMutation.mutateAsync(payload);
        setSecret({ name: created.name, value: created.secret });
        toast.success('Webhook criado', 'Copie o secret agora: ele não será exibido novamente.');
      }
      setFormOpen(false);
    } catch (error) {
      setSubmitError(error);
      toast.error('Erro ao salvar webhook', getApiErrorMessage(error));
    }
  };
  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success('Webhook removido', 'O histórico de entregas foi preservado.');
      setDeleting(null);
    } catch (error) {
      toast.error('Erro ao remover webhook', getApiErrorMessage(error));
    }
  };

  const handleRotate = async () => {
    if (!rotating) return;
    try {
      const updated = await rotateMutation.mutateAsync(rotating.id);
      setSecret({ name: updated.name, value: updated.secret });
      setRotating(null);
      toast.success('Secret rotacionado', 'O secret anterior deixou de ser válido.');
    } catch (error) {
      toast.error('Erro ao rotacionar secret', getApiErrorMessage(error));
    }
  };

  const handleTest = async () => {
    if (!testing) return;

    try {
      const delivery = await testMutation.mutateAsync(testing.id);
      const status = delivery.http_status_code ?? '—';
      toast.success('Evento de teste entregue', `HTTP ${status} em ${delivery.duration_ms ?? 0} ms.`);
    } catch (error) {
      toast.error('Teste falhou', getApiErrorMessage(error));
    } finally {
      setTesting(null);
    }
  };

  const handleToggle = async () => {
    if (!toggling) return;

    try {
      await updateMutation.mutateAsync({
        id: toggling.id,
        payload: { is_active: !toggling.is_active },
      });
      toast.success(toggling.is_active ? 'Webhook desativado' : 'Webhook ativado');
    } catch (error) {
      toast.error('Erro ao alterar status', getApiErrorMessage(error));
    } finally {
      setToggling(null);
    }
  };

  const handleCopySecret = () => {
    if (!secret) return;
    void navigator.clipboard.writeText(secret.value).then(
      () => toast.success('Secret copiado', 'Cole no destinatário para validar as assinaturas.'),
      () => toast.error('Não foi possível copiar', 'Selecione o texto manualmente.'),
    );
  };

  const endpoints = endpointsQuery.data ?? [];
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configurações"
        title="Webhooks"
        icon={<Webhook className="h-6 w-6 text-zinc-500" />}
        titleAfter={
          <MetricHelp label="Como funcionam os webhooks">
            Cada entrega é um POST com o header{' '}
            <code className="font-mono">X-Webhook-Signature: t=&lt;timestamp&gt;,v1=&lt;hmac&gt;</code>.
            O HMAC SHA-256 usa o secret do endpoint sobre{' '}
            <code className="font-mono">timestamp.corpo_bruto</code>. Valide a assinatura e confira o
            timestamp antes de aceitar a requisição. Cada webhook escuta um único evento; o botão
            &quot;Testar agora&quot; envia um evento <code className="font-mono">webhook.test</code>.
          </MetricHelp>
        }
        description="Envie eventos de leads e agendamentos para sistemas externos via HTTP, com assinatura HMAC e retry automático."
        actions={
          <ActionButton onClick={openCreate} startIcon={<Plus className="h-4 w-4" />}>
            Novo webhook
          </ActionButton>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-zinc-950/[0.07] bg-white dark:border-white/[0.07] dark:bg-[#17171a]">
        {endpointsQuery.isError && (
          <div className="p-4">
            <ErrorState
              title="Erro ao carregar webhooks"
              error={endpointsQuery.error}
              onRetry={() => void endpointsQuery.refetch()}
            />
          </div>
        )}

        {endpointsQuery.isLoading && <TableRowsSkeleton rows={5} cols={6} />}

        {!endpointsQuery.isLoading && !endpointsQuery.isError && endpoints.length === 0 && (
          <EmptyState
            icon={<Webhook className="h-5 w-5" />}
            title="Nenhum webhook configurado"
            description="Crie um endpoint para receber eventos de leads e agendamentos automaticamente."
            action={
              <ActionButton onClick={openCreate} startIcon={<Plus className="h-4 w-4" />}>
                Criar primeiro webhook
              </ActionButton>
            }
          />
        )}

        {!endpointsQuery.isError && endpoints.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Endpoint</th>
                  <th className="px-4 py-3 font-semibold">Eventos</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Falhas</th>
                  <th className="px-4 py-3 font-semibold">Criado em</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-950/[0.06] dark:divide-white/[0.06]">                {endpoints.map((endpoint) => {
                  const actions: TableMenuAction[] = [
                    { label: 'Editar', icon: <Pencil className="h-4 w-4" />, onClick: () => openEdit(endpoint) },
                    { label: 'Ver entregas', icon: <Eye className="h-4 w-4" />, onClick: () => setDeliveriesEndpoint(endpoint) },
                    {
                      label: 'Testar agora',
                      icon: <Activity className="h-4 w-4" />,
                      onClick: () => setTesting(endpoint),
                      disabled: !endpoint.is_active || testMutation.isPending,
                    },
                    {
                      label: endpoint.is_active ? 'Desativar' : 'Ativar',
                      icon: <Webhook className="h-4 w-4" />,
                      onClick: () => setToggling(endpoint),
                      disabled: updateMutation.isPending,
                    },
                    {
                      label: 'Rotacionar secret',
                      icon: <KeyRound className="h-4 w-4" />,
                      onClick: () => setRotating(endpoint),
                    },
                    {
                      label: 'Excluir',
                      icon: <Trash2 className="h-4 w-4" />,
                      tone: 'danger',
                      onClick: () => setDeleting(endpoint),
                    },
                  ];

                  return (
                    <tr key={endpoint.id} className="hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <span className="block font-semibold text-zinc-900 dark:text-zinc-50">
                          {endpoint.name}
                        </span>
                        <code className="mt-0.5 block max-w-[320px] truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {endpoint.url}
                        </code>
                        <code className="mt-0.5 block font-mono text-[10px] text-zinc-400">
                          {endpoint.secret}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                          {(endpoint.events.includes('*') ? ['*'] : endpoint.events).slice(0, 3).map((event) => (
                            <Chip
                              key={event}
                              size="small"
                              variant="outlined"
                              label={webhookEventLabel(event as WebhookEventType)}
                              sx={{ fontSize: 11 }}
                            />
                          ))}
                          {endpoint.events.length > 3 && !endpoint.events.includes('*') && (
                            <Chip size="small" label={`+${endpoint.events.length - 3}`} sx={{ fontSize: 11 }} />
                          )}
                        </Stack>
                      </td>
                      <td className="px-4 py-3">
                        <StatusIndicator
                          tone={endpoint.is_active ? 'success' : 'neutral'}
                          label={endpoint.is_active ? 'Ativo' : 'Inativo'}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {endpoint.consecutive_failures > 0 ? (
                          <Typography variant="caption" color="error">
                            {endpoint.consecutive_failures} consecutivas
                          </Typography>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        {formatDate(endpoint.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <TableActionsMenu actions={actions} label={`Ações de ${endpoint.name}`} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar webhook' : 'Novo webhook'}
        description={editing ? 'Atualize os eventos e a URL de destino.' : 'Configure para onde o pipeline deve enviar os eventos.'}
        size="lg"
      >
        <WebhookForm
          initialEndpoint={editing}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          submitError={submitError}
          onSubmit={(values) => void handleSubmit(values)}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
        title="Excluir webhook?"
        description={`O endpoint "${deleting?.name ?? ''}" deixará de receber eventos.`}
        warning="O histórico de entregas é mantido para auditoria. Esta ação não pode ser desfeita."
        confirmLabel="Excluir webhook"
        isPending={deleteMutation.isPending}
      />

      <ConfirmDialog
        open={rotating !== null}
        onClose={() => setRotating(null)}
        onConfirm={() => void handleRotate()}
        title="Rotacionar secret?"
        description={`Um novo secret será gerado para "${rotating?.name ?? ''}".`}
        warning="Entregas em voo com o secret antigo falharão até o destinatário ser atualizado."
        confirmLabel="Rotacionar secret"
        variant="primary"
        isPending={rotateMutation.isPending}
      />

      <ConfirmDialog
        open={toggling !== null}
        onClose={() => setToggling(null)}
        onConfirm={() => void handleToggle()}
        title={toggling?.is_active ? 'Desativar webhook?' : 'Ativar webhook?'}
        description={
          toggling?.is_active
            ? `O endpoint "${toggling.name}" deixará de receber eventos e novas tentativas automáticas.`
            : `O endpoint "${toggling?.name ?? ''}" voltará a receber eventos e tentativas automáticas.`
        }
        warning={
          toggling?.is_active
            ? 'Eventos gerados enquanto estiver inativo não serão enfileirados.'
            : 'Ao ativar, o contador de falhas consecutivas é zerado.'
        }
        confirmLabel={toggling?.is_active ? 'Desativar webhook' : 'Ativar webhook'}
        variant={toggling?.is_active ? 'danger' : 'primary'}
        isPending={updateMutation.isPending}
      />

      <ConfirmDialog
        open={testing !== null}
        onClose={() => setTesting(null)}
        onConfirm={() => void handleTest()}
        title="Testar webhook?"
        description={`Enviar um evento de teste para "${testing?.name ?? ''}" agora.`}
        warning="O evento webhook.test é entregue imediatamente e aparece no histórico de entregas."
        confirmLabel="Enviar teste"
        variant="primary"
        isPending={testMutation.isPending}
      />

      <Modal
        open={secret !== null}
        onClose={() => setSecret(null)}
        title="Guarde o secret do webhook"
        description="Ele é exibido apenas neste momento. Use-o para validar a assinatura X-Webhook-Signature."
        size="md"
      >
        <Stack spacing={2}>
          <code className="break-all rounded-lg border border-zinc-950/[0.08] bg-zinc-50 p-3 font-mono text-xs text-zinc-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100">
            {secret?.value}
          </code>
          <Stack direction="row" spacing={1.5}>
            <ActionButton
              onClick={handleCopySecret}
              variant="outlined"
              color="inherit"
              startIcon={<Clipboard className="h-4 w-4" />}
            >
              Copiar secret
            </ActionButton>
            <ActionButton onClick={() => setSecret(null)}>Concluir</ActionButton>
          </Stack>
        </Stack>
      </Modal>

      {deliveriesEndpoint && (
        <WebhookDeliveriesModal
          key={deliveriesEndpoint.id}
          endpoint={deliveriesEndpoint}
          open
          onClose={() => setDeliveriesEndpoint(null)}
        />
      )}
    </div>
  );
}