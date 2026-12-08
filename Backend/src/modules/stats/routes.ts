import { Router } from "express";
import { AnimalStatus, EventType } from "@prisma/client";
import { Permission } from "../../lib/permissions.js";
import { prisma } from "../../lib/prisma.js";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { serializeStatusChange } from "../animals/serializer.js";

/** Painel inicial: totais, contatos e linha de base de acessos (seção 7). */
export const statsRoutes = Router();
statsRoutes.use(requireAuth, requirePermission(Permission.STATS_VIEW));

const DAY = 24 * 60 * 60 * 1000;

statsRoutes.get("/", async (_req, res) => {
  const since = new Date(Date.now() - 30 * DAY);

  const [byStatus, sponsorship, adoptions30, events30, recent, topViews] = await Promise.all([
    prisma.animal.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.animal.count({ where: { status: AnimalStatus.DISPONIVEL, needsSponsorship: true } }),
    prisma.statusChange.count({
      where: { toStatus: AnimalStatus.ADOTADO, changedAt: { gte: since } },
    }),
    prisma.event.groupBy({
      by: ["type"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.statusChange.findMany({
      orderBy: { changedAt: "desc" },
      take: 8,
      include: {
        changedBy: { select: { id: true, name: true } },
        animal: { select: { id: true, name: true } },
      },
    }),
    prisma.event.groupBy({
      by: ["animalId"],
      where: { type: EventType.PAGE_VIEW, createdAt: { gte: since }, animalId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { animalId: "desc" } },
      take: 5,
    }),
  ]);

  const animals = Object.fromEntries(
    Object.values(AnimalStatus).map((status) => [
      status,
      byStatus.find((row) => row.status === status)?._count._all ?? 0,
    ]),
  ) as Record<AnimalStatus, number>;

  const events = Object.fromEntries(
    Object.values(EventType).map((type) => [
      type,
      events30.find((row) => row.type === type)?._count._all ?? 0,
    ]),
  ) as Record<EventType, number>;

  const topIds = topViews.map((row) => row.animalId!).filter(Boolean);
  const topAnimals = await prisma.animal.findMany({
    where: { id: { in: topIds } },
    select: { id: true, name: true },
  });

  res.json({
    animals,
    sponsorship,
    adoptionsLast30Days: adoptions30,
    eventsLast30Days: events,
    mostViewed: topViews.map((row) => ({
      id: row.animalId,
      name: topAnimals.find((animal) => animal.id === row.animalId)?.name ?? "—",
      views: row._count._all,
    })),
    recentChanges: recent.map((change) => ({
      ...serializeStatusChange(change),
      animal: change.animal,
    })),
  });
});
