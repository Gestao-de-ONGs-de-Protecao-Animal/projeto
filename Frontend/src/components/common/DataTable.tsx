import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { ListMeta, SortOrder } from "@/api/types";
import { cn } from "@/utils/cn";
import { formatNumber } from "@/utils/format";
import { Button } from "./Button";
import { EmptyState, ErrorState, Skeleton } from "./Feedback";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Campo enviado em `sortBy` ao clicar no cabeçalho. */
  sortKey?: string;
  className?: string;
  /** Papel do campo no cartão exibido no celular. */
  mobile?: "title" | "detail" | "hidden";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Primeira carga sem nada em cache (isLoading do react-query). */
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  meta?: ListMeta;
  sortBy?: string;
  sortOrder?: SortOrder;
  onSortChange?: (sortBy: string, sortOrder: SortOrder) => void;
  onPageChange?: (page: number) => void;
  rowActions?: (row: T) => ReactNode;
  /** Imagem/ícone à esquerda no cartão do celular. */
  leading?: (row: T) => ReactNode;
  isRowPending?: (row: T) => boolean;
  empty?: ReactNode;
  caption: string;
}

/**
 * Tabela no desktop, cartões no celular. Erro só aparece quando não há linha
 * para mostrar; revalidação em segundo plano não pisca a tela.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  isLoading,
  error,
  onRetry,
  meta,
  sortBy,
  sortOrder,
  onSortChange,
  onPageChange,
  rowActions,
  leading,
  isRowPending,
  empty,
  caption,
}: DataTableProps<T>) {
  if (isLoading) return <TableSkeleton />;
  if (error && rows.length === 0) return <ErrorState message={error.message} onRetry={onRetry} />;
  if (rows.length === 0) return <>{empty ?? <EmptyState title="Nada por aqui ainda" />}</>;

  const title = columns.find((column) => column.mobile === "title") ?? columns[0];
  const details = columns.filter((column) => column !== title && column.mobile !== "hidden");

  function toggleSort(column: Column<T>) {
    if (!column.sortKey || !onSortChange) return;
    const nextOrder: SortOrder = sortBy === column.sortKey && sortOrder === "asc" ? "desc" : "asc";
    onSortChange(column.sortKey, nextOrder);
  }

  return (
    <div>
      {/* desktop */}
      <div className="hidden overflow-hidden rounded-2xl bg-card shadow-card md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b-2 border-border/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {columns.map((column) => {
                const active = sortBy === column.sortKey;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sortOrder === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("px-4 py-3 font-bold", column.className)}
                  >
                    {column.sortKey && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column)}
                        className="inline-flex items-center gap-1 uppercase hover:text-foreground"
                      >
                        {column.header}
                        {active ? (
                          sortOrder === "asc" ? (
                            <ArrowUp className="size-3.5" aria-hidden />
                          ) : (
                            <ArrowDown className="size-3.5" aria-hidden />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" aria-hidden />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
              {rowActions && (
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Ações</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowId(row)}
                className={cn(
                  "border-b border-border/40 last:border-0",
                  isRowPending?.(row) && "opacity-60",
                )}
              >
                {columns.map((column) => (
                  <td key={column.key} className={cn("px-4 py-3 align-middle", column.className)}>
                    {column.render(row)}
                  </td>
                ))}
                {rowActions && (
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">{rowActions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* celular */}
      <ul className="grid gap-3 md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li
            key={getRowId(row)}
            className={cn("rounded-2xl bg-card p-3 shadow-card", isRowPending?.(row) && "opacity-60")}
          >
            <div className="flex gap-3">
              {leading?.(row)}
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{title.render(row)}</div>
                <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {details.map((column) => (
                    <div key={column.key} className="flex items-center gap-1">
                      <dt className="sr-only">{column.header}</dt>
                      <dd>{column.render(row)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            {rowActions && <div className="mt-3 flex flex-wrap justify-end gap-2">{rowActions(row)}</div>}
          </li>
        ))}
      </ul>

      {meta && onPageChange && <Pagination meta={meta} onPageChange={onPageChange} />}
    </div>
  );
}

export function Pagination({ meta, onPageChange }: { meta: ListMeta; onPageChange: (page: number) => void }) {
  if (meta.total === 0) return null;
  const from = (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);
  return (
    <nav
      aria-label="Paginação"
      className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground"
    >
      <p>
        {formatNumber(from)}–{formatNumber(to)} de {formatNumber(meta.total)}
      </p>
      {meta.totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="iconSm"
            aria-label="Página anterior"
            disabled={meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-20 text-center font-bold text-foreground">
            {meta.page} / {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="iconSm"
            aria-label="Próxima página"
            disabled={meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </nav>
  );
}

function TableSkeleton() {
  return (
    <div className="grid gap-3" aria-busy aria-label="Carregando">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-16" />
      ))}
    </div>
  );
}
