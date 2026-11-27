import { useEffect, useMemo, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
  AlertCircle,
  CircleCheckBig,
  ExternalLink,
  Layers3,
  Plus,
  X,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

import { listarFuncionarios } from "../../services/funcionariosService";
import { criarPeriodo, listarPeriodos } from "../../services/pppService";
import { listarRiscosComGhe } from "../../services/gheService";

import type { Funcionario } from "../../models/Funcionario";
import type { Ghe, RiscoGhe } from "../../models/Ghe";
import type { PeriodoProfissional } from "../../models/Ppp";

import { hojeISO } from "../../utils/datas";
import { sobrepoe, textoIntervalo } from "../../utils/pppPendencias";

import "../../styles/modulos.css";

interface Props {
  ghe: Ghe;
  onFechar: () => void;
}

export default function GheDetalhe({ ghe, onFechar }: Props) {
  const navigate = useNavigate();

  const hoje = hojeISO();

  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [periodos, setPeriodos] = useState<PeriodoProfissional[]>([]);
  const [riscos, setRiscos] = useState<RiscoGhe[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [adicionando, setAdicionando] = useState(false);
  const [funcionarioId, setFuncionarioId] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      const [resFuncionarios, resPeriodos, resRiscos] = await Promise.all([
        listarFuncionarios(),
        listarPeriodos(),
        listarRiscosComGhe(),
      ]);

      if (!ativo) {
        return;
      }

      if (!resFuncionarios.data || !resPeriodos.data || !resRiscos.data) {
        setErro(
          resFuncionarios.erro ??
            resPeriodos.erro ??
            resRiscos.erro ??
            "Não foi possível carregar os dados do GHE."
        );
      } else {
        setFuncionarios(resFuncionarios.data);
        setPeriodos(resPeriodos.data);
        setRiscos(resRiscos.data);
      }

      setCarregando(false);
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, []);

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

  const funcionarioPorId = useMemo(
    () =>
      new Map<number, Funcionario>(
        funcionarios.map(
          (funcionario) => [funcionario.id, funcionario] as [number, Funcionario]
        )
      ),
    [funcionarios]
  );

  const membros = useMemo(
    () =>
      periodos
        .filter((periodo) => periodo.gheId === ghe.id)
        .sort((a, b) => b.dataInicio.localeCompare(a.dataInicio)),
    [periodos, ghe.id]
  );

  const atuais = useMemo(
    () =>
      membros.filter(
        (periodo) =>
          periodo.dataInicio <= hoje &&
          (periodo.dataFim === "" || periodo.dataFim >= hoje)
      ),
    [membros, hoje]
  );

  const trabalhadoresAtuais = new Set(
    atuais.map((periodo) => periodo.funcionarioId)
  ).size;

  const funcoes = useMemo(() => {
    const mapa = new Map<
      string,
      { funcao: string; cbo: string; ids: Set<number> }
    >();

    atuais.forEach((periodo) => {
      const chave = `${periodo.funcao}||${periodo.cbo}`;

      const item = mapa.get(chave) ?? {
        funcao: periodo.funcao,
        cbo: periodo.cbo,
        ids: new Set<number>(),
      };

      item.ids.add(periodo.funcionarioId);

      mapa.set(chave, item);
    });

    return Array.from(mapa.values());
  }, [atuais]);

  const riscosGhe = riscos.filter((risco) => risco.gheId === ghe.id);

  const ativos = funcionarios.filter(
    (funcionario) => funcionario.situacao === "ativo"
  );

  const sobreposto =
    funcionarioId !== "" &&
    inicio !== "" &&
    periodos.some(
      (periodo) =>
        periodo.funcionarioId === Number(funcionarioId) &&
        sobrepoe(inicio, fim, periodo.dataInicio, periodo.dataFim)
    );

  async function adicionar() {
    if (salvando) {
      return;
    }

    const id = Number(funcionarioId);

    const funcionario = funcionarioPorId.get(id);

    if (!funcionario) {
      setErroForm("Selecione o funcionário.");
      return;
    }

    if (!inicio) {
      setErroForm("Informe a data de início no GHE.");
      return;
    }

    if (fim && fim < inicio) {
      setErroForm("O fim não pode ser anterior ao início.");
      return;
    }

    setSalvando(true);
    setErroForm("");

    const resultado = await criarPeriodo({
      funcionarioId: id,
      dataInicio: inicio,
      dataFim: fim,
      setor: ghe.setor || funcionario.setor,
      funcao: funcionario.funcao,
      cbo: "",
      atividades: "",
      observacoes: "",
      gheId: ghe.id,
    });

    setSalvando(false);

    if (resultado.erro || !resultado.data) {
      setErroForm(
        resultado.erro ?? "Não foi possível vincular o trabalhador."
      );
      return;
    }

    const criado = resultado.data;

    setPeriodos((lista) => [...lista, criado]);

    setMensagem(
      "Trabalhador vinculado ao GHE. Complete as atividades e o CBO na aba Histórico profissional do PPP."
    );

    setAdicionando(false);
    setFuncionarioId("");
    setInicio("");
    setFim("");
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
        style={{ width: 640 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ghe-detalhe-titulo"
      >
        <header className="mod-drawer-header">
          <div className="mod-drawer-header-main">
            <div className="mod-drawer-icon">
              <Layers3 size={22} />
            </div>

            <div className="mod-drawer-title">
              <span className="mod-drawer-eyebrow">{ghe.codigo}</span>

              <h2 id="ghe-detalhe-titulo">{ghe.nome}</h2>

              <p>
                {[ghe.setor, ghe.estabelecimento].filter(Boolean).join(" - ") ||
                  "Setor e estabelecimento não informados"}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="mod-drawer-close"
            onClick={onFechar}
            aria-label="Fechar detalhes"
          >
            <X size={19} />
          </button>
        </header>

        <div className="mod-drawer-content">
          {erro && (
            <div className="mod-form-erro" role="alert">
              <AlertCircle size={17} />
              <span>{erro}</span>
            </div>
          )}

          {mensagem && (
            <div className="mod-banner mod-banner-ok" role="status">
              <div className="mod-banner-main">
                <CircleCheckBig size={18} />
                <span>{mensagem}</span>
              </div>
            </div>
          )}

          <div className="mod-detail-block">
            <span>Ambiente</span>
            <p>{ghe.descricaoAmbiente || "Não descrito"}</p>
          </div>

          <div className="mod-detail-block">
            <span>Atividades do grupo</span>
            <p>{ghe.descricaoAtividades || "Não descritas"}</p>
          </div>

          {carregando ? (
            <p className="mod-sub">Carregando trabalhadores e riscos...</p>
          ) : (
            <>
              <div className="mod-subtitle">
                <span>
                  Trabalhadores no GHE hoje: {trabalhadoresAtuais}
                </span>

                <button
                  type="button"
                  className="mod-small-btn mod-small-btn-primary"
                  disabled={ghe.situacao === "arquivado"}
                  onClick={() => setAdicionando((valor) => !valor)}
                >
                  <Plus size={14} />
                  Adicionar trabalhador
                </button>
              </div>

              {ghe.situacao === "arquivado" && (
                <p className="mod-sub">
                  GHE arquivado: não aceita novos trabalhadores.
                </p>
              )}

              {adicionando && (
                <section className="mod-form-section">
                  {erroForm && (
                    <div className="mod-form-erro" role="alert">
                      <AlertCircle size={17} />
                      <span>{erroForm}</span>
                    </div>
                  )}

                  <div className="mod-field">
                    <label htmlFor="ghe-add-func">Funcionário</label>

                    <select
                      id="ghe-add-func"
                      className="mod-input"
                      value={funcionarioId}
                      onChange={(e) => setFuncionarioId(e.target.value)}
                    >
                      <option value="">Selecione o funcionário</option>

                      {ativos.map((funcionario) => (
                        <option key={funcionario.id} value={funcionario.id}>
                          {funcionario.nome}
                          {funcionario.matricula
                            ? ` (${funcionario.matricula})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mod-grid-2">
                    <div className="mod-field">
                      <label htmlFor="ghe-add-inicio">Início no GHE</label>

                      <input
                        id="ghe-add-inicio"
                        className="mod-input"
                        type="date"
                        value={inicio}
                        onChange={(e) => setInicio(e.target.value)}
                      />
                    </div>

                    <div className="mod-field">
                      <label htmlFor="ghe-add-fim">Fim (se já encerrou)</label>

                      <input
                        id="ghe-add-fim"
                        className="mod-input"
                        type="date"
                        value={fim}
                        onChange={(e) => setFim(e.target.value)}
                      />
                    </div>
                  </div>

                  {sobreposto && (
                    <div className="mod-form-aviso">
                      Este trabalhador já tem outro período que se sobrepõe a
                      estas datas. Confira para evitar duplicidade.
                    </div>
                  )}

                  <Button
                    onClick={() => {
                      void adicionar();
                    }}
                    disabled={salvando}
                  >
                    {salvando ? "Vinculando..." : "Vincular ao GHE"}
                  </Button>
                </section>
              )}

              {funcoes.length > 0 && (
                <div className="mod-detail-block">
                  <span>Funções no grupo (período atual)</span>

                  {funcoes.map((item) => (
                    <p key={`${item.funcao}-${item.cbo}`}>
                      {item.funcao || "Função não informada"} - CBO{" "}
                      {item.cbo || "não informado"}: {item.ids.size}{" "}
                      trabalhador(es)
                    </p>
                  ))}
                </div>
              )}

              <div className="mod-subtitle">
                <span>Períodos de trabalhadores neste GHE ({membros.length})</span>
              </div>

              {membros.length === 0 ? (
                <p className="mod-sub">
                  Nenhum período registrado neste GHE.
                </p>
              ) : (
                <div className="mod-rev-list">
                  {membros.map((periodo) => (
                    <div key={periodo.id} className="mod-rev">
                      <div className="mod-rev-header">
                        <strong>
                          {funcionarioPorId.get(periodo.funcionarioId)?.nome ??
                            "Funcionário não encontrado"}
                        </strong>

                        <Badge
                          color={
                            periodo.dataFim === "" || periodo.dataFim >= hoje
                              ? "green"
                              : "gray"
                          }
                        >
                          {textoIntervalo(periodo.dataInicio, periodo.dataFim)}
                        </Badge>
                      </div>

                      <div className="mod-rev-data">
                        <div>
                          <span>Função</span>
                          <strong>{periodo.funcao || "Não informada"}</strong>
                        </div>

                        <div>
                          <span>CBO</span>
                          <strong>{periodo.cbo || "Não informado"}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mod-subtitle">
                <span>Riscos do PGR neste GHE ({riscosGhe.length})</span>

                <button
                  type="button"
                  className="mod-small-btn"
                  onClick={() => navigate("/pgr")}
                >
                  <ExternalLink size={14} />
                  Abrir PGR
                </button>
              </div>

              {riscosGhe.length === 0 ? (
                <p className="mod-sub">
                  Nenhum risco vinculado. Vincule no PGR (formulário do risco
                  ou o botão de vinculação em lote).
                </p>
              ) : (
                <div className="mod-rev-list">
                  {riscosGhe.map((risco) => (
                    <div key={risco.id} className="mod-rev">
                      <div className="mod-rev-header">
                        <strong>{risco.perigo}</strong>

                        <Badge color="blue">{risco.categoria}</Badge>
                      </div>

                      <p className="mod-sub">
                        {risco.setor} - {risco.atividade} - classificação
                        interna do PGR: {risco.classificacao}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <footer className="mod-drawer-footer">
          <Button onClick={onFechar}>Fechar</Button>
        </footer>
      </aside>
    </div>
  );
}