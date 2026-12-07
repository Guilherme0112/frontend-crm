export const transferQueryKeys = {
  all: ['transfers'] as const,
  detail: (id: number) => ['transfers', id] as const,
};
