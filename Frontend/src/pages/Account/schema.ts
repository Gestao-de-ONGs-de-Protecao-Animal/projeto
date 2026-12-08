import { yup } from "@/utils/validation";

export const passwordSchema = yup.object({
  currentPassword: yup.string().label("Senha atual").required(),
  newPassword: yup.string().label("Nova senha").required().min(8).max(72),
  confirmPassword: yup
    .string()
    .label("Confirmação")
    .required()
    .oneOf([yup.ref("newPassword")], "As senhas não conferem"),
});

export type PasswordFormValues = yup.InferType<typeof passwordSchema>;

export const emptyPasswordValues: PasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};
