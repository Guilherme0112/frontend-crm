import { useQuery } from '@tanstack/react-query';
import { getLeadsReport } from '@/src/lib/reports';
import { queryKeys } from '@/src/lib/queryKeys';
import type { LeadsReportParams } from '@/src/lib/types';

/**
 * Prévia do relatório.
 *
 * `enabled` só quando o diálogo está aberto: a apuração roda dez consultas
 * agregadas, e disparar isso ao montar a página do pipeline cobraria o custo de
 * quem nunca vai exportar.
 *
 * A prévia usa **os mesmos parâmetros** do PDF, sem variação: o relatório é só
 * agregado, então não há nada de pesado para pedir num e omitir no outro — e
 * dois conjuntos de parâmetros é como a prévia passa a mostrar um número e o
 * documento outro.
 */
export function useLeadsReportPreview(params: LeadsReportParams, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.reports.leads(params),
    queryFn: () => getLeadsReport(params),
    enabled,
    staleTime: 60_000,
    retry: false,
    // Mantém os números anteriores na tela enquanto o novo filtro carrega: sem
    // isso o diálogo pisca em branco a cada ajuste de data.
    placeholderData: (previous) => previous,
  });
}
