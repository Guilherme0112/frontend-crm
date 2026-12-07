import { useEffect, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { PageHeader } from '@/src/components/layout/PageHeader';
import { EmptyState } from '@/src/components/common/EmptyState';
import { useAuth } from '@/src/auth/AuthContext';
import { ExportForm } from './ExportForm';
import { ImportForm } from './ImportForm';
import { TransferProgressCard } from './TransferProgressCard';
import type { DataTransfer } from './types';

const STORAGE_KEY = 'saldup:transfer-ids';
const MAX_RECENT = 10;

function loadRecentIds(): number[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => typeof id === 'number').slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

/**
 * Importação e exportação de dados.
 *
 * Não há endpoint de listagem de transferências: a página guarda os ids iniciados
 * nesta sessão (localStorage) e cada card faz o seu polling até o status terminal.
 * Exportar é restrito a owner/admin no backend (`permission:reports`) — a seção
 * some para member em vez de oferecer um botão que devolveria 403.
 */
export function TransfersPage() {
  const { canViewReports } = useAuth();
  const [recentIds, setRecentIds] = useState<number[]>(loadRecentIds);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recentIds));
    } catch {
      // localStorage indisponível (modo privado agressivo): a lista vive só em memória.
    }
  }, [recentIds]);

  function handleStarted(transfer: DataTransfer) {
    setRecentIds((prev) => [transfer.id, ...prev.filter((id) => id !== transfer.id)].slice(0, MAX_RECENT));
  }

  function handleRemove(id: number) {
    setRecentIds((prev) => prev.filter((recentId) => recentId !== id));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operação"
        title="Importação e exportação"
        description="Traga leads e compromissos por planilha ou tire um retrato dos dados da empresa em CSV/XLSX. O processamento roda em segundo plano e o arquivo fica disponível por 7 dias."
      />

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ExportForm canExport={canViewReports} onStarted={handleStarted} />
        <ImportForm onStarted={handleStarted} />
      </div>

      <section aria-label="Transferências recentes">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">Transferências recentes</h2>
          {recentIds.length > 0 && (
            <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-white dark:bg-white dark:text-zinc-900">
              {recentIds.length}
            </span>
          )}
          <span className="text-xs text-zinc-400 dark:text-zinc-500">guardadas neste navegador</span>
        </div>

        {recentIds.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<ArrowRightLeft className="h-5 w-5" />}
              title="Nenhuma transferência ainda"
              description="Exportações e importações iniciadas aqui aparecem nesta lista com o progresso, o resumo de erros e o botão de download."
            />
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {recentIds.map((id) => (
              <TransferProgressCard key={id} id={id} onRemove={handleRemove} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
