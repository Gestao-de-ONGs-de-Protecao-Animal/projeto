/** URL da API. O Vite lê o .env só na inicialização: reinicie o `yarn dev` ao mudar. */
export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3333").replace(/\/+$/, "");
