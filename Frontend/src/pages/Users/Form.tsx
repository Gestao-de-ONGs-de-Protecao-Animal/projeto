import { yupResolver } from "@hookform/resolvers/yup";
import { ArrowLeft } from "lucide-react";
import { useForm, type Resolver } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { useCreateUser, useUpdateUser, useUser } from "@/api/queries/users";
import { ErrorState, Skeleton } from "@/components/common/Feedback";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { PageHeader } from "@/layouts/AppShell";
import { options, ROLE_LABEL } from "@/utils/format";
import { createUserSchema, emptyUserValues, toUserFormValues, updateUserSchema, type UserFormValues } from "./schema";

function buildFields(editing: boolean): FormItem<UserFormValues>[] {
  return [
    { name: "name", label: "Nome", required: true, autoComplete: "off" },
    { name: "email", label: "E-mail", type: "email", required: true, inputMode: "email", autoComplete: "off" },
    {
      name: "role",
      label: "Papel",
      type: "choice",
      options: options(ROLE_LABEL),
      columns: 2,
      required: true,
      hint: "Coordenação também gerencia usuários, configurações e pode remover fichas.",
    },
    {
      name: "password",
      label: editing ? "Nova senha" : "Senha inicial",
      type: "password",
      required: !editing,
      autoComplete: "new-password",
      hint: editing ? "Deixe em branco para manter a senha atual." : "Mínimo de 8 caracteres. Combine com a pessoa uma troca no primeiro acesso.",
    },
    { name: "active", label: "Conta ativa", type: "switch", description: "Contas inativas não conseguem entrar no painel" },
  ];
}

const BackLink = () => (
  <Link to="/painel/usuarios" className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-foreground/70 hover:text-foreground">
    <ArrowLeft className="size-4" aria-hidden /> Usuários
  </Link>
);

export default function UserForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const detail = useUser(id);
  const create = useCreateUser();
  const update = useUpdateUser();
  const editing = Boolean(id);

  const form = useForm<UserFormValues>({
    resolver: yupResolver(editing ? updateUserSchema : createUserSchema) as Resolver<UserFormValues>,
    defaultValues: emptyUserValues,
    values: detail.data ? toUserFormValues(detail.data) : undefined,
    resetOptions: { keepDirtyValues: true },
  });

  function submit(values: UserFormValues) {
    const input = { ...values, password: values.password || undefined };
    if (id) update.mutate({ id, input });
    else create.mutate(input);
    navigate("/painel/usuarios");
  }

  const title = editing ? "Editar usuário" : "Novo usuário";

  return (
    <>
      <title>{`${title} | Painel`}</title>
      <PageHeader title={title} back={<BackLink />} description="Acesso ao painel dos voluntários." />
      <div className="max-w-2xl rounded-[1.9rem] bg-card p-5 shadow-card sm:p-7">
        {editing && detail.isLoading && !detail.data ? (
          <Skeleton className="h-80" />
        ) : editing && !detail.data ? (
          <ErrorState message={detail.error?.message ?? "Usuário não encontrado."} onRetry={() => detail.refetch()} />
        ) : (
          <RecordForm
            form={form}
            fields={buildFields(editing)}
            idPrefix="user"
            onSubmit={submit}
            onCancel={() => navigate("/painel/usuarios")}
            submitLabel={editing ? "Salvar" : "Criar usuário"}
          />
        )}
      </div>
    </>
  );
}
