import * as yup from "yup";

/**
 * Mensagens padrão em pt-BR. Declare a regra e dê um `.label()` ao campo:
 * a mensagem sai pronta ("Nome é obrigatório"). Sempre importe `yup` daqui.
 */
yup.setLocale({
  mixed: {
    default: "${label} é inválido",
    required: "${label} é obrigatório",
    oneOf: "Selecione uma opção válida para ${label}",
    notType: "${label} é inválido",
  },
  string: {
    min: "${label} deve ter pelo menos ${min} caracteres",
    max: "${label} deve ter no máximo ${max} caracteres",
    email: "Informe um e-mail válido",
    url: "${label} deve ser um link válido",
    matches: "${label} está em formato inválido",
  },
  number: {
    min: "${label} deve ser no mínimo ${min}",
    max: "${label} deve ser no máximo ${max}",
    integer: "${label} deve ser um número inteiro",
    positive: "${label} deve ser positivo",
  },
  array: {
    min: "Selecione pelo menos ${min} em ${label}",
    max: "Selecione no máximo ${max} em ${label}",
  },
  date: {
    min: "${label} deve ser depois de ${min}",
    max: "${label} deve ser antes de ${max}",
  },
});

/** Número vindo de `<input type="number">`: "" vira `undefined` (cai em "é obrigatório"). */
export const numberField = () =>
  yup
    .number()
    .transform((value, original) =>
      original === "" || original === null || Number.isNaN(value) ? undefined : value,
    );

/** Percentual de 0 a 100. */
export const percentField = () => numberField().min(0).max(100);

/** Data de `<input type="date">` mantida como string AAAA-MM-DD. */
export const dateField = () =>
  yup
    .string()
    .transform((value) => (value === "" ? undefined : value))
    .matches(/^\d{4}-\d{2}-\d{2}$/, { excludeEmptyString: true });

export { yup };
