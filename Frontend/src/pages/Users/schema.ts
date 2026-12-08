import type { User } from "@/api/types";
import { yup } from "@/utils/validation";

const ROLES = ["ADMIN", "VOLUNTEER"] as const;

const base = {
  name: yup.string().label("Nome").trim().required().max(120),
  email: yup.string().label("E-mail").trim().lowercase().required().email().max(160),
  role: yup.string().label("Papel").oneOf(ROLES).required(),
  active: yup.boolean().label("Conta ativa").required(),
};

export const createUserSchema = yup.object({
  ...base,
  password: yup.string().label("Senha inicial").required().min(8).max(72),
});

/** Na edição, a senha só muda se for preenchida. */
export const updateUserSchema = yup.object({
  ...base,
  password: yup
    .string()
    .label("Nova senha")
    .max(72)
    .transform((value) => (value === "" ? undefined : value))
    .min(8)
    .optional(),
});

export type UserFormValues = yup.InferType<typeof createUserSchema>;

export const emptyUserValues: UserFormValues = {
  name: "",
  email: "",
  role: "VOLUNTEER",
  active: true,
  password: "",
};

export const toUserFormValues = (user: User): UserFormValues => ({
  name: user.name,
  email: user.email,
  role: user.role,
  active: user.active,
  password: "",
});
