import { Menu, PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Outlet, ScrollRestoration } from "react-router";
import { useRefreshMe } from "@/api/queries/auth";
import { useAppDispatch } from "@/store/hooks";
import { mobileNavSet } from "@/store/slices/layoutSlice";
import { Sidebar } from "./Sidebar";

/** Casca do painel restrito: sidebar no desktop, barra + drawer no celular. */
export function AppShell() {
  const dispatch = useAppDispatch();
  useRefreshMe();

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b-2 border-foreground/10 bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => dispatch(mobileNavSet(true))}
            aria-label="Abrir menu"
            className="grid size-11 place-items-center rounded-xl bg-card shadow-card"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <Link to="/painel" className="flex items-center gap-2 font-display text-lg font-semibold">
            <PawPrint className="size-5 text-primary" aria-hidden /> Painel
          </Link>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  );
}

/** Cabeçalho padrão das telas do painel. */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
      <div className="min-w-0">
        {back}
        <h1 className="text-3xl font-bold leading-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
