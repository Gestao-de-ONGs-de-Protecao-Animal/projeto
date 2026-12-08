import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter } from "react-router";
import { Skeleton } from "@/components/common/Feedback";
import { AppShell } from "@/layouts/AppShell";
import { RequireAuth, RequirePermission } from "@/layouts/Guards";
import { PublicLayout } from "@/layouts/PublicLayout";
import Home from "@/pages/Home";
import { Permission, type PermissionFlag } from "@/utils/permissions";

// telas do painel ficam em chunks separados: o site público carrega mais leve
const Sponsorship = lazy(() => import("@/pages/Sponsorship"));
const AnimalPage = lazy(() => import("@/pages/AnimalPage"));
const Login = lazy(() => import("@/pages/Login"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Animals = lazy(() => import("@/pages/Animals"));
const AnimalForm = lazy(() => import("@/pages/Animals/Form"));
const Users = lazy(() => import("@/pages/Users"));
const UserForm = lazy(() => import("@/pages/Users/Form"));
const SettingsPage = lazy(() => import("@/pages/Settings"));
const Account = lazy(() => import("@/pages/Account"));

const page = (node: ReactNode) => (
  <Suspense fallback={<Skeleton className="mx-auto mt-6 h-64 w-full max-w-6xl" />}>{node}</Suspense>
);

const guarded = (permission: PermissionFlag, node: ReactNode) =>
  page(<RequirePermission permission={permission}>{node}</RequirePermission>);

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "apadrinhe", element: page(<Sponsorship />) },
      { path: "animais/:id", element: page(<AnimalPage />) },
    ],
  },
  { path: "login", element: page(<Login />) },
  {
    path: "painel",
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: guarded(Permission.STATS_VIEW, <Dashboard />) },
      { path: "animais", element: guarded(Permission.ANIMALS_VIEW, <Animals />) },
      { path: "animais/novo", element: guarded(Permission.ANIMALS_EDIT, <AnimalForm />) },
      { path: "animais/:id", element: guarded(Permission.ANIMALS_VIEW, <AnimalForm />) },
      { path: "usuarios", element: guarded(Permission.USERS_MANAGE, <Users />) },
      { path: "usuarios/novo", element: guarded(Permission.USERS_MANAGE, <UserForm />) },
      { path: "usuarios/:id", element: guarded(Permission.USERS_MANAGE, <UserForm />) },
      { path: "configuracoes", element: guarded(Permission.SETTINGS_MANAGE, <SettingsPage />) },
      { path: "conta", element: page(<Account />) },
    ],
  },
  { path: "*", element: page(<NotFound />) },
]);
