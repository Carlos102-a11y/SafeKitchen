import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";
import type {
  Session,
  User,
} from "@supabase/supabase-js";

import {
  chegouPorLinkDeRecuperacao,
  supabase,
} from "../lib/supabase";

import { urlRedefinicaoSenha } from "../lib/urlsAuth";

interface AuthResult {
  error: string | null;
}

interface CadastroResult {
  error: string | null;
  precisaConfirmarEmail: boolean;
}

export interface ResultadoRecuperacao {
  status: "enviado" | "limite" | "email_invalido" | "erro";
}

export type ResultadoAtualizacaoSenha =
  | { status: "ok" }
  | { status: "senha_fraca"; motivos: string[] }
  | {
      status:
        | "mesma_senha"
        | "sessao_invalida"
        | "limite"
        | "erro";
    };

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  recuperacaoPendente: boolean;

  entrar: (
    email: string,
    senha: string
  ) => Promise<AuthResult>;

  cadastrar: (
    nome: string,
    empresa: string,
    cargo: string,
    email: string,
    senha: string
  ) => Promise<CadastroResult>;

  sair: () => Promise<AuthResult>;

  solicitarRecuperacao: (
    email: string
  ) => Promise<ResultadoRecuperacao>;

  atualizarSenha: (
    novaSenha: string
  ) => Promise<ResultadoAtualizacaoSenha>;

  concluirRecuperacao: () => Promise<void>;

  cancelarRecuperacao: () => Promise<AuthResult>;
}

/* Marcador NÃO sensível: só indica que a recuperação está em andamento nesta aba. */
const CHAVE_RECUPERACAO = "sk_recuperacao_pendente";

function lerMarcadorRecuperacao() {
  try {
    return (
      window.sessionStorage.getItem(CHAVE_RECUPERACAO) === "1"
    );
  } catch {
    return false;
  }
}

function gravarMarcadorRecuperacao(ativo: boolean) {
  try {
    if (ativo) {
      window.sessionStorage.setItem(CHAVE_RECUPERACAO, "1");
    } else {
      window.sessionStorage.removeItem(CHAVE_RECUPERACAO);
    }
  } catch {
    /* armazenamento indisponível: o fluxo segue pelo estado em memória */
  }
}

const AuthContext =
  createContext<AuthContextType | null>(
    null
  );

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [
    session,
    setSession,
  ] = useState<Session | null>(
    null
  );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    recuperacaoPendente,
    setRecuperacaoPendente,
  ] = useState(
    () =>
      chegouPorLinkDeRecuperacao ||
      lerMarcadorRecuperacao()
  );

  useEffect(() => {
    if (chegouPorLinkDeRecuperacao) {
      gravarMarcadorRecuperacao(true);
    }
  }, []);

  useEffect(() => {
    const {
      data: {
        subscription,
      },
    } =
      supabase.auth.onAuthStateChange(
        (evento, novaSession) => {
          setSession(
            novaSession
          );

          setLoading(
            false
          );

          if (evento === "PASSWORD_RECOVERY") {
            gravarMarcadorRecuperacao(true);
            setRecuperacaoPendente(true);
          }

          if (evento === "SIGNED_OUT") {
            gravarMarcadorRecuperacao(false);
            setRecuperacaoPendente(false);
          }
        }
      );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  /* Sem sessão após o carregamento, não há recuperação em andamento. */
  useEffect(() => {
    if (!loading && session === null && recuperacaoPendente) {
      gravarMarcadorRecuperacao(false);
      setRecuperacaoPendente(false);
    }
  }, [loading, session, recuperacaoPendente]);

  async function entrar(
    email: string,
    senha: string
  ): Promise<AuthResult> {
    const {
      error,
    } =
      await supabase.auth.signInWithPassword({
        email:
          email
            .trim()
            .toLowerCase(),
        password:
          senha,
      });

    return {
      error:
        error?.message ??
        null,
    };
  }

  async function cadastrar(
    nome: string,
    empresa: string,
    cargo: string,
    email: string,
    senha: string
  ): Promise<CadastroResult> {
    const {
      data,
      error,
    } =
      await supabase.auth.signUp({
        email:
          email
            .trim()
            .toLowerCase(),
        password:
          senha,
        options: {
          data: {
            full_name:
              nome.trim(),
            company:
              empresa.trim(),
            role:
              cargo.trim(),
          },
        },
      });

    return {
      error:
        error?.message ??
        null,
      precisaConfirmarEmail:
        !data.session &&
        !error,
    };
  }

  async function sair(): Promise<AuthResult> {
    const {
      error,
    } =
      await supabase.auth.signOut({
        scope: "local",
      });

    return {
      error:
        error?.message ??
        null,
    };
  }

  async function solicitarRecuperacao(
    email: string
  ): Promise<ResultadoRecuperacao> {
    const { error } =
      await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: urlRedefinicaoSenha() }
      );

    if (!error) {
      return { status: "enviado" };
    }

    /* Nunca registrar o e-mail nem links: só código e status. */
    console.error(
      "Recuperação de senha (solicitação):",
      error.status,
      error.code
    );

    if (
      error.status === 429 ||
      error.code === "over_email_send_rate_limit" ||
      error.code === "over_request_rate_limit"
    ) {
      return { status: "limite" };
    }

    if (
      error.code === "validation_failed" ||
      error.code === "email_address_invalid"
    ) {
      return { status: "email_invalido" };
    }

    return { status: "erro" };
  }

  async function atualizarSenha(
    novaSenha: string
  ): Promise<ResultadoAtualizacaoSenha> {
    const { error } =
      await supabase.auth.updateUser({
        password: novaSenha,
      });

    if (!error) {
      return { status: "ok" };
    }

    console.error(
      "Recuperação de senha (atualização):",
      error.status,
      error.code
    );

    if (error.code === "weak_password") {
      const motivos =
        "reasons" in error && Array.isArray(error.reasons)
          ? error.reasons.filter(
              (motivo): motivo is string =>
                typeof motivo === "string"
            )
          : [];

      return { status: "senha_fraca", motivos };
    }

    if (error.code === "same_password") {
      return { status: "mesma_senha" };
    }

    if (
      error.status === 401 ||
      error.status === 403 ||
      error.code === "session_not_found" ||
      error.code === "session_expired" ||
      error.code === "no_authorization"
    ) {
      return { status: "sessao_invalida" };
    }

    if (error.status === 429) {
      return { status: "limite" };
    }

    return { status: "erro" };
  }

  async function concluirRecuperacao(): Promise<void> {
    gravarMarcadorRecuperacao(false);
    setRecuperacaoPendente(false);

    const global = await supabase.auth.signOut({
      scope: "global",
    });

    if (global.error) {
      await supabase.auth.signOut({ scope: "local" });
    }
  }

  async function cancelarRecuperacao(): Promise<AuthResult> {
    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (!error) {
      gravarMarcadorRecuperacao(false);
      setRecuperacaoPendente(false);
    }

    return { error: error?.message ?? null };
  }

  const user =
    session?.user ??
    null;

  const value =
    useMemo(
      () => ({
        session,
        user,
        loading,
        recuperacaoPendente,
        entrar,
        cadastrar,
        sair,
        solicitarRecuperacao,
        atualizarSenha,
        concluirRecuperacao,
        cancelarRecuperacao,
      }),
      [
        session,
        user,
        loading,
        recuperacaoPendente,
      ]
    );

  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto =
    useContext(
      AuthContext
    );

  if (!contexto) {
    throw new Error(
      "useAuth deve ser utilizado dentro de AuthProvider."
    );
  }

  return contexto;
}