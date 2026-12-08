import type {
  AgeUnit,
  Animal,
  AnimalStatus,
  Role,
  Sex,
  Size,
  Species,
  UnavailableReason,
  VaccinationStatus,
} from "@/api/types";

// ------------------------------------------------------------- rótulos

export const SPECIES_LABEL: Record<Species, string> = { CAO: "Cão", GATO: "Gato" };
export const SEX_LABEL: Record<Sex, string> = {
  MACHO: "Macho",
  FEMEA: "Fêmea",
  DESCONHECIDO: "Não informado",
};
export const SIZE_LABEL: Record<Size, string> = {
  PEQUENO: "Pequeno",
  MEDIO: "Médio",
  GRANDE: "Grande",
};
export const AGE_UNIT_LABEL: Record<AgeUnit, string> = { MESES: "meses", ANOS: "anos" };
export const VACCINATION_LABEL: Record<VaccinationStatus, string> = {
  EM_DIA: "Vacinas em dia",
  PARCIAL: "Vacinação parcial",
  NAO_VACINADO: "Não vacinado",
  DESCONHECIDO: "Vacinação não informada",
};
export const STATUS_LABEL: Record<AnimalStatus, string> = {
  DISPONIVEL: "Disponível",
  ADOTADO: "Adotado(a)",
  INDISPONIVEL: "Indisponível",
};
export const REASON_LABEL: Record<UnavailableReason, string> = {
  OBITO: "Óbito",
  DESAPARECIMENTO: "Desaparecimento",
};
export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Coordenação",
  VOLUNTEER: "Voluntário(a)",
};

/** Cor de fundo de cada status (combinada com texto escuro: contraste AA). */
export const STATUS_TONE: Record<AnimalStatus, string> = {
  DISPONIVEL: "bg-mint",
  ADOTADO: "bg-sky",
  INDISPONIVEL: "bg-peach",
};

export const SPECIES_TONE: Record<Species, string> = { CAO: "bg-mint", GATO: "bg-lavender" };

export const options = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

/** Sugestões de comportamento (RF01: observações com opções pré-definidas). */
export const TEMPERAMENT_OPTIONS = [
  "Dócil",
  "Brincalhão",
  "Calmo",
  "Carinhoso",
  "Curioso",
  "Tímido",
  "Agitado",
  "Sociável com cães",
  "Sociável com gatos",
  "Bom com crianças",
  "Prefere ser o único pet",
  "Late pouco",
];

// ------------------------------------------------------------- valores

export function formatAge(animal: Pick<Animal, "ageValue" | "ageUnit">) {
  if (animal.ageValue === null || animal.ageValue === undefined) return "Idade não informada";
  if (animal.ageValue === 0) return animal.ageUnit === "MESES" ? "Recém-nascido" : "Menos de 1 ano";
  const unit =
    animal.ageValue === 1 ? (animal.ageUnit === "MESES" ? "mês" : "ano") : AGE_UNIT_LABEL[animal.ageUnit];
  return `${animal.ageValue} ${unit}`;
}

/** "Thor, cão macho de porte médio" — usado como texto alternativo das fotos (RNF03). */
export function photoAlt(animal: Pick<Animal, "name" | "species" | "size" | "sex">) {
  const sex = animal.sex === "DESCONHECIDO" ? "" : ` ${SEX_LABEL[animal.sex].toLowerCase()}`;
  return `${animal.name}, ${SPECIES_LABEL[animal.species].toLowerCase()}${sex} de porte ${SIZE_LABEL[
    animal.size
  ].toLowerCase()}`;
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });
const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});
const numberFormatter = new Intl.NumberFormat("pt-BR");

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "—";
  // datas "AAAA-MM-DD" não têm fuso: interpretar como data local
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return dateFormatter.format(date);
};

export const formatDateTime = (iso: string | null | undefined) =>
  iso ? dateTimeFormatter.format(new Date(iso)) : "—";

export const formatNumber = (value: number) => numberFormatter.format(value);

/** "5549999990000" -> "(49) 99999-0000" */
 export function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;

  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
