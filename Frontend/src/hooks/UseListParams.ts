import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import type { ListMeta, SortOrder } from "@/api/types";

interface Defaults {
  pageSize?: number;
  sortBy: string;
  sortOrder?: SortOrder;
}

/**
 * Página, ordenação e filtros guardados na URL (o link da listagem pode ser
 * compartilhado e o "voltar" do navegador funciona).
 */
export function useListParams<F extends string>(filterNames: readonly F[], defaults: Defaults) {
  const [search, setSearch] = useSearchParams();

  const params = useMemo(() => {
    const filters = Object.fromEntries(
      filterNames.map((name) => [name, search.get(name) ?? undefined]),
    ) as Record<F, string | undefined>;
    return {
      page: Math.max(1, Number(search.get("page")) || 1),
      pageSize: defaults.pageSize ?? 20,
      sortBy: search.get("sortBy") ?? defaults.sortBy,
      sortOrder: (search.get("sortOrder") as SortOrder | null) ?? defaults.sortOrder ?? "asc",
      ...filters,
    };
  }, [search, filterNames, defaults.pageSize, defaults.sortBy, defaults.sortOrder]);

  const update = useCallback(
    (changes: Record<string, string | number | undefined>, resetPage = true) => {
      setSearch(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === "") next.delete(key);
            else next.set(key, String(value));
          }
          if (resetPage && !("page" in changes)) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearch],
  );

  const setPage = useCallback((page: number) => update({ page: page > 1 ? page : undefined }, false), [update]);
  const setSort = useCallback(
    (sortBy: string, sortOrder: SortOrder) => update({ sortBy, sortOrder }),
    [update],
  );
  const setFilter = useCallback((name: F, value: string | undefined) => update({ [name]: value }), [update]);

  return { params, setPage, setSort, setFilter };
}

/** Volta para a última página válida quando a atual deixa de existir. */
export function useClampPage(meta: ListMeta | undefined, page: number, setPage: (page: number) => void) {
  useEffect(() => {
    if (meta && meta.totalPages > 0 && page > meta.totalPages) setPage(meta.totalPages);
  }, [meta, page, setPage]);
}
