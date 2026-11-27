import { useEffect, useState } from "react";

import { AlertCircle, Layers3, ShieldCheck, X } from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

import type { PgrItem } from "../../models/Pgr";
import type { Ghe } from "../../models/Ghe";

import { vincularRiscos } from "../../services/gheService";

import "../../styles/modulos.css";

interface Props {
  riscos: PgrItem[];
  ghes: Ghe[];
  onFechar: () => void;
  onVinculado: (ids: number[], gheId: number) => void;
}

export default function VinculoGhePainel({
  riscos,
  ghes,
  onFechar,
  onVinculado,
}: Props) {
  const [gheId, setGheId] = useState("");
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function fecharComEsc(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        onFechar();
      }
    }

    window.addEventListener("keydown", fecharComEsc);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", fecharComEsc);
    };
  }, [onFechar]);

  const todosMarcados =
    riscos.length > 0 && selecionados.length === riscos.length;

  function alternar(id: number) {
    setSelecionados((atual) =>
      atual.includes(id)
        ? atual.filter((item) => item !== id)
        : [...atual, id]
    );
  }

  async function salvar() {
    if (salvando) {
      return;
    }

    if (!gheId) {
      setErro("Escolha o GHE que será vinculado aos riscos selecionados.");
      return;
    }

    if (selecionados.length === 0) {
      setErro("Selecione ao menos um risco.");
      return;
    }

    setSalvando(true);
    setErro("");

    const alvo = Number(gheId);

    const resultado = await vincularRiscos(
      selecionados.map((riscoId) => ({ riscoId, gheId: alvo }))
    );

    setSalvando(false);

    if (resultado.sucessos.length > 0) {
      onVinculado(resultado.sucessos, alvo);
    }

    if (resultado.erro) {
      setErro(resultado.erro);

      setSelecionados((atual) =>
        atual.filter((id) => !resultado.sucessos.includes(id))
      );

      return;
    }

    onFechar();
  }

  return (
    <div
      className="mod-drawer-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onFechar();
        }
      }}
    >
      <aside
        className="mod-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vinculo-ghe-titulo"
      >
        <header className="mod-drawer-header">
          <div className="mod-drawer-header-main">
            <div className="mod-drawer-icon">
              <Layers3 size={22} />
            </div>

            <div className="mod-drawer-title">
              <span className="mod-drawer-eyebrow">PGR</span>

              <h2 id="vinculo-ghe-titulo">Vincular riscos a um GHE</h2>

              <p>Riscos cadastrados antes do GHE, ainda sem grupo.</p>
            </div>
          </div>

          <button
            type="button"
            className="mod-drawer-close"
            onClick={onFechar}
            aria-label="Fechar"
          >
            <X size={19} />
          </button>
        </header>

        <div className="mod-drawer-content">
          <div className="mod-note">
            <div className="mod-note-icon">
              <ShieldCheck size={18} />
            </div>

            <div>
              <strong>Você decide cada vínculo</strong>
              <span>
                Nada é ligado automaticamente. Escolha o GHE e marque apenas
                os riscos que pertencem a ele, conforme o PGR oficial.
              </span>
            </div>
          </div>

          {erro && (
            <div className="mod-form-erro" role="alert">
              <AlertCircle size={17} />
              <span>{erro}</span>
            </div>
          )}

          <section className="mod-form-section">
            <div className="mod-field">
              <label htmlFor="vinculo-ghe">GHE de destino</label>

              <select
                id="vinculo-ghe"
                className="mod-input"
                value={gheId}
                onChange={(e) => setGheId(e.target.value)}
              >
                <option value="">Selecione o GHE</option>

                {ghes.map((ghe) => (
                  <option key={ghe.id} value={ghe.id}>
                    {ghe.codigo} - {ghe.nome}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="mod-form-section">
            <label className="mod-checkbox">
              <input
                type="checkbox"
                checked={todosMarcados}
                onChange={(e) =>
                  setSelecionados(
                    e.target.checked ? riscos.map((risco) => risco.id) : []
                  )
                }
              />

              <span>
                Selecionar todos os {riscos.length} risco(s) sem GHE
              </span>
            </label>

            {riscos.map((risco) => (
              <label key={risco.id} className="mod-checkbox">
                <input
                  type="checkbox"
                  checked={selecionados.includes(risco.id)}
                  onChange={() => alternar(risco.id)}
                />

                <span>
                  <strong>{risco.perigo}</strong> ({risco.setor} -{" "}
                  {risco.atividade}) <Badge color="blue">{risco.categoria}</Badge>
                </span>
              </label>
            ))}
          </section>
        </div>

        <footer className="mod-drawer-footer">
          <Button onClick={onFechar} color="#64748B" disabled={salvando}>
            Cancelar
          </Button>

          <Button
            onClick={() => {
              void salvar();
            }}
            disabled={salvando}
          >
            {salvando ? "Vinculando..." : "Vincular selecionados"}
          </Button>
        </footer>
      </aside>
    </div>
  );
}