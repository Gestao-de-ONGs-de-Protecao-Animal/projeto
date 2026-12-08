import axios, { AxiosError } from "axios";
import { store } from "@/store";
import { sessionEnded } from "@/store/slices/authSlice";
import { API_URL } from "./config";

/**
 * Erro de API com mensagem em pt-BR pronta para a tela.
 * `fields` traz os erros de validação por campo, quando o backend os envia.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(message: string, status = 0, code = "ERROR", fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
  fields?: Record<string, string>;
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Requisição inválida.",
  401: "Sessão expirada. Entre novamente.",
  403: "Você não tem permissão para esta ação.",
  404: "Registro não encontrado.",
  409: "Conflito com dados existentes.",
  413: "Arquivo grande demais.",
  422: "Verifique os campos destacados.",
  429: "Muitas tentativas. Aguarde um pouco.",
};

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof AxiosError)) {
    return new ApiError("Erro inesperado. Tente novamente.");
  }
  if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
    return new ApiError("O servidor demorou para responder. Tente novamente.", 0, "TIMEOUT");
  }
  if (!error.response) {
    return new ApiError("Sem conexão com o servidor. Verifique sua internet.", 0, "NETWORK");
  }
  const { status, data } = error.response as { status: number; data?: ErrorBody };
  const message =
    data?.message ?? STATUS_MESSAGES[status] ?? "Erro no servidor. Tente novamente em instantes.";
  return new ApiError(message, status, data?.code ?? `HTTP_${status}`, data?.fields);
}

/** Único ponto com axios, `Authorization` e tratamento de erro. */
export const api = axios.create({ baseURL: API_URL, timeout: 30_000 });

api.interceptors.request.use((config) => {
  const { token } = store.getState().auth;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    // 401 com sessão ativa = token expirado/revogado: encerra a sessão
    if (apiError.status === 401 && store.getState().auth.token) {
      store.dispatch(sessionEnded());
    }
    return Promise.reject(apiError);
  },
);
