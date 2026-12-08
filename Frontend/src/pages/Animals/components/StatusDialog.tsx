import { yupResolver } from "@hookform/resolvers/yup";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useChangeStatus } from "@/api/queries/animals";
import type { Animal } from "@/api/types";
import { Modal } from "@/components/common/Modal";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { options, REASON_LABEL, STATUS_LABEL } from "@/utils/format";
import { statusSchema, type StatusFormValues } from "../schema";

/** RF04: troca de status. O histórico (RF05) é gravado pelo backend. */
export function StatusDialog({
  animal,
  open,
  onClose,
}: {
  animal: Pick<Animal, "id" | "name" | "status" | "unavailableReason">;
  open: boolean;
  onClose: () => void;
}) {
  const changeStatus = useChangeStatus();
  const form = useForm<StatusFormValues>({
    resolver: yupResolver(statusSchema),
    defaultValues: { status: animal.status, reason: animal.unavailableReason, note: "" },
  });

  useEffect(() => {
    if (open) form.reset({ status: animal.status, reason: animal.unavailableReason, note: "" });
  }, [open, animal.status, animal.unavailableReason, form]);

  const status = form.watch("status");

  const fields: FormItem<StatusFormValues>[] = [
    { name: "status", label: "Novo status", type: "choice", options: options(STATUS_LABEL), required: true },
    {
      name: "reason",
      label: "Motivo",
      type: "choice",
      options: options(REASON_LABEL),
      columns: 2,
      required: true,
      hidden: status !== "INDISPONIVEL",
    },
    {
      name: "note",
      label: "Observação (opcional)",
      type: "textarea",
      placeholder: status === "ADOTADO" ? "Ex.: adotado pela família Silva, termo assinado" : "Algo que a equipe precisa saber",
    },
  ];

  function submit(values: StatusFormValues) {
    const reason = values.status === "INDISPONIVEL" ? (values.reason ?? null) : null;
    if (values.status === animal.status && reason === animal.unavailableReason) {
      form.setError("status", { message: "Escolha um status diferente do atual" });
      return;
    }
    changeStatus.mutate({ id: animal.id, input: { status: values.status, reason, note: values.note } });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={`Status de ${animal.name}`} description={`Atual: ${STATUS_LABEL[animal.status]}. A mudança fica registrada no histórico.`}>
      <RecordForm form={form} fields={fields} onSubmit={submit} onCancel={onClose} submitLabel="Salvar status" idPrefix="status" />
    </Modal>
  );
}
