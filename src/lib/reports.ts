import { apiClient } from './api';
import type { LeadsReport, LeadsReportParams, ReportMeta } from './types';

/**
 * Cliente do relatório exportável.
 *
 * Arquivo próprio pelos mesmos dois motivos de `dashboards.ts`: `api.ts` já
 * passa de 800 linhas, e estes endpoints devolvem **`data` e `meta`**, enquanto
 * o resto da API devolve só `data` — o `ApiResponse<T>` de lá descartaria o
 * `meta`, que aqui carrega a janela, a cobertura e os blocos omitidos.
 */
export interface LeadsReportEnvelope {
  data: LeadsReport;
  meta: ReportMeta;
}

/**
 * Booleano vira `1`/`0` e `undefined` some da query string.
 *
 * Sem isso, `compare=undefined` viraria `compare=` vazio e o filtro passaria a
 * existir sem valor — que o backend leria como `false`, mas por acidente.
 */
function toQuery(params: LeadsReportParams): Record<string, string | number> {
  const query: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;

    query[key] = typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number);
  }

  return query;
}

export async function getLeadsReport(params: LeadsReportParams = {}): Promise<LeadsReportEnvelope> {
  const res = await apiClient.get<LeadsReportEnvelope>('/reports/leads', { params: toQuery(params) });

  return res.data;
}

/**
 * Baixa o PDF e o abre numa aba.
 *
 * Não dá para usar um `<a href>` direto: a rota exige o token Sanctum, que vive
 * no `localStorage` e só o `apiClient` injeta. O jeito é buscar o blob
 * autenticado e abrir por `createObjectURL`.
 *
 * O timeout é maior que o padrão de 15 s do cliente: gerar o documento roda dez
 * consultas agregadas e renderiza um A4, e estourar no meio devolveria um erro
 * de rede para algo que estava funcionando.
 */
export async function openLeadsReportPdf(params: LeadsReportParams = {}): Promise<void> {
  const res = await apiClient.get<Blob>('/reports/leads/pdf', {
    params: toQuery(params),
    responseType: 'blob',
    timeout: 60_000,
  });

  const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
  const opened = window.open(url, '_blank', 'noopener');

  if (!opened) {
    // Bloqueador de pop-up: cai para download, em vez de o clique não fazer
    // nada e o usuário achar que o botão está quebrado.
    const link = document.createElement('a');
    link.href = url;
    link.download = fileNameFrom(res.headers['content-disposition']);
    link.click();
  }

  // Revogar na hora cancelaria a aba que acabou de abrir; um minuto é folga
  // suficiente para o visualizador ter lido o blob.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function fileNameFrom(disposition: unknown): string {
  if (typeof disposition !== 'string') return 'relatorio-leads.pdf';

  const match = /filename="?([^";]+)"?/i.exec(disposition);

  return match?.[1] ?? 'relatorio-leads.pdf';
}
