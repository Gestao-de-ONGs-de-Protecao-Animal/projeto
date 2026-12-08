import path from "node:path";

try {
  process.loadEnvFile();
} catch {
  // sem .env: usa apenas as variáveis do ambiente
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  return value;
}

const trimSlash = (url: string) => url.replace(/\/+$/, "");

const port = Number(process.env.PORT ?? 3333);
const frontendUrl = trimSlash(process.env.FRONTEND_URL ?? "http://localhost:6969");

/** Supabase quando SUPABASE_URL estiver definido; senão, pasta local. */
const storageDriver = (process.env.STORAGE_DRIVER ??
  (process.env.SUPABASE_URL ? "supabase" : "local")) as "supabase" | "local";
if (storageDriver !== "supabase" && storageDriver !== "local") {
  throw new Error('STORAGE_DRIVER deve ser "supabase" ou "local".');
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port,
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  publicApiUrl: trimSlash(process.env.PUBLIC_API_URL ?? `http://localhost:${port}`),
  frontendUrl,
  corsOrigins: (process.env.CORS_ORIGINS ?? frontendUrl)
    .split(",")
    .map((origin) => trimSlash(origin.trim()))
    .filter(Boolean),
  storageDriver,
  uploadDir: path.resolve(process.env.UPLOAD_DIR ?? "uploads"),
  supabase:
    storageDriver === "supabase"
      ? {
          url: trimSlash(required("SUPABASE_URL")),
          // chave secreta (sb_secret_… ou service_role): só no servidor, nunca no frontend
          secretKey: required("SUPABASE_SECRET_KEY"),
          bucket: process.env.SUPABASE_BUCKET ?? "animal-photos",
        }
      : { url: "", secretKey: "", bucket: "" },
};
