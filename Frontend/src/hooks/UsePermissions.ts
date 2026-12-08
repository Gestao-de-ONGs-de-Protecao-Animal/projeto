import { useCallback } from "react";
import { useAppSelector } from "@/store/hooks";
import { hasPermission, type PermissionFlag } from "@/utils/permissions";

export function usePermissions() {
  const mask = useAppSelector((state) => state.auth.user?.permissions);
  const can = useCallback((flag: PermissionFlag) => hasPermission(mask, flag), [mask]);
  return { can };
}
