import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { useChangePassword } from "@/api/queries/auth";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { useAuth } from "@/hooks/UseAuth";
import { PageHeader } from "@/layouts/AppShell";
import { ROLE_LABEL } from "@/utils/format";
import { emptyPasswordValues, passwordSchema, type PasswordFormValues } from "./schema";

const fields: FormItem<PasswordFormValues>[] = [
  { name: "currentPassword", label: "Senha atual", type: "password", autoComplete: "current-password", wide: true },
  { name: "newPassword", label: "Nova senha", type: "password", autoComplete: "new-password", hint: "Mínimo de 8 caracteres." },
  { name: "confirmPassword", label: "Repita a nova senha", type: "password", autoComplete: "new-password" },
];

export default function Account() {
  const { user } = useAuth();
  const change = useChangePassword();
  const form = useForm<PasswordFormValues>({ resolver: yupResolver(passwordSchema), defaultValues: emptyPasswordValues });

  function submit({ currentPassword, newPassword }: PasswordFormValues) {
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => form.reset(emptyPasswordValues),
        onError: (error) => {
          const message = error.fields?.currentPassword ?? error.fields?.newPassword;
          if (message) form.setError(error.fields?.currentPassword ? "currentPassword" : "newPassword", { message });
          else form.setError("root", { message: error.message });
        },
      },
    );
  }

  return (
    <>
      <title>Minha conta | Painel</title>
      <PageHeader title="Minha conta" description={user ? `${user.name} · ${user.email} · ${ROLE_LABEL[user.role]}` : undefined} />
      <div className="max-w-2xl rounded-[1.9rem] bg-card p-5 shadow-card sm:p-7">
        <h2 className="mb-5 text-lg font-semibold">Trocar senha</h2>
        <RecordForm form={form} fields={fields} idPrefix="account" onSubmit={submit} isSubmitting={change.isPending} submitLabel="Trocar senha">
          {form.formState.errors.root && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-semibold text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
        </RecordForm>
      </div>
    </>
  );
}
