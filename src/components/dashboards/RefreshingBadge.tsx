import { Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/cn';

/**
 * "Atualizando…" — o aviso de que os números na tela ainda são os anteriores.
 *
 * O esqueleto cobre a **primeira** carga, quando não há o que mostrar. Este
 * componente cobre a recarga, que é o caso mais traiçoeiro: trocar de página,
 * mudar a janela ou voltar de uma alteração de lead deixa os números antigos
 * no lugar (`placeholderData`, cache do React Query) e eles parecem já ser os
 * novos. Sem aviso, o usuário lê um valor velho com confiança.
 *
 * Por isso a regra de uso é sempre `isFetching && !isPending`: durante a
 * primeira carga quem fala é o esqueleto, e os dois ao mesmo tempo seriam
 * dois avisos para a mesma espera.
 *
 * `role="status"` anuncia a mudança no leitor de tela sem roubar o foco.
 */
export function RefreshingBadge({
  show,
  label = 'atualizando…',
  className,
}: {
  show: boolean;
  label?: string;
  className?: string;
}) {
  if (!show) {
    return null;
  }

  return (
    <span
      role="status"
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-zinc-400 dark:text-zinc-500',
        className,
      )}
    >
      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}
