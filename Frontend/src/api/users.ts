import { api } from "./client";
import type { ListParams, Paginated, User, UserInput } from "./types";
import { handleConfig } from "./utils/handleConfig";

const COLLECTION = "/users";
const item = (id: string) => `${COLLECTION}/${encodeURIComponent(id)}`;

export const usersApi = {
  list: (params?: ListParams) =>
    api.get<Paginated<User>>(COLLECTION, handleConfig(params)).then((response) => response.data),
  get: (id: string) => api.get<User>(item(id)).then((response) => response.data),
  create: (input: UserInput) => api.post<User>(COLLECTION, input).then((response) => response.data),
  update: (id: string, input: UserInput) =>
    api.put<User>(item(id), input).then((response) => response.data),
  remove: (id: string) => api.delete<void>(item(id)).then(() => undefined),
};
