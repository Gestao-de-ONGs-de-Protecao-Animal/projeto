import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { nanoid } from "@reduxjs/toolkit";
import type { ResourceKeys } from "../keys";
import type { ListParams, Paginated } from "../types";

interface Entity {
  id: string;
}

export interface CrudApi<T extends Entity, C, U> {
  list: (params?: ListParams) => Promise<Paginated<T>>;
  get: (id: string) => Promise<T>;
  create: (input: C) => Promise<T>;
  update: (id: string, input: U) => Promise<T>;
  remove: (id: string) => Promise<void>;
}

export interface CrudOptions<T extends Entity, C, U> {
  keys: ResourceKeys;
  api: CrudApi<T, C, U>;
  /** Linha otimista exibida enquanto o servidor cria o registro. */
  toOptimistic: (input: C, tempId: string) => T;
  /** Aplica a edição sobre o registro em cache (padrão: merge raso). */
  applyUpdate?: (current: T, input: U) => T;
  /** A linha nova entra nesta página em cache? (padrão: só na página 1). */
  belongsTo?: (item: T, params: ListParams) => boolean;
  messages: { created: string; updated: string; deleted: string };
}

export type Snapshot = [QueryKey, unknown][];

export const TEMP_PREFIX = "temp-";
export const isTempId = (id: string) => id.startsWith(TEMP_PREFIX);

// ------------------------------------------------------------------ helpers otimistas

/** Cancela buscas em andamento e guarda tudo do recurso para o rollback. */
export async function takeSnapshot(client: QueryClient, prefix: QueryKey): Promise<Snapshot> {
  await client.cancelQueries({ queryKey: prefix });
  return client.getQueriesData({ queryKey: prefix });
}

export function restoreSnapshot(client: QueryClient, snapshot: Snapshot | undefined) {
  snapshot?.forEach(([key, data]) => client.setQueryData(key, data));
}

/** Percorre todas as páginas em cache (prefixo `keys.lists()`). */
export function updateLists<T>(
  client: QueryClient,
  keys: ResourceKeys,
  update: (page: Paginated<T>, params: ListParams) => Paginated<T>,
) {
  for (const [key, page] of client.getQueriesData<Paginated<T>>({ queryKey: keys.lists() })) {
    if (page) client.setQueryData(key, update(page, (key[2] ?? {}) as ListParams));
  }
}

/** Aplica `patch` no registro: no detalhe e em todas as páginas em que aparece. */
export function patchEverywhere<T extends Entity>(
  client: QueryClient,
  keys: ResourceKeys,
  id: string,
  patch: (current: T) => T,
) {
  client.setQueryData<T>(keys.detail(id), (current) => (current ? patch(current) : current));
  updateLists<T>(client, keys, (page) => ({
    ...page,
    data: page.data.map((row) => (row.id === id ? patch(row) : row)),
  }));
}

function withTotal<T>(page: Paginated<T>, total: number): Paginated<T> {
  return {
    ...page,
    meta: { ...page.meta, total, totalPages: Math.ceil(total / page.meta.pageSize) },
  };
}

function findInLists<T extends Entity>(client: QueryClient, keys: ResourceKeys, id: string) {
  for (const [, page] of client.getQueriesData<Paginated<T>>({ queryKey: keys.lists() })) {
    const found = page?.data.find((row) => row.id === id);
    if (found) return found;
  }
  return undefined;
}

// ------------------------------------------------------------------ fábrica

/**
 * Entrega `useList/useDetail/useCreate/useUpdate/useDelete` com escrita
 * otimista: atualiza o cache no `onMutate`, reverte no `onError` e revalida
 * no `onSettled`. Toasts saem do `meta` pelo mutationCache global.
 */
export function createCrudQueries<T extends Entity, C, U = C>(options: CrudOptions<T, C, U>) {
  const { keys, api, messages } = options;
  const applyUpdate = options.applyUpdate ?? ((current: T, input: U) => ({ ...current, ...input }));
  const belongsTo = options.belongsTo ?? ((_item: T, params: ListParams) => (params.page ?? 1) === 1);

  function useList(params: ListParams = {}, config: { enabled?: boolean } = {}) {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => api.list(params),
      placeholderData: keepPreviousData,
      enabled: config.enabled,
    });
  }

  function useDetail(id: string | undefined) {
    const client = useQueryClient();
    return useQuery({
      queryKey: keys.detail(id ?? ""),
      queryFn: () => api.get(id!),
      enabled: Boolean(id) && !isTempId(id ?? ""),
      // abre a ficha na hora com o que já veio na listagem. (O cast contorna o
      // NonFunctionGuard<T> do react-query, que não resolve para T genérico.)
      placeholderData: (() => (id ? findInLists<T>(client, keys, id) : undefined)) as unknown as undefined,
    });
  }

  function useCreate() {
    const client = useQueryClient();
    return useMutation({
      mutationFn: (input: C) => api.create(input),
      meta: { successMessage: messages.created },
      onMutate: async (input) => {
        const snapshot = await takeSnapshot(client, keys.all);
        const optimistic = options.toOptimistic(input, `${TEMP_PREFIX}${nanoid()}`);
        updateLists<T>(client, keys, (page, params) => {
          const total = page.meta.total + 1;
          return belongsTo(optimistic, params)
            ? withTotal({ ...page, data: [optimistic, ...page.data] }, total)
            : withTotal(page, total);
        });
        return { snapshot };
      },
      onError: (_error, _input, context) => restoreSnapshot(client, context?.snapshot),
      onSettled: () => client.invalidateQueries({ queryKey: keys.all }),
    });
  }

  function useUpdate() {
    const client = useQueryClient();
    return useMutation({
      mutationFn: ({ id, input }: { id: string; input: U }) => api.update(id, input),
      meta: { successMessage: messages.updated },
      onMutate: async ({ id, input }) => {
        const snapshot = await takeSnapshot(client, keys.all);
        patchEverywhere<T>(client, keys, id, (current) => applyUpdate(current, input));
        return { snapshot };
      },
      onError: (_error, _input, context) => restoreSnapshot(client, context?.snapshot),
      onSuccess: (saved) => client.setQueryData(keys.detail(saved.id), saved),
      onSettled: () => client.invalidateQueries({ queryKey: keys.all }),
    });
  }

  function useDelete() {
    const client = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => api.remove(id),
      meta: { successMessage: messages.deleted },
      onMutate: async (id) => {
        const snapshot = await takeSnapshot(client, keys.all);
        updateLists<T>(client, keys, (page) => {
          const data = page.data.filter((row) => row.id !== id);
          return data.length === page.data.length
            ? page
            : withTotal({ ...page, data }, Math.max(0, page.meta.total - 1));
        });
        return { snapshot };
      },
      onError: (_error, _id, context) => restoreSnapshot(client, context?.snapshot),
      onSuccess: (_data, id) => client.removeQueries({ queryKey: keys.detail(id) }),
      onSettled: () => client.invalidateQueries({ queryKey: keys.lists() }),
    });
  }

  return { useList, useDetail, useCreate, useUpdate, useDelete };
}
