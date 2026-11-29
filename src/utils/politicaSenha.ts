export const TAMANHO_MINIMO_SENHA = 8;

export interface RequisitosSenha {
  tamanho: boolean;
  letra: boolean;
  numero: boolean;
}

/* Mesma política usada hoje na tela de Cadastro. */
export function avaliarSenha(senha: string): RequisitosSenha {
  return {
    tamanho: senha.length >= TAMANHO_MINIMO_SENHA,
    letra: /[A-Za-zÀ-ÿ]/.test(senha),
    numero: /\d/.test(senha),
  };
}

export function senhaAtendeRequisitos(requisitos: RequisitosSenha) {
  return requisitos.tamanho && requisitos.letra && requisitos.numero;
}