import { keys } from "../keys";
import type { User, UserInput } from "../types";
import { usersApi } from "../users";
import { ROLE_PERMISSIONS_PREVIEW } from "@/utils/permissions";
import { createCrudQueries } from "./createCrudQueries";

const crud = createCrudQueries<User, UserInput>({
  keys: keys.users,
  api: usersApi,
  toOptimistic: ({ password: _password, ...input }, id) => {
    const now = new Date().toISOString();
    return {
      ...input,
      id,
      permissions: ROLE_PERMISSIONS_PREVIEW[input.role],
      createdAt: now,
      updatedAt: now,
    };
  },
  applyUpdate: (current, { password: _password, ...input }) => ({
    ...current,
    ...input,
    permissions: ROLE_PERMISSIONS_PREVIEW[input.role],
  }),
  messages: {
    created: "Usuário criado.",
    updated: "Usuário atualizado.",
    deleted: "Usuário removido.",
  },
});

export const useUsers = crud.useList;
export const useUser = crud.useDetail;
export const useCreateUser = crud.useCreate;
export const useUpdateUser = crud.useUpdate;
export const useDeleteUser = crud.useDelete;
