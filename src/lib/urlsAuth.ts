const ORIGEM_PRODUCAO = "https://safe-kitchen-psi.vercel.app";

const ORIGENS_PERMITIDAS = [
  ORIGEM_PRODUCAO,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

export const ROTA_REDEFINIR_SENHA = "/redefinir-senha";

export function urlRedefinicaoSenha() {
  const origem =
    typeof window !== "undefined" &&
    ORIGENS_PERMITIDAS.includes(window.location.origin)
      ? window.location.origin
      : ORIGEM_PRODUCAO;

  return `${origem}${ROTA_REDEFINIR_SENHA}`;
}