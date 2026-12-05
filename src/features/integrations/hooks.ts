import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
import { apiTokenQueryKeys } from './queryKeys';
import type { CreateApiTokenInput } from './types';

export function useApiTokensQuery() {
  return useQuery({
    queryKey: apiTokenQueryKeys.all,
    queryFn: () => api.listApiTokens(),
  });
}

function useInvalidateApiTokens() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: apiTokenQueryKeys.all });
  };
}

export function useCreateApiTokenMutation() {
  const invalidate = useInvalidateApiTokens();
  return useMutation({
    mutationFn: (payload: CreateApiTokenInput) => api.createApiToken(payload),
    onSuccess: invalidate,
  });
}

export function useRevokeApiTokenMutation() {
  const invalidate = useInvalidateApiTokens();
  return useMutation({
    mutationFn: (id: number) => api.revokeApiToken(id),
    onSuccess: invalidate,
  });
}
