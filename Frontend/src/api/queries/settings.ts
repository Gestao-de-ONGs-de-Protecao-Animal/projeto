import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { keys } from "../keys";
import { settingsApi, statsApi } from "../settings";
import type { Settings } from "../types";
import { restoreSnapshot, takeSnapshot } from "./createCrudQueries";

export function useSettings() {
  return useQuery({ queryKey: keys.settings, queryFn: settingsApi.get });
}

export function useUpdateSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Settings) => settingsApi.update(input),
    meta: { successMessage: "Configurações salvas." },
    onMutate: async (input) => {
      const snapshot = [
        ...(await takeSnapshot(client, keys.settings)),
        ...(await takeSnapshot(client, keys.public.settings)),
      ];
      client.setQueryData(keys.settings, input);
      client.setQueryData(keys.public.settings, input);
      return { snapshot };
    },
    onError: (_error, _input, context) => restoreSnapshot(client, context?.snapshot),
    onSettled: () => {
      client.invalidateQueries({ queryKey: keys.settings });
      client.invalidateQueries({ queryKey: keys.public.settings });
    },
  });
}

export function useStats() {
  return useQuery({ queryKey: keys.stats, queryFn: statsApi.get });
}
