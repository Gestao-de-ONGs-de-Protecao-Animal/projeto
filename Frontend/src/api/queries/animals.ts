import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { nanoid } from "@reduxjs/toolkit";
import { animalsApi } from "../animals";
import { keys } from "../keys";
import type {
  Animal,
  AnimalCreateInput,
  AnimalInput,
  Photo,
  StatusChange,
  StatusChangeInput,
  Vaccine,
  VaccineInput,
} from "../types";
import { useAppSelector } from "@/store/hooks";
import {
  createCrudQueries,
  patchEverywhere,
  restoreSnapshot,
  takeSnapshot,
  TEMP_PREFIX,
} from "./createCrudQueries";

const animalKeys = keys.animals;

/** Fotos ainda não enviadas aparecem a partir do arquivo local. */
const localPhoto = (file: File, position: number): Photo => {
  const url = URL.createObjectURL(file);
  return { id: `${TEMP_PREFIX}${nanoid()}`, url, thumbUrl: url, width: 0, height: 0, position };
};

const crud = createCrudQueries<Animal, AnimalCreateInput, AnimalInput>({
  keys: animalKeys,
  api: animalsApi,
  toOptimistic: ({ photos, ...input }, id) => {
    const now = new Date().toISOString();
    return {
      ...input,
      id,
      status: "DISPONIVEL",
      unavailableReason: null,
      statusChangedAt: now,
      photos: photos.map(localPhoto),
      createdAt: now,
      updatedAt: now,
    };
  },
  belongsTo: (animal, params) =>
    (params.page ?? 1) === 1 &&
    (!params.status || params.status === animal.status) &&
    (!params.size || params.size === animal.size) &&
    (!params.species || params.species === animal.species),
  messages: {
    created: "Animal cadastrado.",
    updated: "Ficha atualizada.",
    deleted: "Animal removido.",
  },
});

export const useAnimals = crud.useList;
export const useAnimal = crud.useDetail;
export const useCreateAnimal = crud.useCreate;
export const useUpdateAnimal = crud.useUpdate;
export const useDeleteAnimal = crud.useDelete;

// ------------------------------------------------------------------ status e histórico

export function useAnimalHistory(id: string | undefined) {
  return useQuery({
    queryKey: keys.animalHistory(id ?? ""),
    queryFn: () => animalsApi.history(id!),
    enabled: Boolean(id),
  });
}

/** RF04/RF05: troca o status na hora e já mostra a entrada no histórico. */
export function useChangeStatus() {
  const client = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StatusChangeInput }) =>
      animalsApi.changeStatus(id, input),
    meta: { successMessage: "Status atualizado." },
    onMutate: async ({ id, input }) => {
      const snapshot = [
        ...(await takeSnapshot(client, animalKeys.all)),
        ...(await takeSnapshot(client, keys.stats)),
      ];
      const now = new Date().toISOString();
      let fromStatus: Animal["status"] | null = null;
      patchEverywhere<Animal>(client, animalKeys, id, (animal) => {
        fromStatus = animal.status;
        return {
          ...animal,
          status: input.status,
          unavailableReason: input.status === "INDISPONIVEL" ? input.reason : null,
          statusChangedAt: now,
        };
      });
      client.setQueryData<StatusChange[]>(keys.animalHistory(id), (history) =>
        history
          ? [
              {
                id: `${TEMP_PREFIX}${nanoid()}`,
                fromStatus,
                toStatus: input.status,
                reason: input.status === "INDISPONIVEL" ? input.reason : null,
                note: input.note,
                changedBy: user ? { id: user.id, name: user.name } : null,
                changedAt: now,
              },
              ...history,
            ]
          : history,
      );
      return { snapshot };
    },
    onError: (_error, _input, context) => restoreSnapshot(client, context?.snapshot),
    onSuccess: (saved) => client.setQueryData(animalKeys.detail(saved.id), saved),
    onSettled: () => {
      client.invalidateQueries({ queryKey: animalKeys.all });
      client.invalidateQueries({ queryKey: keys.stats });
      client.invalidateQueries({ queryKey: keys.public.all });
    },
  });
}

// ------------------------------------------------------------------ fotos

function setPhotos(client: ReturnType<typeof useQueryClient>, id: string, photos: Photo[]) {
  patchEverywhere<Animal>(client, animalKeys, id, (animal) => ({ ...animal, photos }));
}

export function useUploadPhotos(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (files: File[]) => animalsApi.uploadPhotos(id, files),
    meta: { successMessage: "Fotos enviadas." },
    onMutate: async (files) => {
      const snapshot = await takeSnapshot(client, animalKeys.all);
      patchEverywhere<Animal>(client, animalKeys, id, (animal) => ({
        ...animal,
        photos: [
          ...animal.photos,
          ...files.map((file, index) => localPhoto(file, animal.photos.length + index)),
        ],
      }));
      return { snapshot };
    },
    onError: (_error, _files, context) => restoreSnapshot(client, context?.snapshot),
    onSuccess: (photos) => setPhotos(client, id, photos),
    onSettled: () => client.invalidateQueries({ queryKey: animalKeys.all }),
  });
}

/** A primeira foto da lista é a capa. */
export function useReorderPhotos(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => animalsApi.reorderPhotos(id, ids),
    meta: { successMessage: "Ordem das fotos salva." },
    onMutate: async (ids) => {
      const snapshot = await takeSnapshot(client, animalKeys.all);
      patchEverywhere<Animal>(client, animalKeys, id, (animal) => ({
        ...animal,
        photos: ids
          .map((photoId) => animal.photos.find((photo) => photo.id === photoId))
          .filter((photo): photo is Photo => Boolean(photo))
          .map((photo, position) => ({ ...photo, position })),
      }));
      return { snapshot };
    },
    onError: (_error, _ids, context) => restoreSnapshot(client, context?.snapshot),
    onSuccess: (photos) => setPhotos(client, id, photos),
    onSettled: () => client.invalidateQueries({ queryKey: animalKeys.all }),
  });
}

export function useDeletePhoto(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (photoId: string) => animalsApi.deletePhoto(id, photoId),
    meta: { successMessage: "Foto removida." },
    onMutate: async (photoId) => {
      const snapshot = await takeSnapshot(client, animalKeys.all);
      patchEverywhere<Animal>(client, animalKeys, id, (animal) => ({
        ...animal,
        photos: animal.photos.filter((photo) => photo.id !== photoId),
      }));
      return { snapshot };
    },
    onError: (_error, _photoId, context) => restoreSnapshot(client, context?.snapshot),
    onSettled: () => client.invalidateQueries({ queryKey: animalKeys.all }),
  });
}

// ------------------------------------------------------------------ vacinas

export function useVaccines(animalId: string | undefined) {
  return useQuery({
    queryKey: keys.animalVaccines(animalId ?? ""),
    queryFn: () => animalsApi.vaccines.list(animalId!),
    enabled: Boolean(animalId),
  });
}

const byAppliedDesc = (a: Vaccine, b: Vaccine) => b.appliedAt.localeCompare(a.appliedAt);

export function useSaveVaccine(animalId: string) {
  const client = useQueryClient();
  const key = keys.animalVaccines(animalId);
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: VaccineInput }) =>
      id
        ? animalsApi.vaccines.update(animalId, id, input)
        : animalsApi.vaccines.create(animalId, input),
    meta: { successMessage: "Vacina salva." },
    onMutate: async ({ id, input }) => {
      const snapshot = await takeSnapshot(client, key);
      client.setQueryData<Vaccine[]>(key, (list = []) => {
        const next = id
          ? list.map((vaccine) => (vaccine.id === id ? { ...vaccine, ...input } : vaccine))
          : [
              ...list,
              {
                ...input,
                id: `${TEMP_PREFIX}${nanoid()}`,
                animalId,
                createdAt: new Date().toISOString(),
              },
            ];
        return next.sort(byAppliedDesc);
      });
      return { snapshot };
    },
    onError: (_error, _input, context) => restoreSnapshot(client, context?.snapshot),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteVaccine(animalId: string) {
  const client = useQueryClient();
  const key = keys.animalVaccines(animalId);
  return useMutation({
    mutationFn: (vaccineId: string) => animalsApi.vaccines.remove(animalId, vaccineId),
    meta: { successMessage: "Vacina removida." },
    onMutate: async (vaccineId) => {
      const snapshot = await takeSnapshot(client, key);
      client.setQueryData<Vaccine[]>(key, (list = []) =>
        list.filter((vaccine) => vaccine.id !== vaccineId),
      );
      return { snapshot };
    },
    onError: (_error, _id, context) => restoreSnapshot(client, context?.snapshot),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}
