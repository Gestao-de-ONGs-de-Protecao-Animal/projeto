import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { EmptyState } from "@/components/common/Feedback";
import { useAuth } from "@/hooks/UseAuth";
import { usePermissions } from "@/hooks/UsePermissions";
import type { PermissionFlag } from "@/utils/permissions";

/** RF09: painel restrito a voluntários autorizados, mediante login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

export function RequirePermission({ permission, children }: { permission: PermissionFlag; children: ReactNode }) {
  const { can } = usePermissions();
  if (!can(permission)) {
    return (
      <EmptyState
        title="Acesso restrito"
        description="Esta área é exclusiva da coordenação da ONG. Fale com a coordenação se precisar de acesso."
      />
    );
  }
  return <>{children}</>;
}
