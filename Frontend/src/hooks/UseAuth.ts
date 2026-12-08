import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { sessionEnded } from "@/store/slices/authSlice";

export function useAuth() {
  const dispatch = useAppDispatch();
  const client = useQueryClient();
  const { token, user } = useAppSelector((state) => state.auth);

  const logout = useCallback(() => {
    dispatch(sessionEnded());
    client.clear();
  }, [client, dispatch]);

  return { token, user, isAuthenticated: Boolean(token && user), logout };
}
