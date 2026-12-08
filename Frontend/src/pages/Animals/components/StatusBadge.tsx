import { CircleCheck, CircleSlash, Home } from "lucide-react";
import type { AnimalStatus } from "@/api/types";
import { Badge } from "@/components/common/Feedback";
import { STATUS_LABEL, STATUS_TONE } from "@/utils/format";

const ICON = { DISPONIVEL: CircleCheck, ADOTADO: Home, INDISPONIVEL: CircleSlash } as const;

/** Status sempre com ícone + texto, nunca só cor. */
export function StatusBadge({ status }: { status: AnimalStatus }) {
  const Icon = ICON[status];
  return (
    <Badge className={STATUS_TONE[status]}>
      <Icon className="size-3.5" aria-hidden />
      {STATUS_LABEL[status]}
    </Badge>
  );
}
