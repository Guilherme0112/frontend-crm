import { useMutation, useQuery } from '@tanstack/react-query';
import * as api from './api';
import { transferQueryKeys } from './queryKeys';
import type { StartExportInput, StartImportInput } from './types';

/**
 * Polling enquanto a transferência está na fila/processando. O intervalo é curto
 * porque exportação/importação pequena termina em segundos — mas some assim que
 * o status é terminal, senão a tela ficaria batendo na API para sempre.
 */
export function useTransferQuery(id: number | null) {
  return useQuery({
    queryKey: transferQueryKeys.detail(id ?? 0),
    queryFn: () => api.getTransfer(id as number),
    enabled: id !== null && id > 0,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'processing' ? 2_000 : false;
    },
  });
}

export function useStartExportMutation() {
  return useMutation({
    mutationFn: (payload: StartExportInput) => api.startExport(payload),
  });
}

export function useStartImportMutation() {
  return useMutation({
    mutationFn: (payload: StartImportInput) => api.startImport(payload),
  });
}
