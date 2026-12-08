import { useEffect } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toastDismissed, type Toast } from "@/store/slices/toastSlice";
import { cn } from "@/utils/cn";

const DURATION = { success: 3500, info: 4500, error: 7000 } as const;

const STYLE = {
  success: { icon: CircleCheck, tone: "bg-mint" },
  info: { icon: Info, tone: "bg-sky" },
  error: { icon: CircleAlert, tone: "bg-peach" },
} as const;

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  const { icon: Icon, tone } = STYLE[toast.type];

  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastDismissed(toast.id)), DURATION[toast.type]);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id, toast.type]);

  return (
    <li
      role={toast.type === "error" ? "alert" : "status"}
      className={cn(
        "pointer-events-auto flex items-start gap-3 rounded-2xl p-4 text-sm font-bold text-foreground shadow-lg animate-in slide-in-from-bottom-4 fade-in",
        tone,
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p className="flex-1 leading-snug">{toast.message}</p>
      <button
        type="button"
        aria-label="Fechar aviso"
        onClick={() => dispatch(toastDismissed(toast.id))}
        className="-m-1 rounded-lg p-1 hover:bg-foreground/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useAppSelector((state) => state.toast.items);
  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto grid max-w-md gap-2 sm:left-auto sm:right-6 sm:mx-0 sm:w-96"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ol>
  );
}
