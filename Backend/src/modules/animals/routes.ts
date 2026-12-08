import { Router } from "express";
import multer from "multer";
import { AnimalStatus, Prisma, Size, Species } from "@prisma/client";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import {
  removeAnimalFolder,
  removeStoredFiles,
  storeAnimalPhoto,
  type StoredPhoto,
} from "../../lib/images.js";
import { envelope, parseListQuery } from "../../lib/pagination.js";
import { Permission } from "../../lib/permissions.js";
import { prisma } from "../../lib/prisma.js";
import { idParam, z } from "../../lib/validation.js";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import {
  animalCreateSchema,
  animalUpdateSchema,
  photoOrderSchema,
  statusChangeSchema,
  vaccineSchema,
} from "./schemas.js";
import {
  photoOrder,
  withPhotos,
  serializeAnimal,
  serializePhoto,
  serializeStatusChange,
  serializeVaccine,
} from "./serializer.js";

export const animalRoutes = Router();
animalRoutes.use(requireAuth);

const MAX_PHOTOS = 12;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (ACCEPTED_TYPES.has(file.mimetype)) cb(null, true);
    else cb(badRequest("Envie fotos nos formatos JPG, PNG ou WebP."));
  },
});


async function findAnimal(id: string) {
  const animal = await prisma.animal.findUnique({ where: { id }, include: withPhotos });
  if (!animal) throw notFound("Animal não encontrado.");
  return animal;
}

const listFilters = z.object({
  q: z.string().trim().optional().catch(undefined),
  status: z.nativeEnum(AnimalStatus).optional().catch(undefined),
  size: z.nativeEnum(Size).optional().catch(undefined),
  species: z.nativeEnum(Species).optional().catch(undefined),
  sponsorship: z
    .enum(["true", "false"])
    .optional()
    .catch(undefined)
    .transform((value) => (value === undefined ? undefined : value === "true")),
});

// ---------------------------------------------------------------- ficha

animalRoutes.get("/", requirePermission(Permission.ANIMALS_VIEW), async (req, res) => {
  const query = parseListQuery(req.query, {
    sortable: ["name", "createdAt", "updatedAt", "status", "size", "statusChangedAt"],
    defaultSort: "createdAt",
    defaultOrder: "desc",
  });
  const filters = listFilters.parse(req.query);
  const where: Prisma.AnimalWhereInput = {
    status: filters.status,
    size: filters.size,
    species: filters.species,
    needsSponsorship: filters.sponsorship,
    ...(filters.q ? { name: { contains: filters.q, mode: "insensitive" } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.animal.findMany({
      where,
      include: withPhotos,
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: "asc" }],
      skip: query.skip,
      take: query.take,
    }),
    prisma.animal.count({ where }),
  ]);
  res.json(envelope(rows.map(serializeAnimal), total, query));
});

animalRoutes.get("/:id", requirePermission(Permission.ANIMALS_VIEW), async (req, res) => {
  const { id } = idParam.parse(req.params);
  res.json(serializeAnimal(await findAnimal(id)));
});

animalRoutes.post("/", requirePermission(Permission.ANIMALS_EDIT), async (req, res) => {
  const data = animalCreateSchema.parse(req.body);
  const unavailableReason = data.status === AnimalStatus.INDISPONIVEL ? data.unavailableReason : null;
  const animal = await prisma.animal.create({
    data: {
      ...data,
      unavailableReason,
      createdById: req.user!.id,
      history: {
        create: {
          fromStatus: null,
          toStatus: data.status,
          reason: unavailableReason,
          note: "Cadastro do animal",
          changedById: req.user!.id,
        },
      },
    },
    include: withPhotos,
  });
  res.status(201).json(serializeAnimal(animal));
});

animalRoutes.put("/:id", requirePermission(Permission.ANIMALS_EDIT), async (req, res) => {
  const { id } = idParam.parse(req.params);
  const data = animalUpdateSchema.parse(req.body);
  await findAnimal(id);
  const animal = await prisma.animal.update({ where: { id }, data, include: withPhotos });
  res.json(serializeAnimal(animal));
});

animalRoutes.delete("/:id", requirePermission(Permission.ANIMALS_DELETE), async (req, res) => {
  const { id } = idParam.parse(req.params);
  await findAnimal(id);
  await prisma.animal.delete({ where: { id } });
  await removeAnimalFolder(id);
  res.status(204).end();
});

// ---------------------------------------------------------------- status e histórico (RF04, RF05)

animalRoutes.post("/:id/status", requirePermission(Permission.STATUS_CHANGE), async (req, res) => {
  const { id } = idParam.parse(req.params);
  const { status, reason, note } = statusChangeSchema.parse(req.body);
  const current = await findAnimal(id);
  const nextReason = status === AnimalStatus.INDISPONIVEL ? reason : null;
  if (current.status === status && current.unavailableReason === nextReason) {
    throw conflict("O animal já está com esse status.");
  }

  const [animal] = await prisma.$transaction([
    prisma.animal.update({
      where: { id },
      data: { status, unavailableReason: nextReason, statusChangedAt: new Date() },
      include: withPhotos,
    }),
    prisma.statusChange.create({
      data: {
        animalId: id,
        fromStatus: current.status,
        toStatus: status,
        reason: nextReason,
        note,
        changedById: req.user!.id,
      },
    }),
  ]);
  res.json(serializeAnimal(animal));
});

animalRoutes.get("/:id/history", requirePermission(Permission.ANIMALS_VIEW), async (req, res) => {
  const { id } = idParam.parse(req.params);
  await findAnimal(id);
  const history = await prisma.statusChange.findMany({
    where: { animalId: id },
    include: { changedBy: { select: { id: true, name: true } } },
    orderBy: { changedAt: "desc" },
  });
  res.json(history.map(serializeStatusChange));
});

// ---------------------------------------------------------------- fotos (RF02, RF03)

animalRoutes.post(
  "/:id/photos",
  requirePermission(Permission.ANIMALS_EDIT),
  upload.array("photos", 10),
  async (req, res) => {
    const { id } = idParam.parse(req.params);
    const animal = await findAnimal(id);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) throw badRequest("Selecione pelo menos uma foto.");
    if (animal.photos.length + files.length > MAX_PHOTOS) {
      throw badRequest(`Cada animal pode ter até ${MAX_PHOTOS} fotos.`);
    }

    const stored: StoredPhoto[] = [];
    try {
      for (const file of files) stored.push(await storeAnimalPhoto(id, file.buffer));
    } catch (error) {
      await removeStoredFiles(...stored.flatMap((photo) => [photo.fileName, photo.thumbName]));
      throw error;
    }

    const start = animal.photos.reduce((max, photo) => Math.max(max, photo.position + 1), 0);
    await prisma.photo.createMany({
      data: stored.map((photo, index) => ({ ...photo, animalId: id, position: start + index })),
    });
    const photos = await prisma.photo.findMany({ where: { animalId: id }, ...photoOrder });
    res.status(201).json(photos.map(serializePhoto));
  },
);

/** Reordena as fotos; a primeira da lista vira a capa. */
animalRoutes.put(
  "/:id/photos/order",
  requirePermission(Permission.ANIMALS_EDIT),
  async (req, res) => {
    const { id } = idParam.parse(req.params);
    const { ids } = photoOrderSchema.parse(req.body);
    const animal = await findAnimal(id);
    const known = new Set(animal.photos.map((photo) => photo.id));
    if (ids.length !== known.size || ids.some((photoId) => !known.has(photoId))) {
      throw badRequest("A lista de fotos está desatualizada. Recarregue a página.");
    }
    await prisma.$transaction(
      ids.map((photoId, position) =>
        prisma.photo.update({ where: { id: photoId }, data: { position } }),
      ),
    );
    const photos = await prisma.photo.findMany({ where: { animalId: id }, ...photoOrder });
    res.json(photos.map(serializePhoto));
  },
);

animalRoutes.delete(
  "/:id/photos/:photoId",
  requirePermission(Permission.ANIMALS_EDIT),
  async (req, res) => {
    const { id, photoId } = z
      .object({ id: z.string().min(1), photoId: z.string().min(1) })
      .parse(req.params);
    const photo = await prisma.photo.findFirst({ where: { id: photoId, animalId: id } });
    if (!photo) throw notFound("Foto não encontrada.");
    await prisma.photo.delete({ where: { id: photoId } });
    await removeStoredFiles(photo.fileName, photo.thumbName);
    res.status(204).end();
  },
);

// ---------------------------------------------------------------- vacinas

const vaccineParams = z.object({ id: z.string().min(1), vaccineId: z.string().min(1) });

animalRoutes.get("/:id/vaccines", requirePermission(Permission.ANIMALS_VIEW), async (req, res) => {
  const { id } = idParam.parse(req.params);
  await findAnimal(id);
  const vaccines = await prisma.vaccine.findMany({
    where: { animalId: id },
    orderBy: { appliedAt: "desc" },
  });
  res.json(vaccines.map(serializeVaccine));
});

animalRoutes.post("/:id/vaccines", requirePermission(Permission.ANIMALS_EDIT), async (req, res) => {
  const { id } = idParam.parse(req.params);
  const data = vaccineSchema.parse(req.body);
  await findAnimal(id);
  const vaccine = await prisma.vaccine.create({ data: { ...data, animalId: id } });
  res.status(201).json(serializeVaccine(vaccine));
});

animalRoutes.put(
  "/:id/vaccines/:vaccineId",
  requirePermission(Permission.ANIMALS_EDIT),
  async (req, res) => {
    const { id, vaccineId } = vaccineParams.parse(req.params);
    const data = vaccineSchema.parse(req.body);
    const existing = await prisma.vaccine.findFirst({ where: { id: vaccineId, animalId: id } });
    if (!existing) throw notFound("Vacina não encontrada.");
    const vaccine = await prisma.vaccine.update({ where: { id: vaccineId }, data });
    res.json(serializeVaccine(vaccine));
  },
);

animalRoutes.delete(
  "/:id/vaccines/:vaccineId",
  requirePermission(Permission.ANIMALS_EDIT),
  async (req, res) => {
    const { id, vaccineId } = vaccineParams.parse(req.params);
    const { count } = await prisma.vaccine.deleteMany({ where: { id: vaccineId, animalId: id } });
    if (count === 0) throw notFound("Vacina não encontrada.");
    res.status(204).end();
  },
);
