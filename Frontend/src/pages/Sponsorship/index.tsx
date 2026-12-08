import { useEffect } from "react";
import { HandHeart, MessageCircle, Pill, Stethoscope } from "lucide-react";
import { usePublicSettings, useSponsorships, useTrackEvent } from "@/api/queries/public";
import { EmptyState } from "@/components/common/Feedback";
import { CatalogGrid } from "@/components/public/CatalogGrid";
import { WhatsAppButton } from "@/components/public/ContactButtons";
import { useClampPage, useListParams } from "@/hooks/UseListParams";
import { generalMessage } from "@/utils/whatsapp";

const FILTERS = [] as const;
const DEFAULTS = { pageSize: 12, sortBy: "createdAt", sortOrder: "desc" as const };

const STEPS = [
  { icon: HandHeart, title: "Escolha um animal", text: "Veja quem está em tratamento e do que precisa." },
  { icon: MessageCircle, title: "Fale com a ONG", text: "O botão abre o WhatsApp com a mensagem pronta." },
  { icon: Pill, title: "Ajude no tratamento", text: "Combine a forma de apoio: remédios, consultas ou valor mensal." },
];

/** RF08/RF09: animais em tratamento contínuo + contato direto pelo WhatsApp. */
export default function Sponsorship() {
  const { settings } = usePublicSettings();
  const { params, setPage } = useListParams(FILTERS, DEFAULTS);
  const query = useSponsorships(params);
  const track = useTrackEvent();
  useClampPage(query.data?.meta, params.page, setPage);

  useEffect(() => track("PAGE_VIEW", "SPONSORSHIP"), [track]);

  return (
    <>
      <title>{`Apadrinhe | ${settings.orgName}`}</title>

      <section className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-lavender px-4 py-1.5 text-xs font-bold uppercase">
          <Stethoscope className="size-3.5" aria-hidden /> Apadrinhamento
        </span>
        <h1 className="mt-5 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          Ajude sem adotar: apadrinhe um tratamento
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-foreground/75">
          Estes animais precisam de cuidados contínuos, como medicação periódica. Cada padrinho ou
          madrinha ajuda a manter o tratamento até eles encontrarem um lar.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="flex gap-4 rounded-[1.5rem] bg-card p-5 shadow-card">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary font-display text-lg font-bold shadow-butter">
                {index + 1}
              </span>
              <div>
                <h2 className="flex items-center gap-2 font-semibold">
                  <Icon className="size-4 text-primary" aria-hidden /> {title}
                </h2>
                <p className="mt-1 text-sm text-foreground/70">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="precisam-title" className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id="precisam-title" className="mb-7 text-3xl font-bold">
          Quem precisa de ajuda
        </h2>
        <CatalogGrid
          query={query}
          variant="sponsorship"
          onPageChange={setPage}
          empty={
            <EmptyState
              icon={<HandHeart />}
              title="Nenhum animal em tratamento agora"
              description="Que bom! Você ainda pode ajudar a ONG de outras formas."
              action={
                <WhatsAppButton message={generalMessage(settings.orgName)} page="SPONSORSHIP">
                  Falar com a ONG
                </WhatsAppButton>
              }
            />
          }
        />
      </section>
    </>
  );
}
