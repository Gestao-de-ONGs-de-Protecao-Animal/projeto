/**
 * Permissões em bitmap — mesmos valores de Backend/src/lib/permissions.ts.
 * O backend devolve o número em `user.permissions`.
 */
export const Permission = {
  ANIMALS_VIEW: 1 << 0,
  ANIMALS_EDIT: 1 << 1,
  ANIMALS_DELETE: 1 << 2,
  STATUS_CHANGE: 1 << 3,
  USERS_MANAGE: 1 << 4,
  SETTINGS_MANAGE: 1 << 5,
  STATS_VIEW: 1 << 6,
} as const;

export type PermissionFlag = (typeof Permission)[keyof typeof Permission];

/**
 * Prévia das permissões por papel, só para a linha otimista de usuário.
 * A fonte da verdade é o backend (`user.permissions`).
 */
export const ROLE_PERMISSIONS_PREVIEW = {
  ADMIN: Object.values(Permission).reduce((all, flag) => all | flag, 0),
  VOLUNTEER:
    Permission.ANIMALS_VIEW |
    Permission.ANIMALS_EDIT |
    Permission.STATUS_CHANGE |
    Permission.STATS_VIEW,
} as const;

export const hasPermission = (mask: number | undefined, flag: PermissionFlag) =>
  ((mask ?? 0) & flag) === flag;
