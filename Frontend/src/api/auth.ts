import { api } from "./client";
import type { LoginInput, Session, User } from "./types";

const COLLECTION = "/auth";

export const authApi = {
  login: (input: LoginInput) =>
    api.post<Session>(`${COLLECTION}/login`, input).then((response) => response.data),
  me: () => api.get<User>(`${COLLECTION}/me`).then((response) => response.data),
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    api.put<void>(`${COLLECTION}/password`, input).then(() => undefined),
};
