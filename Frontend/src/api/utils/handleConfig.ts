import type { AxiosRequestConfig } from "axios";
import type { ListParams } from "../types";

/**
 * Monta a config do axios a partir dos parâmetros de listagem, descartando
 * filtros vazios para não poluir a query string nem a chave de cache.
 */
export function handleConfig(
  params?: ListParams,
  config: AxiosRequestConfig = {},
): AxiosRequestConfig {
  return { ...config, params: cleanParams(params) };
}

export function cleanParams(params?: ListParams): ListParams | undefined {
  if (!params) return undefined;
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  return entries.length ? (Object.fromEntries(entries) as ListParams) : undefined;
}
