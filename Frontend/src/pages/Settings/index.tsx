import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { useSettings, useUpdateSettings } from "@/api/queries/settings";
import { ErrorState, Skeleton } from "@/components/common/Feedback";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { PageHeader } from "@/layouts/AppShell";
import { settingsSchema, toSettingsFormValues, type SettingsFormValues } from "./schema";
import { formatPhone } from "@/utils/format";

const fields: FormItem<SettingsFormValues>[] = [
  { name: "orgName", label: "Nome da ONG", required: true, wide: true },
  {
    name: "whatsappNumber",
    label: "WhatsApp de contato",
    type: "tel",
    inputMode: "tel",
    placeholder: "(49) 99999-0000",
    hint: "Recebe as mensagens dos botões de adoção e apadrinhamento.",
    mask: formatPhone,
  },
  { name: "city", label: "Cidade", placeholder: "Chapecó - SC" },
  { name: "instagramUrl", label: "Instagram", type: "url", placeholder: "https://instagram.com/…", wide: true },
  { name: "about", label: "Sobre a ONG", type: "textarea", hint: "Aparece no rodapé do site." },
];

export default function SettingsPage() {
  const { data, isLoading, isError, error, refetch } = useSettings();
  const update = useUpdateSettings();
  const form = useForm<SettingsFormValues>({
    resolver: yupResolver(settingsSchema),
    values: data ? toSettingsFormValues(data) : undefined,
    resetOptions: { keepDirtyValues: true },
  });

  return (
    <>
      <title>Configurações | Painel</title>
      <PageHeader title="Configurações" description="Dados de contato exibidos no site público." />
      <div className="max-w-2xl rounded-[1.9rem] bg-card p-5 shadow-card sm:p-7">
        {isLoading ? (
          <Skeleton className="h-80" />
        ) : !data ? (
          isError && <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />
        ) : (
          <RecordForm
            form={form}
            fields={fields}
            idPrefix="settings"
            onSubmit={(values) => update.mutate({ ...values, whatsappNumber: values.whatsappNumber.replace(/\D/g, "") })}
            submitLabel="Salvar configurações"
          />
        )}
      </div>
    </>
  );
}
