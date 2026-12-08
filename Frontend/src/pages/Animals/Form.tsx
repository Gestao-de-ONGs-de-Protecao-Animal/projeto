import { yupResolver } from "@hookform/resolvers/yup";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { useAnimal, useCreateAnimal, useUpdateAnimal } from "@/api/queries/animals";
import type { Animal } from "@/api/types";
import { Button } from "@/components/common/Button";
import { ErrorState, Skeleton } from "@/components/common/Feedback";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { usePermissions } from "@/hooks/UsePermissions";
import { PageHeader } from "@/layouts/AppShell";
import { cn } from "@/utils/cn";
import {
  AGE_UNIT_LABEL,
  formatDateTime,
  options,
  REASON_LABEL,
  SEX_LABEL,
  SIZE_LABEL,
  SPECIES_LABEL,
  TEMPERAMENT_OPTIONS,
  VACCINATION_LABEL,
} from "@/utils/format";
import { Permission } from "@/utils/permissions";
import { PhotoGrid } from "./components/PhotoGrid";
import { PhotoManager } from "./components/PhotoManager";
import { StatusBadge } from "./components/StatusBadge";
import { StatusDialog } from "./components/StatusDialog";
import { StatusHistory } from "./components/StatusHistory";
import { VaccinesPanel } from "./components/VaccinesPanel";
import { animalSchema, emptyAnimalValues, toAnimalFormValues, type AnimalFormValues } from "./schema";

function buildFields(values: Partial<AnimalFormValues>): FormItem<AnimalFormValues>[] {
  return [
    { section: "Identificação" },
    { name: "name", label: "Nome", required: true, placeholder: "Ex.: Thor", autoComplete: "off", wide: true },
    { name: "species", label: "Espécie", type: "choice", options: options(SPECIES_LABEL), required: true, columns: 2 },
    { name: "sex", label: "Sexo", type: "choice", options: options(SEX_LABEL), required: true },
    { name: "ageValue", label: "Idade aproximada", type: "number", inputMode: "numeric", min: 0, max: 40, required: true, placeholder: "Ex.: 2" },
    { name: "ageUnit", label: "Em", type: "choice", options: options(AGE_UNIT_LABEL).map((option) => ({ ...option, label: option.label[0].toUpperCase() + option.label.slice(1) })), columns: 2, wide: false },
    { name: "size", label: "Porte", type: "choice", options: options(SIZE_LABEL), required: true },

    { section: "Saúde" },
    { name: "vaccination", label: "Situação vacinal", type: "choice", options: options(VACCINATION_LABEL), columns: 2, required: true },
    { name: "neutered", label: "Castrado(a)", type: "switch", description: "Já passou pela castração" },

    { section: "Comportamento", description: "Toque nas características que combinam com o animal." },
    { name: "temperament", label: "Características", type: "tags", suggestions: TEMPERAMENT_OPTIONS },
    { name: "behaviorNotes", label: "Observações de comportamento", type: "textarea", placeholder: "Ex.: dócil com pessoas, tem medo de fogos" },
    { name: "description", label: "História / descrição para o catálogo", type: "textarea", placeholder: "Como foi o resgate, do que gosta…" },

    { section: "Apadrinhamento" },
    { name: "needsSponsorship", label: "Precisa de padrinho/madrinha", type: "switch", description: "Aparece na página de apadrinhamento" },
    {
      name: "sponsorshipNeeds",
      label: "Tratamento ou necessidade contínua",
      type: "textarea",
      required: true,
      hidden: !values.needsSponsorship,
      placeholder: "Ex.: remédio mensal para sarna e banhos terapêuticos",
    },
  ];
}

/** Valores do formulário -> payload da API. */
const toInput = (values: AnimalFormValues) => ({
  ...values,
  ageValue: values.ageValue ?? null,
  sponsorshipNeeds: values.needsSponsorship ? values.sponsorshipNeeds : "",
});

// ------------------------------------------------------------------ criação

function CreateAnimal() {
  const navigate = useNavigate();
  const create = useCreateAnimal();
  const [photos, setPhotos] = useState<{ id: string; file: File; src: string }[]>([]);
  const form = useForm<AnimalFormValues>({ resolver: yupResolver(animalSchema), defaultValues: emptyAnimalValues });
  const needsSponsorship = form.watch("needsSponsorship");
  const fields = useMemo(() => buildFields({ needsSponsorship }), [needsSponsorship]);

  function submit(values: AnimalFormValues) {
    create.mutate({ ...toInput(values), photos: photos.map((photo) => photo.file) });
    // escrita otimista: a linha já aparece na lista enquanto salva
    navigate("/painel/animais");
  }

  return (
    <>
      <title>Cadastrar animal | Painel</title>
      <PageHeader title="Cadastrar animal" description="Leva poucos minutos. Campos com * são obrigatórios." back={<BackLink />} />
      <div className="rounded-[1.9rem] bg-card p-5 shadow-card sm:p-7">
        <RecordForm
          form={form}
          fields={fields}
          onSubmit={submit}
          onCancel={() => navigate("/painel/animais")}
          submitLabel="Cadastrar animal"
          idPrefix="animal"
          before={
            <>
              <h2 className="text-lg font-semibold">Fotos</h2>
              <p className="mb-3 text-sm text-muted-foreground">A primeira foto é a capa no catálogo.</p>
              <PhotoGrid
                alt={form.watch("name") || "Novo animal"}
                photos={photos}
                onAdd={(files) =>
                  setPhotos((current) => [
                    ...current,
                    ...files.map((file) => ({ id: crypto.randomUUID(), file, src: URL.createObjectURL(file) })),
                  ])
                }
                onRemove={(id) => setPhotos((current) => current.filter((photo) => photo.id !== id))}
                onMakeCover={(id) =>
                  setPhotos((current) => [...current.filter((photo) => photo.id === id), ...current.filter((photo) => photo.id !== id)])
                }
              />
            </>
          }
        />
      </div>
    </>
  );
}

// ------------------------------------------------------------------ edição

const TABS = [
  { id: "ficha", label: "Ficha" },
  { id: "fotos", label: "Fotos" },
  { id: "status", label: "Status e histórico" },
  { id: "vacinas", label: "Vacinas" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function EditForm({ animal }: { animal: Animal }) {
  const navigate = useNavigate();
  const update = useUpdateAnimal();
  const form = useForm<AnimalFormValues>({
    resolver: yupResolver(animalSchema),
    values: toAnimalFormValues(animal),
    resetOptions: { keepDirtyValues: true },
  });
  const needsSponsorship = form.watch("needsSponsorship");
  const fields = useMemo(() => buildFields({ needsSponsorship }), [needsSponsorship]);

  return (
    <RecordForm
      form={form}
      fields={fields}
      idPrefix="animal"
      onCancel={() => navigate("/painel/animais")}
      onSubmit={(values) => {
        update.mutate({ id: animal.id, input: toInput(values) });
        navigate("/painel/animais");
      }}
      submitLabel="Salvar ficha"
    />
  );
}

function EditAnimal({ id }: { id: string }) {
  const { can } = usePermissions();
  const { data: animal, isLoading, isError, error, refetch } = useAnimal(id);
  const [search, setSearch] = useSearchParams();
  const tab = (TABS.find((item) => item.id === search.get("aba"))?.id ?? "ficha") as TabId;
  const [statusOpen, setStatusOpen] = useState(false);

  if (isLoading && !animal) {
    return (
      <>
        <Skeleton className="mb-6 h-12 w-64" />
        <Skeleton className="h-96 rounded-[1.9rem]" />
      </>
    );
  }
  if (!animal) {
    return (
      <>
        <BackLink />
        <ErrorState message={isError ? (error?.message ?? "Erro ao carregar.") : "Animal não encontrado."} onRetry={isError ? () => refetch() : undefined} />
      </>
    );
  }

  return (
    <>
      <title>{`${animal.name} | Painel`}</title>
      <PageHeader
        back={<BackLink />}
        title={animal.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={animal.status} />
            {animal.unavailableReason && <span className="font-bold">{REASON_LABEL[animal.unavailableReason]}</span>}
            <span>desde {formatDateTime(animal.statusChangedAt)}</span>
          </span>
        }
        actions={
          <>
            {animal.status !== "INDISPONIVEL" && (
              <Link to={`/animais/${animal.id}`} target="_blank" className="inline-flex h-11 items-center gap-2 px-2 text-sm font-bold text-foreground/75 hover:text-foreground">
                <ExternalLink className="size-4" aria-hidden /> Ver página pública
              </Link>
            )}
            {can(Permission.STATUS_CHANGE) && (
              <Button variant="butter" size="lg" onClick={() => setStatusOpen(true)}>
                <RefreshCw aria-hidden /> Mudar status
              </Button>
            )}
          </>
        }
      />

      <div role="tablist" aria-label="Seções da ficha" className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            onClick={() => setSearch(item.id === "ficha" ? {} : { aba: item.id }, { replace: true })}
            className={cn(
              "min-h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors",
              tab === item.id ? "bg-foreground text-background" : "bg-card hover:bg-card/70",
            )}
          >
            {item.label}
            {item.id === "fotos" && ` (${animal.photos.length})`}
          </button>
        ))}
      </div>

      <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="rounded-[1.9rem] bg-card p-5 shadow-card sm:p-7">
        {tab === "ficha" && <EditForm animal={animal} />}
        {tab === "fotos" && <PhotoManager animal={animal} />}
        {tab === "status" && <StatusHistory animalId={animal.id} />}
        {tab === "vacinas" && <VaccinesPanel animalId={animal.id} />}
      </section>

      <StatusDialog animal={animal} open={statusOpen} onClose={() => setStatusOpen(false)} />
    </>
  );
}

function BackLink() {
  return (
    <Link to="/painel/animais" className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-foreground/70 hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden /> Animais
    </Link>
  );
}

export default function AnimalForm() {
  const { id } = useParams();
  return id ? <EditAnimal key={id} id={id} /> : <CreateAnimal />;
}
