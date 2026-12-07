import { apiClient } from '@/src/lib/api';
import type { ApiResponse } from '@/src/lib/types';
import type {
  DataTransfer,
  StartExportInput,
  StartImportInput,
} from './types';

// Reusa o client global (Bearer + timezone), como em features/webhooks/api.ts.
// As funções ficam aqui para não inflar src/lib/api.ts.

export async function startExport(payload: StartExportInput): Promise<DataTransfer> {
  const res = await apiClient.post<ApiResponse<DataTransfer>>('/transfers/export', payload);
  return res.data.data;
}

export async function startImport(payload: StartImportInput): Promise<DataTransfer> {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('entity', payload.entity);
  // No multipart, mapping/options viajam como JSON string — o FormRequest do
  // backend decodifica em prepareForValidation().
  form.append('mapping', JSON.stringify(payload.mapping));
  form.append('options', JSON.stringify(payload.options ?? {}));

  const res = await apiClient.post<ApiResponse<DataTransfer>>('/transfers/import', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    // Upload de até 50 MB não cabe no timeout padrão de 15s da conexão em rede ruim.
    timeout: 120_000,
  });

  return res.data.data;
}

export async function getTransfer(id: number): Promise<DataTransfer> {
  const res = await apiClient.get<ApiResponse<DataTransfer>>(`/transfers/${id}`);
  return res.data.data;
}

/**
 * Baixa resultado ou relatório de erros como blob autenticado: a rota exige o
 * token Sanctum do localStorage, então `<a href>` direto não funciona — mesmo
 * motivo do download de PDF em lib/reports.ts.
 */
export async function downloadTransferFile(
  id: number,
  kind: 'result' | 'error_report' = 'result',
): Promise<{ blob: Blob; fileName: string }> {
  const res = await apiClient.get<Blob>(`/transfers/${id}/download`, {
    params: kind === 'error_report' ? { kind } : undefined,
    responseType: 'blob',
    timeout: 60_000,
  });

  const disposition = String(res.headers['content-disposition'] ?? '');
  const match = disposition.match(/filename="?([^"]+)"?/i);

  return { blob: res.data, fileName: match?.[1] ?? `transfer-${id}.csv` };
}

/** Dispara o download do blob e revoga a URL objetosa em seguida. */
export function saveBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
