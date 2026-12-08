import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { isTempId } from "@/api/queries/createCrudQueries";
import { useDeleteUser, useUsers } from "@/api/queries/users";
import type { User } from "@/api/types";
import { Button, buttonVariants } from "@/components/common/Button";
import { DataTable, type Column } from "@/components/common/DataTable";
import { Badge } from "@/components/common/Feedback";
import { ConfirmDialog } from "@/components/common/Modal";
import { useAuth } from "@/hooks/UseAuth";
import { useClampPage, useListParams } from "@/hooks/UseListParams";
import { PageHeader } from "@/layouts/AppShell";
import { formatDate, ROLE_LABEL } from "@/utils/format";

const FILTERS = [] as const;
const DEFAULTS = { pageSize: 20, sortBy: "name", sortOrder: "asc" as const };

const columns: Column<User>[] = [
  {
    key: "name",
    header: "Nome",
    sortKey: "name",
    mobile: "title",
    render: (user) => (
      <span>
        <span className="font-bold">{user.name}</span>
        <span className="block text-xs text-foreground/60">{user.email}</span>
      </span>
    ),
  },
  {
    key: "role",
    header: "Papel",
    sortKey: "role",
    render: (user) => <Badge className={user.role === "ADMIN" ? "bg-secondary" : "bg-sky"}>{ROLE_LABEL[user.role]}</Badge>,
  },
  {
    key: "active",
    header: "Situação",
    render: (user) => (user.active ? <Badge className="bg-mint">Ativa</Badge> : <Badge>Inativa</Badge>),
  },
  { key: "createdAt", header: "Desde", sortKey: "createdAt", render: (user) => formatDate(user.createdAt) },
];

export default function Users() {
  const { user: me } = useAuth();
  const { params, setPage, setSort } = useListParams(FILTERS, DEFAULTS);
  const query = useUsers(params);
  const remove = useDeleteUser();
  const [toRemove, setToRemove] = useState<User | null>(null);
  useClampPage(query.data?.meta, params.page, setPage);

  return (
    <>
      <title>Usuários | Painel</title>
      <PageHeader
        title="Usuários"
        description="Voluntários e coordenação com acesso ao painel."
        actions={
          <Link to="/painel/usuarios/novo" className={buttonVariants({ size: "lg" })}>
            <Plus aria-hidden /> Novo usuário
          </Link>
        }
      />
      <DataTable
        caption="Usuários"
        columns={columns}
        rows={query.data?.data ?? []}
        getRowId={(user) => user.id}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        meta={query.data?.meta}
        sortBy={params.sortBy}
        sortOrder={params.sortOrder}
        onSortChange={setSort}
        onPageChange={setPage}
        isRowPending={(user) => isTempId(user.id)}
        rowActions={(user) =>
          isTempId(user.id) ? null : (
            <>
              <Link to={`/painel/usuarios/${user.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Pencil aria-hidden /> Editar
              </Link>
              {user.id !== me?.id && (
                <Button variant="ghost" size="iconSm" aria-label={`Remover ${user.name}`} className="text-destructive" onClick={() => setToRemove(user)}>
                  <Trash2 />
                </Button>
              )}
            </>
          )
        }
      />
      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={() => toRemove && remove.mutate(toRemove.id)}
        title={`Remover ${toRemove?.name ?? ""}?`}
        description="A pessoa perde o acesso ao painel. O histórico de status continua registrado. Para afastar temporariamente, prefira desativar a conta."
        confirmLabel="Remover"
        danger
      />
    </>
  );
}
