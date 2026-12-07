import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, FileWarning, Upload, X } from 'lucide-react';
import Button from '@/src/components/common/Button';
import { StatusIndicator } from '@/src/components/common/StatusBadge';
import { TableActionButton } from '@/src/components/common/TableActionButton';
import { useToast } from '@/src/components/common/Toast';
import { useTransferQuery } from './hooks';
import * as api from './api';
import { ENTITY_LABEL, transferStatusMeta } from './fields';
import { queryKeys } from '@/src/lib/queryKeys';
import { formatDate } from '@/src/lib/format';
import { getApiErrorMessage } from '@/src/lib/formErrors';

interface Props {
  id: number;
  onRemove: (id: number) => void;
}

/**
 * Acompanhamento de uma transferência iniciada nesta sessão.
 *
 * O polling vive no hook e para sozinho no status terminal. Quando uma importação
 * conclui, as listas de leads/agenda são invalidadas — sem isso, o kanban seguiria
 * mostrando a base de antes do lote que acabou de entrar.
 */
export function TransferProgressCard({ id, onRemove }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const transferQuery = useTransferQuery(id);
  const [downloading, setDownloading] = useState<'result' | 'error_report' | null>(null);
  const invalidatedFor = useRef<string | null>(null);

  const transfer = transferQuery.data;

  useEffect(() => {
    if (!transfer || transfer.status !== 'completed' || transfer.type !== 'import') {
      return;
    }

    const key = `${transfer.id}:completed`;

    if (invalidatedFor.current === key) {
      return;
    }

    invalidatedFor.current = key;
    void queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.agenda.all });
  }, [transfer, queryClient]);

  async function handleDownload(kind: 'result' | 'error_report') {
    setDownloading(kind);

    try {
      const { blob, fileName } = await api.downloadTransferFile(id, kind);
      api.saveBlobDownload(blob, fileName);
    } catch (error) {
      toast.error(
        'Não foi possível baixar o arquivo.',
        getApiErrorMessage(error, 'O arquivo pode ter expirado. Inicie a transferência novamente.'),
      );
    } finally {
      setDownloading(null);
    }
  }

  if (transferQuery.isPending) {
    return (
      <div className="card px-5 py-4">
        <p className="text-sm text-zinc-400">Carregando transferência #{id}…</p>
      </div>
    );
  }

  if (transferQuery.isError || !transfer) {
    return (
      <div className="card flex items-center justify-between gap-3 px-5 py-4">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Não foi possível carregar a transferência #{id}. Ela pode ter expirado.
        </p>
        <TableActionButton onClick={() => onRemove(id)} aria-label="Remover da lista" title="Remover da lista">
          <X className="h-4 w-4" />
        </TableActionButton>
      </div>
    );
  }

  const meta = transferStatusMeta(transfer.status);
  const isTerminal = transfer.status === 'completed' || transfer.status === 'failed';
  const percent = transfer.total_rows && transfer.total_rows > 0
    ? Math.min(100, Math.round((transfer.processed_rows / transfer.total_rows) * 100))
    : undefined;
  const TypeIcon = transfer.type === 'export' ? Download : Upload;

  return (
    <div className="card px-5 py-4 transition-shadow duration-150 hover:shadow-[0_2px_8px_rgb(9_9_11/0.07)] dark:hover:shadow-[0_2px_8px_rgb(0_0_0/0.45)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={
              transfer.type === 'export'
                ? 'saldup-gradient-bg flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm'
                : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/[0.12] text-teal-600 ring-1 ring-inset ring-teal-500/20 dark:bg-teal-400/[0.12] dark:text-teal-300 dark:ring-teal-400/20'
            }
          >
            <TypeIcon className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {transfer.type === 'export' ? 'Exportação' : 'Importação'} de {ENTITY_LABEL[transfer.entity].toLowerCase()}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
              #{transfer.id} · {transfer.format.toUpperCase()}
              {transfer.created_at && <> · {formatDate(transfer.created_at)}</>}
              {transfer.total_rows
                ? <> · {transfer.processed_rows} de {transfer.total_rows} linhas</>
                : <> · {transfer.processed_rows} linhas processadas</>}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <StatusIndicator tone={meta.tone} label={meta.label} />
          {isTerminal && (
            <TableActionButton onClick={() => onRemove(id)} aria-label="Remover da lista" title="Remover da lista">
              <X className="h-4 w-4" />
            </TableActionButton>
          )}
        </div>
      </div>

      {!isTerminal && (
        <div className="mt-4 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-950/[0.07] dark:bg-white/[0.09]"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-all duration-500${percent === undefined ? ' animate-pulse' : ''}`}
              style={{
                width: percent !== undefined ? `${percent}%` : '38%',
                backgroundImage: 'linear-gradient(105deg, #4f46e5 0%, #1d74f5 50%, #00d4c8 100%)',
              }}
            />
          </div>
          {percent !== undefined && (
            <span className="w-10 shrink-0 text-right text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
              {percent}%
            </span>
          )}
        </div>
      )}

      {(transfer.failed_rows > 0 || transfer.skipped_rows > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {transfer.failed_rows > 0 && (
            <span className="rounded-full bg-red-500/[0.1] px-2.5 py-1 text-[11px] font-medium tabular-nums text-red-600 ring-1 ring-inset ring-red-500/20 dark:bg-red-400/[0.12] dark:text-red-300 dark:ring-red-400/20">
              {transfer.failed_rows} com erro
            </span>
          )}
          {transfer.skipped_rows > 0 && (
            <span className="rounded-full bg-amber-500/[0.12] px-2.5 py-1 text-[11px] font-medium tabular-nums text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:bg-amber-400/[0.12] dark:text-amber-300 dark:ring-amber-400/20">
              {transfer.skipped_rows} duplicadas ignoradas
            </span>
          )}
        </div>
      )}

      {transfer.status === 'failed' && transfer.error_message && (
        <p className="mt-3 rounded-lg bg-red-500/[0.08] px-3 py-2.5 text-sm leading-relaxed text-red-700 ring-1 ring-inset ring-red-500/15 dark:bg-red-400/[0.1] dark:text-red-300 dark:ring-red-400/15">
          {transfer.error_message}
        </p>
      )}

      {(transfer.download_url || transfer.error_report_url) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-950/[0.06] pt-3.5 dark:border-white/[0.07]">
          {transfer.download_url && (
            <Button
              size="small"
              onClick={() => void handleDownload('result')}
              disabled={downloading !== null}
              startIcon={<Download className="h-4 w-4" />}
            >
              {downloading === 'result' ? 'Baixando…' : 'Baixar arquivo'}
            </Button>
          )}
          {transfer.error_report_url && (
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => void handleDownload('error_report')}
              disabled={downloading !== null}
              startIcon={<FileWarning className="h-4 w-4" />}
            >
              {downloading === 'error_report' ? 'Baixando…' : 'Relatório de erros'}
            </Button>
          )}
          {transfer.status === 'completed' && transfer.expires_at && (
            <span className="ml-auto text-[11px] text-zinc-400 dark:text-zinc-500">
              Disponível até {formatDate(transfer.expires_at)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
