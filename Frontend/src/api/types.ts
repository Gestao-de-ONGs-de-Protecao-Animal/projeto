// Tipos de domínio — espelham as respostas do Backend.

export type Role = "ADMIN" | "VOLUNTEER";
export type Species = "CAO" | "GATO";
export type Sex = "MACHO" | "FEMEA" | "DESCONHECIDO";
export type AgeUnit = "MESES" | "ANOS";
export type Size = "PEQUENO" | "MEDIO" | "GRANDE";
export type VaccinationStatus = "EM_DIA" | "PARCIAL" | "NAO_VACINADO" | "DESCONHECIDO";
export type AnimalStatus = "DISPONIVEL" | "ADOTADO" | "INDISPONIVEL";
export type UnavailableReason = "OBITO" | "DESAPARECIMENTO";
export type SortOrder = "asc" | "desc";

export interface ListMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  sortBy: string;
  sortOrder: SortOrder;
}

export interface Paginated<T> {
  data: T[];
  meta: ListMeta;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  [filter: string]: string | number | boolean | undefined;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  permissions: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserInput {
  name: string;
  email: string;
  role: Role;
  active: boolean;
  password?: string;
}

export interface Photo {
  id: string;
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  position: number;
}

export interface AnimalInput {
  name: string;
  species: Species;
  sex: Sex;
  ageValue: number | null;
  ageUnit: AgeUnit;
  size: Size;
  vaccination: VaccinationStatus;
  neutered: boolean;
  temperament: string[];
  behaviorNotes: string;
  description: string;
  needsSponsorship: boolean;
  sponsorshipNeeds: string;
}

export interface Animal extends AnimalInput {
  id: string;
  status: AnimalStatus;
  unavailableReason: UnavailableReason | null;
  statusChangedAt: string;
  photos: Photo[];
  createdAt: string;
  updatedAt: string;
}

/** Ficha exibida nas páginas públicas (sem dados internos). */
export type PublicAnimal = Omit<Animal, "unavailableReason" | "statusChangedAt" | "updatedAt">;

/** Criação: ficha + fotos selecionadas no formulário (enviadas em seguida). */
export interface AnimalCreateInput extends AnimalInput {
  photos: File[];
}

export interface StatusChangeInput {
  status: AnimalStatus;
  reason: UnavailableReason | null;
  note: string;
}

export interface StatusChange {
  id: string;
  fromStatus: AnimalStatus | null;
  toStatus: AnimalStatus;
  reason: UnavailableReason | null;
  note: string;
  changedBy: { id: string; name: string } | null;
  changedAt: string;
}

export interface Vaccine {
  id: string;
  animalId: string;
  name: string;
  appliedAt: string;
  nextDoseAt: string | null;
  notes: string;
  createdAt: string;
}

export interface VaccineInput {
  name: string;
  appliedAt: string;
  nextDoseAt: string | null;
  notes: string;
}

export interface Settings {
  orgName: string;
  whatsappNumber: string;
  instagramUrl: string;
  city: string;
  about: string;
}

export interface Stats {
  animals: Record<AnimalStatus, number>;
  sponsorship: number;
  adoptionsLast30Days: number;
  eventsLast30Days: Record<"PAGE_VIEW" | "WHATSAPP_CLICK" | "SHARE", number>;
  mostViewed: { id: string; name: string; views: number }[];
  recentChanges: (StatusChange & { animal: { id: string; name: string } })[];
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface Session {
  token: string;
  user: User;
}

export type EventType = "PAGE_VIEW" | "WHATSAPP_CLICK" | "SHARE";
export type EventPage = "CATALOG" | "SPONSORSHIP" | "ANIMAL";
