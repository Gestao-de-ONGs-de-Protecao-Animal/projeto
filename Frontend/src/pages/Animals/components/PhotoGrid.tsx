import { Camera, ImagePlus, Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Spinner } from "@/components/common/Feedback";
import { cn } from "@/utils/cn";
import { compressImages } from "@/utils/image";

export const MAX_PHOTOS = 12;

export interface PhotoItem {
  id: string;
  src: string;
  pending?: boolean;
}

/**
 * RF02: fotos pela câmera ou galeria, comprimidas no aparelho antes do envio.
 * A primeira foto é a capa (usada no catálogo e no compartilhamento).
 */
export function PhotoGrid({
  photos,
  alt,
  onAdd,
  onRemove,
  onMakeCover,
}: {
  photos: PhotoItem[];
  alt: string;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onMakeCover: (id: string) => void;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const remaining = MAX_PHOTOS - photos.length;

  async function handleFiles(list: FileList | null, input: HTMLInputElement | null) {
    const files = Array.from(list ?? []).slice(0, remaining);
    if (input) input.value = "";
    if (files.length === 0) return;
    setProcessing(true);
    try {
      onAdd(await compressImages(files));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div>
      {photos.length > 0 && (
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <li key={photo.id} className="relative overflow-hidden rounded-2xl bg-input">
              <img
                src={photo.src}
                alt={`${alt} — foto ${index + 1}`}
                className={cn("aspect-square w-full object-cover", photo.pending && "opacity-60")}
              />
              {photo.pending && (
                <span className="absolute inset-0 grid place-items-center">
                  <Spinner className="size-8 text-card" />
                  <span className="sr-only">Enviando foto</span>
                </span>
              )}
              {index === 0 && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
                  <Star className="size-3" fill="currentColor" aria-hidden /> Capa
                </span>
              )}
              {!photo.pending && (
                <div className="absolute inset-x-2 bottom-2 flex justify-end gap-2">
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => onMakeCover(photo.id)}
                      aria-label={`Usar foto ${index + 1} como capa`}
                      className="grid size-10 place-items-center rounded-xl bg-card/95 shadow"
                    >
                      <Star className="size-4" aria-hidden />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemove(photo.id)}
                    aria-label={`Remover foto ${index + 1}`}
                    className="grid size-10 place-items-center rounded-xl bg-card/95 text-destructive shadow"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <button
            type="button"
            disabled={processing}
            onClick={() => cameraRef.current?.click()}
            className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-primary/50 bg-card text-sm font-bold hover:bg-primary/5 disabled:opacity-60"
          >
            {processing ? <Spinner className="size-6" /> : <Camera className="size-6 text-primary" aria-hidden />}
            Tirar foto
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => galleryRef.current?.click()}
            className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-primary/50 bg-card text-sm font-bold hover:bg-primary/5 disabled:opacity-60"
          >
            {processing ? <Spinner className="size-6" /> : <ImagePlus className="size-6 text-primary" aria-hidden />}
            Escolher da galeria
          </button>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(event) => handleFiles(event.target.files, event.target)} />
          <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp,image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(event) => handleFiles(event.target.files, event.target)} />
        </div>
      ) : (
        <p className="text-sm text-foreground/70">Limite de {MAX_PHOTOS} fotos atingido.</p>
      )}
      <p className="mt-2 text-xs text-foreground/60">
        As fotos são reduzidas automaticamente e a localização do celular é removida.
      </p>
    </div>
  );
}
