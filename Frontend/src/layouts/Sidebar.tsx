import {
  ChevronsLeft,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  PawPrint,
  Settings,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { usePublicSettings } from "@/api/queries/public";
import { useAuth } from "@/hooks/UseAuth";
import { usePermissions } from "@/hooks/UsePermissions";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { mobileNavSet, sidebarToggled } from "@/store/slices/layoutSlice";
import { cn } from "@/utils/cn";
import { ROLE_LABEL } from "@/utils/format";
import { Permission, type PermissionFlag } from "@/utils/permissions";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: PermissionFlag;
  end?: boolean;
}

const NAV: NavItem[] = [
  { to: "/painel", label: "Início", icon: LayoutDashboard, permission: Permission.STATS_VIEW, end: true },
  { to: "/painel/animais", label: "Animais", icon: PawPrint, permission: Permission.ANIMALS_VIEW },
  { to: "/painel/usuarios", label: "Usuários", icon: Users, permission: Permission.USERS_MANAGE },
  { to: "/painel/configuracoes", label: "Configurações", icon: Settings, permission: Permission.SETTINGS_MANAGE },
  { to: "/painel/conta", label: "Minha conta", icon: UserRound },
];

function NavContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { can } = usePermissions();
  const { user, logout } = useAuth();
  const { settings } = usePublicSettings();
  const items = NAV.filter((item) => !item.permission || can(item.permission));

  return (
    <div className="flex h-full flex-col">
      <Link
        to="/painel"
        onClick={onNavigate}
        className={cn("flex items-center gap-3 px-4 py-5", collapsed && "justify-center px-0")}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-[1.3rem] bg-primary text-primary-foreground shadow-clay">
          <PawPrint className="size-[22px]" aria-hidden />
        </span>
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <strong className="block truncate font-display text-lg">{settings.orgName}</strong>
            <small className="block text-xs font-bold text-foreground/55">Painel dos voluntários</small>
          </span>
        )}
      </Link>

      <nav aria-label="Painel" className="mt-2 grid gap-1 px-3">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors",
                collapsed && "justify-center px-0",
                isActive ? "bg-primary text-primary-foreground shadow-clay" : "text-foreground/75 hover:bg-foreground/5",
              )
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            {collapsed ? <span className="sr-only">{label}</span> : label}
          </NavLink>
        ))}
        <Link
          to="/"
          target="_blank"
          onClick={onNavigate}
          title={collapsed ? "Ver site público" : undefined}
          className={cn(
            "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-bold text-foreground/75 hover:bg-foreground/5",
            collapsed && "justify-center px-0",
          )}
        >
          <ExternalLink className="size-5 shrink-0" aria-hidden />
          {collapsed ? <span className="sr-only">Ver site público</span> : "Ver site público"}
        </Link>
      </nav>

      <div className={cn("mt-auto border-t-2 border-foreground/10 p-3", collapsed && "px-2")}>
        {!collapsed && user && (
          <div className="mb-2 px-2">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="text-xs text-foreground/60">{ROLE_LABEL[user.role]}</p>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          title={collapsed ? "Sair" : undefined}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-bold text-foreground/75 hover:bg-foreground/5",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut className="size-5 shrink-0" aria-hidden />
          {collapsed ? <span className="sr-only">Sair</span> : "Sair"}
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const dispatch = useAppDispatch();
  const { sidebarCollapsed, mobileNavOpen } = useAppSelector((state) => state.layout);
  const location = useLocation();

  useEffect(() => {
    dispatch(mobileNavSet(false));
  }, [dispatch, location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && dispatch(mobileNavSet(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, mobileNavOpen]);

  return (
    <>
      {/* desktop */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r-2 border-foreground/10 bg-card/60 transition-[width] lg:block",
          sidebarCollapsed ? "w-20" : "w-64",
        )}
      >
        <NavContent collapsed={sidebarCollapsed} />
        <button
          type="button"
          onClick={() => dispatch(sidebarToggled())}
          aria-label={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
          className="absolute -right-3.5 top-8 grid size-7 place-items-center rounded-full border-2 border-foreground/10 bg-card hover:bg-background"
        >
          <ChevronsLeft className={cn("size-4 transition-transform", sidebarCollapsed && "rotate-180")} aria-hidden />
        </button>
      </aside>

      {/* drawer do celular */}
      <div
        className={cn("fixed inset-0 z-40 lg:hidden", mobileNavOpen ? "visible" : "invisible")}
        aria-hidden={!mobileNavOpen}
      >
        <div
          className={cn("absolute inset-0 bg-foreground/40 transition-opacity", mobileNavOpen ? "opacity-100" : "opacity-0")}
          onClick={() => dispatch(mobileNavSet(false))}
        />
        <aside
          aria-label="Menu"
          className={cn(
            "absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-background shadow-2xl transition-transform",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            type="button"
            onClick={() => dispatch(mobileNavSet(false))}
            aria-label="Fechar menu"
            className="absolute right-3 top-5 grid size-10 place-items-center rounded-xl hover:bg-foreground/5"
          >
            <X className="size-5" aria-hidden />
          </button>
          <NavContent collapsed={false} onNavigate={() => dispatch(mobileNavSet(false))} />
        </aside>
      </div>
    </>
  );
}
