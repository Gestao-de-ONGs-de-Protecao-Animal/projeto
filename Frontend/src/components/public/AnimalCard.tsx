import { HandHeart, Heart, PawPrint } from "lucide-react";
import { Link } from "react-router";
import type { PublicAnimal } from "@/api/types";
import { Badge, Skeleton } from "@/components/common/Feedback";
import { cn } from "@/utils/cn";
import { formatAge, photoAlt, SEX_LABEL, SIZE_LABEL, SPECIES_LABEL, SPECIES_TONE } from "@/utils/format";

export function AnimalPhoto({
  animal,
  className,
  thumb = true,
  eager,
}: {
  animal: Pick<PublicAnimal, "name" | "species" | "size" | "sex" | "photos">;
  className?: string;
  thumb?: boolean;
  eager?: boolean;
}) {
  const cover = animal.photos[0];
  if (!cover) {
    return (
      <div
        role="img"
        aria-label={`${animal.name} ainda não tem foto`}
        className={cn("grid place-items-center bg-secondary/60 text-foreground/40", className)}
      >
        <PawPrint className="size-1/4" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={thumb ? cover.thumbUrl : cover.url}
      alt={photoAlt(animal)}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      width={cover.width || undefined}
      height={cover.height || undefined}
      className={cn("object-cover", className)}
    />
  );
}

export function AnimalCard({ animal, variant = "adoption" }: { animal: PublicAnimal; variant?: "adoption" | "sponsorship" }) {
  const details = [
    formatAge(animal),
    animal.sex !== "DESCONHECIDO" ? SEX_LABEL[animal.sex] : null,
    `Porte ${SIZE_LABEL[animal.size].toLowerCase()}`,
  ].filter(Boolean);

  return (
    <article className="group relative flex flex-col rounded-[1.9rem] bg-card p-3 shadow-card transition-transform hover:-translate-y-1">
      <div className="relative">
        <AnimalPhoto animal={animal} className="aspect-square w-full rounded-[1.5rem]" />
        {animal.needsSponsorship && (
          <Badge className="absolute left-3 top-3 bg-lavender">
            <HandHeart className="size-3.5" aria-hidden /> Precisa de padrinho
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-xl font-semibold">{animal.name}</h3>
          <Badge className={SPECIES_TONE[animal.species]}>{SPECIES_LABEL[animal.species]}</Badge>
        </div>
        <p className="mt-1 text-sm text-foreground/70">{details.join(" · ")}</p>
        {variant === "sponsorship" ? (
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed">{animal.sponsorshipNeeds}</p>
        ) : (
          animal.temperament.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Comportamento">
              {animal.temperament.slice(0, 3).map((tag) => (
                <li key={tag}>
                  <Badge className="bg-background">{tag}</Badge>
                </li>
              ))}
            </ul>
          )
        )}
        <div className="mt-auto pt-4">
          <Link
            to={`/animais/${animal.id}`}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-clay transition-transform after:absolute after:inset-0 after:rounded-[1.9rem] hover:-translate-y-0.5"
          >
            {variant === "sponsorship" ? "Quero ajudar" : "Quero conhecer"}
            <Heart className="size-4" aria-hidden />
            <span className="sr-only"> {animal.name}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function AnimalCardSkeleton() {
  return (
    <div className="rounded-[1.9rem] bg-card p-3 shadow-card">
      <Skeleton className="aspect-square w-full rounded-[1.5rem]" />
      <Skeleton className="mt-4 h-6 w-1/2" />
      <Skeleton className="mt-2 h-4 w-3/4" />
      <Skeleton className="mt-5 h-11 w-full" />
    </div>
  );
}
