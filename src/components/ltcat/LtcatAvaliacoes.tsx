import { useEffect, useMemo, useState } from "react";

import type { ReactNode } from "react";

import {
  AlertCircle,
  CircleCheckBig,
  Layers3,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

import { listarGhes, listarRiscosComGhe } from "../../services/gheService";
import { listarEpisResumo } from "../../services/pppService";
import {
  atualizarAvaliacao,
  criarAvaliacoes,
  excluirAvaliacao,
  listarAvaliacoes,
} from "../../services/ltcatAvaliacoesService";

import {
  ROTULO_EFICACIA_EPI,
  ROTULO_PERFIL_EXPOSICAO,
  ROTULO_SITUACAO_LAUDO,
  ROTULO_SITUACAO_REVISAO,
  ROTULO_TIPO_AGENTE_LTCAT,
  ROTULO_TIPO_AVALIACAO_LTCAT,
} from "../../models/Ltcat";

import type {
  AvaliacaoLtcat,
  AvaliacaoLtcatEntrada,
  EficaciaEpi,
  PerfilExposicao,
  RevisaoLtcat,
  SituacaoLaudo,
  SituacaoRevisao,
  TipoAgenteLtcat,
  TipoAvaliacaoLtcat,
} from "../../models/Ltcat";

import type { Ghe, RiscoGhe } from "../../models/Ghe";
import type { EpiResumo } from "../../models/Ppp";

import "../../styles/modulos.css";

interface Props {
  revisao: RevisaoLtcat;
  tituloDocumento: string;
  outrasRevisoes: RevisaoLtcat[];
  onFechar: () => void;
}

const SITUACOES_EDITAVEIS: SituacaoRevisao[] = [
  "em_elaboracao",
  "pendente_revisao",
];

function tipoPorCategoria(categoria: string): TipoAgenteLtcat | null {
  if (categoria === "Físico") {
    return "fisico";
  }

  if (categoria === "Químico") {
    return "quimico";
  }

  if (categoria === "Biológico") {
    return "biologico";
  }

  return null;
}

function linhaVazia(revisaoId: number, gheId: number): AvaliacaoLtcatEntrada {
  return {
    revisaoId,
    gheId,
    pgrId: null,
    tipoAgente: "fisico",
    agente: "",
    situacaoLaudo: "nao_informada",
    tipoAvaliacao: "nao_informada",
    perfilExposicao: "nao_informado",
    resultado: "",
    unidade: "",
    metodologia: "",
    instrumentos: "",
    medidasColetivas: "",
    epiId: null,
    epiEficaz: "nao_informado",
    conclusao: "",
    observacoes: "",
  };
}

function paraEntrada(linha: AvaliacaoLtcat): AvaliacaoLtcatEntrada {
  return {
    revisaoId: linha.revisaoId,
    gheId: linha.gheId,
    pgrId: linha.pgrId,
    tipoAgente: linha.tipoAgente,
    agente: linha.agente,
    situacaoLaudo: linha.situacaoLaudo,
    tipoAvaliacao: linha.tipoAvaliacao,
    perfilExposicao: linha.perfilExposicao,
    resultado: linha.resultado,
    unidade: linha.unidade,
    metodologia: linha.metodologia,
    instrumentos: linha.instrumentos,
    medidasColetivas: linha.medidasColetivas,
    epiId: linha.epiId,
    epiEficaz: linha.epiEficaz,
    conclusao: linha.conclusao,
    observacoes: linha.observacoes,
  };
}

export default function LtcatAvaliacoes({
  revisao,
  tituloDocumento,
  outrasRevisoes,
  onFechar,
}: Props) {
  const bloqueada = !SITUACOES_EDITAVEIS.includes(revisao.situacao);

  const [ghes, setGhes] = useState<Ghe[]>([]);
  const [riscos, setRiscos] = useState<RiscoGhe[]>([]);
  const [epis, setEpis] = useState<EpiResumo[]>([]);
  const [todas, setTodas] = useState<AvaliacaoLtcat[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const [gheId, setGheId] = useState<number | null>(null);
  const [origemCopia, setOrigemCopia] = useState("");

  const [editando, setEditando] = useState<AvaliacaoLtcat | null>(null);
  const [form, setForm] = useState<AvaliacaoLtcatEntrada | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      const [resGhes, resRiscos, resEpis, resAvaliacoes] = await Promise.all([
        listarGhes(),
        listarRiscosComGhe(),
        listarEpisResumo(),
        listarAvaliacoes(),
      ]);

      if (!ativo) {
        return;
      }

      if (!resGhes.data || !resRiscos.data || !resAvaliacoes.data) {
        setErro(
          resGhes.erro ??
            resRiscos.erro ??
            resAvaliacoes.erro ??
            "Não foi possível carregar as avaliações."
        );
      } else {
        setGhes(resGhes.data);
        setRiscos(resRiscos.data);
        setTodas(resAvaliacoes.data);
      }

      setEpis(resEpis.data ?? []);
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
      if (evento.key !== "Escape") {
        return;
      }

      if (form !== null) {
        setForm(null);
        setEditando(null);
      } else {
        onFechar();
      }
    }

    window.addEventListener("keydown", fecharComEsc);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", fecharComEsc);
    };
  }, [form, onFechar]);

  const ghesOrdenados = useMemo(
    () =>
      [...ghes].sort((a, b) =>
        a.situacao === b.situacao
          ? a.codigo.localeCompare(b.codigo, "pt-BR")
          : a.situacao === "ativo"
            ? -1
            : 1
      ),
    [ghes]
  );

  const linhasRevisao = useMemo(
    () => todas.filter((linha) => linha.revisaoId === revisao.id),
    [todas, revisao.id]
  );

  const linhasGhe = useMemo(
    () => linhasRevisao.filter((linha) => linha.gheId === gheId),
    [linhasRevisao, gheId]
  );

  const riscosGhe = useMemo(
    () => riscos.filter((risco) => risco.gheId === gheId),
    [riscos, gheId]
  );

  const candidatos = riscosGhe.filter(
    (risco) =>
      tipoPorCategoria(risco.categoria) !== null &&
      !linhasGhe.some((linha) => linha.pgrId === risco.id)
  );

  const informativos = riscosGhe.filter(
    (risco) => tipoPorCategoria(risco.categoria) === null
  );

  const pendentes = linhasRevisao.filter(
    (linha) => linha.situacaoLaudo === "nao_informada"
  ).length;

  function jaDeclarada(tipo: TipoAgenteLtcat) {
    return linhasGhe.some(
      (linha) =>
        linha.situacaoLaudo === "ausencia_agente" && linha.tipoAgente === tipo
    );
  }

  function mudar(parcial: Partial<AvaliacaoLtcatEntrada>) {
    setForm((atual) => (atual ? { ...atual, ...parcial } : atual));
  }

  async function importarRiscos() {
    if (gheId === null || candidatos.length === 0 || ocupado) {
      return;
    }

    const entradas: AvaliacaoLtcatEntrada[] = [];

    candidatos.forEach((risco) => {
      const tipo = tipoPorCategoria(risco.categoria);

      if (tipo) {
        entradas.push({
          ...linhaVazia(revisao.id, gheId),
          pgrId: risco.id,
          tipoAgente: tipo,
          agente: risco.perigo,
        });
      }
    });

    setOcupado(true);
    setErro("");

    const resultado = await criarAvaliacoes(entradas);

    setOcupado(false);

    if (resultado.erro || !resultado.data) {
      setErro(resultado.erro ?? "Não foi possível importar os riscos.");
      return;
    }

    const criadas = resultado.data;

    setTodas((atual) => [...atual, ...criadas]);

    setAviso(
      `${criadas.length} risco(s) importado(s) do PGR. Preencha e confira as informações técnicas de cada avaliação com o laudo.`
    );
  }

  async function declararAusencia(tipo: TipoAgenteLtcat) {
    if (gheId === null || ocupado) {
      return;
    }

    setOcupado(true);
    setErro("");

    const resultado = await criarAvaliacoes([
      {
        ...linhaVazia(revisao.id, gheId),
        tipoAgente: tipo,
        situacaoLaudo: "ausencia_agente",
      },
    ]);

    setOcupado(false);

    if (resultado.erro || !resultado.data) {
      setErro(resultado.erro ?? "Não foi possível registrar a declaração.");
      return;
    }

    const criadas = resultado.data;

    setTodas((atual) => [...atual, ...criadas]);

    setAviso(
      "Declaração de ausência registrada. Ela deve refletir o que consta no laudo."
    );
  }

  async function copiarDe() {
    const origem = Number(origemCopia);

    if (!origem || ocupado) {
      return;
    }

    const novas = todas
      .filter((linha) => linha.revisaoId === origem)
      .map((linha) => ({ ...paraEntrada(linha), revisaoId: revisao.id }));

    if (novas.length === 0) {
      setErro("A revisão escolhida não possui avaliações para copiar.");
      return;
    }

    setOcupado(true);
    setErro("");

    const resultado = await criarAvaliacoes(novas);

    setOcupado(false);

    if (resultado.erro || !resultado.data) {
      setErro(resultado.erro ?? "Não foi possível copiar as avaliações.");
      return;
    }

    const criadas = resultado.data;

    setTodas((atual) => [...atual, ...criadas]);

    setAviso(
      `${criadas.length} avaliação(ões) copiada(s). Revise cada uma: o conteúdo técnico precisa refletir esta revisão do laudo.`
    );
  }

  function abrirEdicao(linha: AvaliacaoLtcat) {
    setEditando(linha);
    setErroForm("");
    setForm(paraEntrada(linha));
  }

  function abrirNova() {
    if (gheId === null) {
      return;
    }

    setEditando(null);
    setErroForm("");

    setForm({
      ...linhaVazia(revisao.id, gheId),
      situacaoLaudo: "agente_presente",
    });
  }

  async function salvarForm() {
    if (!form || salvando) {
      return;
    }

    if (form.situacaoLaudo !== "ausencia_agente" && !form.agente.trim()) {
      setErroForm("Informe o agente, conforme consta no laudo.");
      return;
    }

    setSalvando(true);
    setErroForm("");

    if (editando) {
      const resultado = await atualizarAvaliacao(editando.id, form);

      setSalvando(false);

      if (resultado.erro || !resultado.data) {
        setErroForm(resultado.erro ?? "Não foi possível salvar.");
        return;
      }

      const salva = resultado.data;

      setTodas((atual) =>
        atual.map((linha) => (linha.id === salva.id ? salva : linha))
      );
    } else {
      const resultado = await criarAvaliacoes([form]);

      setSalvando(false);

      if (resultado.erro || !resultado.data) {
        setErroForm(resultado.erro ?? "Não foi possível salvar.");
        return;
      }

      const criadas = resultado.data;

      setTodas((atual) => [...atual, ...criadas]);
    }

    setForm(null);
    setEditando(null);
    setAviso("Avaliação salva.");
  }

  async function excluir(linha: AvaliacaoLtcat) {
    const confirmar = window.confirm(
      "Deseja realmente excluir esta avaliação da revisão?"
    );

    if (!confirmar) {
      return;
    }

    setErro("");

    const resultado = await excluirAvaliacao(linha.id);

    if (resultado.erro) {
      setErro(resultado.erro);
      return;
    }

    setTodas((atual) => atual.filter((item) => item.id !== linha.id));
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
        style={{ width: 720 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="aval-titulo"
      >
        <header className="mod-drawer-header">
          <div className="mod-drawer-header-main">
            <div className="mod-drawer-icon">
              <Layers3 size={22} />
            </div>

            <div className="mod-drawer-title">
              <span className="mod-drawer-eyebrow">{tituloDocumento}</span>

              <h2 id="aval-titulo">
                Avaliações da revisão {revisao.numero}
              </h2>

              <p>
                {ROTULO_SITUACAO_REVISAO[revisao.situacao]} -{" "}
                {linhasRevisao.length} linha(s), {pendentes} a preencher
              </p>
            </div>
          </div>

          <button
            type="button"
            className="mod-drawer-close"
            onClick={onFechar}
            aria-label="Fechar avaliações"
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
              <strong>Transcrição para conferência</strong>
              <span>
                Registre aqui o que consta no laudo oficial, elaborado pelo
                profissional habilitado. O sistema importa os riscos do PGR
                apenas como ponto de partida e não preenche avaliações,
                resultados nem conclusões.
              </span>
            </div>
          </div>

          {bloqueada && (
            <div className="mod-form-aviso" style={{ margin: "0 0 14px" }}>
              Revisão {ROTULO_SITUACAO_REVISAO[revisao.situacao].toLowerCase()}:
              as avaliações estão travadas para consulta. Para alterar, registre
              uma nova revisão.
            </div>
          )}

          {erro && (
            <div className="mod-form-erro" role="alert">
              <AlertCircle size={17} />
              <span>{erro}</span>
            </div>
          )}

          {aviso && (
            <div className="mod-banner mod-banner-ok" role="status">
              <div className="mod-banner-main">
                <CircleCheckBig size={18} />
                <span>{aviso}</span>
              </div>

              <button
                type="button"
                onClick={() => setAviso("")}
                aria-label="Fechar aviso"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {carregando ? (
            <p className="mod-sub">Carregando...</p>
          ) : (
            <>
              {!bloqueada &&
                linhasRevisao.length === 0 &&
                outrasRevisoes.length > 0 && (
                  <section className="mod-form-section">
                    <div className="mod-field">
                      <label htmlFor="aval-copia">
                        Copiar avaliações de outra revisão deste documento
                      </label>

                      <select
                        id="aval-copia"
                        className="mod-input"
                        value={origemCopia}
                        onChange={(e) => setOrigemCopia(e.target.value)}
                      >
                        <option value="">Selecione a revisão de origem</option>

                        {outrasRevisoes.map((outra) => (
                          <option key={outra.id} value={outra.id}>
                            Revisão {outra.numero} (
                            {ROTULO_SITUACAO_REVISAO[outra.situacao]})
                          </option>
                        ))}
                      </select>

                      <small>
                        Útil ao criar uma nova revisão. Depois de copiar,
                        confira cada linha com o laudo desta revisão.
                      </small>
                    </div>

                    <Button
                      onClick={() => {
                        void copiarDe();
                      }}
                      disabled={!origemCopia || ocupado}
                    >
                      Copiar avaliações
                    </Button>
                  </section>
                )}

              <section className="mod-form-section">
                <div className="mod-field">
                  <label htmlFor="aval-ghe">GHE avaliado</label>

                  <select
                    id="aval-ghe"
                    className="mod-input"
                    value={gheId ?? ""}
                    onChange={(e) =>
                      setGheId(e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">Selecione o GHE</option>

                    {ghesOrdenados.map((ghe) => (
                      <option key={ghe.id} value={ghe.id}>
                        {ghe.codigo} - {ghe.nome}
                        {ghe.situacao === "arquivado" ? " (arquivado)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              {gheId !== null && (
                <>
                  <div className="mod-subtitle" style={{ marginTop: 0 }}>
                    <span>Riscos do PGR neste GHE</span>

                    <button
                      type="button"
                      className="mod-small-btn mod-small-btn-primary"
                      disabled={
                        bloqueada || candidatos.length === 0 || ocupado
                      }
                      onClick={() => {
                        void importarRiscos();
                      }}
                    >
                      <Plus size={14} />
                      Importar {candidatos.length} risco(s) do PGR
                    </button>
                  </div>

                  {riscosGhe.length === 0 ? (
                    <p className="mod-sub">
                      Nenhum risco do PGR está vinculado a este GHE. Vincule no
                      PGR ou registre manualmente o que consta no laudo.
                    </p>
                  ) : (
                    <p className="mod-sub">
                      Só riscos Físicos, Químicos e Biológicos são importados
                      (agentes avaliados para fins previdenciários).
                    </p>
                  )}

                  {informativos.length > 0 && (
                    <div className="mod-pend mod-pend-conferencia">
                      <AlertCircle
                        size={17}
                        style={{ flexShrink: 0, marginTop: 2 }}
                      />

                      <span>
                        {informativos.length} risco(s) ergonômico(s) ou de
                        acidente do PGR não são importados (fora do escopo de
                        agentes nocivos do LTCAT):{" "}
                        {informativos.map((risco) => risco.perigo).join("; ")}.
                      </span>
                    </div>
                  )}

                  <div className="mod-subtitle">
                    <span>Declarações de ausência de agente</span>
                  </div>

                  <div className="mod-rev-actions" style={{ marginTop: 0 }}>
                    {(
                      ["fisico", "quimico", "biologico"] as TipoAgenteLtcat[]
                    ).map((tipo) => (
                      <button
                        key={tipo}
                        type="button"
                        className="mod-small-btn"
                        disabled={bloqueada || jaDeclarada(tipo) || ocupado}
                        onClick={() => {
                          void declararAusencia(tipo);
                        }}
                      >
                        {jaDeclarada(tipo) ? "Declarada: " : "Declarar ausência: "}
                        {ROTULO_TIPO_AGENTE_LTCAT[tipo]}
                      </button>
                    ))}
                  </div>

                  <div className="mod-subtitle">
                    <span>Avaliações deste GHE ({linhasGhe.length})</span>

                    <button
                      type="button"
                      className="mod-small-btn"
                      disabled={bloqueada}
                      onClick={abrirNova}
                    >
                      <Plus size={14} />
                      Agente do laudo sem risco no PGR
                    </button>
                  </div>

                  {linhasGhe.length === 0 ? (
                    <p className="mod-sub">Nenhuma avaliação registrada.</p>
                  ) : (
                    <div className="mod-rev-list">
                      {linhasGhe.map((linha) => (
                        <div key={linha.id} className="mod-rev">
                          <div className="mod-rev-header">
                            <strong>
                              {linha.situacaoLaudo === "ausencia_agente"
                                ? `Ausência de agente: ${ROTULO_TIPO_AGENTE_LTCAT[linha.tipoAgente]}`
                                : linha.agente}
                            </strong>

                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <Badge color="blue">
                                {ROTULO_TIPO_AGENTE_LTCAT[linha.tipoAgente]}
                              </Badge>

                              <Badge
                                color={
                                  linha.situacaoLaudo === "nao_informada"
                                    ? "yellow"
                                    : "green"
                                }
                              >
                                {ROTULO_SITUACAO_LAUDO[linha.situacaoLaudo]}
                              </Badge>
                            </div>
                          </div>

                          {linha.situacaoLaudo !== "ausencia_agente" && (
                            <div className="mod-rev-data">
                              <div>
                                <span>Avaliação</span>
                                <strong>
                                  {ROTULO_TIPO_AVALIACAO_LTCAT[linha.tipoAvaliacao]}
                                </strong>
                              </div>

                              <div>
                                <span>Permanência</span>
                                <strong>
                                  {ROTULO_PERFIL_EXPOSICAO[linha.perfilExposicao]}
                                </strong>
                              </div>

                              <div>
                                <span>Resultado</span>
                                <strong>
                                  {[linha.resultado, linha.unidade]
                                    .filter(Boolean)
                                    .join(" ") || "Não informado"}
                                </strong>
                              </div>

                              <div>
                                <span>Metodologia</span>
                                <strong>
                                  {linha.metodologia || "Não informada"}
                                </strong>
                              </div>

                              <div>
                                <span>EPI e eficácia</span>
                                <strong>
                                  {linha.epiId !== null
                                    ? (epis.find((epi) => epi.id === linha.epiId)
                                        ?.nome ?? "EPI não encontrado")
                                    : "Sem EPI informado"}{" "}
                                  - {ROTULO_EFICACIA_EPI[linha.epiEficaz]}
                                </strong>
                              </div>

                              <div>
                                <span>Proteção coletiva</span>
                                <strong>
                                  {linha.medidasColetivas || "Não informada"}
                                </strong>
                              </div>
                            </div>
                          )}

                          {linha.conclusao && (
                            <p className="mod-sub" style={{ marginTop: 8 }}>
                              <strong>Conclusão transcrita: </strong>
                              {linha.conclusao}
                            </p>
                          )}

                          <div className="mod-rev-actions">
                            <button
                              type="button"
                              className="mod-small-btn"
                              disabled={bloqueada}
                              onClick={() => abrirEdicao(linha)}
                            >
                              <Pencil size={14} />
                              Preencher e conferir
                            </button>

                            <button
                              type="button"
                              className="mod-small-btn mod-small-btn-danger"
                              disabled={bloqueada}
                              onClick={() => {
                                void excluir(linha);
                              }}
                            >
                              <Trash2 size={14} />
                              Excluir
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <footer className="mod-drawer-footer">
          <Button onClick={onFechar}>Fechar</Button>
        </footer>
      </aside>

      {form && (
        <div
          className="mod-drawer-overlay"
          style={{ zIndex: 2100 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setForm(null);
              setEditando(null);
            }
          }}
        >
          <aside
            className="mod-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aval-form-titulo"
          >
            <header className="mod-drawer-header">
              <div className="mod-drawer-header-main">
                <div className="mod-drawer-icon">
                  <Pencil size={22} />
                </div>

                <div className="mod-drawer-title">
                  <span className="mod-drawer-eyebrow">
                    Revisão {revisao.numero}
                  </span>

                  <h2 id="aval-form-titulo">Dados da avaliação</h2>

                  <p>Informe conforme o laudo oficial.</p>
                </div>
              </div>

              <button
                type="button"
                className="mod-drawer-close"
                onClick={() => {
                  setForm(null);
                  setEditando(null);
                }}
                aria-label="Fechar formulário"
              >
                <X size={19} />
              </button>
            </header>

            <div className="mod-drawer-content">
              {erroForm && (
                <div className="mod-form-erro" role="alert">
                  <AlertCircle size={17} />
                  <span>{erroForm}</span>
                </div>
              )}

              <section className="mod-form-section">
                <Selecao
                  id="af-situacao"
                  label="Situação conforme o laudo"
                  value={form.situacaoLaudo}
                  onChange={(valor) =>
                    mudar({ situacaoLaudo: valor as SituacaoLaudo })
                  }
                >
                  <option value="nao_informada">
                    {ROTULO_SITUACAO_LAUDO.nao_informada}
                  </option>
                  <option value="agente_presente">
                    {ROTULO_SITUACAO_LAUDO.agente_presente}
                  </option>

                  {form.situacaoLaudo === "ausencia_agente" && (
                    <option value="ausencia_agente">
                      {ROTULO_SITUACAO_LAUDO.ausencia_agente}
                    </option>
                  )}
                </Selecao>

                {form.pgrId === null &&
                  form.situacaoLaudo !== "ausencia_agente" && (
                    <Selecao
                      id="af-tipo"
                      label="Tipo de agente"
                      value={form.tipoAgente}
                      onChange={(valor) =>
                        mudar({ tipoAgente: valor as TipoAgenteLtcat })
                      }
                    >
                      <option value="fisico">Físico</option>
                      <option value="quimico">Químico</option>
                      <option value="biologico">Biológico</option>
                    </Selecao>
                  )}

                {form.situacaoLaudo !== "ausencia_agente" && (
                  <Campo
                    id="af-agente"
                    label="Agente"
                    obrigatorio
                    maxLength={150}
                    value={form.agente}
                    onChange={(valor) => mudar({ agente: valor })}
                  />
                )}
              </section>

              {form.situacaoLaudo !== "ausencia_agente" && (
                <>
                  <section className="mod-form-section">
                    <div className="mod-grid-2">
                      <Selecao
                        id="af-avaliacao"
                        label="Tipo de avaliação"
                        value={form.tipoAvaliacao}
                        onChange={(valor) =>
                          mudar({ tipoAvaliacao: valor as TipoAvaliacaoLtcat })
                        }
                      >
                        <option value="nao_informada">Não informada</option>
                        <option value="qualitativa">Qualitativa</option>
                        <option value="quantitativa">Quantitativa</option>
                      </Selecao>

                      <Selecao
                        id="af-perfil"
                        label="Permanência da exposição"
                        value={form.perfilExposicao}
                        onChange={(valor) =>
                          mudar({ perfilExposicao: valor as PerfilExposicao })
                        }
                      >
                        <option value="nao_informado">Não informado</option>
                        <option value="ocasional">Ocasional</option>
                        <option value="intermitente">Intermitente</option>
                        <option value="permanente">Permanente</option>
                      </Selecao>
                    </div>

                    <div className="mod-grid-2">
                      <Campo
                        id="af-resultado"
                        label="Resultado"
                        maxLength={60}
                        value={form.resultado}
                        onChange={(valor) => mudar({ resultado: valor })}
                      />

                      <Campo
                        id="af-unidade"
                        label="Unidade"
                        maxLength={30}
                        value={form.unidade}
                        onChange={(valor) => mudar({ unidade: valor })}
                      />
                    </div>

                    <Campo
                      id="af-metodologia"
                      label="Metodologia"
                      maxLength={200}
                      value={form.metodologia}
                      onChange={(valor) => mudar({ metodologia: valor })}
                    />

                    <Campo
                      id="af-instrumentos"
                      label="Instrumentos utilizados"
                      maxLength={250}
                      placeholder="Equipamento, modelo, nº de série e certificado de calibração, se constarem no laudo"
                      value={form.instrumentos}
                      onChange={(valor) => mudar({ instrumentos: valor })}
                    />
                  </section>

                  <section className="mod-form-section">
                    <AreaTexto
                      id="af-coletivas"
                      label="Medidas de proteção coletiva"
                      rows={3}
                      maxLength={500}
                      value={form.medidasColetivas}
                      onChange={(valor) => mudar({ medidasColetivas: valor })}
                    />

                    <Selecao
                      id="af-epi"
                      label="EPI relacionado"
                      value={form.epiId === null ? "" : String(form.epiId)}
                      onChange={(valor) =>
                        mudar({ epiId: valor ? Number(valor) : null })
                      }
                    >
                      <option value="">Nenhum</option>

                      {epis.map((epi) => (
                        <option key={epi.id} value={epi.id}>
                          {epi.nome} (CA {epi.ca})
                        </option>
                      ))}
                    </Selecao>

                    <Selecao
                      id="af-eficaz"
                      label="Eficácia do EPI (conforme o responsável técnico)"
                      value={form.epiEficaz}
                      onChange={(valor) =>
                        mudar({ epiEficaz: valor as EficaciaEpi })
                      }
                    >
                      <option value="nao_informado">Não informada</option>
                      <option value="sim">Sim, conforme o responsável técnico</option>
                      <option value="nao">Não</option>
                    </Selecao>
                  </section>
                </>
              )}

              <section className="mod-form-section">
                <AreaTexto
                  id="af-conclusao"
                  label="Conclusão transcrita do laudo"
                  rows={3}
                  maxLength={600}
                  value={form.conclusao}
                  onChange={(valor) => mudar({ conclusao: valor })}
                />

                <AreaTexto
                  id="af-obs"
                  label="Observações"
                  rows={2}
                  maxLength={400}
                  value={form.observacoes}
                  onChange={(valor) => mudar({ observacoes: valor })}
                />
              </section>
            </div>

            <footer className="mod-drawer-footer">
              <Button
                onClick={() => {
                  setForm(null);
                  setEditando(null);
                }}
                color="#64748B"
                disabled={salvando}
              >
                Cancelar
              </Button>

              <Button
                onClick={() => {
                  void salvarForm();
                }}
                disabled={salvando}
              >
                {salvando ? "Salvando..." : "Salvar avaliação"}
              </Button>
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}

function Campo({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  obrigatorio = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  maxLength?: number;
  obrigatorio?: boolean;
}) {
  return (
    <div className="mod-field">
      <label htmlFor={id}>
        {label}
        {obrigatorio && <span>*</span>}
      </label>

      <input
        id={id}
        className="mod-input"
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Selecao({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="mod-field">
      <label htmlFor={id}>{label}</label>

      <select
        id={id}
        className="mod-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
    </div>
  );
}

function AreaTexto({
  id,
  label,
  value,
  onChange,
  rows = 3,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  rows?: number;
  maxLength?: number;
}) {
  return (
    <div className="mod-field">
      <label htmlFor={id}>{label}</label>

      <textarea
        id={id}
        className="mod-input mod-textarea"
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}