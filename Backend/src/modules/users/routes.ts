import bcrypt from "bcryptjs";
import { Router } from "express";
import { Prisma, Role } from "@prisma/client";
import { conflict } from "../../lib/errors.js";
import { envelope, parseListQuery } from "../../lib/pagination.js";
import { Permission } from "../../lib/permissions.js";
import { prisma } from "../../lib/prisma.js";
import { idParam, z } from "../../lib/validation.js";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { serializeUser } from "./serializer.js";

export const userRoutes = Router();
userRoutes.use(requireAuth, requirePermission(Permission.USERS_MANAGE));

const baseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  role: z.nativeEnum(Role),
  active: z.boolean().default(true),
});
const createSchema = baseSchema.extend({ password: z.string().min(8).max(72) });
const updateSchema = baseSchema.extend({
  password: z
    .string()
    .max(72)
    .optional()
    .transform((value) => (value ? value : undefined))
    .refine((value) => value === undefined || value.length >= 8, "Informe pelo menos 8 caracteres."),
});

userRoutes.get("/", async (req, res) => {
  const query = parseListQuery(req.query, {
    sortable: ["name", "email", "role", "createdAt"],
    defaultSort: "name",
  });
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip: query.skip,
      take: query.take,
    }),
    prisma.user.count({ where }),
  ]);
  res.json(envelope(rows.map(serializeUser), total, query));
});

userRoutes.get("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params);
  res.json(serializeUser(await prisma.user.findUniqueOrThrow({ where: { id } })));
});

userRoutes.post("/", async (req, res) => {
  const { password, ...data } = createSchema.parse(req.body);
  await assertEmailFree(data.email);
  const user = await prisma.user.create({
    data: { ...data, passwordHash: await bcrypt.hash(password, 12) },
  });
  res.status(201).json(serializeUser(user));
});

userRoutes.put("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params);
  const { password, ...data } = updateSchema.parse(req.body);
  const current = await prisma.user.findUniqueOrThrow({ where: { id } });
  await assertEmailFree(data.email, id);

  const losingAdmin = current.role === Role.ADMIN && (data.role !== Role.ADMIN || !data.active);
  if (losingAdmin) await assertAnotherAdmin(id);
  if (id === req.user!.id && !data.active) conflictSelf("desativar");

  const user = await prisma.user.update({
    where: { id },
    data: { ...data, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
  });
  res.json(serializeUser(user));
});

userRoutes.delete("/:id", async (req, res) => {
  const { id } = idParam.parse(req.params);
  if (id === req.user!.id) conflictSelf("remover");
  const current = await prisma.user.findUniqueOrThrow({ where: { id } });
  if (current.role === Role.ADMIN) await assertAnotherAdmin(id);
  await prisma.user.delete({ where: { id } });
  res.status(204).end();
});

async function assertEmailFree(email: string, exceptId?: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.id !== exceptId) {
    throw conflict("Já existe um usuário com esse e-mail.");
  }
}

async function assertAnotherAdmin(exceptId: string) {
  const others = await prisma.user.count({
    where: { role: Role.ADMIN, active: true, id: { not: exceptId } },
  });
  if (others === 0) throw conflict("A ONG precisa de pelo menos uma conta de coordenação ativa.");
}

function conflictSelf(action: string): never {
  throw conflict(`Você não pode ${action} a própria conta.`);
}
