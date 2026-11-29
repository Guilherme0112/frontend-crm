export type WebhookEventType =
  | 'lead.created'
  | 'lead.updated'
  | 'lead.stage_changed'
  | 'lead.deleted'
  | 'appointment.created'
  | 'appointment.updated'
  | 'appointment.rescheduled'
  | 'appointment.confirmed'
  | 'appointment.canceled'
  | 'appointment.completed'
  | 'appointment.no_show'
  | '*';

export type WebhookDeliveryStatus = 'pending' | 'retrying' | 'success' | 'failed';

export interface WebhookEndpoint {
  id: number;
  name: string;
  url: string;
  events: WebhookEventType[];
  headers: Record<string, string>;
  secret: string;
  is_active: boolean;
  consecutive_failures: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface WebhookDelivery {
  id: number;
  public_id: string;
  webhook_endpoint_id: number;
  event_type: string;
  payload: Record<string, unknown>;
  request_headers: Record<string, string>;
  status: WebhookDeliveryStatus;
  attempt_count: number;
  http_status_code: number | null;
  response_body: string | null;
  duration_ms: number | null;
  next_retry_at: string | null;
  created_at: string | null;
  completed_at: string | null;
}

export interface WebhookDeliveryPage {
  data: WebhookDelivery[];
  meta: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
  };
}

export interface CreateWebhookInput {
  name: string;
  url: string;
  events: WebhookEventType[];
  headers?: Record<string, string>;
  is_active?: boolean;
}

export interface UpdateWebhookInput {
  name?: string;
  url?: string;
  events?: WebhookEventType[];
  headers?: Record<string, string>;
  is_active?: boolean;
}
