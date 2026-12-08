import { useEffect } from "react";
import { ArrowRight, Bone, Cat, HandHeart, Heart, Search } from "lucide-react";
import { Link } from "react-router";
import { usePublicAnimals, usePublicSettings, useTrackEvent } from "@/api/queries/public";
import heroDog from "@/assets/hero-dog.jpg";
import { buttonVariants } from "@/components/common/Button";
import { EmptyState } from "@/components/common/Feedback";
import { CatalogFilters, CatalogGrid } from "@/components/public/CatalogGrid";
import { useClampPage, useListParams } from "@/hooks/UseListParams";

const FILTERS = ["size", "species"] as const;
const DEFAULTS = { pageSize: 12, sortBy: "createdAt", sortOrder: "desc" as const };

export default function Home() {
  const { settings } = usePublicSettings();
  const { params, setPage, setFilter } = useListParams(FILTERS, DEFAULTS);
  const query = usePublicAnimals(params);
  const track = useTrackEvent();
  useClampPage(query.data?.meta, params.page, setPage);

  useEffect(() => track("PAGE_VIEW", "CATALOG"), [track]);

  return (
    <>
      <title>{`${settings.orgName} | Adoção responsável`}</title>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-6 sm:px-6 md:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-1.5 text-xs font-bold uppercase">
            <Heart className="size-3.5" fill="currentColor" aria-hidden /> Adoção responsável
            {settings.city ? ` em ${settings.city.split(" - ")[0]}` : ""}
          </span>
          <h1 className="mt-5 text-5xl font-bold leading-[1.05] sm:text-6xl">
            Cada patinha
            <br />
            merece um lar
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-foreground/75">
            Conheça cães e gatos resgatados pela {settings.orgName}, cuidados pelos nossos voluntários e
            prontos para uma nova família.
          </p>
          <div className="mt-7 flex flex-wrap gap-4">
            <a href="#adote" className={buttonVariants({ size: "lg" })}>
              Ver animais <ArrowRight aria-hidden />
            </a>
            <Link to="/apadrinhe" className={buttonVariants({ variant: "soft", size: "lg" })}>
              <HandHeart aria-hidden /> Quero apadrinhar
            </Link>
          </div>
        </div>
        <div className="relative mx-auto h-[320px] w-full max-w-lg sm:h-[420px]">
          <img
            src={heroDog}
            alt="Cão caramelo feliz descansando em almofadas"
            width={1088}
            height={1088}
            fetchPriority="high"
            className="absolute inset-0 size-full rounded-[2.2rem] object-cover"
          />
          <span className="float-soft absolute -left-2 -top-4 grid size-16 place-items-center rounded-[1.2rem] bg-lavender shadow-card" aria-hidden>
            <Cat />
          </span>
          <span className="float-soft absolute -bottom-4 -right-2 grid size-14 place-items-center rounded-[1.1rem] bg-sky shadow-card [animation-delay:.6s]" aria-hidden>
            <Bone />
          </span>
        </div>
      </section>

      <section id="adote" aria-labelledby="adote-title" className="mx-auto max-w-6xl scroll-mt-6 px-4 pb-20 sm:px-6">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Encontre seu companheiro</p>
          <h2 id="adote-title" className="mt-1 text-3xl font-bold">
            Prontos para adoção
          </h2>
        </div>
        <CatalogFilters
          size={params.size}
          species={params.species}
          onSize={(value) => setFilter("size", value)}
          onSpecies={(value) => setFilter("species", value)}
        />
        <CatalogGrid
          query={query}
          variant="adoption"
          onPageChange={setPage}
          empty={
            <EmptyState
              icon={<Search />}
              title="Nenhum animal com esse filtro"
              description="Tente outro porte ou espécie — novos resgatados chegam toda semana."
            />
          }
        />
      </section>

      <section aria-labelledby="ajude-title" className="bg-mint">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_.8fr]">
          <div>
            <p className="text-xs font-bold uppercase">Não pode adotar agora?</p>
            <h2 id="ajude-title" className="mt-2 text-4xl font-bold">
              Seja padrinho ou madrinha.
            </h2>
            <p className="mt-4 max-w-xl text-foreground/75">
              Alguns dos nossos animais fazem tratamento contínuo. Com o apadrinhamento, você ajuda com
              remédios e cuidados sem precisar levar ninguém para casa.
            </p>
          </div>
          <Link to="/apadrinhe" className={buttonVariants({ variant: "ink", size: "lg" })}>
            Conhecer quem precisa <ArrowRight aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
