import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Loader2, Plus } from 'lucide-react';
import type { Step } from '@/src/lib/types';
import { KanbanColumn } from './KanbanColumn';

interface KanbanBoardProps {
  steps: Step[];
  hasMore: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onMoveLead: (
    leadId: number,
    targetStepId: number,
    options: { previousId: number | null; nextId: number | null; leadName?: string },
  ) => void;
  onSelectLead: (leadId: number) => void;
  onEditStep: (step: Step) => void;
  onDeleteStep: (step: Step) => void;
  /** `draggedId` acompanha a nova ordem para a tela saber qual etapa marcar como salvando. */
  onReorderSteps: (orderedIds: number[], draggedId: number) => void;
  reorderDisabled?: boolean;
  /** Lead com alteração em voo: o card mostra o load. */
  savingLeadId?: number | null;
  /** Etapa com alteração em voo: a coluna mostra o load. */
  savingStepId?: number | null;
}

export function KanbanBoard({
  steps,
  hasMore,
  isFetchingNextPage,
  onLoadMore,
  onMoveLead,
  onSelectLead,
  onEditStep,
  onDeleteStep,
  onReorderSteps,
  reorderDisabled = false,
  savingLeadId = null,
  savingStepId = null,
}: KanbanBoardProps) {
  const [draggingLeadId, setDraggingLeadId] = useState<number | null>(null);
  const [draggingStepId, setDraggingStepId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;

  // Rolagem horizontal até o fim → busca automática da próxima página de etapas
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = scrollRef.current;
    if (!sentinel || !root || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMoreRef.current();
        }
      },
      { root, rootMargin: '200px 0px', threshold: 0.01 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, steps.length, isFetchingNextPage]);

  /** Nome do card em arrasto, usado só para nomear o lead na pergunta do motivo. */
  const draggingNameRef = useRef('');

  const handleDragStart = (e: DragEvent<HTMLDivElement>, leadId: number, leadName: string) => {
    setDraggingLeadId(leadId);
    e.dataTransfer.setData('text/plain', String(leadId));
    // O nome só é lido na queda em etapa de perda, para nomear o lead na
    // pergunta do motivo. `text/plain` continua sendo o id, como antes.
    draggingNameRef.current = leadName;
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingLeadId(null);
  };

  const handleDropLead = (
    leadId: number,
    targetStepId: number,
    options: { previousId: number | null; nextId: number | null },
  ) => {
    setDraggingLeadId(null);
    onMoveLead(leadId, targetStepId, { ...options, leadName: draggingNameRef.current });
  };

  const handleStepDrop = (draggedId: number, targetStepId: number) => {
    setDraggingStepId(null);
    if (draggedId === targetStepId) return;

    const currentOrder = steps.map((step) => step.id);
    const fromIndex = currentOrder.indexOf(draggedId);
    const toIndex = currentOrder.indexOf(targetStepId);

    if (fromIndex === -1 || toIndex === -1) return;

    /*
      O índice de destino é lido na ordem ORIGINAL, antes de remover a etapa
      arrastada — e é só isso que separa esta versão da anterior, que estava
      errada para a direita.

      Antes, o alvo era procurado na lista já sem o item: arrastar para a
      direita caía uma posição antes do esperado e, soltando no vizinho
      imediato, a ordem resultante era idêntica à atual. Aí a guarda de "sem
      mudança real" abortava e o arrasto simplesmente não fazia nada — era o
      "às vezes não vai".
    */
    const ordered = [...currentOrder];
    ordered.splice(fromIndex, 1);
    ordered.splice(toIndex, 0, draggedId);

    if (ordered.every((id, i) => id === currentOrder[i])) {
      return;
    }

    onReorderSteps(ordered, draggedId);
  };

  return (
    <div ref={scrollRef} className="flex items-start gap-4 overflow-x-auto pb-4">
      {steps.map((step) => (
        <KanbanColumn
          key={step.id}
          step={step}
          isSaving={savingStepId === step.id}
          savingLeadId={savingLeadId}
          draggingLeadId={draggingLeadId}
          draggingStepId={draggingStepId}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDropLead={handleDropLead}
          onSelectLead={onSelectLead}
          onEditStep={onEditStep}
          onDeleteStep={onDeleteStep}
          onStepGripDragStart={setDraggingStepId}
          onStepDrop={handleStepDrop}
          reorderDisabled={reorderDisabled}
        />
      ))}
      {/* Sentinel de paginação horizontal */}
      {hasMore && (
        <div
          ref={sentinelRef}
          aria-label="Carregando mais etapas"
          className="flex h-96 w-72 shrink-0 items-center justify-center rounded-2xl border border-dashed border-zinc-950/[0.12] text-zinc-400 dark:border-white/[0.12] dark:text-zinc-500"
        >
          <div className="flex flex-col items-center gap-2 text-xs">
            {isFetchingNextPage ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Carregando etapas…</span>
              </>
            ) : (
              <>
                <Plus className="h-5 w-5" aria-hidden="true" />
                <span>Role para carregar mais</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
