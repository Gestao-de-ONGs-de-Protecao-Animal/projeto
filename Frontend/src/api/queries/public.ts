import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { keys } from "../keys";
import { publicApi } from "../public";
import type { EventPage, EventType, ListParams, Settings } from "../types";

export const DEFAULT_SETTINGS: Settings = {
  orgName: "Cão Cidadão Chapecó",
  whatsappNumber: "",
  instagramUrl: "",
  city: "Chapecó - SC",
  about: "",
};

export function usePublicSettings() {
  const query = useQuery({
    queryKey: keys.public.settings,
    queryFn: publicApi.settings,
    staleTime: 5 * 60_000,
  });
  return { ...query, settings: query.data ?? DEFAULT_SETTINGS };
}

export function usePublicAnimals(params: ListParams) {
  return useQuery({
    queryKey: keys.public.animals(params),
    queryFn: () => publicApi.animals(params),
    placeholderData: keepPreviousData,
  });
}

export function useSponsorships(params: ListParams) {
  return useQuery({
    queryKey: keys.public.sponsorships(params),
    queryFn: () => publicApi.sponsorships(params),
    placeholderData: keepPreviousData,
  });
}

export function usePublicAnimal(id: string | undefined) {
  return useQuery({
    queryKey: keys.public.animal(id ?? ""),
    queryFn: () => publicApi.animal(id!),
    enabled: Boolean(id),
  });
}

/** Registra acessos/contatos de forma agregada (sem dados do visitante). */
export function useTrackEvent() {
  return useCallback(
    (type: EventType, page: EventPage, animalId?: string | null) =>
      void publicApi.track({ type, page, animalId: animalId ?? null }),
    [],
  );
}

export const shareUrl = publicApi.shareUrl;
