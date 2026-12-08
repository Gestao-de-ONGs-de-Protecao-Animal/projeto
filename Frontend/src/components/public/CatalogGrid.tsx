import type { ReactNode } from "react";
import type { Paginated, PublicAnimal, Size, Species } from "@/api/types";
import { Pagination } from "@/components/common/DataTable";
import { ErrorState } from "@/components/common/Feedback";
import { cn } from "@/utils/cn";
import { AnimalCard, AnimalCardSkeleton } from "./AnimalCard";

const SIZE_FILTERS: { value?: Size; label: string }[] = [
  { label: "Todos" },
  { value: "PEQUENO", label: "Pequeno" },
  { value: "MEDIO", label: "Médio" },
  { value: "GRANDE", label: "Grande" },
];

const SPECIES_FILTERS: { value?: Species; label: string }[] = [
  { label: "Cães e gatos" },
  { value: "CAO", label: "Cães" },
  { value: "GATO", label: "Gatos" },
];

function FilterGroup<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value?: V; label: string }[];
  value?: string;
  onChange: (value?: V) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = (option.value ?? undefined) === (value || undefined);
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-10 rounded-full px-4 text-sm font-bold transition-colors",
              active ? "bg-foreground text-background" : "bg-card hover:bg-card/70",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** RF07: filtro por porte (e espécie). */
export function CatalogFilters({
  size,
  species,
  onSize,
  onSpecies,
}: {
  size?: string;
  species?: string;
  onSize: (value?: Size) => void;
  onSpecies: (value?: Species) => void;
}) {
  return (
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <FilterGroup label="Filtrar por porte" options={SIZE_FILTERS} value={size} onChange={onSize} />
      <FilterGroup label="Filtrar por espécie" options={SPECIES_FILTERS} value={species} onChange={onSpecies} />
    </div>
  );
}

export function CatalogGrid({
  query,
  variant,
  empty,
  onPageChange,
}: {
  query: { data?: Paginated<PublicAnimal>; isLoading: boolean; isError: boolean; error: Error | null; refetch: () => unknown };
  variant: "adoption" | "sponsorship";
  empty: ReactNode;
  onPageChange: (page: number) => void;
}) {
  const rows = query.data?.data ?? [];
  if (query.isLoading) {
    return (
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3" aria-busy aria-label="Carregando animais">
        {Array.from({ length: 3 }, (_, index) => (
          <AnimalCardSkeleton key={index} />
        ))}
      </div>
    );
  }
  if (query.isError && rows.length === 0) {
    return <ErrorState message={query.error?.message ?? "Erro ao carregar."} onRetry={() => query.refetch()} />;
  }
  if (rows.length === 0) return <>{empty}</>;
  return (
    <>
      <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((animal) => (
          <li key={animal.id} className="grid">
            <AnimalCard animal={animal} variant={variant} />
          </li>
        ))}
      </ul>
      {query.data && <Pagination meta={query.data.meta} onPageChange={onPageChange} />}
    </>
  );
}
