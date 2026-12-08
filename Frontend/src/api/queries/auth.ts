import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { authApi } from "../auth";
import { keys } from "../keys";
import type { LoginInput } from "../types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { sessionStarted, userRefreshed } from "@/store/slices/authSlice";

/** O erro de login aparece inline no formulário (silentError). */
export function useLogin() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    meta: { silentError: true },
    onSuccess: (session) => dispatch(sessionStarted(session)),
  });
}

/** Revalida o usuário logado (papel/permissões podem ter mudado). */
export function useRefreshMe() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.token);
  const query = useQuery({
    queryKey: keys.me,
    queryFn: authApi.me,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    if (query.data) dispatch(userRefreshed(query.data));
  }, [dispatch, query.data]);
  return query;
}

export function useChangePassword() {
  return useMutation({
    mutationFn: authApi.changePassword,
    meta: { successMessage: "Senha alterada.", silentError: true },
  });
}
