import { apiClient } from '@/src/lib/api';
import type { ApiResponse } from '@/src/lib/types';
import type { ApiToken, CreateApiTokenInput } from './types';

export async function listApiTokens(): Promise<ApiToken[]> {
  const res = await apiClient.get<ApiResponse<ApiToken[]>>('/settings/api-tokens');
  return res.data.data;
}

export async function createApiToken(payload: CreateApiTokenInput): Promise<ApiToken> {
  const res = await apiClient.post<ApiResponse<ApiToken>>('/settings/api-tokens', payload);
  return res.data.data;
}

export async function revokeApiToken(id: number): Promise<void> {
  await apiClient.delete(`/settings/api-tokens/${id}`);
}
