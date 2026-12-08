import { Router } from "express";
import type { Setting } from "@prisma/client";
import { Permission } from "../../lib/permissions.js";
import { prisma } from "../../lib/prisma.js";
import { z } from "../../lib/validation.js";
import { requireAuth, requirePermission } from "../../middleware/auth.js";

export const DEFAULT_ORG_NAME = "Cão Cidadão Chapecó";

export async function getSettings(): Promise<Setting> {
  return prisma.setting.upsert({
    where: { id: 1 },
    create: { id: 1, orgName: DEFAULT_ORG_NAME },
    update: {},
  });
}

export function serializeSettings(setting: Setting) {
  return {
    orgName: setting.orgName,
    whatsappNumber: setting.whatsappNumber,
    instagramUrl: setting.instagramUrl,
    city: setting.city,
    about: setting.about,
  };
}

/** Aceita "(49) 99999-0000" e guarda só dígitos com DDI 55 (formato do wa.me). */
const whatsapp = z
  .string()
  .trim()
  .transform((value) => {
    const digits = value.replace(/\D/g, "");
    return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  })
  .refine(
    (digits) => digits === "" || /^\d{12,15}$/.test(digits),
    "Informe o número com DDD, ex.: (49) 99999-0000.",
  );

const settingsSchema = z.object({
  orgName: z.string().trim().min(1).max(120),
  whatsappNumber: whatsapp,
  instagramUrl: z
    .string()
    .trim()
    .max(200)
    .refine((url) => url === "" || /^https?:\/\//.test(url), "Informe o link completo, com https://."),
  city: z.string().trim().max(120).default(""),
  about: z.string().trim().max(1500).default(""),
});

export const settingsRoutes = Router();
settingsRoutes.use(requireAuth);

settingsRoutes.get("/", async (_req, res) => {
  res.json(serializeSettings(await getSettings()));
});

settingsRoutes.put("/", requirePermission(Permission.SETTINGS_MANAGE), async (req, res) => {
  const data = settingsSchema.parse(req.body);
  await getSettings();
  const setting = await prisma.setting.update({ where: { id: 1 }, data });
  res.json(serializeSettings(setting));
});
