import type { User } from "@prisma/client";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    permissions: ROLE_PERMISSIONS[user.role],
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
