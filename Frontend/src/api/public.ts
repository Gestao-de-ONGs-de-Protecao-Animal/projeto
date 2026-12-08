import { api } from "./client";
import { API_URL } from "./config";
import type { EventPage, EventType, ListParams, Paginated, PublicAnimal, Settings } from "./types";
import { handleConfig } from "./utils/handleConfig";

const COLLECTION = "/public";

export const publicApi = {
  settings: () => api.get<Settings>(`${COLLECTION}/settings`).then((response) => response.data),

  /** RF07: só animais disponíveis; filtros `size` e `species`. */
  animals: (params?: ListParams) =>
    api
      .get<Paginated<PublicAnimal>>(`${COLLECTION}/animals`, handleConfig(params))
      .then((response) => response.data),

  animal: (id: string) =>
    api
      .get<PublicAnimal>(`${COLLECTION}/animals/${encodeURIComponent(id)}`)
      .then((response) => response.data),

  /** RF09: animais que precisam de padrinho/madrinha. */
  sponsorships: (params?: ListParams) =>
    api
      .get<Paginated<PublicAnimal>>(`${COLLECTION}/sponsorships`, handleConfig(params))
      .then((response) => response.data),

  /** Contagem agregada de acessos/contatos. Falhas são ignoradas. */
  track: (event: { type: EventType; page: EventPage; animalId?: string | null }) =>
    api.post(`${COLLECTION}/events`, event).then(
      () => undefined,
      () => undefined,
    ),

  /**
   * RF10: link de compartilhamento. Aponta para o backend, que devolve as
   * meta tags Open Graph (foto e nome) e redireciona para a página do animal.
   */
  shareUrl: (id: string) => `${API_URL}/share/animais/${encodeURIComponent(id)}`,
};
