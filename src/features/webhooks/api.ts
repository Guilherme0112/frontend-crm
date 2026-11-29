import { apiClient } from '@/src/lib/api';
import type { ApiResponse } from '@/src/lib/types';
import type {
  CreateWebhookInput,
  UpdateWebhookInput,
  WebhookDelivery,
  WebhookDeliveryPage,
  WebhookEndpoint,
} from './types';

// Reusa o client global: token Bearer, timezone e refresh de sessão já estão
// configurados lá. As funções ficam aqui para não inflar `src/lib/api.ts`.

export async function listWebhooks(): Promise<WebhookEndpoint[]> {
  const res = await apiClient.get<ApiResponse<WebhookEndpoint[]>>('/webhooks');
  return res.data.data;
}

export async function createWebhook(payload: CreateWebhookInput): Promise<WebhookEndpoint> {
  const res = await apiClient.post<ApiResponse<WebhookEndpoint>>('/webhooks', payload);
  return res.data.data;
}

export async function updateWebhook(id: number, payload: UpdateWebhookInput): Promise<WebhookEndpoint> {
  const res = await apiClient.patch<ApiResponse<WebhookEndpoint>>(`/webhooks/${id}`, payload);
  return res.data.data;
}

export async function deleteWebhook(id: number): Promise<void> {
  await apiClient.delete(`/webhooks/${id}`);
}

export async function rotateWebhookSecret(id: number): Promise<WebhookEndpoint> {
  const res = await apiClient.post<ApiResponse<WebhookEndpoint>>(`/webhooks/${id}/rotate-secret`);
  return res.data.data;
}

export async function testWebhook(id: number): Promise<WebhookDelivery> {
  const res = await apiClient.post<ApiResponse<WebhookDelivery>>(`/webhooks/${id}/test`);
  return res.data.data;
}

/** PaginatedResource devolve { data, meta } direto — sem o envelope `data.data`. */
export async function listWebhookDeliveries(
  id: number,
  filters: { status?: string; event_type?: string; page?: number; per_page?: number } = {},
): Promise<WebhookDeliveryPage> {
  const res = await apiClient.get<WebhookDeliveryPage>(`/webhooks/${id}/deliveries`, {
    params: filters,
  });
  return res.data;
}

export async function retryWebhookDelivery(deliveryId: number): Promise<WebhookDelivery> {
  const res = await apiClient.post<ApiResponse<WebhookDelivery>>(
    `/webhooks/deliveries/${deliveryId}/retry`,
  );
  return res.data.data;
}
