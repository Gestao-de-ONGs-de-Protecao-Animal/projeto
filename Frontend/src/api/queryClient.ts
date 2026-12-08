import { MutationCache, QueryClient } from "@tanstack/react-query";
import { store } from "@/store";
import { toastAdded } from "@/store/slices/toastSlice";
import { ApiError } from "./client";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError;
    mutationMeta: {
      /** Toast de sucesso disparado pelo mutationCache. */
      successMessage?: string;
      /** A tela já mostra o erro inline: não dispara toast. */
      silentError?: boolean;
    };
  }
}

/**
 * Toasts de mutation centralizados: sucesso vem de `meta.successMessage`,
 * erro vem da mensagem do ApiError. Nenhuma tela precisa tratar isso.
 */
const mutationCache = new MutationCache({
  onSuccess: (_data, _variables, _context, mutation) => {
    const message = mutation.meta?.successMessage;
    if (message) store.dispatch(toastAdded({ type: "success", message }));
  },
  onError: (error, _variables, _context, mutation) => {
    if (mutation.meta?.silentError) return;
    store.dispatch(toastAdded({ type: "error", message: error.message }));
  },
});

export const queryClient = new QueryClient({
  mutationCache,
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // erros 4xx não melhoram com nova tentativa
      retry: (count, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});
