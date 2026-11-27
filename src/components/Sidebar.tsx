import { useEffect, useState } from "react";

import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  ShieldCheck,
  TriangleAlert,
  Ambulance,
  HardHat,
  ClipboardCheck,
  BookOpen,
  ClipboardList,
  ChevronRight,
  Menu,
  X,
  LogOut,
  LifeBuoy,
  UserRound,
  Users,
  CalendarClock,
  FileText,
  Layers3,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { colors } from "../styles/theme";

import { useAuth } from "../contexts/AuthContext";

interface MenuItem {
  nome: string;
  rota: string;
  icon: LucideIcon;
}

interface MenuGrupo {
  titulo: string;
  itens: MenuItem[];
}

/* Escala de texto acessível usada no projeto */
const fs = (px: number) =>
  `calc(${px}px * var(--sk-text-scale, 1))`;

const RODAPE_ALTURA = 60;

const grupos: MenuGrupo[] = [
  {
    titulo: "VISÃO GERAL",
    itens: [
      { nome: "Dashboard", rota: "/", icon: LayoutDashboard },
    ],
  },
  {
    titulo: "GESTÃO PREVENTIVA",
    itens: [
      { nome: "PGR", rota: "/pgr", icon: ShieldCheck },
      { nome: "Gestão de Riscos", rota: "/riscos", icon: TriangleAlert },
      { nome: "Acidentes", rota: "/acidentes", icon: Ambulance },
    ],
  },
  {
    titulo: "SAÚDE OCUPACIONAL",
    itens: [
      { nome: "Funcionários", rota: "/funcionarios", icon: Users },
      { nome: "GHE", rota: "/ghe", icon: Layers3 },
      { nome: "Afastamentos", rota: "/afastamentos", icon: CalendarClock },
      { nome: "LTCAT", rota: "/ltcat", icon: FileText },
      { nome: "PPP", rota: "/ppp", icon: ClipboardList },
    ],
  },
  {
    titulo: "CONTROLE OPERACIONAL",
    itens: [
      { nome: "EPIs", rota: "/epis", icon: HardHat },
      { nome: "Checklists", rota: "/checklists", icon: ClipboardCheck },
      { nome: "DDS", rota: "/dds", icon: BookOpen },
      { nome: "Auditorias", rota: "/auditorias", icon: ClipboardList },
    ],
  },
  {
    titulo: "CONTA",
    itens: [
      { nome: "Meu Perfil", rota: "/perfil", icon: UserRound },
    ],
  },
  {
    titulo: "SUPORTE",
    itens: [
      { nome: "Central de Ajuda", rota: "/suporte", icon: LifeBuoy },
    ],
  },
];

export default function Sidebar() {
  const [mobile, setMobile] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia("(max-width: 900px)").matches;
  });

  const [menuAberto, setMenuAberto] = useState(false);

  /* DETECTAR TAMANHO DA TELA */
  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");

    function atualizarTela() {
      setMobile(media.matches);

      if (!media.matches) {
        setMenuAberto(false);
      }
    }

    atualizarTela();

    media.addEventListener("change", atualizarTela);

    return () => {
      media.removeEventListener("change", atualizarTela);
    };
  }, []);

  /* RESERVA ESPAÇO PARA O CABEÇALHO MOBILE */
  useEffect(() => {
    const paddingAnterior = document.body.style.paddingTop;

    if (mobile) {
      document.body.style.paddingTop = "68px";
    } else {
      document.body.style.paddingTop = "";
    }

    return () => {
      document.body.style.paddingTop = paddingAnterior;
    };
  }, [mobile]);

  /* BLOQUEIA SCROLL DO FUNDO QUANDO O MENU MOBILE ABRE */
  useEffect(() => {
    if (!mobile || !menuAberto) {
      return;
    }

    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, [mobile, menuAberto]);

  /* DESKTOP */
  if (!mobile) {
    return (
      <aside
        style={{
          position: "relative",
          width: 285,
          minWidth: 285,
          flexShrink: 0,
          alignSelf: "stretch",
          boxSizing: "border-box",
          paddingBottom: RODAPE_ALTURA,
          background: colors.sidebar,
          borderRight: "1px solid #1E293B",
          boxShadow: "8px 0 30px rgba(15, 23, 42, 0.08)",
          zIndex: 100,
        }}
      >
        {/* Parte fixa na tela: logo, menu e usuário */}
        <div
          style={{
            position: "sticky",
            top: 0,
            height: `calc(100vh - ${RODAPE_ALTURA}px)`,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <ConteudoSidebar semRodape />
        </div>

        {/* Rodapé: fica no FINAL da coluna (fim da página) */}
        <RodapeSidebar
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: RODAPE_ALTURA,
          }}
        />

        <style>{estilos}</style>
      </aside>
    );
  }

  /* MOBILE */
  return (
    <>
      {/* BARRA SUPERIOR MOBILE */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: 68,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 15,
          padding: "0 18px",
          boxSizing: "border-box",
          background: colors.sidebar,
          borderBottom: "1px solid #1E293B",
          boxShadow: "0 5px 20px rgba(15, 23, 42, .14)",
          zIndex: 1200,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              borderRadius: 11,
              background: "linear-gradient(135deg, #2563EB, #3B82F6)",
              color: "#FFFFFF",
              boxShadow: "0 7px 18px rgba(37, 99, 235, .25)",
            }}
          >
            <ShieldCheck size={21} />
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: "#FFFFFF",
                fontSize: fs(17),
                fontWeight: 800,
                letterSpacing: "-.3px",
                lineHeight: 1.1,
              }}
            >
              SafeKitchen
            </div>

            <div
              style={{
                marginTop: 3,
                color: "#94A3B8",
                fontSize: fs(9),
                fontWeight: 700,
                letterSpacing: ".6px",
              }}
            >
              GESTÃO DE SST
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          aria-label="Abrir menu"
          style={{
            width: 42,
            height: 42,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            border: "1px solid #334155",
            borderRadius: 11,
            background: "#1E293B",
            color: "#E2E8F0",
            cursor: "pointer",
          }}
        >
          <Menu size={21} />
        </button>
      </header>

      {/* FUNDO ESCURO */}
      {menuAberto && (
        <div
          onClick={() => setMenuAberto(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, .58)",
            backdropFilter: "blur(3px)",
            zIndex: 1250,
          }}
        />
      )}

      {/* MENU LATERAL MOBILE */}
      <aside
        style={{
          width: "min(315px, calc(100vw - 32px))",
          height: "100dvh",
          position: "fixed",
          top: 0,
          left: 0,
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          background: colors.sidebar,
          borderRight: "1px solid #1E293B",
          boxShadow: "18px 0 45px rgba(2, 6, 23, .28)",
          overflow: "hidden",
          transform: menuAberto
            ? "translateX(0)"
            : "translateX(-105%)",
          transition: "transform .25s ease",
          zIndex: 1300,
        }}
      >
        {/* FECHAR */}
        <button
          type="button"
          onClick={() => setMenuAberto(false)}
          aria-label="Fechar menu"
          style={{
            position: "absolute",
            top: 19,
            right: 16,
            width: 38,
            height: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px solid #334155",
            borderRadius: 10,
            background: "#1E293B",
            color: "#CBD5E1",
            cursor: "pointer",
            zIndex: 2,
          }}
        >
          <X size={18} />
        </button>

        <ConteudoSidebar
          mobile
          onNavigate={() => setMenuAberto(false)}
        />

        <style>{estilos}</style>
      </aside>
    </>
  );
}

function ConteudoSidebar({
  mobile = false,
  semRodape = false,
  onNavigate,
}: {
  mobile?: boolean;
  semRodape?: boolean;
  onNavigate?: () => void;
}) {
  const { user, sair } = useAuth();

  const [saindo, setSaindo] = useState(false);
  const [erroSair, setErroSair] = useState("");
  const [confirmarSaida, setConfirmarSaida] = useState(false);

  const nomeUsuario =
    typeof user?.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : "Usuário";

  const emailUsuario = user?.email ?? "";

  async function handleSair() {
    setSaindo(true);
    setErroSair("");

    const resultado = await sair();

    if (resultado.error) {
      setErroSair("Não foi possível encerrar a sessão.");
      setSaindo(false);
      return;
    }

    onNavigate?.();
  }

  return (
    <div className={`sk-sb${mobile ? " sk-sb-mobile" : ""}`}>
      {/* MODAL DE CONFIRMAÇÃO DE SAÍDA */}
      {confirmarSaida && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(15, 23, 42, 0.58)",
            backdropFilter: "blur(4px)",
          }}
          onClick={() => setConfirmarSaida(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmar-saida-titulo"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 390,
              padding: 24,
              border: "1px solid #E2E8F0",
              borderRadius: 18,
              background: "#FFFFFF",
              boxShadow: "0 24px 70px rgba(15, 23, 42, 0.28)",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                background: "#FEF2F2",
                color: "#DC2626",
              }}
            >
              <LogOut size={23} />
            </div>

            <h3
              id="confirmar-saida-titulo"
              style={{
                margin: "18px 0 0",
                color: "#0F172A",
                fontSize: fs(19),
                fontWeight: 800,
                letterSpacing: "-0.3px",
              }}
            >
              Sair da conta?
            </h3>

            <p
              style={{
                margin: "8px 0 0",
                color: "#64748B",
                fontSize: fs(12),
                lineHeight: 1.6,
              }}
            >
              Tem certeza que deseja sair do SafeKitchen? Você
              precisará entrar novamente para acessar o sistema.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginTop: 24,
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmarSaida(false)}
                disabled={saindo}
                style={{
                  minHeight: 43,
                  border: "1px solid #CBD5E1",
                  borderRadius: 10,
                  background: "#FFFFFF",
                  color: "#334155",
                  fontSize: fs(12),
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={async () => {
                  await handleSair();
                  setConfirmarSaida(false);
                }}
                disabled={saindo}
                style={{
                  minHeight: 43,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 7,
                  border: "none",
                  borderRadius: 10,
                  background: "#DC2626",
                  color: "#FFFFFF",
                  fontSize: fs(12),
                  fontWeight: 750,
                  cursor: saindo ? "not-allowed" : "pointer",
                  opacity: saindo ? 0.65 : 1,
                }}
              >
                <LogOut size={15} />
                {saindo ? "Saindo..." : "Sim, sair"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOGO */}
      <div className="sk-sb-logo">
        <div className="sk-sb-logo-icon">
          <ShieldCheck size={22} />
        </div>

        <div className="sk-sb-logo-text">
          <h1>SafeKitchen</h1>

          <span className="sk-sb-logo-sub">GESTÃO DE SST</span>
        </div>
      </div>

      {/* NAVEGAÇÃO */}
      <nav
        className="sk-sb-nav sk-sidebar-scroll"
        aria-label="Menu principal"
      >
        {grupos.map((grupo) => (
          <div key={grupo.titulo} className="sk-sb-group">
            <div className="sk-sb-group-title">{grupo.titulo}</div>

            <div className="sk-sb-items">
              {grupo.itens.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.rota}
                    to={item.rota}
                    end={item.rota === "/"}
                    onClick={onNavigate}
                    title={item.nome}
                    className={({ isActive }) =>
                      `sk-sb-item${isActive ? " sk-sb-item-active" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="sk-sb-indicator"
                          />
                        )}

                        <span className="sk-sb-ico">
                          <Icon size={16} />
                        </span>

                        <span className="sk-sb-label">{item.nome}</span>

                        <ChevronRight size={14} className="sk-sb-chev" />
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* USUÁRIO LOGADO */}
      <div className="sk-sb-user">
        <div className="sk-sb-avatar">{nomeUsuario.charAt(0)}</div>

        <div className="sk-sb-user-text">
          <div className="sk-sb-name" title={nomeUsuario}>
            {nomeUsuario}
          </div>

          <div className="sk-sb-email" title={emailUsuario}>
            {emailUsuario}
          </div>

          {erroSair && <div className="sk-sb-error">{erroSair}</div>}
        </div>

        <button
          type="button"
          className="sk-sb-logout"
          onClick={() => setConfirmarSaida(true)}
          disabled={saindo}
          title="Sair da conta"
          aria-label="Sair da conta"
        >
          <LogOut size={15} />
        </button>
      </div>

      {/* RODAPÉ (mobile: no fim do menu) */}
      {!semRodape && <RodapeSidebar />}
    </div>
  );
}

function RodapeSidebar({
  style,
}: {
  style?: CSSProperties;
}) {
  return (
    <footer
      style={{
        flexShrink: 0,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 4,
        padding: "0 18px",
        minHeight: RODAPE_ALTURA,
        overflow: "hidden",
        borderTop: "1px solid #1E293B",
        background: "rgba(2, 6, 23, 0.15)",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span
          style={{
            color: "#CBD5E1",
            fontSize: fs(12),
            fontWeight: 650,
          }}
        >
          SafeKitchen
        </span>

        <span
          style={{
            padding: "2px 6px",
            borderRadius: 6,
            background: "rgba(37, 99, 235, 0.14)",
            color: "#60A5FA",
            fontSize: fs(9),
            fontWeight: 800,
            letterSpacing: "0.5px",
          }}
        >
          V2.0
        </span>
      </div>

      <div
        style={{
          color: "#64748B",
          fontSize: fs(9),
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        NR-01 • PGR • Segurança e Saúde no Trabalho
      </div>
    </footer>
  );
}

const estilos = `
  .sk-sb {
    --sb-item-h: 38px;
    --sb-item-gap: 2px;
    --sb-ico: 30px;
    --sb-title-h: 18px;
    --sb-group-gap: 12px;
    --sb-logo-pad: 14px;
    --sb-logo-ico: 38px;
    --sb-user-pad: 10px;
    --sb-user-ico: 32px;
    --sb-btn: 32px;
    --sb-nav-pad: 8px;
    --sb-font: 13px;

    width: 100%;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .sk-sb-logo {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: var(--sb-logo-pad) 18px;
    box-sizing: border-box;
    border-bottom: 1px solid #1e293b;
  }

  .sk-sb-logo-icon {
    width: var(--sb-logo-ico);
    height: var(--sb-logo-ico);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: 12px;
    background: linear-gradient(135deg, #2563eb, #3b82f6);
    color: #ffffff;
    box-shadow: 0 8px 20px rgba(37, 99, 235, .28);
  }

  .sk-sb-logo-text {
    min-width: 0;
  }

  .sk-sb-logo h1 {
    margin: 0;
    color: #ffffff;
    font-size: calc(20px * var(--sk-text-scale, 1));
    font-weight: 750;
    letter-spacing: -.4px;
    line-height: 1.1;
    white-space: nowrap;
  }

  .sk-sb-logo-sub {
    display: block;
    margin-top: 2px;
    color: #94a3b8;
    font-size: calc(10px * var(--sk-text-scale, 1));
    font-weight: 600;
    letter-spacing: .5px;
  }

  .sk-sb-nav {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    padding: var(--sb-nav-pad) 14px;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .sk-sb-nav::-webkit-scrollbar {
    display: none;
  }

  .sk-sb-group {
    margin-bottom: var(--sb-group-gap);
  }

  .sk-sb-group:last-child {
    margin-bottom: 0;
  }

  .sk-sb-group-title {
    height: var(--sb-title-h);
    display: flex;
    align-items: center;
    padding: 0 12px;
    color: #64748b;
    font-size: calc(9.5px * var(--sk-text-scale, 1));
    font-weight: 800;
    letter-spacing: 1px;
    white-space: nowrap;
  }

  .sk-sb-items {
    display: flex;
    flex-direction: column;
    gap: var(--sb-item-gap);
  }

  .sk-sb-item {
    position: relative;
    min-height: var(--sb-item-h);
    display: flex;
    align-items: center;
    padding: 0 9px;
    box-sizing: border-box;
    border-radius: 10px;
    background: transparent;
    color: #a8b4c7;
    font-size: calc(var(--sb-font) * var(--sk-text-scale, 1));
    font-weight: 550;
    text-decoration: none;
    transition: background .2s ease, color .2s ease;
  }

  .sk-sb-item:hover {
    background: rgba(148, 163, 184, .08);
    color: #e2e8f0;
  }

  .sk-sb-item-active,
  .sk-sb-item-active:hover {
    background: linear-gradient(
      90deg,
      rgba(37, 99, 235, .95),
      rgba(37, 99, 235, .72)
    );
    color: #ffffff;
    font-weight: 650;
    box-shadow: 0 6px 18px rgba(37, 99, 235, .20);
  }

  .sk-sb-indicator {
    position: absolute;
    left: -10px;
    top: 50%;
    width: 4px;
    height: 60%;
    transform: translateY(-50%);
    border-radius: 999px;
    background: #60a5fa;
    pointer-events: none;
  }

  .sk-sb-ico {
    width: var(--sb-ico);
    height: var(--sb-ico);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: 8px;
    background: rgba(148, 163, 184, .06);
    color: #94a3b8;
  }

  .sk-sb-item-active .sk-sb-ico {
    background: rgba(255, 255, 255, .12);
    color: #ffffff;
  }

  .sk-sb-label {
    flex: 1;
    min-width: 0;
    margin-left: 10px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sk-sb-chev {
    flex-shrink: 0;
    opacity: .25;
  }

  .sk-sb-item-active .sk-sb-chev {
    opacity: .9;
  }

  .sk-sb-user {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: var(--sb-user-pad) 14px;
    box-sizing: border-box;
    border-top: 1px solid #1e293b;
  }

  .sk-sb-avatar {
    width: var(--sb-user-ico);
    height: var(--sb-user-ico);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border-radius: 9px;
    background: rgba(37, 99, 235, .16);
    color: #60a5fa;
    font-size: calc(13px * var(--sk-text-scale, 1));
    font-weight: 800;
    text-transform: uppercase;
  }

  .sk-sb-user-text {
    flex: 1;
    min-width: 0;
  }

  .sk-sb-name {
    overflow: hidden;
    color: #e2e8f0;
    font-size: calc(12px * var(--sk-text-scale, 1));
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sk-sb-email {
    margin-top: 1px;
    overflow: hidden;
    color: #64748b;
    font-size: calc(9.5px * var(--sk-text-scale, 1));
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sk-sb-error {
    margin-top: 2px;
    color: #fca5a5;
    font-size: calc(9px * var(--sk-text-scale, 1));
    line-height: 1.3;
  }

  .sk-sb-logout {
    width: var(--sb-btn);
    height: var(--sb-btn);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 0;
    border: 1px solid #334155;
    border-radius: 9px;
    background: #1e293b;
    color: #cbd5e1;
    cursor: pointer;
  }

  .sk-sb-logout:hover {
    background: #334155;
  }

  .sk-sb-logout:disabled {
    opacity: .6;
    cursor: not-allowed;
  }

  /* ---------- AJUSTE AUTOMÁTICO PELA ALTURA DA JANELA ---------- */

  @media (max-height: 999px) {
    .sk-sb {
      --sb-item-h: 33px;
      --sb-ico: 26px;
    }
  }

  @media (max-height: 899px) {
    .sk-sb {
      --sb-item-h: 30px;
      --sb-item-gap: 1px;
      --sb-ico: 24px;
      --sb-title-h: 16px;
      --sb-group-gap: 8px;
      --sb-logo-pad: 11px;
      --sb-logo-ico: 34px;
      --sb-user-pad: 8px;
      --sb-user-ico: 28px;
      --sb-btn: 30px;
      --sb-nav-pad: 6px;
      --sb-font: 12.5px;
    }
  }

  @media (max-height: 799px) {
    .sk-sb {
      --sb-item-h: 29px;
      --sb-ico: 23px;
      --sb-group-gap: 6px;
      --sb-logo-pad: 9px;
      --sb-logo-ico: 30px;
      --sb-user-pad: 6px;
      --sb-user-ico: 26px;
      --sb-btn: 26px;
      --sb-nav-pad: 4px;
    }

    .sk-sb .sk-sb-group-title {
      display: none;
    }

    .sk-sb .sk-sb-group {
      margin-bottom: 0;
    }

    .sk-sb .sk-sb-group + .sk-sb-group {
      margin-top: var(--sb-group-gap);
      padding-top: var(--sb-group-gap);
      border-top: 1px solid #1e293b;
    }
  }

  @media (max-height: 699px) {
    .sk-sb {
      --sb-item-h: 26px;
      --sb-ico: 21px;
      --sb-group-gap: 4px;
      --sb-logo-pad: 7px;
      --sb-logo-ico: 28px;
      --sb-user-pad: 5px;
      --sb-user-ico: 24px;
      --sb-btn: 24px;
      --sb-nav-pad: 3px;
      --sb-font: 12px;
    }

    .sk-sb .sk-sb-logo-sub,
    .sk-sb .sk-sb-email {
      display: none;
    }
  }

  /* ---------- MENU NO CELULAR: itens maiores e com rolagem ---------- */

  .sk-sb.sk-sb-mobile {
    --sb-item-h: 44px;
    --sb-item-gap: 4px;
    --sb-ico: 32px;
    --sb-title-h: 22px;
    --sb-group-gap: 14px;
    --sb-logo-pad: 20px;
    --sb-logo-ico: 44px;
    --sb-user-pad: 12px;
    --sb-user-ico: 36px;
    --sb-btn: 36px;
    --sb-nav-pad: 10px;
    --sb-font: 13.5px;
  }

  .sk-sb.sk-sb-mobile .sk-sb-logo {
    padding-right: 64px;
  }

  .sk-sb.sk-sb-mobile .sk-sb-group-title {
    display: flex;
  }

  .sk-sb.sk-sb-mobile .sk-sb-logo-sub,
  .sk-sb.sk-sb-mobile .sk-sb-email {
    display: block;
  }

  .sk-sb.sk-sb-mobile .sk-sb-group {
    margin-bottom: var(--sb-group-gap);
  }

  .sk-sb.sk-sb-mobile .sk-sb-group + .sk-sb-group {
    margin-top: 0;
    padding-top: 0;
    border-top: none;
  }
`;