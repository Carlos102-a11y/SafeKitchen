import { useEffect, useRef, useState } from "react";

import type { FormEvent } from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  Check,
  CircleCheckBig,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
} from "lucide-react";

import AuthShell from "../components/auth/AuthShell";

import { useAuth } from "../contexts/AuthContext";

import { erroInicialDoLink } from "../lib/supabase";

import {
  TAMANHO_MINIMO_SENHA,
  avaliarSenha,
  senhaAtendeRequisitos,
} from "../utils/politicaSenha";

function mensagemErroLink(codigo: string) {
  if (codigo === "otp_expired") {
    return "Este link expirou ou já foi utilizado. Solicite um novo link de recuperação.";
  }

  return "Este link de recuperação é inválido. Solicite um novo link.";
}

function motivosSenhaFraca(motivos: string[]) {
  const itens: string[] = [];

  if (motivos.includes("length")) {
    itens.push("A senha é menor do que o mínimo exigido pelo sistema.");
  }

  if (motivos.includes("characters")) {
    itens.push(
      "A senha não contém todos os tipos de caracteres exigidos pelo sistema."
    );
  }

  if (motivos.includes("pwned")) {
    itens.push("Esta senha apareceu em vazamentos conhecidos. Escolha outra.");
  }

  if (itens.length === 0) {
    itens.push("A senha não atende à política de segurança do sistema.");
  }

  return itens;
}

export default function RedefinirSenha() {
  const navigate = useNavigate();

  const {
    session,
    loading,
    recuperacaoPendente,
    atualizarSenha,
    concluirRecuperacao,
    cancelarRecuperacao,
  } = useAuth();

  const campoSenha = useRef<HTMLInputElement>(null);

  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const linkValido = session !== null && recuperacaoPendente;

  const requisitos = avaliarSenha(senha);

  /* Remove da barra de endereço o que sobrou da URL, só depois de o SDK terminar. */
  useEffect(() => {
    if (loading) {
      return;
    }

    if (window.location.hash || window.location.search) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname
      );
    }
  }, [loading]);

  useEffect(() => {
    if (!loading && linkValido && !sucesso) {
      campoSenha.current?.focus();
    }
  }, [loading, linkValido, sucesso]);

  useEffect(() => {
    if (!sucesso) {
      return;
    }

    const temporizador = window.setTimeout(() => {
      navigate("/login", { replace: true });
    }, 4000);

    return () => {
      window.clearTimeout(temporizador);
    };
  }, [sucesso, navigate]);

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (salvando) {
      return;
    }

    if (!senha) {
      setErros(["Informe a nova senha."]);
      return;
    }

    if (!confirmacao) {
      setErros(["Confirme a nova senha."]);
      return;
    }

    if (senha !== confirmacao) {
      setErros(["As senhas informadas não são iguais."]);
      return;
    }

    if (!senhaAtendeRequisitos(requisitos)) {
      setErros([
        `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres, com ao menos uma letra e um número.`,
      ]);
      return;
    }

    setSalvando(true);
    setErros([]);

    const resultado = await atualizarSenha(senha);

    setSalvando(false);

    if (resultado.status === "ok") {
      setSenha("");
      setConfirmacao("");
      setSucesso(true);

      await concluirRecuperacao();

      return;
    }

    if (resultado.status === "senha_fraca") {
      setErros(motivosSenhaFraca(resultado.motivos));
      return;
    }

    if (resultado.status === "mesma_senha") {
      setErros(["A nova senha deve ser diferente da senha atual."]);
      return;
    }

    if (resultado.status === "sessao_invalida") {
      setErros([
        "A sessão de recuperação expirou. Solicite um novo link para continuar.",
      ]);
      return;
    }

    if (resultado.status === "limite") {
      setErros([
        "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.",
      ]);
      return;
    }

    setErros([
      "Não foi possível alterar a senha agora. Verifique sua conexão e tente novamente.",
    ]);
  }

  async function cancelar() {
    if (saindo) {
      return;
    }

    setSaindo(true);

    const resultado = await cancelarRecuperacao();

    setSaindo(false);

    if (resultado.error) {
      setErros([
        "Não foi possível encerrar a sessão de recuperação. Tente novamente.",
      ]);
      return;
    }

    navigate("/login", { replace: true });
  }

  function renderizar() {
    if (loading) {
      return (
        <div className="auth-login-state" role="status" aria-live="polite">
          <div className="auth-login-state-spinner" />

          <div>Verificando o link de recuperação...</div>
        </div>
      );
    }

    if (sucesso) {
      return (
        <div className="auth-login-form">
          <div className="auth-login-info" role="status" aria-live="polite">
            <CircleCheckBig size={17} />

            <span>
              Senha alterada com sucesso. Por segurança, você foi desconectado e
              será levado ao login para entrar com a nova senha.
            </span>
          </div>

          <button
            type="button"
            className="auth-login-submit"
            onClick={() => navigate("/login", { replace: true })}
          >
            <ArrowRight size={17} />

            <span>Ir para o login agora</span>
          </button>
        </div>
      );
    }

    if (!linkValido) {
      return (
        <div className="auth-login-form">
          <div className="auth-login-error" role="alert">
            {erroInicialDoLink
              ? mensagemErroLink(erroInicialDoLink)
              : "Não encontramos uma sessão de recuperação ativa. Abra novamente o link recebido por e-mail ou solicite um novo."}
          </div>

          <div className="auth-login-actions">
            <button
              type="button"
              className="auth-login-submit"
              onClick={() => navigate("/esqueci-senha", { replace: true })}
            >
              <span>Solicitar novo link</span>
            </button>

            <button
              type="button"
              className="auth-login-secondary"
              onClick={() => navigate("/login", { replace: true })}
            >
              Voltar ao login
            </button>
          </div>
        </div>
      );
    }

    return (
      <form
        className="auth-login-form"
        onSubmit={(evento) => void salvar(evento)}
        noValidate
      >
        {erros.length > 0 && (
          <div className="auth-login-error" role="alert" aria-live="polite">
            {erros.length === 1 ? (
              erros[0]
            ) : (
              <ul>
                {erros.map((mensagem) => (
                  <li key={mensagem}>{mensagem}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="auth-login-field">
          <label htmlFor="redefinir-senha">Nova senha</label>

          <div className="auth-login-input-wrapper">
            <KeyRound size={17} className="auth-login-input-icon" />

            <input
              id="redefinir-senha"
              ref={campoSenha}
              name="new-password"
              type={mostrar ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              disabled={salvando}
              aria-invalid={erros.length > 0}
            />

            <button
              type="button"
              className="auth-login-password-button"
              onClick={() => setMostrar((valor) => !valor)}
              aria-label={mostrar ? "Ocultar senhas" : "Mostrar senhas"}
              aria-pressed={mostrar}
              title={mostrar ? "Ocultar senhas" : "Mostrar senhas"}
            >
              {mostrar ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className="auth-login-field">
          <label htmlFor="redefinir-confirmacao">Confirmar nova senha</label>

          <div className="auth-login-input-wrapper">
            <KeyRound size={17} className="auth-login-input-icon" />

            <input
              id="redefinir-confirmacao"
              name="new-password-confirmation"
              type={mostrar ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              disabled={salvando}
              aria-invalid={erros.length > 0}
            />
          </div>
        </div>

        <div className="auth-login-rules">
          <RegraSenha
            ativa={requisitos.tamanho}
            texto={`${TAMANHO_MINIMO_SENHA} ou mais caracteres`}
          />

          <RegraSenha ativa={requisitos.letra} texto="Pelo menos uma letra" />

          <RegraSenha ativa={requisitos.numero} texto="Pelo menos um número" />
        </div>

        <div className="auth-login-actions">
          <button
            type="submit"
            className="auth-login-submit"
            disabled={salvando}
          >
            {salvando ? (
              <LoaderCircle size={17} className="auth-login-spinner" />
            ) : (
              <ArrowRight size={17} />
            )}

            <span>{salvando ? "Salvando..." : "Salvar nova senha"}</span>
          </button>

          <button
            type="button"
            className="auth-login-secondary"
            onClick={() => void cancelar()}
            disabled={salvando || saindo}
          >
            {saindo ? "Saindo..." : "Cancelar e voltar ao login"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <AuthShell
      eyebrow="Nova senha"
      titulo="Criar nova senha"
      descricao="Defina a nova senha da sua conta. Ela só será alterada depois que o sistema confirmar a operação."
    >
      {renderizar()}
    </AuthShell>
  );
}

function RegraSenha({ ativa, texto }: { ativa: boolean; texto: string }) {
  return (
    <div
      className={
        ativa ? "auth-login-rule auth-login-rule-ok" : "auth-login-rule"
      }
    >
      <span>
        <Check size={11} />
      </span>

      {texto}
    </div>
  );
}