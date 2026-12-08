import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../config/env.js";
import { forbidden, unauthorized } from "../lib/errors.js";
import { hasPermission, ROLE_PERMISSIONS, type PermissionFlag } from "../lib/permissions.js";
import { prisma } from "../lib/prisma.js";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: string) {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

/**
 * Exige `Authorization: Bearer <token>`. O usuário é relido do banco a cada
 * requisição, então desativar uma conta ou mudar o papel vale na hora.
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw unauthorized("Faça login para continuar.");

  let userId: string;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload === "string" || !payload.sub) throw new Error("payload");
    userId = payload.sub;
  } catch {
    throw unauthorized();
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) throw unauthorized();

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    permissions: ROLE_PERMISSIONS[user.role],
  };
  next();
};

export const requirePermission =
  (flag: PermissionFlag): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !hasPermission(req.user.permissions, flag)) throw forbidden();
    next();
  };
