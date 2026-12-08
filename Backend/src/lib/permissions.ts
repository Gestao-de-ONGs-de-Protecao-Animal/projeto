import type { Role } from "@prisma/client";

/**
 * Permissões em bitmap. O frontend recebe o número em `user.permissions`
 * e decodifica com os mesmos valores (src/utils/permissions.ts).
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

const VOLUNTEER =
  Permission.ANIMALS_VIEW | Permission.ANIMALS_EDIT | Permission.STATUS_CHANGE | Permission.STATS_VIEW;

const ADMIN = Object.values(Permission).reduce((all, flag) => all | flag, 0);

export const ROLE_PERMISSIONS: Record<Role, number> = { ADMIN, VOLUNTEER };

export const hasPermission = (mask: number, flag: PermissionFlag) => (mask & flag) === flag;
