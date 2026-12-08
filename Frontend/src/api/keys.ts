import type { ListParams } from "./types";
import { cleanParams } from "./utils/handleConfig";

/**
 * Chaves de cache por recurso. `lists()` é o prefixo de todas as páginas
 * (usado nas escritas otimistas); `list(params)` é uma página concreta.
 */
export function createKeys(resource: string) {
  return {
    all: [resource] as const,
    lists: () => [resource, "list"] as const,
    list: (params: ListParams = {}) => [resource, "list", cleanParams(params) ?? {}] as const,
    details: () => [resource, "detail"] as const,
    detail: (id: string) => [resource, "detail", id] as const,
  };
}

export type ResourceKeys = ReturnType<typeof createKeys>;

export const keys = {
  me: ["me"] as const,
  animals: createKeys("animals"),
  animalHistory: (id: string) => ["animals", "history", id] as const,
  animalVaccines: (id: string) => ["animals", "vaccines", id] as const,
  users: createKeys("users"),
  settings: ["settings"] as const,
  stats: ["stats"] as const,
  public: {
    all: ["public"] as const,
    settings: ["public", "settings"] as const,
    animals: (params: ListParams) => ["public", "animals", cleanParams(params) ?? {}] as const,
    animal: (id: string) => ["public", "animal", id] as const,
    sponsorships: (params: ListParams) =>
      ["public", "sponsorships", cleanParams(params) ?? {}] as const,
  },
};
