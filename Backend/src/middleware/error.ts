import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import multer from "multer";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors.js";
import { fieldErrors } from "../lib/validation.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "Rota não encontrada.", code: "NOT_FOUND" });
};

const MULTER_MESSAGES: Partial<Record<multer.ErrorCode, string>> = {
  LIMIT_FILE_SIZE: "Cada foto pode ter no máximo 15 MB.",
  LIMIT_FILE_COUNT: "Envie no máximo 10 fotos por vez.",
  LIMIT_UNEXPECTED_FILE: "Campo de arquivo inesperado.",
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, code: err.code, fields: err.fields });
    return;
  }
  if (err instanceof ZodError) {
    res.status(422).json({
      message: "Verifique os campos destacados.",
      code: "VALIDATION",
      fields: fieldErrors(err),
    });
    return;
  }
  if (err instanceof multer.MulterError) {
    res.status(413).json({
      message: MULTER_MESSAGES[err.code] ?? "Não foi possível receber o arquivo.",
      code: err.code,
    });
    return;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({ message: "Já existe um registro com esse valor.", code: "CONFLICT" });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ message: "Registro não encontrado.", code: "NOT_FOUND" });
      return;
    }
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ message: "Corpo da requisição inválido.", code: "BAD_REQUEST" });
    return;
  }
  // erros do próprio express (ex.: arquivo inexistente em /uploads)
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    const message = err.status === 404 ? "Arquivo não encontrado." : "Requisição inválida.";
    res.status(err.status).json({ message, code: "HTTP_" + err.status });
    return;
  }

  console.error(err);
  res.status(500).json({
    message: "Erro interno. Tente novamente em instantes.",
    code: "INTERNAL",
  });
};
