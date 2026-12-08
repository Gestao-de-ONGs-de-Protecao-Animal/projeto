import type { Settings } from "@/api/types";
import { formatPhone } from "@/utils/format";
import { yup } from "@/utils/validation";

export const settingsSchema = yup.object({
  orgName: yup.string().label("Nome da ONG").trim().required().max(120),
  whatsappNumber: yup
    .string()
    .label("WhatsApp")
    .trim()
    .default("")
    .test("phone", "Informe o número com DDD, ex.: (49) 99999-0000", (value) => {
      const digits = (value ?? "").replace(/\D/g, "");
      return digits === "" || (digits.length >= 10 && digits.length <= 13);
    }),
  instagramUrl: yup.string().label("Instagram").trim().default("").url().max(200),
  city: yup.string().label("Cidade").trim().default("").max(120),
  about: yup.string().label("Sobre a ONG").trim().default("").max(1500),
});

export type SettingsFormValues = yup.InferType<typeof settingsSchema>;

export const toSettingsFormValues = (settings: Settings): SettingsFormValues => ({
  ...settings,
  whatsappNumber: settings.whatsappNumber ? formatPhone(settings.whatsappNumber) : "",
});
