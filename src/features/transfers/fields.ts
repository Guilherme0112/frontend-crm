import type { TransferEntity, TransferStatus } from './types';

export const ENTITY_LABEL: Record<TransferEntity, string> = {
  leads: 'Leads',
  agenda_events: 'Agenda',
  dispatch_logs: 'Logs de disparo',
};

/**
 * Campos canônicos que o importador aceita, com os apelidos usados para sugerir o
 * mapeamento a partir do cabeçalho da planilha. Manter em sintonia com
 * `ColumnMappingNormalizer` do backend: o que está aqui vira sugestão, o backend
 * continua sendo quem valida.
 */
export interface ImportFieldDef {
  canonical: string;
  label: string;
  required?: boolean;
  aliases: string[];
}

export const LEAD_IMPORT_FIELDS: ImportFieldDef[] = [
  { canonical: 'name', label: 'Nome', required: true, aliases: ['nome', 'name'] },
  { canonical: 'phone', label: 'Telefone', aliases: ['telefone', 'phone', 'fone', 'celular'] },
  { canonical: 'email', label: 'E-mail', required: true, aliases: ['e-mail', 'email', 'mail'] },
  { canonical: 'value', label: 'Valor', aliases: ['valor', 'value', 'preco'] },
  { canonical: 'description', label: 'Observações', aliases: ['observacoes', 'obs', 'descricao', 'description'] },
  { canonical: 'website', label: 'Site', aliases: ['site', 'website', 'url'] },
  { canonical: 'pipeline', label: 'Pipeline', aliases: ['pipeline', 'funil'] },
  { canonical: 'stage', label: 'Etapa', aliases: ['etapa', 'stage', 'step'] },
  { canonical: 'owner_name', label: 'Responsável', aliases: ['responsavel', 'owner', 'vendedor'] },
];

export const AGENDA_IMPORT_FIELDS: ImportFieldDef[] = [
  { canonical: 'title', label: 'Título', required: true, aliases: ['titulo', 'title', 'assunto'] },
  { canonical: 'starts_at', label: 'Data de início', required: true, aliases: ['data/hora inicio', 'data_inicio', 'inicio', 'data'] },
  { canonical: 'ends_at', label: 'Data de fim', aliases: ['data/hora fim', 'data_fim', 'fim', 'termino'] },
  { canonical: 'lead_phone', label: 'Telefone do lead', aliases: ['telefone do lead', 'telefone', 'lead_phone', 'phone', 'fone'] },
  { canonical: 'lead_email', label: 'E-mail do lead', aliases: ['e-mail do lead', 'email do lead', 'email', 'e-mail', 'lead_email'] },
  { canonical: 'assigned_name', label: 'Responsável', aliases: ['responsavel', 'responsavel_nome', 'assigned_name'] },
  { canonical: 'type', label: 'Tipo', aliases: ['tipo', 'type'] },
  { canonical: 'status', label: 'Status', aliases: ['status', 'situacao'] },
  { canonical: 'notes', label: 'Observações', aliases: ['observacoes', 'obs', 'notes', 'descricao'] },
  { canonical: 'meeting_url', label: 'Link da reunião', aliases: ['link da reuniao', 'link', 'meeting_url', 'url'] },
];

export function importFieldsFor(entity: Exclude<TransferEntity, 'dispatch_logs'>): ImportFieldDef[] {
  return entity === 'agenda_events' ? AGENDA_IMPORT_FIELDS : LEAD_IMPORT_FIELDS;
}

/** Campos mínimos marcados na tela; espelha `ColumnMappingNormalizer` do backend. */
export function missingImportFields(
  entity: Exclude<TransferEntity, 'dispatch_logs'>,
  mapping: Record<string, string>,
): string[] {
  const mapped = new Set(Object.values(mapping));
  const missing: string[] = [];

  if (entity === 'leads') {
    if (!mapped.has('name')) missing.push('Nome');
    if (!mapped.has('email')) missing.push('E-mail');
  } else {
    if (!mapped.has('title')) missing.push('Título');
    if (!mapped.has('starts_at')) missing.push('Data de início');
    if (!mapped.has('lead_phone') && !mapped.has('lead_email')) {
      missing.push('Telefone ou e-mail do lead');
    }
  }

  return missing;
}

export function transferStatusMeta(status: TransferStatus): {
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  label: string;
} {
  switch (status) {
    case 'completed':
      return { tone: 'success', label: 'Concluída' };
    case 'processing':
      return { tone: 'warning', label: 'Processando' };
    case 'failed':
      return { tone: 'danger', label: 'Falhou' };
    default:
      return { tone: 'neutral', label: 'Na fila' };
  }
}
