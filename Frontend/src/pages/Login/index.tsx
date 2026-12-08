import { yupResolver } from "@hookform/resolvers/yup";
import { ArrowLeft, LockKeyhole, PawPrint } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";
import { useLogin } from "@/api/queries/auth";
import { usePublicSettings } from "@/api/queries/public";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { useAuth } from "@/hooks/UseAuth";
import { emptyLoginValues, loginSchema, type LoginFormValues } from "./schema";

const fields: FormItem<LoginFormValues>[] = [
  { name: "email", label: "E-mail", type: "email", autoComplete: "email", inputMode: "email", wide: true, placeholder: "voce@exemplo.com" },
  { name: "password", label: "Senha", type: "password", autoComplete: "current-password", wide: true, placeholder: "••••••••" },
];

export default function Login() {
  const { isAuthenticated } = useAuth();
  const { settings } = usePublicSettings();
  const location = useLocation();
  const login = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: emptyLoginValues,
  });

  const from = (location.state as { from?: string } | null)?.from ?? "/painel";
  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-12">
      <title>{`Acesso dos voluntários | ${settings.orgName}`}</title>
      <div className="w-full max-w-md rounded-[1.9rem] bg-card p-7 shadow-card sm:p-9">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-foreground/70 hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Voltar ao site
        </Link>
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-secondary shadow-butter">
            <LockKeyhole aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold">Painel dos voluntários</h1>
            <p className="text-sm text-foreground/65">Acesso exclusivo da equipe da ONG</p>
          </div>
        </div>

        <RecordForm
          form={form}
          fields={fields}
          idPrefix="login"
          isSubmitting={login.isPending}
          onSubmit={(values) => login.mutate(values)}
          submitLabel={
            <>
              Entrar <PawPrint aria-hidden />
            </>
          }
          className="[&_button[type=submit]]:w-full"
        >
          {login.error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">
              {login.error.message}
            </p>
          )}
        </RecordForm>

        <p className="mt-6 text-center text-xs text-foreground/60">
          As contas são criadas pela coordenação da ONG.
        </p>
      </div>
    </main>
  );
}
