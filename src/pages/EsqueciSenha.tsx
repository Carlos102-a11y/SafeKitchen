import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  CircleCheckBig,
  LoaderCircle,
  Mail,
} from "lucide-react";

import AuthShell from "../components/auth/AuthShell";

import { useAuth } from "../contexts/AuthContext";

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Intervalo apenas visual; a proteção real é a do Supabase. */
const ESPERA_SEGUNDOS = 60;

export default function EsqueciSenha() {
  const { solicitarRecuperacao } = useAuth();

  const campoEmail = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    campoEmail.current?.focus();
  }, []);

  useEffect(() => {
    if (espera <= 0) {
      return;
    }

    const temporizador = window.setTimeout(() => {
      setEspera((valor) => valor - 1);
    }, 1000);

    return () => {
      window.clearTimeout(temporizador);
    };
  }, [espera]);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (enviando || espera > 0) {
      return;
    }

    const valor = email.trim();

    if (!valor) {
      setErro("Informe o e-mail cadastrado.");
      campoEmail.current?.focus();
      return;
    }

    if (!FORMATO_EMAIL.test(valor)) {
      setErro(
        "Informe um e-mail em formato válido, por exemplo nome@empresa.com.br."
      );
      campoEmail.current?.focus();
      return;
    }

    setEnviando(true);
    setErro("");

    const resultado = await solicitarRecuperacao(valor);

    setEnviando(false);

    /* Resposta idêntica para sucesso e para limite: não revela se a conta existe. */
    if (resultado.status === "enviado" || resultado.status === "limite") {
      setConcluido(true);
      setEspera(ESPERA_SEGUNDOS);
      return;
    }

    if (resultado.status === "email_invalido") {
      setErro("O e-mail informado não é aceito. Confira o endereço digitado.");
      return;
    }

    setErro(
      "Não foi possível processar a solicitação agora. Verifique sua conexão e tente novamente em instantes."
    );
  }

  return (
    <AuthShell
      eyebrow="Recuperar acesso"
      titulo="Esqueceu sua senha?"
      descricao="Informe o e-mail da sua conta. Enviaremos as instruções para criar uma nova senha."
    >
      <form
        className="auth-login-form"
        onSubmit={(evento) => void enviar(evento)}
        noValidate
      >
        {concluido && (
          <div className="auth-login-info" role="status" aria-live="polite">
            <CircleCheckBig size={17} />

            <span>
              Se existir uma conta associada a este endereço, enviaremos um
              e-mail com as instruções para redefinir sua senha. Se você já
              solicitou há pouco, aguarde alguns minutos antes de pedir outro e
              confira também a caixa de spam.
            </span>
          </div>
        )}

        {erro && (
          <div className="auth-login-error" role="alert" aria-live="polite">
            {erro}
          </div>
        )}

        <div className="auth-login-field">
          <label htmlFor="esqueci-email">E-mail</label>

          <div className="auth-login-input-wrapper">
            <Mail size={17} className="auth-login-input-icon" />

            <input
              id="esqueci-email"
              ref={campoEmail}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nome@empresa.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={enviando}
              aria-invalid={erro !== ""}
            />
          </div>
        </div>

        <button
          type="submit"
          className="auth-login-submit"
          disabled={enviando || espera > 0}
        >
          {enviando ? (
            <LoaderCircle size={17} className="auth-login-spinner" />
          ) : (
            <ArrowRight size={17} />
          )}

          <span>
            {enviando
              ? "Enviando..."
              : espera > 0
                ? `Aguarde ${espera}s para reenviar`
                : concluido
                  ? "Reenviar instruções"
                  : "Enviar instruções"}
          </span>
        </button>
      </form>

      <div className="auth-login-access-link">
        <span>Lembrou a senha?</span>

        <Link to="/login">Voltar ao login</Link>
      </div>
    </AuthShell>
  );
}