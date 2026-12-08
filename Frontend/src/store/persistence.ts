import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { initialAuthState, sessionEnded, sessionStarted, userRefreshed, type AuthState } from "./slices/authSlice";
import { initialLayoutState, sidebarToggled, type LayoutState } from "./slices/layoutSlice";

/**
 * Único ponto que lê/escreve o localStorage: sessão e preferência da sidebar.
 * Telas e hooks nunca acessam o localStorage diretamente.
 */
const AUTH_KEY = "ccc.auth";
const LAYOUT_KEY = "ccc.layout";

function read<T>(key: string): Partial<T> | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<T>) : undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // modo privativo / armazenamento bloqueado: segue sem persistir
  }
}

export function loadPersistedState() {
  const auth = read<AuthState>(AUTH_KEY);
  const layout = read<LayoutState>(LAYOUT_KEY);
  return {
    auth: auth?.token && auth.user ? { ...initialAuthState, ...auth } : initialAuthState,
    layout: { ...initialLayoutState, sidebarCollapsed: Boolean(layout?.sidebarCollapsed) },
  };
}

interface PersistedRoot {
  auth: AuthState;
  layout: LayoutState;
}

export const persistenceMiddleware = createListenerMiddleware();

persistenceMiddleware.startListening({
  matcher: isAnyOf(sessionStarted, userRefreshed, sessionEnded),
  effect: (_action, api) => {
    const { auth } = api.getState() as PersistedRoot;
    write(AUTH_KEY, auth.token ? auth : null);
  },
});

persistenceMiddleware.startListening({
  actionCreator: sidebarToggled,
  effect: (_action, api) => {
    const { layout } = api.getState() as PersistedRoot;
    write(LAYOUT_KEY, { sidebarCollapsed: layout.sidebarCollapsed });
  },
});
