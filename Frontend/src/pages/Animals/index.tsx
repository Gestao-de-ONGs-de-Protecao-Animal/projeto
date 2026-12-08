import { HandHeart, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAnimals, useDeleteAnimal } from "@/api/queries/animals";
import { isTempId } from "@/api/queries/createCrudQueries";
import type { Animal } from "@/api/types";
import { Button, buttonVariants } from "@/components/common/Button";
import { DataTable, type Column } from "@/components/common/DataTable";
import { Badge, EmptyState } from "@/components/common/Feedback";
import { Input } from "@/components/common/Input";
import { ConfirmDialog } from "@/components/common/Modal";
import { Select } from "@/components/common/Select";
import { AnimalPhoto } from "@/components/public/AnimalCard";
import { useClampPage, useListParams } from "@/hooks/UseListParams";
import { usePermissions } from "@/hooks/UsePermissions";
import { PageHeader } from "@/layouts/AppShell";
import { cn } from "@/utils/cn";
import { formatAge, formatDate, options, SIZE_LABEL, SPECIES_LABEL, STATUS_LABEL } from "@/utils/format";
import { Permission } from "@/utils/permissions";
import { StatusBadge } from "./components/StatusBadge";
import { StatusDialog } from "./components/StatusDialog";

const FILTERS = ["q", "status", "size", "species", "sponsorship"] as const;
const DEFAULTS = { pageSize: 20, sortBy: "updatedAt", sortOrder: "desc" as const };

const columns: Column<Animal>[] = [
  {
    key: "name",
    header: "Animal",
    sortKey: "name",
    mobile: "title",
    render: (animal) => (
      <span className="flex items-center gap-3">
        <AnimalPhoto animal={animal} className="hidden size-11 shrink-0 rounded-xl md:block" />
        <span className="min-w-0">
          {isTempId(animal.id) ? (
            <span className="font-bold">{animal.name}</span>
          ) : (
            <Link to={`/painel/animais/${animal.id}`} className="font-bold hover:underline">
              {animal.name}
            </Link>
          )}
          <span className="block text-xs text-foreground/60">
            {SPECIES_LABEL[animal.species]} · {formatAge(animal)}
          </span>
        </span>
      </span>
    ),
  },
  { key: "size", header: "Porte", sortKey: "size", render: (animal) => SIZE_LABEL[animal.size] },
  { key: "status", header: "Status", sortKey: "status", render: (animal) => <StatusBadge status={animal.status} /> },
  {
    key: "sponsorship",
    header: "Apadrinhamento",
    render: (animal) =>
      animal.needsSponsorship ? (
        <Badge className="bg-lavender">
          <HandHeart className="size-3.5" aria-hidden /> Precisa
        </Badge>
      ) : (
        <span className="text-foreground/40 md:inline">—</span>
      ),
  },
  {
    key: "updatedAt",
    header: "Atualizado",
    sortKey: "updatedAt",
    mobile: "hidden",
    render: (animal) => <span className="text-foreground/70">{formatDate(animal.updatedAt)}</span>,
  },
];

export default function Animals() {
  const { can } = usePermissions();
  const { params, setPage, setSort, setFilter } = useListParams(FILTERS, DEFAULTS);
  const query = useAnimals(params);
  const remove = useDeleteAnimal();
  const [statusFor, setStatusFor] = useState<Animal | null>(null);
  const [toRemove, setToRemove] = useState<Animal | null>(null);
  const [search, setSearch] = useState(params.q ?? "");
  useClampPage(query.data?.meta, params.page, setPage);

  // busca por nome com pequena espera para não disparar a cada tecla
  useEffect(() => {
    const timer = setTimeout(() => {
      if ((params.q ?? "") !== search.trim()) setFilter("q", search.trim() || undefined);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, params.q, setFilter]);

  const rows = query.data?.data ?? [];
  const hasFilters = FILTERS.some((name) => params[name]);

  return (
    <>
      <title>Animais | Painel</title>
      <PageHeader
        title="Animais"
        description="Fichas do catálogo. Mude o status assim que um animal for adotado."
        actions={
          can(Permission.ANIMALS_EDIT) && (
            <Link to="/painel/animais/novo" className={cn(buttonVariants({ size: "lg" }), "hidden sm:inline-flex")}>
              <Plus aria-hidden /> Cadastrar animal
            </Link>
          )
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <label className="relative">
          <span className="sr-only">Buscar por nome</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-foreground/45" aria-hidden />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome" className="bg-card pl-11" type="search" />
        </label>
        <Select aria-label="Status" value={params.status ?? ""} onChange={(event) => setFilter("status", event.target.value || undefined)} options={options(STATUS_LABEL)} placeholder="Todos os status" className="[&_select]:bg-card" />
        <Select aria-label="Porte" value={params.size ?? ""} onChange={(event) => setFilter("size", event.target.value || undefined)} options={options(SIZE_LABEL)} placeholder="Todos os portes" className="[&_select]:bg-card" />
        <Select
          aria-label="Apadrinhamento"
          value={params.sponsorship ?? ""}
          onChange={(event) => setFilter("sponsorship", event.target.value || undefined)}
          options={[
            { value: "true", label: "Precisa de padrinho" },
            { value: "false", label: "Não precisa" },
          ]}
          placeholder="Apadrinhamento"
          className="[&_select]:bg-card"
        />
      </div>

      <DataTable
        caption="Animais cadastrados"
        columns={columns}
        rows={rows}
        getRowId={(animal) => animal.id}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        meta={query.data?.meta}
        sortBy={params.sortBy}
        sortOrder={params.sortOrder}
        onSortChange={setSort}
        onPageChange={setPage}
        isRowPending={(animal) => isTempId(animal.id)}
        leading={(animal) => <AnimalPhoto animal={animal} className="size-16 shrink-0 rounded-xl" />}
        rowActions={(animal) =>
          isTempId(animal.id) ? (
            <span className="text-xs font-bold text-foreground/60">Salvando…</span>
          ) : (
            <>
              {can(Permission.STATUS_CHANGE) && (
                <Button variant="outline" size="sm" onClick={() => setStatusFor(animal)}>
                  <RefreshCw aria-hidden /> Status
                </Button>
              )}
              <Link to={`/painel/animais/${animal.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Pencil aria-hidden /> Editar
              </Link>
              {can(Permission.ANIMALS_DELETE) && (
                <Button variant="ghost" size="iconSm" aria-label={`Remover ${animal.name}`} className="text-destructive" onClick={() => setToRemove(animal)}>
                  <Trash2 />
                </Button>
              )}
            </>
          )
        }
        empty={
          <EmptyState
            title={hasFilters ? "Nenhum animal com esses filtros" : "Nenhum animal cadastrado"}
            description={hasFilters ? "Tente limpar a busca ou os filtros." : "Comece cadastrando o primeiro animal da ONG."}
            action={
              !hasFilters &&
              can(Permission.ANIMALS_EDIT) && (
                <Link to="/painel/animais/novo" className={buttonVariants()}>
                  <Plus aria-hidden /> Cadastrar animal
                </Link>
              )
            }
          />
        }
      />

      {can(Permission.ANIMALS_EDIT) && (
        <Link
          to="/painel/animais/novo"
          aria-label="Cadastrar animal"
          className={cn(buttonVariants({ size: "icon" }), "fixed bottom-6 right-5 z-20 size-14 rounded-2xl sm:hidden")}
        >
          <Plus className="size-6!" aria-hidden />
        </Link>
      )}

      {statusFor && <StatusDialog animal={statusFor} open onClose={() => setStatusFor(null)} />}
      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={() => toRemove && remove.mutate(toRemove.id)}
        title={`Remover ${toRemove?.name ?? ""}?`}
        description="A ficha, as fotos, as vacinas e o histórico serão apagados. Para animais adotados ou falecidos, prefira mudar o status."
        confirmLabel="Remover"
        danger
      />
    </>
  );
}
