import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { badRequest } from "./errors.js";
import { storage } from "./storage.js";

const LARGE = 1600;
const THUMB = 600;

export interface StoredPhoto {
  fileName: string;
  thumbName: string;
  width: number;
  height: number;
}

/**
 * Comprime a foto e gera a miniatura (RNF04). O `rotate()` aplica a
 * orientação EXIF antes de descartá-la; a saída do sharp não carrega
 * metadados, então localização GPS e dados da câmera são removidos (RNF05).
 */
export async function storeAnimalPhoto(animalId: string, input: Buffer): Promise<StoredPhoto> {
  let image: Sharp;
  try {
    image = sharp(input, { failOn: "error" }).rotate();
    await image.metadata();
  } catch {
    throw badRequest("Não foi possível ler a imagem. Envie uma foto JPG, PNG ou WebP.");
  }

  const large = await image
    .clone()
    .resize({ width: LARGE, height: LARGE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  const thumb = await image
    .clone()
    .resize({ width: THUMB, height: THUMB, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 72, mozjpeg: true })
    .toBuffer();

  const id = randomUUID();
  const folder = path.posix.join("animals", animalId);
  const fileName = path.posix.join(folder, `${id}.jpg`);
  const thumbName = path.posix.join(folder, `${id}-thumb.jpg`);

  await storage.put(fileName, large.data, "image/jpeg");
  try {
    await storage.put(thumbName, thumb, "image/jpeg");
  } catch (error) {
    await storage.remove([fileName]);
    throw error;
  }

  return { fileName, thumbName, width: large.info.width, height: large.info.height };
}

export const removeStoredFiles = (...objectPaths: string[]) => storage.remove(objectPaths);

export const removeAnimalFolder = (animalId: string) =>
  storage.removePrefix(path.posix.join("animals", animalId));

export const uploadUrl = (objectPath: string) => storage.publicUrl(objectPath);
