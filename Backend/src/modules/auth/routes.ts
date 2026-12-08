import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { badRequest, HttpError, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { z } from "../../lib/validation.js";
import { requireAuth, signToken } from "../../middleware/auth.js";
import { serializeUser } from "../users/serializer.js";

export const authRoutes = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Muitas tentativas de login. Aguarde alguns minutos.", code: "RATE_LIMIT" },
});

const DUMMY_HASH = bcrypt.hashSync("senha-inexistente", 12);

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

authRoutes.post("/login", loginLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  // compara mesmo sem usuário, para o tempo de resposta não revelar quais e-mails existem
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new HttpError(401, "E-mail ou senha inválidos.", "INVALID_CREDENTIALS");
  if (!user.active) {
    throw new HttpError(403, "Esta conta está desativada. Fale com a coordenação.", "INACTIVE");
  }
  res.json({ token: signToken(user.id), user: serializeUser(user) });
});

authRoutes.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw notFound("Usuário não encontrado.");
  res.json(serializeUser(user));
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(72),
});

authRoutes.put("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = passwordSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw badRequest("Senha atual incorreta.", { currentPassword: "Senha atual incorreta." });
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12) },
  });
  res.status(204).end();
});
