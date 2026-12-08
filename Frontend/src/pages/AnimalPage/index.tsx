import { useEffect, useState } from "react";
import { ArrowLeft, CalendarClock, HandHeart, Heart, PartyPopper, Search, ShieldCheck, Syringe } from "lucide-react";
import { Link, useParams } from "react-router";
import { useVaccines } from "@/api/queries/animals";
import { usePublicAnimal, usePublicSettings, useTrackEvent } from "@/api/queries/public";
import type { PublicAnimal } from "@/api/types";
import { Button, buttonVariants } from "@/components/common/Button";
import { Badge, EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { Modal } from "@/components/common/Modal";
import { AnimalPhoto } from "@/components/public/AnimalCard";
import { ShareButton, WhatsAppButton } from "@/components/public/ContactButtons";
import { cn } from "@/utils/cn";
import {
  formatAge,
  formatDate,
  photoAlt,
  SEX_LABEL,
  SIZE_LABEL,
  SPECIES_LABEL,
  SPECIES_TONE,
  VACCINATION_LABEL,
} from "@/utils/format";
import { adoptMessage, sponsorMessage } from "@/utils/whatsapp";

function Gallery({ animal }: { animal: PublicAnimal }) {
  const [index, setIndex] = useState(0);
  const photo = animal.photos[index] ?? animal.photos[0];
  if (!photo) return <AnimalPhoto animal={animal} className="aspect-square w-full rounded-[2rem]" />;
  return (
    <div>
      <img
        src={photo.url}
        alt={`${photoAlt(animal)} — foto ${index + 1} de ${animal.photos.length}`}
        width={photo.width}
        height={photo.height}
        fetchPriority="high"
        className="aspect-square w-full rounded-[2rem] bg-card object-cover shadow-card"
      />
      {animal.photos.length > 1 && (
        <ul className="mt-4 flex gap-3 overflow-x-auto pb-2" aria-label="Mais fotos">
          {animal.photos.map((item, itemIndex) => (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(itemIndex)}
                aria-label={`Ver foto ${itemIndex + 1}`}
                aria-current={itemIndex === index || undefined}
                className={cn(
                  "block overflow-hidden rounded-2xl border-3 transition-colors",
                  itemIndex === index ? "border-primary" : "border-transparent",
                )}
              >
                <img src={item.thumbUrl} alt="" loading="lazy" className="size-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VaccineHistoryList({ animalId }: { animalId: string }) {
  const { data = [], isLoading, isError, error, refetch } = useVaccines(animalId);

  if (isLoading) return <Skeleton className="h-32" />;
  if (isError && data.length === 0) {
    return <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />;
  }
  if (data.length === 0) {
    return <EmptyState icon={<Syringe />} title="Nenhuma vacina registrada" className="py-6" />;
  }
  return (
    <ul className="grid max-h-[60vh] gap-3 overflow-y-auto">
      {data.map((vaccine) => (
        <li key={vaccine.id} className="flex items-center gap-3 rounded-2xl bg-background p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint">
            <Syringe className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{vaccine.name}</p>
            <p className="text-sm text-foreground/70">
              Aplicada em {formatDate(vaccine.appliedAt)}
              {vaccine.nextDoseAt && (
                <span className="ml-2 inline-flex items-center gap-1">
                  <CalendarClock className="size-3.5" aria-hidden /> próxima: {formatDate(vaccine.nextDoseAt)}
                </span>
              )}
            </p>
            {vaccine.notes && <p className="mt-1 text-sm">{vaccine.notes}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function VaccineHistoryButton({ animal }: { animal: PublicAnimal }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Syringe aria-hidden /> Histórico de vacinas
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Histórico de vacinas"
        description={`Doses aplicadas em ${animal.name}.`}
      >
        <VaccineHistoryList animalId={animal.id} />
      </Modal>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card px-4 py-3 shadow-card">
      <dt className="text-xs font-bold uppercase tracking-wide text-foreground/55">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

export default function AnimalPage() {
  const { id } = useParams();
  const { settings } = usePublicSettings();
  const { data: animal, isLoading, isError, error, refetch } = usePublicAnimal(id);
  const track = useTrackEvent();
  console.log(animal)
  useEffect(() => {
    if (id) track("PAGE_VIEW", "ANIMAL", id);
  }, [id, track]);

  const back = (
    <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-foreground/70 hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden /> Ver todos os animais
    </Link>
  );

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 sm:px-6 md:grid-cols-2" aria-busy>
        <Skeleton className="aspect-square w-full rounded-[2rem]" />
        <div>
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="mt-4 h-5 w-full" />
          <Skeleton className="mt-2 h-5 w-4/5" />
        </div>
      </div>
    );
  }

  if (!animal) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {back}
        {isError && error?.status !== 404 ? (
          <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />
        ) : (
          <EmptyState
            icon={<Search />}
            title="Não encontramos este animal"
            description="Ele pode ter sido adotado ou a ficha foi retirada do catálogo."
            action={
              <Link to="/" className={buttonVariants()}>
                Ver animais disponíveis
              </Link>
            }
          />
        )}
      </div>
    );
  }

  const adopted = animal.status === "ADOTADO";

  return (
    <article className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <title>{`${animal.name} | ${settings.orgName}`}</title>
      {back}

      {adopted && (
        <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl bg-sky p-4 font-bold">
          <PartyPopper className="size-6 shrink-0" aria-hidden />
          {animal.name} já encontrou um lar! Conheça outros animais que ainda esperam por uma família.
        </div>
      )}

      <div className="grid items-start gap-10 md:grid-cols-2">
        <Gallery animal={animal} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={SPECIES_TONE[animal.species]}>{SPECIES_LABEL[animal.species]}</Badge>
            {animal.needsSponsorship && (
              <Badge className="bg-lavender">
                <HandHeart className="size-3.5" aria-hidden /> Precisa de padrinho
              </Badge>
            )}
          </div>
          <h1 className="mt-3 text-5xl font-bold">{animal.name}</h1>
          {animal.description && (
            <p className="mt-4 text-lg leading-relaxed text-foreground/80">{animal.description}</p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3">
            <Fact label="Idade" value={formatAge(animal)} />
            <Fact label="Porte" value={SIZE_LABEL[animal.size]} />
            <Fact label="Sexo" value={SEX_LABEL[animal.sex]} />
            <Fact label="Castração" value={animal.neutered ? "Castrado(a)" : "Não castrado(a)"} />
          </dl>

          <ul className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5">
              <Syringe className="size-4" aria-hidden /> {VACCINATION_LABEL[animal.vaccination]}
            </li>
            {animal.neutered && (
              <li className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5">
                <ShieldCheck className="size-4" aria-hidden /> Castrado(a)
              </li>
            )}
          </ul>

          <div className="mt-3">
            <VaccineHistoryButton animal={animal} />
          </div>

          {(animal.temperament.length > 0 || animal.behaviorNotes) && (
            <section className="mt-8">
              <h2 className="text-xl font-semibold">Jeitinho de {animal.name}</h2>
              {animal.temperament.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {animal.temperament.map((tag) => (
                    <li key={tag}>
                      <Badge className="bg-card px-3 py-1 text-sm shadow-card">{tag}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              {animal.behaviorNotes && <p className="mt-3 leading-relaxed text-foreground/80">{animal.behaviorNotes}</p>}
            </section>
          )}

          {animal.needsSponsorship && !adopted && (
            <section className="mt-8 rounded-[1.5rem] bg-lavender p-5">
              <h2 className="flex items-center gap-2 text-xl font-semibold">
                <HandHeart className="size-5" aria-hidden /> Tratamento que precisa de apoio
              </h2>
              <p className="mt-2 leading-relaxed">{animal.sponsorshipNeeds}</p>
            </section>
          )}

          {!adopted && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <WhatsAppButton
                message={adoptMessage(animal.name, settings.orgName)}
                page="ANIMAL"
                animalId={animal.id}
              >
                Quero adotar
              </WhatsAppButton>
              {animal.needsSponsorship && (
                <WhatsAppButton
                  message={sponsorMessage(animal.name, settings.orgName)}
                  page="ANIMAL"
                  animalId={animal.id}
                  variant="ink"
                >
                  Quero apadrinhar
                </WhatsAppButton>
              )}
              <ShareButton animalId={animal.id} animalName={animal.name} page="ANIMAL" />
            </div>
          )}
          {!adopted && !settings.whatsappNumber && (
            <p className="mt-3 flex items-center gap-2 text-sm text-foreground/70">
              <Heart className="size-4" aria-hidden /> Entre em contato com a ONG pelas redes sociais para
              conhecer {animal.name}.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
