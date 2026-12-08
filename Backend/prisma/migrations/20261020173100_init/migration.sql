-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'VOLUNTEER');

-- CreateEnum
CREATE TYPE "Species" AS ENUM ('CAO', 'GATO');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('MACHO', 'FEMEA', 'DESCONHECIDO');

-- CreateEnum
CREATE TYPE "AgeUnit" AS ENUM ('MESES', 'ANOS');

-- CreateEnum
CREATE TYPE "Size" AS ENUM ('PEQUENO', 'MEDIO', 'GRANDE');

-- CreateEnum
CREATE TYPE "VaccinationStatus" AS ENUM ('EM_DIA', 'PARCIAL', 'NAO_VACINADO', 'DESCONHECIDO');

-- CreateEnum
CREATE TYPE "AnimalStatus" AS ENUM ('DISPONIVEL', 'ADOTADO', 'INDISPONIVEL');

-- CreateEnum
CREATE TYPE "UnavailableReason" AS ENUM ('OBITO', 'DESAPARECIMENTO');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('PAGE_VIEW', 'WHATSAPP_CLICK', 'SHARE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'VOLUNTEER',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Animal" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "species" "Species" NOT NULL,
    "sex" "Sex" NOT NULL DEFAULT 'DESCONHECIDO',
    "ageValue" INTEGER,
    "ageUnit" "AgeUnit" NOT NULL DEFAULT 'ANOS',
    "size" "Size" NOT NULL,
    "vaccination" "VaccinationStatus" NOT NULL DEFAULT 'DESCONHECIDO',
    "neutered" BOOLEAN NOT NULL DEFAULT false,
    "temperament" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "behaviorNotes" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "status" "AnimalStatus" NOT NULL DEFAULT 'DISPONIVEL',
    "unavailableReason" "UnavailableReason",
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "needsSponsorship" BOOLEAN NOT NULL DEFAULT false,
    "sponsorshipNeeds" TEXT NOT NULL DEFAULT '',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Animal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Photo" (
    "id" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "thumbName" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusChange" (
    "id" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "fromStatus" "AnimalStatus",
    "toStatus" "AnimalStatus" NOT NULL,
    "reason" "UnavailableReason",
    "note" TEXT NOT NULL DEFAULT '',
    "changedById" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vaccine" (
    "id" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "appliedAt" DATE NOT NULL,
    "nextDoseAt" DATE,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vaccine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "orgName" TEXT NOT NULL,
    "whatsappNumber" TEXT NOT NULL DEFAULT '',
    "instagramUrl" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "about" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" SERIAL NOT NULL,
    "type" "EventType" NOT NULL,
    "page" TEXT NOT NULL,
    "animalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Animal_status_size_idx" ON "Animal"("status", "size");

-- CreateIndex
CREATE INDEX "Animal_status_needsSponsorship_idx" ON "Animal"("status", "needsSponsorship");

-- CreateIndex
CREATE INDEX "Photo_animalId_position_idx" ON "Photo"("animalId", "position");

-- CreateIndex
CREATE INDEX "StatusChange_animalId_changedAt_idx" ON "StatusChange"("animalId", "changedAt");

-- CreateIndex
CREATE INDEX "StatusChange_toStatus_changedAt_idx" ON "StatusChange"("toStatus", "changedAt");

-- CreateIndex
CREATE INDEX "Vaccine_animalId_appliedAt_idx" ON "Vaccine"("animalId", "appliedAt");

-- CreateIndex
CREATE INDEX "Event_type_createdAt_idx" ON "Event"("type", "createdAt");

-- CreateIndex
CREATE INDEX "Event_animalId_type_idx" ON "Event"("animalId", "type");

-- AddForeignKey
ALTER TABLE "Animal" ADD CONSTRAINT "Animal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusChange" ADD CONSTRAINT "StatusChange_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusChange" ADD CONSTRAINT "StatusChange_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vaccine" ADD CONSTRAINT "Vaccine_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
