import {
    useCallback,
    useEffect,
    useMemo,
    useState,
  } from "react";
  
  import type { ReactNode } from "react";
  
  import {
    AlertCircle,
    Building2,
    Eye,
    CircleCheckBig,
    FileText,
    Layers3,
    Pencil,
    Plus,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Trash2,
    X,
  } from "lucide-react";
  
  import PageHeader from "../components/ui/PageHeader";
  import StatCard from "../components/ui/StatCard";
  import Button from "../components/ui/Button";
  import Badge from "../components/ui/Badge";
  
  import { useViewportWidth } from "../hooks/useViewportWidth";
  import GheDetalhe from "../components/ghe/GheDetalhe";
  
  import {
    atualizarGhe,
    criarGhe,
    excluirGhe,
    listarGhes,
  } from "../services/gheService";
  
  import type { Ghe, GheEntrada, SituacaoGhe } from "../models/Ghe";
  
  import "../styles/modulos.css";
  
  type FiltroSituacao = "" | SituacaoGhe;
  
  const formularioInicial: GheEntrada = {
    codigo: "",
    nome: "",
    setor: "",
    estabelecimento: "",
    descricaoAmbiente: "",
    descricaoAtividades: "",
    situacao: "ativo",
    observacoes: "",
  };
  
  function paraEntrada(ghe: Ghe): GheEntrada {
    return {
      codigo: ghe.codigo,
      nome: ghe.nome,
      setor: ghe.setor,
      estabelecimento: ghe.estabelecimento,
      descricaoAmbiente: ghe.descricaoAmbiente,
      descricaoAtividades: ghe.descricaoAtividades,
      situacao: ghe.situacao,
      observacoes: ghe.observacoes,
    };
  }
  
  function normalizar(texto: string) {
    return texto.trim().toLowerCase();
  }
  
  function resumir(texto: string, limite: number) {
    const limpo = texto.trim();
  
    if (limpo.length <= limite) {
      return limpo;
    }
  
    return `${limpo.slice(0, limite).trimEnd()}...`;
  }
  
  function proximoCodigo(ghes: Ghe[]) {
    let maior = 0;
  
    ghes.forEach((ghe) => {
      const encontrado = ghe.codigo.match(/(\d+)\s*$/);
  
      if (encontrado) {
        maior = Math.max(maior, Number(encontrado[1]));
      }
    });
  
    return `GHE ${String(maior + 1).padStart(2, "0")}`;
  }
  
  function validarFormulario(formulario: GheEntrada) {
    if (!formulario.codigo.trim()) {
      return "Informe o código do GHE (por exemplo, GHE 01).";
    }
  
    if (!formulario.nome.trim()) {
      return "Informe o nome do GHE (por exemplo, Cozinha quente).";
    }
  
    return "";
  }
  
  export default function GhePagina() {
    const largura = useViewportWidth();
  
    const mobile = largura <= 650;
    const tablet = largura <= 900;
    const telaMedia = largura <= 1180;
  
    const [ghes, setGhes] = useState<Ghe[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erroLista, setErroLista] = useState("");
    const [erroAcao, setErroAcao] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [tentativa, setTentativa] = useState(0);
  
    const [pesquisa, setPesquisa] = useState("");
    const [filtroSituacao, setFiltroSituacao] = useState<FiltroSituacao>("");
    const [filtroSetor, setFiltroSetor] = useState("");
  
    const [drawerAberto, setDrawerAberto] = useState(false);
    const [editando, setEditando] = useState<Ghe | null>(null);
    const [formulario, setFormulario] =
      useState<GheEntrada>(formularioInicial);
    const [salvando, setSalvando] = useState(false);
    const [erroFormulario, setErroFormulario] = useState("");
    const [detalhe, setDetalhe] = useState<Ghe | null>(null);
  
    /* CARREGAMENTO */
  
    useEffect(() => {
      let componenteAtivo = true;
  
      async function carregar() {
        const resultado = await listarGhes();
  
        if (!componenteAtivo) {
          return;
        }
  
        if (resultado.erro || !resultado.data) {
          setGhes([]);
          setErroLista(resultado.erro ?? "Não foi possível carregar os GHEs.");
        } else {
          setGhes(resultado.data);
          setErroLista("");
        }
  
        setCarregando(false);
      }
  
      void carregar();
  
      return () => {
        componenteAtivo = false;
      };
    }, [tentativa]);
  
    useEffect(() => {
      if (!mensagem) {
        return;
      }
  
      const temporizador = window.setTimeout(() => {
        setMensagem("");
      }, 5000);
  
      return () => {
        window.clearTimeout(temporizador);
      };
    }, [mensagem]);
  
    /* DRAWER */
  
    const fecharDrawer = useCallback(() => {
      setDrawerAberto(false);
      setEditando(null);
      setErroFormulario("");
      setFormulario(formularioInicial);
    }, []);
  
    useEffect(() => {
      if (!drawerAberto) {
        return;
      }
  
      const overflowAnterior = document.body.style.overflow;
  
      document.body.style.overflow = "hidden";
  
      function fecharComEsc(evento: KeyboardEvent) {
        if (evento.key === "Escape") {
          fecharDrawer();
        }
      }
  
      window.addEventListener("keydown", fecharComEsc);
  
      return () => {
        document.body.style.overflow = overflowAnterior;
        window.removeEventListener("keydown", fecharComEsc);
      };
    }, [drawerAberto, fecharDrawer]);
  
    /* INDICADORES (dados reais) */
  
    const totalAtivos = ghes.filter((ghe) => ghe.situacao === "ativo").length;
  
    const totalArquivados = ghes.length - totalAtivos;
  
    const totalIncompletos = ghes.filter(
      (ghe) =>
        ghe.situacao === "ativo" &&
        (!ghe.descricaoAmbiente.trim() || !ghe.descricaoAtividades.trim())
    ).length;
  
    const setores = useMemo(
      () =>
        Array.from(
          new Set(ghes.map((ghe) => ghe.setor).filter((setor) => setor !== ""))
        ).sort((a, b) => a.localeCompare(b, "pt-BR")),
      [ghes]
    );
  
    /* FILTROS */
  
    const ghesFiltrados = useMemo(() => {
      const termo = normalizar(pesquisa);
  
      return ghes.filter((ghe) => {
        const correspondePesquisa =
          !termo ||
          ghe.codigo.toLowerCase().includes(termo) ||
          ghe.nome.toLowerCase().includes(termo) ||
          ghe.setor.toLowerCase().includes(termo) ||
          ghe.estabelecimento.toLowerCase().includes(termo);
  
        const correspondeSituacao =
          !filtroSituacao || ghe.situacao === filtroSituacao;
  
        const correspondeSetor = !filtroSetor || ghe.setor === filtroSetor;
  
        return correspondePesquisa && correspondeSituacao && correspondeSetor;
      });
    }, [ghes, pesquisa, filtroSituacao, filtroSetor]);
  
    const filtrosAtivos =
      pesquisa.trim() !== "" || filtroSituacao !== "" || filtroSetor !== "";
  
    /* AVISO DE CÓDIGO REPETIDO */
  
    const codigoRepetido = useMemo(() => {
      const codigo = normalizar(formulario.codigo);
  
      if (!codigo) {
        return false;
      }
  
      return ghes.some(
        (ghe) =>
          ghe.id !== (editando?.id ?? 0) && normalizar(ghe.codigo) === codigo
      );
    }, [formulario.codigo, ghes, editando]);
  
    /* AÇÕES */
  
    function abrirNovo() {
      setEditando(null);
      setErroFormulario("");
      setFormulario({ ...formularioInicial, codigo: proximoCodigo(ghes) });
      setDrawerAberto(true);
    }
  
    function abrirEdicao(ghe: Ghe) {
      setEditando(ghe);
      setErroFormulario("");
      setFormulario(paraEntrada(ghe));
      setDrawerAberto(true);
    }
  
    function limparFiltros() {
      setPesquisa("");
      setFiltroSituacao("");
      setFiltroSetor("");
    }
  
    function tentarNovamente() {
      setErroLista("");
      setCarregando(true);
      setTentativa((valor) => valor + 1);
    }
  
    async function salvar() {
      if (salvando) {
        return;
      }
  
      const erroValidacao = validarFormulario(formulario);
  
      if (erroValidacao) {
        setErroFormulario(erroValidacao);
        return;
      }
  
      setSalvando(true);
      setErroFormulario("");
  
      const idEditando = editando?.id ?? null;
  
      const resultado =
        idEditando !== null
          ? await atualizarGhe(idEditando, formulario)
          : await criarGhe(formulario);
  
      setSalvando(false);
  
      if (resultado.erro || !resultado.data) {
        setErroFormulario(resultado.erro ?? "Não foi possível salvar o GHE.");
        return;
      }
  
      const salvo = resultado.data;
  
      setGhes((listaAtual) =>
        (idEditando !== null
          ? listaAtual.map((item) => (item.id === salvo.id ? salvo : item))
          : [...listaAtual, salvo]
        ).sort((a, b) => a.codigo.localeCompare(b.codigo, "pt-BR"))
      );
  
      setMensagem(
        idEditando !== null
          ? "GHE atualizado com sucesso."
          : "GHE cadastrado com sucesso."
      );
  
      fecharDrawer();
    }
  
    async function excluir(ghe: Ghe) {
      const confirmar = window.confirm(
        `Deseja realmente excluir o ${ghe.codigo} (${ghe.nome})? Se ele já tiver vínculos, o sistema recusará a exclusão e você poderá arquivá-lo.`
      );
  
      if (!confirmar) {
        return;
      }
  
      setErroAcao("");
  
      const resultado = await excluirGhe(ghe.id);
  
      if (resultado.erro) {
        setErroAcao(resultado.erro);
        return;
      }
  
      setGhes((listaAtual) => listaAtual.filter((item) => item.id !== ghe.id));
  
      setMensagem("GHE excluído com sucesso.");
    }
  
    /* CONTEÚDO */
  
    function renderizarConteudo() {
      if (carregando) {
        return (
          <div className="mod-loading">
            <Layers3 size={22} />
            Carregando GHEs...
          </div>
        );
      }
  
      if (erroLista) {
        return (
          <EstadoVazio
            titulo="Não foi possível carregar os GHEs"
            texto={erroLista}
            acao={<Button onClick={tentarNovamente}>Tentar novamente</Button>}
            mobile={mobile}
          />
        );
      }
  
      if (ghes.length === 0) {
        return (
          <EstadoVazio
            titulo="Nenhum GHE cadastrado"
            texto="Cadastre os grupos de exposição do estabelecimento. Nas próximas etapas você poderá ligar a eles os riscos do PGR e os trabalhadores."
            acao={<Button onClick={abrirNovo}>Cadastrar primeiro GHE</Button>}
            mobile={mobile}
          />
        );
      }
  
      if (ghesFiltrados.length === 0) {
        return (
          <EstadoVazio
            titulo="Nenhum GHE corresponde aos filtros"
            texto="Altere a pesquisa ou os filtros para visualizar outros registros."
            mobile={mobile}
          />
        );
      }
  
      if (mobile) {
        return (
          <div className="mod-mobile-list">
            {ghesFiltrados.map((ghe) => (
              <article
                key={ghe.id}
                className={`mod-mobile-card ${
                  ghe.situacao === "arquivado" ? "mod-mobile-card-off" : ""
                }`}
              >
                <div className="mod-mobile-header">
                  <div className="mod-person">
                    <div className="mod-avatar">
                      <Layers3 size={18} />
                    </div>
  
                    <div>
                      <strong>{ghe.codigo}</strong>
                      <span>{ghe.nome}</span>
                    </div>
                  </div>
  
                  <SituacaoBadge situacao={ghe.situacao} />
                </div>
  
                <div className="mod-mobile-data">
                  <div>
                    <span>Setor</span>
                    <strong>{ghe.setor || "Não informado"}</strong>
                  </div>
  
                  <div>
                    <span>Estabelecimento</span>
                    <strong>{ghe.estabelecimento || "Não informado"}</strong>
                  </div>
  
                  <div style={{ gridColumn: "1 / -1" }}>
                    <span>Ambiente</span>
                    <strong>
                      {resumir(ghe.descricaoAmbiente, 140) || "Não descrito"}
                    </strong>
                  </div>
  
                  <div style={{ gridColumn: "1 / -1" }}>
                    <span>Atividades</span>
                    <strong>
                      {resumir(ghe.descricaoAtividades, 140) || "Não descritas"}
                    </strong>
                  </div>
                </div>
  
                <div
                  className="mod-mobile-actions"
                  style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
                >
                 <button
                  type="button"
                  className="mod-btn-view"
                  onClick={() => setDetalhe(ghe)}
                >
                  <Eye size={15} />
                  Detalhes
                </button>
                  <button
                    type="button"
                    className="mod-btn-edit"
                    onClick={() => abrirEdicao(ghe)}
                  >
                    <Pencil size={15} />
                    Editar
                  </button>
  
                  <button
                    type="button"
                    className="mod-btn-delete"
                    onClick={() => void excluir(ghe)}
                  >
                    <Trash2 size={15} />
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        );
      }
  
      return (
        <div className="mod-table-container">
          <table className="mod-table">
            <thead>
              <tr>
                <th>GHE</th>
                <th>Setor e estabelecimento</th>
                <th>Ambiente e atividades</th>
                <th>Situação</th>
                <th style={{ textAlign: "center" }}>Ações</th>
              </tr>
            </thead>
  
            <tbody>
              {ghesFiltrados.map((ghe) => (
                <tr key={ghe.id}>
                  <td>
                    <div className="mod-person">
                      <div className="mod-avatar">
                        <Layers3 size={19} />
                      </div>
  
                      <div>
                        <strong>{ghe.codigo}</strong>
                        <span>{ghe.nome}</span>
                      </div>
                    </div>
                  </td>
  
                  <td>
                    <div style={{ minWidth: 170 }}>
                      <div className="mod-line" style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <Building2 size={15} color="#94a3b8" />
                        <strong style={{ color: "#0f172a" }}>
                          {ghe.setor || "Setor não informado"}
                        </strong>
                      </div>
  
                      <div className="mod-sub">
                        {ghe.estabelecimento || "Estabelecimento não informado"}
                      </div>
                    </div>
                  </td>
  
                  <td>
                    <div style={{ minWidth: 240, maxWidth: 340 }}>
                      <div>
                        <strong style={{ color: "#64748b" }}>Ambiente: </strong>
                        {resumir(ghe.descricaoAmbiente, 90) || (
                          <span className="mod-muted">não descrito</span>
                        )}
                      </div>
  
                      <div className="mod-sub" style={{ marginTop: 6 }}>
                        <strong>Atividades: </strong>
                        {resumir(ghe.descricaoAtividades, 90) || "não descritas"}
                      </div>
                    </div>
                  </td>
  
                  <td>
                    <SituacaoBadge situacao={ghe.situacao} />
                  </td>
  
                  <td>
                    <div className="mod-actions" style={{ minWidth: 130 }}>
                    <button
                        type="button"
                        title="Ver trabalhadores e riscos"
                        aria-label="Ver trabalhadores e riscos"
                        className="mod-action mod-action-view"
                        onClick={() => setDetalhe(ghe)}
                      >
                        <Eye size={17} />
                      </button>
                     
                      <button
                        type="button"
                        title="Editar GHE"
                        aria-label="Editar GHE"
                        className="mod-action mod-action-edit"
                        onClick={() => abrirEdicao(ghe)}
                      >
                        <Pencil size={17} />
                      </button>
  
                      <button
                        type="button"
                        title="Excluir GHE"
                        aria-label="Excluir GHE"
                        className="mod-action mod-action-delete"
                        onClick={() => void excluir(ghe)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  
    return (
      <main
        className="mod-page"
        style={{
          padding: mobile
            ? "18px 14px 28px"
            : tablet
              ? "24px 20px 32px"
              : "32px",
        }}
      >
        <PageHeader
          title="GHE: Grupos Homogêneos de Exposição"
          subtitle="Agrupamento de trabalhadores com condições de exposição semelhantes, base para relacionar PGR, LTCAT e PPP."
          icon={Layers3}
        >
          <Button onClick={abrirNovo}>
            <span className="mod-button-content">
              <Plus size={18} />
              Novo GHE
            </span>
          </Button>
        </PageHeader>
  
        <div className="mod-banner mod-banner-info" role="note">
          <div className="mod-banner-main">
            <ShieldCheck size={18} />
  
            <span>
              Módulo de organização. A definição técnica dos grupos e a avaliação
              das exposições são do profissional habilitado, nos documentos
              oficiais (PGR e LTCAT). O SafeKitchen organiza e relaciona as
              informações e não substitui esses documentos.
            </span>
          </div>
        </div>
  
        {mensagem && (
          <div className="mod-banner mod-banner-ok" role="status">
            <div className="mod-banner-main">
              <CircleCheckBig size={18} />
              <span>{mensagem}</span>
            </div>
  
            <button
              type="button"
              onClick={() => setMensagem("")}
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}
  
        {erroAcao && (
          <div className="mod-banner mod-banner-erro" role="alert">
            <div className="mod-banner-main">
              <AlertCircle size={18} />
              <span>{erroAcao}</span>
            </div>
  
            <button
              type="button"
              onClick={() => setErroAcao("")}
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          </div>
        )}
  
        <div
          className="mod-stats"
          style={{
            gridTemplateColumns: mobile
              ? "minmax(0, 1fr)"
              : telaMedia
                ? "repeat(2, minmax(0, 1fr))"
                : "repeat(4, minmax(0, 1fr))",
          }}
        >
          <StatCard
            title="GHEs Cadastrados"
            value={ghes.length}
            icon={<Layers3 size={22} />}
            color="#2563EB"
          />
  
          <StatCard
            title="Ativos"
            value={totalAtivos}
            icon={<CircleCheckBig size={22} />}
            color="#16A34A"
          />
  
          <StatCard
            title="Arquivados"
            value={totalArquivados}
            icon={<FileText size={22} />}
            color="#64748B"
          />
  
          <StatCard
            title="Cadastros Incompletos"
            value={totalIncompletos}
            icon={<AlertCircle size={22} />}
            color="#F59E0B"
          />
        </div>
  
        <section className="mod-panel">
          <div className="mod-panel-heading">
            <div>
              <span className="mod-eyebrow">Saúde ocupacional</span>
              <h2>Grupos cadastrados</h2>
              <p>
                Cadastro incompleto é um GHE ativo sem descrição do ambiente ou
                das atividades. Se o ambiente mudar de forma relevante, cadastre
                um novo GHE e arquive o anterior, preservando o histórico.
              </p>
            </div>
  
            <div className="mod-chip">
              <Layers3 size={14} />
              {ghes.length} grupo(s)
            </div>
          </div>
  
          <div className="mod-filters">
            <div className="mod-filter-title-row">
              <div className="mod-filter-title">
                <SlidersHorizontal size={16} />
                Filtros de GHE
              </div>
  
              {filtrosAtivos && (
                <button
                  type="button"
                  className="mod-clear-filter"
                  onClick={limparFiltros}
                >
                  <X size={13} />
                  Limpar filtros
                </button>
              )}
            </div>
  
            <div
              className="mod-filter-grid"
              style={
                mobile || telaMedia
                  ? undefined
                  : {
                      gridTemplateColumns:
                        "minmax(240px, 2fr) repeat(2, minmax(190px, 1fr))",
                    }
              }
            >
              <div className="mod-search">
                <Search size={17} />
  
                <input
                  type="text"
                  placeholder="Pesquisar código, nome, setor ou estabelecimento..."
                  value={pesquisa}
                  onChange={(e) => setPesquisa(e.target.value)}
                />
              </div>
  
              <select
                className="mod-select"
                value={filtroSituacao}
                onChange={(e) =>
                  setFiltroSituacao(e.target.value as FiltroSituacao)
                }
              >
                <option value="">Todas as situações</option>
                <option value="ativo">Ativos</option>
                <option value="arquivado">Arquivados</option>
              </select>
  
              <select
                className="mod-select"
                value={filtroSetor}
                onChange={(e) => setFiltroSetor(e.target.value)}
              >
                <option value="">Todos os setores</option>
  
                {setores.map((setor) => (
                  <option key={setor} value={setor}>
                    {setor}
                  </option>
                ))}
              </select>
            </div>
  
            <div className="mod-result-count">
              Exibindo <strong>{ghesFiltrados.length}</strong> de{" "}
              <strong>{ghes.length}</strong> GHE(s)
            </div>
          </div>
  
          {renderizarConteudo()}
        </section>
  
        {drawerAberto && (
          <div
            className="mod-drawer-overlay"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                fecharDrawer();
              }
            }}
          >
            <aside
              className="mod-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ghe-form-titulo"
            >
              <header className="mod-drawer-header">
                <div className="mod-drawer-header-main">
                  <div className="mod-drawer-icon">
                    <Layers3 size={22} />
                  </div>
  
                  <div className="mod-drawer-title">
                    <span className="mod-drawer-eyebrow">Saúde ocupacional</span>
  
                    <h2 id="ghe-form-titulo">
                      {editando ? "Editar GHE" : "Novo GHE"}
                    </h2>
  
                    <p>Identificação, ambiente e atividades do grupo.</p>
                  </div>
                </div>
  
                <button
                  type="button"
                  className="mod-drawer-close"
                  onClick={fecharDrawer}
                  aria-label="Fechar formulário"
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
                    <strong>Informe conforme o documento técnico</strong>
                    <span>
                      Use as mesmas informações do PGR e do LTCAT oficiais, sem
                      inventar. O que ainda não existir pode ficar em branco e
                      será apontado como pendência.
                    </span>
                  </div>
                </div>
  
                {erroFormulario && (
                  <div className="mod-form-erro" role="alert">
                    <AlertCircle size={17} />
                    <span>{erroFormulario}</span>
                  </div>
                )}
  
                <section className="mod-form-section">
                  <div className="mod-form-section-header">
                    <span>01</span>
  
                    <div>
                      <h3>Identificação</h3>
                      <p>Código e nome do grupo.</p>
                    </div>
                  </div>
  
                  <Campo
                    id="ghe-codigo"
                    label="Código"
                    obrigatorio
                    maxLength={30}
                    placeholder="Ex.: GHE 01"
                    value={formulario.codigo}
                    onChange={(valor) =>
                      setFormulario((atual) => ({ ...atual, codigo: valor }))
                    }
                  />
  
                  {codigoRepetido && (
                    <div className="mod-form-aviso">
                      Já existe um GHE com este código. O código precisa ser
                      único.
                    </div>
                  )}
  
                  <Campo
                    id="ghe-nome"
                    label="Nome"
                    obrigatorio
                    maxLength={120}
                    placeholder="Ex.: Cozinha quente"
                    value={formulario.nome}
                    onChange={(valor) =>
                      setFormulario((atual) => ({ ...atual, nome: valor }))
                    }
                  />
                </section>
  
                <section className="mod-form-section">
                  <div className="mod-form-section-header">
                    <span>02</span>
  
                    <div>
                      <h3>Ambiente de trabalho</h3>
                      <p>Onde o grupo trabalha e como é o local.</p>
                    </div>
                  </div>
  
                  <div className="mod-grid-2">
                    <Campo
                      id="ghe-setor"
                      label="Setor"
                      maxLength={80}
                      placeholder="Ex.: Cozinha"
                      value={formulario.setor}
                      onChange={(valor) =>
                        setFormulario((atual) => ({ ...atual, setor: valor }))
                      }
                    />
  
                    <Campo
                      id="ghe-estabelecimento"
                      label="Estabelecimento"
                      maxLength={150}
                      placeholder="Nome ou unidade"
                      value={formulario.estabelecimento}
                      onChange={(valor) =>
                        setFormulario((atual) => ({
                          ...atual,
                          estabelecimento: valor,
                        }))
                      }
                    />
                  </div>
  
                  <AreaTexto
                    id="ghe-ambiente"
                    label="Descrição do ambiente"
                    rows={4}
                    maxLength={600}
                    placeholder="Ex.: tipo de construção, iluminação, ventilação e demais características do local"
                    value={formulario.descricaoAmbiente}
                    onChange={(valor) =>
                      setFormulario((atual) => ({
                        ...atual,
                        descricaoAmbiente: valor,
                      }))
                    }
                  />
                </section>
  
                <section className="mod-form-section">
                  <div className="mod-form-section-header">
                    <span>03</span>
  
                    <div>
                      <h3>Atividades do grupo</h3>
                      <p>
                        As funções e o CBO dos trabalhadores virão do histórico
                        profissional, nas próximas etapas.
                      </p>
                    </div>
                  </div>
  
                  <AreaTexto
                    id="ghe-atividades"
                    label="Descrição das atividades"
                    rows={4}
                    maxLength={800}
                    placeholder="Descreva as atividades realizadas pelo grupo"
                    value={formulario.descricaoAtividades}
                    onChange={(valor) =>
                      setFormulario((atual) => ({
                        ...atual,
                        descricaoAtividades: valor,
                      }))
                    }
                  />
                </section>
  
                <section className="mod-form-section">
                  <div className="mod-form-section-header">
                    <span>04</span>
  
                    <div>
                      <h3>Situação e observações</h3>
                      <p>GHEs arquivados continuam no histórico.</p>
                    </div>
                  </div>
  
                  <div className="mod-field">
                    <label htmlFor="ghe-situacao">Situação</label>
  
                    <select
                      id="ghe-situacao"
                      className="mod-input"
                      value={formulario.situacao}
                      onChange={(e) =>
                        setFormulario((atual) => ({
                          ...atual,
                          situacao: e.target.value as SituacaoGhe,
                        }))
                      }
                    >
                      <option value="ativo">Ativo</option>
                      <option value="arquivado">Arquivado</option>
                    </select>
                  </div>
  
                  <AreaTexto
                    id="ghe-obs"
                    label="Observações"
                    rows={3}
                    maxLength={500}
                    placeholder="Opcional"
                    value={formulario.observacoes}
                    onChange={(valor) =>
                      setFormulario((atual) => ({ ...atual, observacoes: valor }))
                    }
                  />
                </section>
              </div>
  
              <footer className="mod-drawer-footer">
                <Button
                  onClick={fecharDrawer}
                  color="#64748B"
                  disabled={salvando}
                >
                  Cancelar
                </Button>
  
                <Button
                  onClick={() => {
                    void salvar();
                  }}
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : editando
                      ? "Salvar alterações"
                      : "Cadastrar GHE"}
                </Button>
              </footer>
            </aside>
          </div>
        )}

{detalhe && (
        <GheDetalhe ghe={detalhe} onFechar={() => setDetalhe(null)} />
      )}

      </main>
    );
  }
  
  function SituacaoBadge({ situacao }: { situacao: SituacaoGhe }) {
    return situacao === "ativo" ? (
      <Badge color="green">Ativo</Badge>
    ) : (
      <Badge color="gray">Arquivado</Badge>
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
  
  function AreaTexto({
    id,
    label,
    value,
    onChange,
    rows = 3,
    maxLength,
    placeholder,
  }: {
    id: string;
    label: string;
    value: string;
    onChange: (valor: string) => void;
    rows?: number;
    maxLength?: number;
    placeholder?: string;
  }) {
    return (
      <div className="mod-field">
        <label htmlFor={id}>{label}</label>
  
        <textarea
          id={id}
          className="mod-input mod-textarea"
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }
  
  function EstadoVazio({
    titulo,
    texto,
    acao,
    mobile = false,
  }: {
    titulo: string;
    texto: string;
    acao?: ReactNode;
    mobile?: boolean;
  }) {
    return (
      <div className="mod-empty" style={{ minHeight: mobile ? 210 : 250 }}>
        <div className="mod-empty-icon">
          <Layers3 size={25} />
        </div>
  
        <strong>{titulo}</strong>
  
        <span>{texto}</span>
  
        {acao}
      </div>
    );
  }