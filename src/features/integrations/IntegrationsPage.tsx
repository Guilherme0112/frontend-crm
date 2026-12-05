import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack } from '@mui/material';
import { Clipboard, BookOpen, KeyRound, Plug, Plus, ShieldAlert, Trash2 } from 'lucide-react';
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
import type { ApiToken, CreateApiTokenInput } from './types';
import { useApiTokensQuery, useCreateApiTokenMutation, useRevokeApiTokenMutation } from './hooks';
import { ApiTokenForm } from './ApiTokenForm';

function tokenStatus(token: ApiToken): { label: string; tone: 'success' | 'danger' | 'neutral' } {
  if (token.revoked_at) return { label: 'Revogado', tone: 'neutral' };
  if (token.expires_at && new Date(token.expires_at).getTime() <= Date.now()) {
    return { label: 'Expirado', tone: 'danger' };
  }
  return { label: 'Ativo', tone: 'success' };
}

export function IntegrationsPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const tokensQuery = useApiTokensQuery();
  const createMutation = useCreateApiTokenMutation();
  const revokeMutation = useRevokeApiTokenMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [revoking, setRevoking] = useState<ApiToken | null>(null);
  const [revealedToken, setRevealedToken] = useState<{ name: string; value: string } | null>(null);

  const handleCreate = async (payload: CreateApiTokenInput) => {
    try {
      const created = await createMutation.mutateAsync(payload);
      setFormOpen(false);
      if (created.plain_text_token) {
        setRevealedToken({ name: created.name, value: created.plain_text_token });
      }
      toast.success('Token criado', 'Copie o token agora: ele não será exibido novamente.');
    } catch (error) {
      toast.error('Erro ao criar token', getApiErrorMessage(error));
    }
  };

  const handleRevoke = async () => {
    if (!revoking) return;
    try {
      await revokeMutation.mutateAsync(revoking.id);
      toast.success('Token revogado', 'O token não poderá mais ser usado pela integração.');
      setRevoking(null);
    } catch (error) {
      toast.error('Erro ao revogar token', getApiErrorMessage(error));
    }
  };

  const handleCopyToken = () => {
    if (!revealedToken) return;
    void navigator.clipboard.writeText(revealedToken.value).then(
      () => toast.success('Token copiado'),
      () => toast.error('Não foi possível copiar', 'Selecione o texto manualmente.'),
    );
  };

  const tokens = tokensQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configurações"
        title="Integrações"
        icon={<Plug className="h-6 w-6 text-zinc-500" />}
        titleAfter={
          <MetricHelp label="Como usar a API pública">
            Use o token no header <code className="font-mono">Authorization: Bearer &lt;token&gt;</code>.
            O token é exibido apenas no momento da criação. Cada token tem escopos (leitura/escrita)
            e pode ter data de expiração. Base da API: <code className="font-mono">/api/v1/public/v1</code>.
          </MetricHelp>
        }
        description="Crie tokens de acesso para integrar sistemas externos com a API pública (leads, grupos e agendas)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              variant="outlined"
              color="inherit"
              onClick={() => navigate('/integrations/docs')}
              startIcon={<BookOpen className="h-4 w-4" />}
            >
              Documentação
            </ActionButton>
            <ActionButton onClick={() => setFormOpen(true)} startIcon={<Plus className="h-4 w-4" />}>
              Novo token
            </ActionButton>
          </div>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-zinc-950/[0.07] bg-white dark:border-white/[0.07] dark:bg-[#17171a]">
        {tokensQuery.isError && (
          <div className="p-4">
            <ErrorState
              title="Erro ao carregar tokens"
              error={tokensQuery.error}
              onRetry={() => void tokensQuery.refetch()}
            />
          </div>
        )}

        {tokensQuery.isLoading && <TableRowsSkeleton rows={4} cols={5} />}

        {!tokensQuery.isLoading && !tokensQuery.isError && tokens.length === 0 && (
          <EmptyState
            icon={<KeyRound className="h-5 w-5" />}
            title="Nenhum token de integração"
            description="Crie um token para permitir que um sistema externo acesse a API pública com segurança."
            action={
              <ActionButton onClick={() => setFormOpen(true)} startIcon={<Plus className="h-4 w-4" />}>
                Criar primeiro token
              </ActionButton>
            }
          />
        )}

        {!tokensQuery.isError && tokens.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Token</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Último uso</th>
                  <th className="px-4 py-3 font-semibold">Expira em</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-950/[0.06] dark:divide-white/[0.06]">
                {tokens.map((token) => {
                  const status = tokenStatus(token);
                  const actions: TableMenuAction[] = [
                    {
                      label: 'Revogar',
                      icon: <Trash2 className="h-4 w-4" />,
                      tone: 'danger',
                      onClick: () => setRevoking(token),
                      disabled: !!token.revoked_at || revokeMutation.isPending,
                    },
                  ];

                  return (
                    <tr key={token.id} className="hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <span className="block font-semibold text-zinc-900 dark:text-zinc-50">{token.name}</span>
                        <code className="mt-0.5 block font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {token.token_prefix}...
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <StatusIndicator tone={status.tone} label={status.label} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        {formatDate(token.last_used_at)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-500 dark:text-zinc-400">
                        {token.expires_at ? formatDate(token.expires_at) : 'Sem expiração'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <TableActionsMenu actions={actions} label={`Ações de ${token.name}`} />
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
        title="Novo token de integração"
        description="Crie um token para autenticar chamadas na API pública."
        size="md"
      >
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Por segurança, o valor completo do token aparece só uma vez ao criar. Se perder, revogue o token antigo e crie outro.
            </p>
          </div>
        </div>
        <ApiTokenForm
          isSubmitting={createMutation.isPending}
          onSubmit={(payload) => void handleCreate(payload)}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        onConfirm={() => void handleRevoke()}
        title="Revogar token?"
        description={`O token "${revoking?.name ?? ''}" deixará de funcionar imediatamente.`}
        warning="Sistemas que usam este token passarão a receber erro de autenticação. Esta ação não pode ser desfeita."
        confirmLabel="Revogar token"
        isPending={revokeMutation.isPending}
      />

      <Modal
        open={revealedToken !== null}
        onClose={() => setRevealedToken(null)}
        title="Guarde o token de acesso"
        description="Ele é exibido apenas neste momento. Copie e armazene em local seguro."
        size="md"
      >
        <Stack spacing={2}>
          <code className="break-all rounded-lg border border-zinc-950/[0.08] bg-zinc-50 p-3 font-mono text-xs text-zinc-800 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100">
            {revealedToken?.value}
          </code>
          <Stack direction="row" spacing={1.5}>
            <ActionButton
              onClick={handleCopyToken}
              variant="outlined"
              color="inherit"
              startIcon={<Clipboard className="h-4 w-4" />}
            >
              Copiar token
            </ActionButton>
            <ActionButton onClick={() => setRevealedToken(null)}>Concluir</ActionButton>
          </Stack>
        </Stack>
      </Modal>
    </div>
  );
}
