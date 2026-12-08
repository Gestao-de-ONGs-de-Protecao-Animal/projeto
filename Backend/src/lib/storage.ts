import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";

/**
 * Armazenamento das fotos. Em produção, Supabase Storage (bucket público);
 * para desenvolvimento offline, a pasta local `UPLOAD_DIR` servida em /uploads.
 * Os caminhos gravados no banco são relativos (ex.: animals/<id>/<uuid>.jpg)
 * e independem do driver.
 */
export interface StorageDriver {
  readonly name: "supabase" | "local";
  init(): Promise<void>;
  put(objectPath: string, data: Buffer, contentType: string): Promise<void>;
  remove(objectPaths: string[]): Promise<void>;
  removePrefix(prefix: string): Promise<void>;
  publicUrl(objectPath: string): string;
}

const ONE_YEAR = String(365 * 24 * 60 * 60);

function supabaseDriver(): StorageDriver {
  const { url, secretKey, bucket } = env.supabase;
  const client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const files = () => client.storage.from(bucket);

  return {
    name: "supabase",

    /** Cria o bucket público na primeira execução. */
    async init() {
      const { data } = await client.storage.getBucket(bucket);
      if (data) return;
      const { error } = await client.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: "5MB",
        allowedMimeTypes: ["image/jpeg"],
      });
      if (error && !/already exists/i.test(error.message)) {
        throw new Error(`Não foi possível criar o bucket "${bucket}": ${error.message}`);
      }
    },

    async put(objectPath, data, contentType) {
      // nomes são UUID: o conteúdo nunca muda, então o cache pode ser longo
      const { error } = await files().upload(objectPath, data, {
        contentType,
        cacheControl: ONE_YEAR,
        upsert: false,
      });
      if (error) throw new Error(`Falha ao enviar foto ao Storage: ${error.message}`);
    },

    async remove(objectPaths) {
      if (objectPaths.length === 0) return;
      const { error } = await files().remove(objectPaths);
      if (error) console.error("Falha ao remover fotos do Storage:", error.message);
    },

    async removePrefix(prefix) {
      const { data, error } = await files().list(prefix, { limit: 1000 });
      if (error) {
        console.error("Falha ao listar fotos do Storage:", error.message);
        return;
      }
      await this.remove(data.map((file) => path.posix.join(prefix, file.name)));
    },

    publicUrl(objectPath) {
      return `${url}/storage/v1/object/public/${bucket}/${objectPath}`;
    },
  };
}

function localDriver(): StorageDriver {
  const resolve = (objectPath: string) => path.join(env.uploadDir, objectPath);
  return {
    name: "local",
    async init() {
      await mkdir(env.uploadDir, { recursive: true });
    },
    async put(objectPath, data) {
      await mkdir(path.dirname(resolve(objectPath)), { recursive: true });
      await writeFile(resolve(objectPath), data);
    },
    async remove(objectPaths) {
      await Promise.all(objectPaths.map((file) => rm(resolve(file), { force: true })));
    },
    async removePrefix(prefix) {
      await rm(resolve(prefix), { recursive: true, force: true });
    },
    publicUrl(objectPath) {
      return `${env.publicApiUrl}/uploads/${objectPath}`;
    },
  };
}

export const storage: StorageDriver = env.storageDriver === "supabase" ? supabaseDriver() : localDriver();
