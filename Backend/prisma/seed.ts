/**
 * Cria a conta de coordenação, as configurações padrão e, num banco vazio,
 * alguns animais de exemplo com fotos. Pode ser executado mais de uma vez.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { PrismaClient, Role, type Prisma } from "@prisma/client";
import { storeAnimalPhoto } from "../src/lib/images.js";
import { storage } from "../src/lib/storage.js";

const prisma = new PrismaClient();
const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), "seed-assets");

type SampleAnimal = Omit<Prisma.AnimalCreateInput, "createdBy"> & { photo: string };

const samples: SampleAnimal[] = [
  {
    name: "Thor",
    species: "CAO",
    sex: "MACHO",
    ageValue: 8,
    ageUnit: "MESES",
    size: "MEDIO",
    vaccination: "EM_DIA",
    neutered: true,
    temperament: ["Brincalhão", "Sociável com cães", "Bom com crianças"],
    behaviorNotes: "Cheio de energia, adora passeios e aprende comandos rápido.",
    description: "Resgatado ainda filhote perto do centro. Ideal para uma família ativa.",
    photo: "thor.jpg",
  },
  {
    name: "Mia",
    species: "GATO",
    sex: "FEMEA",
    ageValue: 2,
    ageUnit: "ANOS",
    size: "PEQUENO",
    vaccination: "EM_DIA",
    neutered: true,
    temperament: ["Dócil", "Calma"],
    behaviorNotes: "Tranquila, gosta de colo e de ambientes silenciosos.",
    description: "Gatinha carinhosa, se adapta bem a apartamento.",
    needsSponsorship: true,
    sponsorshipNeeds: "Tratamento contínuo de dermatite: medicação e banhos terapêuticos mensais.",
    photo: "mia.jpg",
  },
  {
    name: "Bobi",
    species: "CAO",
    sex: "MACHO",
    ageValue: 1,
    ageUnit: "ANOS",
    size: "MEDIO",
    vaccination: "PARCIAL",
    neutered: false,
    temperament: ["Carinhoso", "Curioso"],
    behaviorNotes: "Muito apegado às pessoas; ainda aprendendo a passear na guia.",
    description: "Companheiro e curioso, ótimo para quem tem quintal.",
    needsSponsorship: true,
    sponsorshipNeeds: "Remédios periódicos para sarna até completar o tratamento.",
    photo: "bobi.jpg",
  },
];

async function main() {
  await storage.init();
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@exemplo.org").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "defina-uma-senha-forte";
  const name = process.env.SEED_ADMIN_NAME ?? "Coordenação";

  const admin = await prisma.user.upsert({
    where: { email },
    create: { name, email, role: Role.ADMIN, passwordHash: await bcrypt.hash(password, 12) },
    update: {},
  });
  console.log(`Coordenação: ${email}`);

  await prisma.setting.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      orgName: "Cão Cidadão Chapecó",
      city: "Chapecó - SC",
      whatsappNumber: "",
      about: "ONG de proteção animal que resgata, cuida e encontra lares responsáveis para cães e gatos.",
    },
    update: {},
  });

  if ((await prisma.animal.count()) > 0) {
    console.log("Já existem animais cadastrados; exemplos não foram criados.");
    return;
  }

  for (const { photo, ...data } of samples) {
    const animal = await prisma.animal.create({
      data: {
        ...data,
        createdBy: { connect: { id: admin.id } },
        history: {
          create: {
            toStatus: "DISPONIVEL",
            note: "Cadastro do animal",
            changedById: admin.id,
          },
        },
      },
    });
    const stored = await storeAnimalPhoto(animal.id, await readFile(path.join(assets, photo)));
    await prisma.photo.create({ data: { ...stored, animalId: animal.id, position: 0 } });
    console.log(`Animal de exemplo: ${animal.name}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
