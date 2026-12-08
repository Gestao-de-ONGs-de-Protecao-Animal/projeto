import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { animalRoutes } from "./modules/animals/routes.js";
import { authRoutes } from "./modules/auth/routes.js";
import { publicRoutes } from "./modules/public/routes.js";
import { settingsRoutes } from "./modules/settings/routes.js";
import { shareRoutes } from "./modules/share/routes.js";
import { statsRoutes } from "./modules/stats/routes.js";
import { userRoutes } from "./modules/users/routes.js";

// localhost, 127.0.0.1, [::1] e IPs de rede local (testar no celular), em qualquer porta
const LOCAL_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;

/** Produção: só CORS_ORIGINS. Desenvolvimento: também qualquer origem local. */
function allowOrigin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
  const allowed =
    !origin ||
    env.corsOrigins.includes(origin) ||
    (env.nodeEnv !== "production" && LOCAL_ORIGIN.test(origin));
  callback(null, allowed);
}

export function createApp() {
  const app = express();

  // atrás de proxy HTTPS (RNF05) o IP real vem no X-Forwarded-For
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(cors({ origin: allowOrigin }));
  app.use(express.json({ limit: "1mb" }));

  // só no armazenamento local; com Supabase as fotos saem direto do bucket.
  // Nomes de arquivo são únicos (UUID), então o cache pode ser longo.
  if (env.storageDriver === "local") {
    app.use(
      "/uploads",
      express.static(env.uploadDir, { maxAge: "30d", immutable: true, fallthrough: false }),
    );
  }

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", authRoutes);
  app.use("/users", userRoutes);
  app.use("/animals", animalRoutes);
  app.use("/settings", settingsRoutes);
  app.use("/stats", statsRoutes);
  app.use("/public", publicRoutes);
  app.use("/share", shareRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
