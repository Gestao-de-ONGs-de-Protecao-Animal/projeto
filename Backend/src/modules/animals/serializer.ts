import type { Animal, Photo, Prisma, StatusChange, User, Vaccine } from "@prisma/client";
import { uploadUrl } from "../../lib/images.js";

export const photoOrder: { orderBy: Prisma.PhotoOrderByWithRelationInput[] } = {
  orderBy: [{ position: "asc" }, { createdAt: "asc" }],
};

export const withPhotos = { photos: photoOrder } satisfies Prisma.AnimalInclude;

export function serializePhoto(photo: Photo) {
  return {
    id: photo.id,
    url: uploadUrl(photo.fileName),
    thumbUrl: uploadUrl(photo.thumbName),
    width: photo.width,
    height: photo.height,
    position: photo.position,
  };
}

/** Ficha completa, usada no painel. A primeira foto é a capa. */
export function serializeAnimal(animal: Animal & { photos: Photo[] }) {
  return {
    id: animal.id,
    name: animal.name,
    species: animal.species,
    sex: animal.sex,
    ageValue: animal.ageValue,
    ageUnit: animal.ageUnit,
    size: animal.size,
    vaccination: animal.vaccination,
    neutered: animal.neutered,
    temperament: animal.temperament,
    behaviorNotes: animal.behaviorNotes,
    description: animal.description,
    status: animal.status,
    unavailableReason: animal.unavailableReason,
    statusChangedAt: animal.statusChangedAt.toISOString(),
    needsSponsorship: animal.needsSponsorship,
    sponsorshipNeeds: animal.sponsorshipNeeds,
    photos: animal.photos.map(serializePhoto),
    createdAt: animal.createdAt.toISOString(),
    updatedAt: animal.updatedAt.toISOString(),
  };
}

/** Versão pública: sem dados internos (motivo de indisponibilidade, autoria). */
export function serializePublicAnimal(
  animal: Animal & { photos: Photo[]; vaccines?: Vaccine[] },
) {
  const { unavailableReason: _r, statusChangedAt: _s, updatedAt: _u, ...rest } =
    serializeAnimal(animal);
  return {
    ...rest,
    vaccines: animal.vaccines?.map(serializeVaccine) ?? [],
  };
}

export function serializeStatusChange(
  change: StatusChange & { changedBy: Pick<User, "id" | "name"> | null },
) {
  return {
    id: change.id,
    fromStatus: change.fromStatus,
    toStatus: change.toStatus,
    reason: change.reason,
    note: change.note,
    changedBy: change.changedBy ? { id: change.changedBy.id, name: change.changedBy.name } : null,
    changedAt: change.changedAt.toISOString(),
  };
}

const toDateOnly = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : null);

export function serializeVaccine(vaccine: Vaccine) {
  return {
    id: vaccine.id,
    animalId: vaccine.animalId,
    name: vaccine.name,
    appliedAt: toDateOnly(vaccine.appliedAt),
    nextDoseAt: toDateOnly(vaccine.nextDoseAt),
    notes: vaccine.notes,
    createdAt: vaccine.createdAt.toISOString(),
  };
}
