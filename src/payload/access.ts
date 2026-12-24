import type { Access, FieldAccess } from "payload";

/** Ролі в адмінці: адміністратор — усе, менеджер — контент, товари, замовлення й заявки (без користувачів і налаштувань) */
export type Role = "admin" | "manager";
export const ROLES: Role[] = ["admin", "manager"];

type WithRoles = { roles?: Role[] | null } | null | undefined;

export function hasRole(user: WithRoles, role: Role): boolean {
  return Boolean(user?.roles?.includes(role));
}

export const isAdmin: Access = ({ req }) => hasRole(req.user as WithRoles, "admin");

export const isAdminOrManager: Access = ({ req }) =>
  hasRole(req.user as WithRoles, "admin") || hasRole(req.user as WithRoles, "manager");

export const isAdminFieldLevel: FieldAccess = ({ req }) => hasRole(req.user as WithRoles, "admin");

/** Перший користувач у порожній базі завжди адміністратор, інакше — запитані ролі або «менеджер» */
export function firstUserRoles(existingUsers: number, roles: Role[] | undefined): Role[] {
  if (existingUsers === 0) return ["admin"];
  return roles && roles.length > 0 ? roles : ["manager"];
}
