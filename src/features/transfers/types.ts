export type TransferType = 'export' | 'import';

export type TransferEntity = 'leads' | 'agenda_events' | 'dispatch_logs';

export type TransferFormat = 'csv' | 'xlsx';

export type TransferStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface DataTransfer {
  id: number;
  type: TransferType;
  entity: TransferEntity;
  format: TransferFormat;
  status: TransferStatus;
  total_rows: number | null;
  processed_rows: number;
  failed_rows: number;
  skipped_rows: number;
  error_message: string | null;
  download_url: string | null;
  error_report_url: string | null;
  expires_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ExportFilters {
  scope?: 'all' | 'pipeline';
  pipeline_id?: number;
  stage_ids?: number[];
  owner_ids?: number[];
  status?: string;
  delivery_status?: string;
  channel?: string;
  group_id?: number;
  user_id?: number;
  created_from?: string;
  created_to?: string;
  date_from?: string;
  date_to?: string;
}

export interface StartExportInput {
  entity: TransferEntity;
  format: TransferFormat;
  filters?: ExportFilters;
}

export interface ImportOptions {
  duplicate_mode?: 'ignore' | 'update';
  default_pipeline_id?: number;
  default_stage_id?: number;
  default_owner_id?: number;
  default_assigned_to?: number;
  default_type?: 'meeting' | 'call' | 'follow_up';
}

export interface StartImportInput {
  file: File;
  entity: Exclude<TransferEntity, 'dispatch_logs'>;
  /** Coluna da planilha (índice como string) → campo canônico do backend. */
  mapping: Record<string, string>;
  options?: ImportOptions;
}
