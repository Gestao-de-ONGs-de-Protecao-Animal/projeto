import { yup } from "@/utils/validation";

export const loginSchema = yup.object({
  email: yup.string().label("E-mail").trim().required().email(),
  password: yup.string().label("Senha").required(),
});

export type LoginFormValues = yup.InferType<typeof loginSchema>;

export const emptyLoginValues: LoginFormValues = { email: "", password: "" };
