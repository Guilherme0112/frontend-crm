import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
import { webhookQueryKeys } from './queryKeys';
import type { CreateWebhookInput, UpdateWebhookInput } from './types';

export function useWebhooksQuery() {
  return useQuery({
    queryKey: webhookQueryKeys.all,
    queryFn: () => api.listWebhooks(),
  });
}

export interface WebhookDeliveryFilters {
  status?: string;
  event_type?: string;
  page?: number;
  per_page?: number;
}

export function useWebhookDeliveriesQuery(
  endpointId: number | null,
  filters: WebhookDeliveryFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: webhookQueryKeys.deliveries(endpointId ?? 0, filters),
    queryFn: () => api.listWebhookDeliveries(endpointId as number, filters),
    enabled: enabled && endpointId !== null,
  });
}

function useInvalidateWebhooks() {
  const queryClient = useQueryClient();
  return () => {
    // As chaves de delivery são filhas de ['webhooks'], então o prefixo cobre as duas.
    void queryClient.invalidateQueries({ queryKey: webhookQueryKeys.all });
  };
}

export function useCreateWebhookMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: (payload: CreateWebhookInput) => api.createWebhook(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateWebhookMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateWebhookInput }) =>
      api.updateWebhook(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteWebhookMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: (id: number) => api.deleteWebhook(id),
    onSuccess: invalidate,
  });
}

export function useRotateWebhookSecretMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: (id: number) => api.rotateWebhookSecret(id),
    onSuccess: invalidate,
  });
}

export function useTestWebhookMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: (id: number) => api.testWebhook(id),
    onSuccess: invalidate,
  });
}

export function useRetryWebhookDeliveryMutation() {
  const invalidate = useInvalidateWebhooks();
  return useMutation({
    mutationFn: (deliveryId: number) => api.retryWebhookDelivery(deliveryId),
    onSuccess: invalidate,
  });
}
