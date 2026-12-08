import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Session, User } from "@/api/types";

export interface AuthState {
  token: string | null;
  user: User | null;
}

export const initialAuthState: AuthState = { token: null, user: null };

const authSlice = createSlice({
  name: "auth",
  initialState: initialAuthState,
  reducers: {
    sessionStarted(state, action: PayloadAction<Session>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    userRefreshed(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
    sessionEnded() {
      return initialAuthState;
    },
  },
});

export const { sessionStarted, userRefreshed, sessionEnded } = authSlice.actions;
export default authSlice.reducer;
