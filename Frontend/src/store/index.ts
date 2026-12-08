import { configureStore } from "@reduxjs/toolkit";
import { loadPersistedState, persistenceMiddleware } from "./persistence";
import auth from "./slices/authSlice";
import layout from "./slices/layoutSlice";
import toast from "./slices/toastSlice";

export const store = configureStore({
  reducer: { auth, layout, toast },
  preloadedState: loadPersistedState(),
  middleware: (getDefault) => getDefault().prepend(persistenceMiddleware.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
