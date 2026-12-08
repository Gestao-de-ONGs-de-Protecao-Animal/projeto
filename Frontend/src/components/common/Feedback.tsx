import type { ReactNode } from "react";
import { CircleAlert, LoaderCircle, PawPrint, RotateCw } from "lucide-react";
import { cn } from "@/utils/cn";

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden className={cn("animate-spin", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-xl bg-foreground/8", className)} />;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary shadow-butter">
        {icon ?? <PawPrint />}
      </span>
      <h3 className="mt-5 text-xl font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl bg-destructive/8 px-6 py-8 text-center",
        className,
      )}
    >
      <CircleAlert className="size-7 text-destructive" aria-hidden />
      <p className="font-semibold text-destructive">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 text-sm font-bold text-foreground underline-offset-4 hover:underline"
        >
          <RotateCw className="size-4" aria-hidden /> Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-foreground/8 px-2.5 py-0.5 text-xs font-bold",
        className,
      )}
    >
      {children}
    </span>
  );
}
