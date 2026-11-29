import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("As variáveis do Supabase não foram configuradas.");
}

/*
 * Lido ANTES de criar o cliente, que processa e remove a parte sensível da URL.
 * Guarda apenas indicadores (nunca tokens, códigos ou links).
 */
const parametrosIniciais =
  typeof window !== "undefined"
    ? `${window.location.search}${window.location.hash}`
    : "";

export const chegouPorLinkDeRecuperacao =
  /(?:^|[?#&])type=recovery(?:&|$)/.test(parametrosIniciais);

const codigoDeErro =
  /(?:^|[?#&])error_code=([A-Za-z0-9_]+)/.exec(parametrosIniciais) ??
  /(?:^|[?#&])error=([A-Za-z0-9_]+)/.exec(parametrosIniciais);

export const erroInicialDoLink = codigoDeErro ? codigoDeErro[1] : "";

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);