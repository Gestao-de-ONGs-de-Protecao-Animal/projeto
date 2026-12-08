import {
  CircleCheck,
  CircleSlash,
  Eye,
  HandHeart,
  Home,
  MessageCircle,
  Plus,
  Share2,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useStats } from "@/api/queries/settings";
import { buttonVariants } from "@/components/common/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { useAuth } from "@/hooks/UseAuth";
import { usePermissions } from "@/hooks/UsePermissions";
import { PageHeader } from "@/layouts/AppShell";
import { StatusBadge } from "@/pages/Animals/components/StatusBadge";
import { formatDateTime, formatNumber, REASON_LABEL } from "@/utils/format";
import { Permission } from "@/utils/permissions";

function StatTile({
  label,
  value,
  icon: Icon,
  tone,
  hint,
  to,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: string;
  hint?: string;
  to?: string;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm font-bold text-foreground/70">
        <span className={`grid size-8 place-items-center rounded-xl ${tone}`}>
          <Icon className="size-4 text-foreground" aria-hidden />
        </span>
        {label}
      </div>
      <p className="mt-3 font-display text-4xl font-bold tabular-nums">{formatNumber(value)}</p>
      {hint && <p className="mt-1 text-xs text-foreground/60">{hint}</p>}
    </>
  );
  const className = "block rounded-[1.5rem] bg-card p-5 shadow-card";
  return to ? (
    <Link to={to} className={`${className} transition-transform hover:-translate-y-0.5`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.5rem] bg-card p-5 shadow-card">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { can } = usePermissions();
  const { data, isLoading, isError, error, refetch } = useStats();

  return (
    <>
      <title>Início | Painel</title>
      <PageHeader
        title={`Olá, ${user?.name.split(" ")[0] ?? "voluntário(a)"}!`}
        description="Resumo dos animais e do alcance do catálogo."
        actions={
          can(Permission.ANIMALS_EDIT) && (
            <Link to="/painel/animais/novo" className={buttonVariants({ size: "lg" })}>
              <Plus aria-hidden /> Cadastrar animal
            </Link>
          )
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-[1.5rem]" />
          ))}
        </div>
      ) : !data ? (
        isError && <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />
      ) : (
        <div className="grid gap-8">
          <section aria-label="Animais por status">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile label="Disponíveis" value={data.animals.DISPONIVEL} icon={CircleCheck} tone="bg-mint" to="/painel/animais?status=DISPONIVEL" hint="Aparecem no catálogo" />
              <StatTile label="Adotados" value={data.animals.ADOTADO} icon={Home} tone="bg-sky" to="/painel/animais?status=ADOTADO" />
              <StatTile label="Indisponíveis" value={data.animals.INDISPONIVEL} icon={CircleSlash} tone="bg-peach" to="/painel/animais?status=INDISPONIVEL" />
              <StatTile label="Precisam de padrinho" value={data.sponsorship} icon={HandHeart} tone="bg-lavender" to="/painel/animais?status=DISPONIVEL&sponsorship=true" />
            </div>
          </section>

          <section aria-labelledby="alcance-title">
            <h2 id="alcance-title" className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground/60">
              Últimos 30 dias
            </h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile label="Adoções" value={data.adoptionsLast30Days} icon={Home} tone="bg-sky" />
              <StatTile label="Visitas" value={data.eventsLast30Days.PAGE_VIEW} icon={Eye} tone="bg-secondary" hint="Catálogo, apadrinhamento e fichas" />
              <StatTile label="Contatos no WhatsApp" value={data.eventsLast30Days.WHATSAPP_CLICK} icon={MessageCircle} tone="bg-mint" />
              <StatTile label="Compartilhamentos" value={data.eventsLast30Days.SHARE} icon={Share2} tone="bg-peach" />
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Panel title="Mudanças de status recentes">
              {data.recentChanges.length === 0 ? (
                <EmptyState title="Nenhuma mudança ainda" className="py-6" />
              ) : (
                <ol className="grid gap-3">
                  {data.recentChanges.map((change) => (
                    <li key={change.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border/50 pb-3 last:border-0 last:pb-0">
                      <Link to={`/painel/animais/${change.animal.id}`} className="font-bold hover:underline">
                        {change.animal.name}
                      </Link>
                      <StatusBadge status={change.toStatus} />
                      {change.reason && <span className="text-sm text-foreground/70">{REASON_LABEL[change.reason]}</span>}
                      <span className="ml-auto text-xs text-foreground/60">
                        {change.changedBy?.name ?? "—"} · {formatDateTime(change.changedAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel title="Fichas mais visitadas">
              {data.mostViewed.length === 0 ? (
                <p className="text-sm text-foreground/70">
                  Ainda sem visitas registradas. Compartilhe as fichas nas redes da ONG!
                </p>
              ) : (
                <ol className="grid gap-2">
                  {data.mostViewed.map((animal, index) => (
                    <li key={animal.id} className="flex items-center gap-3">
                      <span className="grid size-7 place-items-center rounded-lg bg-background text-xs font-bold">{index + 1}</span>
                      <Link to={`/painel/animais/${animal.id}`} className="flex-1 truncate font-bold hover:underline">
                        {animal.name}
                      </Link>
                      <span className="text-sm tabular-nums text-foreground/70">
                        {formatNumber(animal.views)} {animal.views === 1 ? "visita" : "visitas"}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
