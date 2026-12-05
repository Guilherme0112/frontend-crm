export type ApiTokenScope =
  | 'leads:read'
  | 'leads:write'
  | 'groups:read'
  | 'groups:write'
  | 'schedules:read'
  | 'schedules:write';

export interface ApiToken {
  id: number;
  name: string;
  token_prefix: string;
  scopes: ApiTokenScope[];
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  created_by: number;
  created_at: string | null;
  plain_text_token?: string;
}

export interface CreateApiTokenInput {
  name: string;
  expires_at?: string | null;
  scopes: ApiTokenScope[];
}
