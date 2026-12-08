import { z } from "zod";

export type SortOrder = "asc" | "desc";

export interface ListQuery<S extends string> {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  sortBy: S;
  sortOrder: SortOrder;
}

interface ListOptions<S extends string> {
  sortable: readonly [S, ...S[]];
  defaultSort: S;
  defaultOrder?: SortOrder;
  defaultPageSize?: number;
  maxPageSize?: number;
}

/**
 * Lê `page`, `pageSize`, `sortBy` e `sortOrder` da query string.
 * Valores inválidos caem no padrão em vez de gerar erro.
 */
export function parseListQuery<S extends string>(
  query: Record<string, unknown>,
  options: ListOptions<S>,
): ListQuery<S> {
  const maxPageSize = options.maxPageSize ?? 100;
  const schema = z.object({
    page: z.coerce.number().int().min(1).catch(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(maxPageSize)
      .catch(options.defaultPageSize ?? 20),
    sortBy: z.enum(options.sortable).catch(options.defaultSort),
    sortOrder: z.enum(["asc", "desc"]).catch(options.defaultOrder ?? "asc"),
  });
  const parsed = schema.parse({
    page: query.page ?? 1,
    pageSize: query.pageSize ?? options.defaultPageSize ?? 20,
    sortBy: query.sortBy ?? options.defaultSort,
    sortOrder: query.sortOrder ?? options.defaultOrder ?? "asc",
  });
  return {
    ...parsed,
    sortBy: parsed.sortBy as S,
    skip: (parsed.page - 1) * parsed.pageSize,
    take: parsed.pageSize,
  };
}

/** Envelope padrão das listagens: `{ data, meta }`. */
export function envelope<T, S extends string>(data: T[], total: number, query: ListQuery<S>) {
  return {
    data,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    },
  };
}
