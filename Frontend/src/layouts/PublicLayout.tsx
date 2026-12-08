import { AtSign, MapPin } from "lucide-react";
import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { usePublicSettings } from "@/api/queries/public";
import { buttonVariants } from "@/components/common/Button";
import { Logo } from "@/components/public/Brand";
import { WhatsAppButton } from "@/components/public/ContactButtons";
import { cn } from "@/utils/cn";
import { formatPhone } from "@/utils/format";
import { generalMessage } from "@/utils/whatsapp";

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-full px-3 py-1.5 transition-colors hover:text-foreground", isActive && "bg-card text-foreground");

export function PublicLayout() {
  const { settings } = usePublicSettings();
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-background text-foreground">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-xl bg-card px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Pular para o conteúdo
      </a>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Logo orgName={settings.orgName} subtitle="Adoção responsável" />
        <nav aria-label="Principal" className="hidden items-center gap-1 text-sm font-bold text-foreground/70 md:flex">
          <NavLink to="/" end className={navClass}>
            Adote
          </NavLink>
          <NavLink to="/apadrinhe" className={navClass}>
            Apadrinhe
          </NavLink>
        </nav>
        <NavLink to="/login" className={cn(buttonVariants({ variant: "butter", size: "sm" }), "shrink-0")}>
          Voluntários
        </NavLink>
      </header>

      {/* navegação no celular */}
      <nav aria-label="Seções" className="mx-4 -mt-1 mb-2 grid grid-cols-2 gap-2 text-sm font-bold md:hidden">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            cn("rounded-xl py-2.5 text-center", isActive ? "bg-primary text-primary-foreground" : "bg-card")
          }
        >
          Adote
        </NavLink>
        <NavLink
          to="/apadrinhe"
          className={({ isActive }) =>
            cn("rounded-xl py-2.5 text-center", isActive ? "bg-primary text-primary-foreground" : "bg-card")
          }
        >
          Apadrinhe
        </NavLink>
      </nav>

      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t-2 border-foreground/10">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <strong className="font-display text-lg">{settings.orgName}</strong>
            {settings.about && <p className="mt-2 max-w-md text-foreground/70">{settings.about}</p>}
          </div>
          <div className="grid content-start gap-2 text-foreground/75">
            {settings.city && (
              <p className="flex items-center gap-2">
                <MapPin className="size-4" aria-hidden /> {settings.city}
              </p>
            )}
            {settings.instagramUrl && (
              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-foreground">
                <AtSign className="size-4" aria-hidden /> Instagram
              </a>
            )}
            {settings.whatsappNumber && (
              <div className="mt-2">
                <WhatsAppButton message={generalMessage(settings.orgName)} page="CATALOG" size="md">
                  {formatPhone(settings.whatsappNumber)}
                </WhatsAppButton>
              </div>
            )}
          </div>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
