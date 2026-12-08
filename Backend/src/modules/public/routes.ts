import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AnimalStatus, EventType, Prisma, Size, Species } from "@prisma/client";
import { notFound } from "../../lib/errors.js";
import { envelope, parseListQuery } from "../../lib/pagination.js";
import { prisma } from "../../lib/prisma.js";
import { idParam, z } from "../../lib/validation.js";
import { serializePublicAnimal, withPhotos } from "../animals/serializer.js";
import { getSettings, serializeSettings } from "../settings/routes.js";

/** Rotas sem login: catálogo (RF07), apadrinhamento (RF09) e página do animal (RF10). */
export const publicRoutes = Router();

const catalogFilters = z.object({
  size: z.nativeEnum(Size).optional().catch(undefined),
  species: z.nativeEnum(Species).optional().catch(undefined),
});

const listQuery = (query: Record<string, unknown>) =>
  parseListQuery(query, {
    sortable: ["createdAt", "name"],
    defaultSort: "createdAt",
    defaultOrder: "desc",
    defaultPageSize: 12,
    maxPageSize: 48,
  });

publicRoutes.get("/settings", async (_req, res) => {
  res.json(serializeSettings(await getSettings()));
});

/** RF07: somente animais disponíveis, com filtro por porte. */
publicRoutes.get("/animals", async (req, res) => {
  const query = listQuery(req.query);
  const where: Prisma.AnimalWhereInput = {
    status: AnimalStatus.DISPONIVEL,
    ...catalogFilters.parse(req.query),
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
  res.json(envelope(rows.map(serializePublicAnimal), total, query));
});

/** RF09: animais disponíveis que precisam de padrinho/madrinha. */
publicRoutes.get("/sponsorships", async (req, res) => {
  const query = listQuery(req.query);
  const where: Prisma.AnimalWhereInput = {
    status: AnimalStatus.DISPONIVEL,
    needsSponsorship: true,
    ...catalogFilters.parse(req.query),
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
  res.json(envelope(rows.map(serializePublicAnimal), total, query));
});

/**
 * RF10: ficha individual. Animais adotados continuam acessíveis (o link pode
 * ter sido compartilhado antes), mas o frontend mostra que já têm um lar.
 * Indisponíveis (óbito/desaparecimento) não são expostos.
 */
export async function findPublicAnimal(id: string) {
  const animal = await prisma.animal.findFirst({
    where: { id, status: { in: [AnimalStatus.DISPONIVEL, AnimalStatus.ADOTADO] } },
    include: {
      ...withPhotos,
      vaccines: { orderBy: { appliedAt: "desc" } },
    }
  });
  if (!animal) throw notFound("Animal não encontrado.");
  return animal;
}

publicRoutes.get("/animals/:id", async (req, res) => {
  const { id } = idParam.parse(req.params);
  res.json(serializePublicAnimal(await findPublicAnimal(id)));
});

const eventLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Muitas requisições.", code: "RATE_LIMIT" },
});

const eventSchema = z.object({
  type: z.nativeEnum(EventType),
  page: z.enum(["CATALOG", "SPONSORSHIP", "ANIMAL"]),
  animalId: z.string().min(1).max(40).nullable().default(null),
});

/** Contagem agregada de acessos e contatos (seção 7.2). Nada identifica o visitante. */
publicRoutes.post("/events", eventLimiter, async (req, res) => {
  const event = eventSchema.parse(req.body);
  const animalId = event.animalId
    ? ((await prisma.animal.findUnique({ where: { id: event.animalId }, select: { id: true } }))
        ?.id ?? null)
    : null;
  await prisma.event.create({ data: { ...event, animalId } });
  res.status(204).end();
});
