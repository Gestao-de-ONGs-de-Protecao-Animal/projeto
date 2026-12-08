import { api, ApiError } from "./client";
import type {
  Animal,
  AnimalCreateInput,
  AnimalInput,
  ListParams,
  Paginated,
  Photo,
  StatusChange,
  StatusChangeInput,
  Vaccine,
  VaccineInput,
} from "./types";
import { handleConfig } from "./utils/handleConfig";

const COLLECTION = "/animals";
const item = (id: string) => `${COLLECTION}/${encodeURIComponent(id)}`;

/** Envio de fotos em rede móvel pode demorar mais que o timeout padrão. */
const UPLOAD_TIMEOUT = 180_000;

function uploadPhotos(id: string, files: File[]) {
  const form = new FormData();
  files.forEach((file) => form.append("photos", file));
  return api
    .post<Photo[]>(`${item(id)}/photos`, form, { timeout: UPLOAD_TIMEOUT })
    .then((response) => response.data);
}

export const animalsApi = {
  list: (params?: ListParams) =>
    api.get<Paginated<Animal>>(COLLECTION, handleConfig(params)).then((response) => response.data),

  get: (id: string) => api.get<Animal>(item(id)).then((response) => response.data),

  /** Cria a ficha e, em seguida, envia as fotos escolhidas no formulário. */
  create: async ({ photos, ...input }: AnimalCreateInput) => {
    const animal = (await api.post<Animal>(COLLECTION, input)).data;
    if (photos.length === 0) return animal;
    try {
      return { ...animal, photos: await uploadPhotos(animal.id, photos) };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      throw new ApiError(
        `${animal.name} foi salvo(a), mas as fotos não foram enviadas. ${reason} Abra a ficha para tentar de novo.`,
      );
    }
  },

  update: (id: string, input: AnimalInput) =>
    api.put<Animal>(item(id), input).then((response) => response.data),

  remove: (id: string) => api.delete<void>(item(id)).then(() => undefined),

  changeStatus: (id: string, input: StatusChangeInput) =>
    api.post<Animal>(`${item(id)}/status`, input).then((response) => response.data),

  history: (id: string) =>
    api.get<StatusChange[]>(`${item(id)}/history`).then((response) => response.data),

  uploadPhotos,

  reorderPhotos: (id: string, ids: string[]) =>
    api.put<Photo[]>(`${item(id)}/photos/order`, { ids }).then((response) => response.data),

  deletePhoto: (id: string, photoId: string) =>
    api.delete<void>(`${item(id)}/photos/${encodeURIComponent(photoId)}`).then(() => undefined),

  vaccines: {
    list: (animalId: string) =>
      api.get<Vaccine[]>(`${item(animalId)}/vaccines`).then((response) => response.data),
    create: (animalId: string, input: VaccineInput) =>
      api.post<Vaccine>(`${item(animalId)}/vaccines`, input).then((response) => response.data),
    update: (animalId: string, vaccineId: string, input: VaccineInput) =>
      api
        .put<Vaccine>(`${item(animalId)}/vaccines/${encodeURIComponent(vaccineId)}`, input)
        .then((response) => response.data),
    remove: (animalId: string, vaccineId: string) =>
      api
        .delete<void>(`${item(animalId)}/vaccines/${encodeURIComponent(vaccineId)}`)
        .then(() => undefined),
  },
};
