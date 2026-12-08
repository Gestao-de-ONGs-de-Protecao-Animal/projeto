import { z } from "zod";

/** Mensagens de validação em pt-BR, para o frontend exibir direto. */
const ptBR: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === "undefined" || issue.received === "null") {
        return { message: "Campo obrigatório." };
      }
      return { message: "Valor inválido." };
    case z.ZodIssueCode.too_small:
      if (issue.type === "string") {
        return {
          message:
            Number(issue.minimum) <= 1
              ? "Campo obrigatório."
              : `Informe pelo menos ${issue.minimum} caracteres.`,
        };
      }
      if (issue.type === "array") return { message: `Selecione pelo menos ${issue.minimum}.` };
      return { message: `Deve ser no mínimo ${issue.minimum}.` };
    case z.ZodIssueCode.too_big:
      if (issue.type === "string") return { message: `Use no máximo ${issue.maximum} caracteres.` };
      if (issue.type === "array") return { message: `Selecione no máximo ${issue.maximum}.` };
      return { message: `Deve ser no máximo ${issue.maximum}.` };
    case z.ZodIssueCode.invalid_enum_value:
      return { message: "Selecione uma opção válida." };
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === "email") return { message: "Informe um e-mail válido." };
      return { message: "Formato inválido." };
    case z.ZodIssueCode.invalid_date:
      return { message: "Data inválida." };
    default:
      return { message: ctx.defaultError };
  }
};

z.setErrorMap(ptBR);

export { z };

/** Converte um ZodError em `{ campo: mensagem }` (primeira mensagem de cada campo). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= issue.message;
  }
  return fields;
}

/** Datas no formato AAAA-MM-DD (campos `<input type="date">`). */
export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((date) => !Number.isNaN(date.getTime()), "Data inválida.");

export const idParam = z.object({ id: z.string().min(1) });
