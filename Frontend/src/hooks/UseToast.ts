import { useMemo } from "react";
import { useAppDispatch } from "@/store/hooks";
import { toastAdded } from "@/store/slices/toastSlice";

/** Toasts manuais. Sucesso/erro de mutation já saem do mutationCache. */
export function useToast() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      success: (message: string) => dispatch(toastAdded({ type: "success", message })),
      error: (message: string) => dispatch(toastAdded({ type: "error", message })),
      info: (message: string) => dispatch(toastAdded({ type: "info", message })),
    }),
    [dispatch],
  );
}
