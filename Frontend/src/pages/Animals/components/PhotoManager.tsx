import { useState } from "react";
import { useDeletePhoto, useReorderPhotos, useUploadPhotos } from "@/api/queries/animals";
import { isTempId } from "@/api/queries/createCrudQueries";
import type { Animal } from "@/api/types";
import { ConfirmDialog } from "@/components/common/Modal";
import { photoAlt } from "@/utils/format";
import { PhotoGrid } from "./PhotoGrid";

/** RF03: fotos de um animal já cadastrado — cada ação é salva na hora. */
export function PhotoManager({ animal }: { animal: Animal }) {
  const upload = useUploadPhotos(animal.id);
  const reorder = useReorderPhotos(animal.id);
  const remove = useDeletePhoto(animal.id);
  const [toRemove, setToRemove] = useState<string | null>(null);

  return (
    <>
      <PhotoGrid
        alt={photoAlt(animal)}
        photos={animal.photos.map((photo) => ({ id: photo.id, src: photo.thumbUrl, pending: isTempId(photo.id) }))}
        onAdd={(files) => upload.mutate(files)}
        onRemove={setToRemove}
        onMakeCover={(id) =>
          reorder.mutate([id, ...animal.photos.map((photo) => photo.id).filter((photoId) => photoId !== id)])
        }
      />
      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={() => toRemove && remove.mutate(toRemove)}
        title="Remover foto?"
        description="A foto sai do catálogo e não pode ser recuperada."
        confirmLabel="Remover"
        danger
      />
    </>
  );
}
