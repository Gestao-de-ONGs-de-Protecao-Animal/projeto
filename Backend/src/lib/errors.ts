/**
 * Erro HTTP com mensagem em pt-BR pronta para a tela.
 * O middleware de erro devolve `{ message, code, fields? }`.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code = "ERROR",
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, fields?: Record<string, string>) =>
  new HttpError(400, message, "BAD_REQUEST", fields);

export const unauthorized = (message = "Sessão expirada. Entre novamente.") =>
  new HttpError(401, message, "UNAUTHORIZED");

export const forbidden = (message = "Você não tem permissão para esta ação.") =>
  new HttpError(403, message, "FORBIDDEN");

export const notFound = (message = "Registro não encontrado.") =>
  new HttpError(404, message, "NOT_FOUND");

export const conflict = (message: string) => new HttpError(409, message, "CONFLICT");
