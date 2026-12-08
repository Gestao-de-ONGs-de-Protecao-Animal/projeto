import { api } from "./client";
import type { Settings, Stats } from "./types";

const COLLECTION = "/settings";

export const settingsApi = {
  get: () => api.get<Settings>(COLLECTION).then((response) => response.data),
  update: (input: Settings) => api.put<Settings>(COLLECTION, input).then((response) => response.data),
};

export const statsApi = {
  get: () => api.get<Stats>("/stats").then((response) => response.data),
};
