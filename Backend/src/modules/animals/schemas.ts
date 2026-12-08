import {
  AgeUnit,
  AnimalStatus,
  Sex,
  Size,
  Species,
  UnavailableReason,
  VaccinationStatus,
} from "@prisma/client";
import { dateOnly, z } from "../../lib/validation.js";

/** Ficha do animal (RF01, RF06). Status fica fora: só muda pela rota de status. */
const animalFields = z.object({
  name: z.string().trim().min(1).max(80),
  species: z.nativeEnum(Species),
  sex: z.nativeEnum(Sex).default(Sex.DESCONHECIDO),
  ageValue: z.number().int().min(0).max(40).nullable().default(null),
  ageUnit: z.nativeEnum(AgeUnit).default(AgeUnit.ANOS),
  size: z.nativeEnum(Size),
  vaccination: z.nativeEnum(VaccinationStatus).default(VaccinationStatus.DESCONHECIDO),
  neutered: z.boolean().default(false),
  temperament: z
    .array(z.string().trim().min(1).max(40))
    .max(12)
    .default([])
    .transform((tags) => [...new Set(tags)]),
  behaviorNotes: z.string().trim().max(1000).default(""),
  description: z.string().trim().max(2000).default(""),
  needsSponsorship: z.boolean().default(false),
  sponsorshipNeeds: z.string().trim().max(1000).default(""),
});

type AnimalFields = z.infer<typeof animalFields>;

function checkSponsorship(value: AnimalFields, ctx: z.RefinementCtx) {
  if (value.needsSponsorship && !value.sponsorshipNeeds) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["sponsorshipNeeds"],
      message: "Descreva o tratamento ou a necessidade contínua.",
    });
  }
}

const statusFields = z.object({
  status: z.nativeEnum(AnimalStatus).default(AnimalStatus.DISPONIVEL),
  unavailableReason: z.nativeEnum(UnavailableReason).nullable().default(null),
});

function checkReason(
  value: { status: AnimalStatus; unavailableReason: UnavailableReason | null },
  ctx: z.RefinementCtx,
  path: string,
) {
  if (value.status === AnimalStatus.INDISPONIVEL && !value.unavailableReason) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [path],
      message: "Informe o motivo: óbito ou desaparecimento.",
    });
  }
}

export const animalUpdateSchema = animalFields.superRefine(checkSponsorship);

export const animalCreateSchema = animalFields.merge(statusFields).superRefine((value, ctx) => {
  checkSponsorship(value, ctx);
  checkReason(value, ctx, "unavailableReason");
});

/** RF04: troca de status com motivo quando Indisponível. */
export const statusChangeSchema = z
  .object({
    status: z.nativeEnum(AnimalStatus),
    reason: z.nativeEnum(UnavailableReason).nullable().default(null),
    note: z.string().trim().max(500).default(""),
  })
  .superRefine((value, ctx) =>
    checkReason({ status: value.status, unavailableReason: value.reason }, ctx, "reason"),
  );

export const photoOrderSchema = z.object({ ids: z.array(z.string().min(1)).min(1) });

export const vaccineSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    appliedAt: dateOnly,
    nextDoseAt: dateOnly.nullable().default(null),
    notes: z.string().trim().max(500).default(""),
  })
  .superRefine((value, ctx) => {
    if (value.nextDoseAt && value.nextDoseAt < value.appliedAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["nextDoseAt"],
        message: "A próxima dose deve ser depois da aplicação.",
      });
    }
  });
