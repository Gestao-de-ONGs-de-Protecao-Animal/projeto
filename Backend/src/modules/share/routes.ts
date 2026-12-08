import { Router } from "express";
import { AnimalStatus } from "@prisma/client";
import { env } from "../../config/env.js";
import { idParam } from "../../lib/validation.js";
import { serializePublicAnimal } from "../animals/serializer.js";
import { findPublicAnimal } from "../public/routes.js";
import { getSettings } from "../settings/routes.js";

/**
 * RF10: link de compartilhamento. O frontend é uma SPA e não consegue montar
 * as meta tags Open Graph por animal, então este link devolve um HTML com
 * foto e nome (lidos pelo WhatsApp/redes sociais) e redireciona o visitante
 * para a página do animal no frontend.
 */
export const shareRoutes = Router();

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const SIZE_LABEL = { PEQUENO: "pequeno", MEDIO: "médio", GRANDE: "grande" } as const;
const SPECIES_LABEL = { CAO: "Cão", GATO: "Gato" } as const;

shareRoutes.get("/animais/:id", async (req, res) => {
  const { id } = idParam.parse(req.params);
  const frontUrl = `${env.frontendUrl}/animais/${encodeURIComponent(id)}`;

  let animal;
  try {
    animal = serializePublicAnimal(await findPublicAnimal(id));
  } catch {
    res.redirect(302, `${env.frontendUrl}/`);
    return;
  }
  const { orgName } = await getSettings();

  const title =
    animal.status === AnimalStatus.ADOTADO
      ? `${animal.name} já encontrou um lar! | ${orgName}`
      : `Conheça ${animal.name} | ${orgName}`;
  const summary = [
    `${SPECIES_LABEL[animal.species]} de porte ${SIZE_LABEL[animal.size]}`,
    animal.neutered ? "castrado(a)" : null,
    animal.temperament.slice(0, 3).join(", ") || null,
  ]
    .filter(Boolean)
    .join(" · ");
  const description = animal.needsSponsorship
    ? `${summary}. Precisa de padrinho ou madrinha: ${animal.sponsorshipNeeds}`
    : `${summary}. ${animal.description || "Disponível para adoção responsável."}`;
  const cover = animal.photos[0];

  const meta = [
    ["og:type", "website"],
    ["og:site_name", orgName],
    ["og:title", title],
    ["og:description", description.slice(0, 300)],
    ["og:url", `${env.publicApiUrl}/share/animais/${encodeURIComponent(id)}`],
    ["og:locale", "pt_BR"],
    ...(cover
      ? [
          ["og:image", cover.url],
          ["og:image:width", String(cover.width)],
          ["og:image:height", String(cover.height)],
          ["og:image:alt", `Foto de ${animal.name}`],
        ]
      : []),
  ]
    .map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}">`)
    .join("\n    ");

  res.set("Cache-Control", "public, max-age=300");
  res.type("html").send(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description.slice(0, 300))}">
    ${meta}
    <meta name="twitter:card" content="${cover ? "summary_large_image" : "summary"}">
    <link rel="canonical" href="${escapeHtml(frontUrl)}">
    <meta http-equiv="refresh" content="0; url=${escapeHtml(frontUrl)}">
  </head>
  <body>
    <p>Abrindo a página de ${escapeHtml(animal.name)}… <a href="${escapeHtml(frontUrl)}">Clique aqui</a> se não abrir.</p>
    <script>location.replace(${JSON.stringify(frontUrl).replace(/</g, "\\u003c")});</script>
  </body>
</html>`);
});
