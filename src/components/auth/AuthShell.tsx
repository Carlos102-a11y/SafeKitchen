import type { ReactNode } from "react";

import { KeyRound, Mail, ShieldCheck } from "lucide-react";

import { loginStyles } from "../../pages/Login";

interface Props {
  eyebrow: string;
  titulo: string;
  descricao: string;
  children: ReactNode;
}

export default function AuthShell({
  eyebrow,
  titulo,
  descricao,
  children,
}: Props) {
  return (
    <main className="auth-login-page">
      <section className="auth-login-brand-panel">
        <div className="auth-login-grid-pattern" aria-hidden="true" />

        <div className="auth-login-brand-content">
          <div className="auth-login-brand">
            <div className="auth-login-brand-icon">
              <ShieldCheck size={20} />
            </div>

            <div>
              <div className="auth-login-brand-name">SafeKitchen</div>

              <div className="auth-login-brand-subtitle">
                Gestão de Segurança e Saúde no Trabalho
              </div>
            </div>
          </div>

          <div className="auth-login-brand-message">
            <span className="auth-login-eyebrow">Recuperação de acesso</span>

            <h1>Recupere o acesso à sua conta com segurança.</h1>

            <p>
              O processo é feito por e-mail, com um link temporário enviado
              pelo sistema de autenticação.
            </p>
          </div>

          <div className="auth-login-highlights">
            <div className="auth-login-highlight">
              <div className="auth-login-highlight-icon">
                <Mail size={19} />
              </div>

              <div>
                <strong>Link temporário por e-mail</strong>
                <p>O link expira e só pode ser usado uma vez.</p>
              </div>
            </div>

            <div className="auth-login-highlight">
              <div className="auth-login-highlight-icon">
                <ShieldCheck size={19} />
              </div>

              <div>
                <strong>Resposta sempre genérica</strong>
                <p>O sistema não revela quais e-mails possuem conta.</p>
              </div>
            </div>

            <div className="auth-login-highlight">
              <div className="auth-login-highlight-icon">
                <KeyRound size={19} />
              </div>

              <div>
                <strong>Mesma política de senha do cadastro</strong>
                <p>Mínimo de 8 caracteres, com letra e número.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-login-brand-footer">
          <span>NR-01</span>
          <span aria-hidden="true">/</span>
          <span>PGR</span>
          <span aria-hidden="true">/</span>
          <span>SST</span>
          <span aria-hidden="true">/</span>
          <span>Prevenção</span>
        </div>
      </section>

      <section className="auth-login-form-panel">
        <header className="auth-login-mobile-brand">
          <div className="auth-login-mobile-brand-icon">
            <ShieldCheck size={18} />
          </div>

          <div>
            <strong>SafeKitchen</strong>

            <span>Plataforma de gestão de SST</span>
          </div>
        </header>

        <div className="auth-login-form-container">
          <div className="auth-login-card-header">
            <span className="auth-login-form-eyebrow">{eyebrow}</span>

            <h2>{titulo}</h2>

            <p>{descricao}</p>
          </div>

          {children}
        </div>

        <footer className="auth-login-form-footer">
          © {new Date().getFullYear()} SafeKitchen · Plataforma de Segurança do
          Trabalho
        </footer>
      </section>

      <style>{`${loginStyles}${estilosExtras}`}</style>
    </main>
  );
}

const estilosExtras = `
  .auth-login-info {
    display: flex;
    align-items: flex-start;
    gap: 9px;

    padding: 11px 12px;

    border: 1px solid #bbf7d0;
    border-radius: 8px;

    background: #f0fdf4;
    color: #166534;

    font-size: calc(11px * var(--sk-text-scale, 1));
    font-weight: 600;
    line-height: 1.5;
  }

  .auth-login-info svg {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .auth-login-error ul {
    margin: 6px 0 0;
    padding-left: 18px;
  }

  .auth-login-actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .auth-login-secondary {
    width: 100%;
    height: 43px;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    padding: 0 16px;
    box-sizing: border-box;

    border: 1px solid #cbd5e1;
    border-radius: 8px;

    background: #ffffff;
    color: #334155;

    font-family: inherit;
    font-size: calc(12px * var(--sk-text-scale, 1));
    font-weight: 700;

    cursor: pointer;
  }

  .auth-login-secondary:hover:not(:disabled) {
    background: #f8fafc;
  }

  .auth-login-secondary:disabled {
    opacity: .65;
    cursor: not-allowed;
  }

  .auth-login-rules {
    display: flex;
    flex-wrap: wrap;
    gap: 7px 13px;

    margin-top: -8px;
  }

  .auth-login-rule {
    display: flex;
    align-items: center;
    gap: 5px;

    color: #94a3b8;
    font-size: calc(9.5px * var(--sk-text-scale, 1));
  }

  .auth-login-rule > span {
    width: 15px;
    height: 15px;

    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    border: 1px solid #cbd5e1;
    border-radius: 50%;

    color: transparent;
  }

  .auth-login-rule-ok {
    color: #166534;
  }

  .auth-login-rule-ok > span {
    border-color: #86efac;
    background: #f0fdf4;
    color: #16a34a;
  }

  .auth-login-state {
    padding: 18px 0;

    color: #64748b;
    font-size: calc(12px * var(--sk-text-scale, 1));
    text-align: center;
  }

  .auth-login-state-spinner {
    width: 30px;
    height: 30px;

    margin: 0 auto 12px;

    border: 3px solid #dbeafe;
    border-top-color: #2563eb;
    border-radius: 50%;

    animation: auth-login-spin .8s linear infinite;
  }
`;