export const webhookQueryKeys = {
  all: ['webhooks'] as const,
  deliveries: (endpointId: number, filters: object) =>
    ['webhooks', endpointId, 'deliveries', filters] as const,
};
