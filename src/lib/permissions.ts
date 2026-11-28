import type { UserRole } from '@/src/lib/types';

/**
 * Espelho de `permission:reports`/`team`/`settings` do backend
 * (`Core\Domain\Company\Permission::rolesFor()`):
 * `billing → owner`; `team/settings/reports → owner|admin`; `crm → todos`.
 *
 * Existe só para a tela **não oferecer** o que o servidor vai recusar: um botão
 * "Dashboard" que devolve 403 é pior que botão nenhum. A autorização de verdade
 * continua sendo a do backend — esconder no front não protege nada, e por isso
 * nenhuma rota depende só disto.
 *
 * `undefined` (sessão legada sem `role`) retorna `false`: errar para o lado de
 * esconder é melhor que oferecer um link que devolve 403.
 */
export const PRIVILEGED_ROLES: readonly UserRole[] = ['owner', 'admin'];

/** Papel que pode alterar plano/assinatura — o backend mantém billing owner-only. */
export const BILLING_ROLES: readonly UserRole[] = ['owner'];

export function hasRole(role: UserRole | undefined, allowed: readonly UserRole[]): boolean {
  return role !== undefined && allowed.includes(role);
}

export function canManageTeam(role: UserRole | undefined): boolean {
  return hasRole(role, PRIVILEGED_ROLES);
}

export function canManageCompany(role: UserRole | undefined): boolean {
  return hasRole(role, PRIVILEGED_ROLES);
}

export function canViewReports(role: UserRole | undefined): boolean {
  return hasRole(role, PRIVILEGED_ROLES);
}

export function canManageBilling(role: UserRole | undefined): boolean {
  return hasRole(role, BILLING_ROLES);
}
