import { yupResolver } from "@hookform/resolvers/yup";
import { CalendarClock, Pencil, Plus, Syringe, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDeleteVaccine, useSaveVaccine, useVaccines } from "@/api/queries/animals";
import { isTempId } from "@/api/queries/createCrudQueries";
import type { Vaccine } from "@/api/types";
import { Button } from "@/components/common/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/common/Feedback";
import { ConfirmDialog, Modal } from "@/components/common/Modal";
import { RecordForm, type FormItem } from "@/components/common/RecordForm";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";
import { vaccineSchema, type VaccineFormValues } from "../schema";

const fields: FormItem<VaccineFormValues>[] = [
  { name: "name", label: "Vacina", placeholder: "Ex.: V10, antirrábica", required: true, wide: true },
  { name: "appliedAt", label: "Aplicada em", type: "date", required: true },
  { name: "nextDoseAt", label: "Próxima dose", type: "date" },
  { name: "notes", label: "Observações", type: "textarea" },
];

const today = () => new Date().toLocaleDateString("sv-SE");

function VaccineDialog({
  animalId,
  vaccine,
  open,
  onClose,
}: {
  animalId: string;
  vaccine: Vaccine | null;
  open: boolean;
  onClose: () => void;
}) {
  const save = useSaveVaccine(animalId);
  const form = useForm<VaccineFormValues>({ resolver: yupResolver(vaccineSchema) });

  useEffect(() => {
    if (!open) return;
    form.reset(
      vaccine
        ? { name: vaccine.name, appliedAt: vaccine.appliedAt, nextDoseAt: vaccine.nextDoseAt, notes: vaccine.notes }
        : { name: "", appliedAt: today(), nextDoseAt: null, notes: "" },
    );
  }, [open, vaccine, form]);

  return (
    <Modal open={open} onClose={onClose} title={vaccine ? "Editar vacina" : "Registrar vacina"}>
      <RecordForm
        form={form}
        fields={fields}
        idPrefix="vaccine"
        onCancel={onClose}
        onSubmit={(values) => {
          save.mutate({ id: vaccine?.id, input: { ...values, nextDoseAt: values.nextDoseAt ?? null } });
          onClose();
        }}
      />
    </Modal>
  );
}

export function VaccinesPanel({ animalId }: { animalId: string }) {
  const { data = [], isLoading, isError, error, refetch } = useVaccines(animalId);
  const remove = useDeleteVaccine(animalId);
  const [editing, setEditing] = useState<Vaccine | null>(null);
  const [open, setOpen] = useState(false);
  const [toRemove, setToRemove] = useState<Vaccine | null>(null);

  const openDialog = (vaccine: Vaccine | null) => {
    setEditing(vaccine);
    setOpen(true);
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-foreground/70">Doses aplicadas e próximas datas.</p>
        <Button onClick={() => openDialog(null)}>
          <Plus aria-hidden /> Registrar vacina
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-32" />
      ) : isError && data.length === 0 ? (
        <ErrorState message={error?.message ?? "Erro ao carregar."} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState icon={<Syringe />} title="Nenhuma vacina registrada" className="py-6" />
      ) : (
        <ul className="grid gap-3">
          {data.map((vaccine) => (
            <li key={vaccine.id} className={cn("flex flex-wrap items-center gap-3 rounded-2xl bg-background p-4", isTempId(vaccine.id) && "opacity-60")}>
              <span className="grid size-10 place-items-center rounded-xl bg-mint">
                <Syringe className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{vaccine.name}</p>
                <p className="text-sm text-foreground/70">
                  Aplicada em {formatDate(vaccine.appliedAt)}
                  {vaccine.nextDoseAt && (
                    <span className="ml-2 inline-flex items-center gap-1">
                      <CalendarClock className="size-3.5" aria-hidden /> próxima: {formatDate(vaccine.nextDoseAt)}
                    </span>
                  )}
                </p>
                {vaccine.notes && <p className="mt-1 text-sm">{vaccine.notes}</p>}
              </div>
              {!isTempId(vaccine.id) && (
                <div className="flex gap-1">
                  <Button variant="ghost" size="iconSm" aria-label={`Editar ${vaccine.name}`} onClick={() => openDialog(vaccine)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="iconSm" aria-label={`Remover ${vaccine.name}`} onClick={() => setToRemove(vaccine)} className="text-destructive">
                    <Trash2 />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <VaccineDialog animalId={animalId} vaccine={editing} open={open} onClose={() => setOpen(false)} />
      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={() => toRemove && remove.mutate(toRemove.id)}
        title="Remover vacina?"
        description={toRemove ? `O registro de ${toRemove.name} será apagado.` : ""}
        confirmLabel="Remover"
        danger
      />
    </div>
  );
}
