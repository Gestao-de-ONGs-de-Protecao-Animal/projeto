import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface LayoutState {
  /** Sidebar recolhida no desktop (persistida). */
  sidebarCollapsed: boolean;
  /** Drawer de navegação aberto no celular. */
  mobileNavOpen: boolean;
}

export const initialLayoutState: LayoutState = { sidebarCollapsed: false, mobileNavOpen: false };

const layoutSlice = createSlice({
  name: "layout",
  initialState: initialLayoutState,
  reducers: {
    sidebarToggled(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    mobileNavSet(state, action: PayloadAction<boolean>) {
      state.mobileNavOpen = action.payload;
    },
  },
});

export const { sidebarToggled, mobileNavSet } = layoutSlice.actions;
export default layoutSlice.reducer;
