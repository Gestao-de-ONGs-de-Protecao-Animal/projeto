import { ArrowRight, History } from "lucide-react";
import { useAnimalHistory } from "@/api/queries/animals";
import { isTempId } from "@/api/queries/createCrudQueries";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { cn } from "@/utils/cn";
import { formatDateTime, REASON_LABEL } from "@/utils/format";
import { StatusBadge } from "./StatusBadge";

/** RF05: data, responsável e observação de cada mudança. */
export function StatusHistory({ animalId }: { animalId: string }) {
  const { data = [], isLoading, isError, error, refetch } = useAnimalHistory(animalId);

  if (isLoading) return <Skeleton className="h-40" />;
  if (isError && data.length === 0) return <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />;
  if (data.length === 0) return <EmptyState icon={<History />} title="Sem histórico" className="py-6" />;

  return (
    <ol className="relative grid gap-5 border-l-2 border-border pl-6">
      {data.map((change) => (
        <li key={change.id} className={cn("relative", isTempId(change.id) && "opacity-60")}>
          <span className="absolute -left-[33px] top-1 size-4 rounded-full border-4 border-background bg-primary" aria-hidden />
          <div className="flex flex-wrap items-center gap-2">
            {change.fromStatus ? (
              <>
                <StatusBadge status={change.fromStatus} />
                <ArrowRight className="size-4 text-foreground/50" aria-label="para" />
              </>
            ) : null}
            <StatusBadge status={change.toStatus} />
            {change.reason && <span className="text-sm font-bold">{REASON_LABEL[change.reason]}</span>}
          </div>
          {change.note && <p className="mt-1.5 text-sm">{change.note}</p>}
          <p className="mt-1 text-xs text-foreground/60">
            {formatDateTime(change.changedAt)} · {change.changedBy?.name ?? "Usuário removido"}
          </p>
        </li>
      ))}
    </ol>
  );
}
