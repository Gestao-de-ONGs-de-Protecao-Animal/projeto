import type { DefaultValues } from "react-hook-form";
import type { Animal } from "@/api/types";
import { dateField, numberField, yup } from "@/utils/validation";

const SPECIES = ["CAO", "GATO"] as const;
const SEXES = ["MACHO", "FEMEA", "DESCONHECIDO"] as const;
const AGE_UNITS = ["MESES", "ANOS"] as const;
const SIZES = ["PEQUENO", "MEDIO", "GRANDE"] as const;
const VACCINATION = ["EM_DIA", "PARCIAL", "NAO_VACINADO", "DESCONHECIDO"] as const;
const STATUSES = ["DISPONIVEL", "ADOTADO", "INDISPONIVEL"] as const;
const REASONS = ["OBITO", "DESAPARECIMENTO"] as const;

/** RF01/RF06 — poucos campos livres; o resto é opção pré-definida. */
export const animalSchema = yup.object({
  name: yup.string().label("Nome").trim().required().max(80),
  species: yup.string().label("Espécie").oneOf(SPECIES).required(),
  sex: yup.string().label("Sexo").oneOf(SEXES).required(),
  ageValue: numberField().label("Idade aproximada").required().integer().min(0).max(40),
  ageUnit: yup.string().label("Unidade da idade").oneOf(AGE_UNITS).required(),
  size: yup.string().label("Porte").oneOf(SIZES).required(),
  vaccination: yup.string().label("Situação vacinal").oneOf(VACCINATION).required(),
  neutered: yup.boolean().label("Castração").required(),
  temperament: yup.array(yup.string().required()).label("Comportamento").max(12).required(),
  behaviorNotes: yup.string().label("Observações de comportamento").trim().max(1000).default(""),
  description: yup.string().label("História / descrição").trim().max(2000).default(""),
  needsSponsorship: yup.boolean().required(),
  sponsorshipNeeds: yup
    .string()
    .label("Tratamento ou necessidade")
    .trim()
    .max(1000)
    .default("")
    .when("needsSponsorship", { is: true, then: (schema) => schema.required() }),
});

export type AnimalFormValues = yup.InferType<typeof animalSchema>;

export const emptyAnimalValues: DefaultValues<AnimalFormValues> = {
  name: "",
  sex: "DESCONHECIDO",
  ageUnit: "ANOS",
  vaccination: "DESCONHECIDO",
  neutered: false,
  temperament: [],
  behaviorNotes: "",
  description: "",
  needsSponsorship: false,
  sponsorshipNeeds: "",
};

export const toAnimalFormValues = (animal: Animal): AnimalFormValues => ({
  name: animal.name,
  species: animal.species,
  sex: animal.sex,
  ageValue: animal.ageValue ?? 0,
  ageUnit: animal.ageUnit,
  size: animal.size,
  vaccination: animal.vaccination,
  neutered: animal.neutered,
  temperament: animal.temperament,
  behaviorNotes: animal.behaviorNotes,
  description: animal.description,
  needsSponsorship: animal.needsSponsorship,
  sponsorshipNeeds: animal.sponsorshipNeeds,
});

/** RF04: motivo obrigatório quando Indisponível. */
export const statusSchema = yup.object({
  status: yup.string().label("Novo status").oneOf(STATUSES).required(),
  reason: yup
    .string()
    .label("Motivo")
    .oneOf(REASONS)
    .nullable()
    .default(null)
    .when("status", { is: "INDISPONIVEL", then: (schema) => schema.required() }),
  note: yup.string().label("Observação").trim().max(500).default(""),
});

export type StatusFormValues = yup.InferType<typeof statusSchema>;

export const vaccineSchema = yup.object({
  name: yup.string().label("Vacina").trim().required().max(80),
  appliedAt: dateField().label("Data da aplicação").required(),
  nextDoseAt: dateField()
    .label("Próxima dose")
    .nullable()
    .default(null)
    .test("after-applied", "A próxima dose deve ser depois da aplicação", function (value) {
      return !value || !this.parent.appliedAt || value >= this.parent.appliedAt;
    }),
  notes: yup.string().label("Observações").trim().max(500).default(""),
});

export type VaccineFormValues = yup.InferType<typeof vaccineSchema>;
