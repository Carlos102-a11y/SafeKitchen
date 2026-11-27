import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import type { ReactNode } from "react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  LayoutDashboard,
  ShieldCheck,
  TriangleAlert,
  Ambulance,
  HardHat,
  ClipboardCheck,
  BookOpen,
  ClipboardList,
  FileText,
  CircleCheckBig,
  Clock3,
  AlertTriangle,
  ArrowRight,
  Activity,
  Users,
  CalendarClock,
  Layers3,
} from "lucide-react";

import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";

import { gerarPDF } from "../utils/pdf";
import { supabase } from "../lib/supabase";
import { listarAfastamentos } from "../services/afastamentosService";
import { listarFuncionarios } from "../services/funcionariosService";
import {
  listarDocumentos,
  listarRevisoes,
} from "../services/ltcatService";
import {
  listarPeriodos,
  listarRiscosPgr,
} from "../services/pppService";
import { listarGhes } from "../services/gheService";
import { listarAvaliacoes } from "../services/ltcatAvaliacoesService";
import { hojeISO, somarDias } from "../utils/datas";


import type { PgrItem } from "../models/Pgr";

interface EpiItem {
  id?: number;
  nome?: string;
  quantidade?: number;
  validade?: string;
}

interface ChecklistItem {
  id?: number;
  data?: string;
  setor?: string;

  epis?: boolean;
  piso?: boolean;
  extintor?: boolean;
  exaustao?: boolean;
  iluminacao?: boolean;
  facas?: boolean;
  quimicos?: boolean;
  emergencia?: boolean;
}

interface DDSItem {
  id?: number;
  data?: string;
  tema?: string;
  participantes?: number;
  duracao?: number;
}

interface AuditoriaItem {
  id?: number;
  data?: string;
  setor?: string;
  conformidade?: number;
  naoConformidades?: number;
  prazo?: string;

  status?:
    | "Pendente"
    | "Em andamento"
    | "Concluída";
}

interface AcidenteItem {
  id?: number;
  data?: string;
  funcionario?: string;
  setor?: string;

  tipo?:
    | "Acidente"
    | "Incidente"
    | "Quase acidente";

  gravidade?:
    | "Leve"
    | "Moderada"
    | "Grave"
    | "Crítica";

  afastamento?: boolean;
}

interface ResumoSaude {
  emAndamento: number;
  retornosPrevistos: number;
  previsaoVencida: number;
  revisoesPendentes: number;
  documentosSemVigente: number;
  ativosSemHistorico: number;
  cadastrosIncompletos: number;
  riscosSemGhe: number;
  ghesSemTrabalhadores: number;
  ghesSemAvaliacao: number;
}

const coresRisco: Record<
  PgrItem["classificacao"],
  string
> = {
  Baixo: "#16A34A",
  Médio: "#F59E0B",
  Alto: "#F97316",
  Crítico: "#DC2626",
};

function useViewportWidth() {
  const [largura, setLargura] =
    useState(() =>
      typeof window !== "undefined"
        ? window.innerWidth
        : 1440
    );

  useEffect(() => {
    function atualizarLargura() {
      setLargura(
        window.innerWidth
      );
    }

    window.addEventListener(
      "resize",
      atualizarLargura
    );

    atualizarLargura();

    return () => {
      window.removeEventListener(
        "resize",
        atualizarLargura
      );
    };
  }, []);

  return largura;
}

export default function Dashboard() {
  const navigate = useNavigate();

  const largura =
    useViewportWidth();

  const mobile =
    largura <= 650;

  const mobilePequeno =
    largura <= 430;

  const tablet =
    largura <= 900;

  const telaMedia =
    largura <= 1100;

  const [
    pgr,
    setPgr,
  ] = useState<PgrItem[]>([]);

  const [
    epis,
    setEpis,
  ] = useState<EpiItem[]>([]);

  const [
    checklists,
    setChecklists,
  ] =
    useState<ChecklistItem[]>([]);

  const [
    dds,
    setDds,
  ] = useState<DDSItem[]>([]);

  const [
    auditorias,
    setAuditorias,
  ] =
    useState<AuditoriaItem[]>([]);

  const [
    acidentes,
    setAcidentes,
  ] =
    useState<AcidenteItem[]>([]);

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    erroBanco,
    setErroBanco,
  ] =
    useState<string | null>(
      null
    );

  /*
   * SUPABASE
   */

  useEffect(() => {
    let componenteAtivo = true;

    async function carregarDashboard() {
      setCarregando(true);
      setErroBanco(null);

      const [
        respostaPgr,
        respostaEpis,
        respostaChecklists,
        respostaDds,
        respostaAuditorias,
        respostaAcidentes,
      ] = await Promise.all([
        supabase
          .from("pgr")
          .select(
            "id, setor, atividade, perigo, categoria, probabilidade, severidade, nivel, classificacao, medida_controle, responsavel, prazo, status"
          )
          .order("id", {
            ascending: true,
          }),

        supabase
          .from("epis")
          .select(
            "id, nome, quantidade, validade"
          )
          .order("id", {
            ascending: true,
          }),

        supabase
          .from("checklists")
          .select(
            "id, data, setor, epis, piso, extintor, exaustao, iluminacao, facas, quimicos, emergencia"
          )
          .order("id", {
            ascending: true,
          }),

        supabase
          .from("dds")
          .select(
            "id, data, tema, participantes, duracao"
          )
          .order("id", {
            ascending: true,
          }),

        supabase
          .from("auditorias")
          .select(
            "id, data, setor, conformidade, nao_conformidades, prazo, status"
          )
          .order("id", {
            ascending: true,
          }),

        supabase
          .from("acidentes")
          .select(
            "id, data, funcionario, setor, tipo, gravidade, afastamento"
          )
          .order("id", {
            ascending: true,
          }),
      ]);

      if (!componenteAtivo) {
        return;
      }

      const algumErro =
        respostaPgr.error ||
        respostaEpis.error ||
        respostaChecklists.error ||
        respostaDds.error ||
        respostaAuditorias.error ||
        respostaAcidentes.error;

      if (algumErro) {
        console.error(
          "Erro ao carregar Dashboard:",
          {
            pgr: respostaPgr.error,
            epis: respostaEpis.error,
            checklists:
              respostaChecklists.error,
            dds: respostaDds.error,
            auditorias:
              respostaAuditorias.error,
            acidentes:
              respostaAcidentes.error,
          }
        );

        setErroBanco(
          "Alguns indicadores não puderam ser carregados."
        );
      }

      setPgr(
        (respostaPgr.data ?? []).map(
          (item) => ({
            id: item.id,
            setor: item.setor,
            atividade: item.atividade,
            perigo: item.perigo,

            categoria:
              item.categoria as PgrItem["categoria"],

            probabilidade:
              item.probabilidade as PgrItem["probabilidade"],

            severidade:
              item.severidade as PgrItem["severidade"],

            nivel: item.nivel,

            classificacao:
              item.classificacao as PgrItem["classificacao"],

            medidaControle:
              item.medida_controle,

            responsavel:
              item.responsavel,

            prazo:
              item.prazo ?? "",

            status:
              item.status as PgrItem["status"],
          })
        )
      );

      setEpis(
        (respostaEpis.data ??
          []) as EpiItem[]
      );

      setChecklists(
        (respostaChecklists.data ??
          []) as ChecklistItem[]
      );

      setDds(
        (respostaDds.data ??
          []) as DDSItem[]
      );

      setAuditorias(
        (
          respostaAuditorias.data ??
          []
        ).map(
          (item) => ({
            id: item.id,
            data: item.data,
            setor: item.setor,
            conformidade:
              item.conformidade,

            naoConformidades:
              item.nao_conformidades,

            prazo:
              item.prazo ?? "",

            status:
              item.status as AuditoriaItem["status"],
          })
        )
      );

      setAcidentes(
        (respostaAcidentes.data ??
          []) as AcidenteItem[]
      );

      setCarregando(false);
    }

    void carregarDashboard();

    return () => {
      componenteAtivo = false;
    };
  }, []);

  const [
    resumoSaude,
    setResumoSaude,
  ] = useState<ResumoSaude | null>(null);

  const [
    erroSaude,
    setErroSaude,
  ] = useState(false);

  useEffect(() => {
    let componenteAtivo = true;

    async function carregarSaude() {
      const [
        resAfastamentos,
        resFuncionarios,
        resDocumentos,
        resRevisoes,
        resPeriodos,
        resGhes,
        resRiscos,
        resAvaliacoes,
      ] = await Promise.all([
        listarAfastamentos(),
        listarFuncionarios(),
        listarDocumentos(),
        listarRevisoes(),
        listarPeriodos(),
        listarGhes(),
        listarRiscosPgr(),
        listarAvaliacoes(),
      ]);

      if (!componenteAtivo) {
        return;
      }

      if (
        !resAfastamentos.data ||
        !resFuncionarios.data ||
        !resDocumentos.data ||
        !resRevisoes.data ||
        !resPeriodos.data ||
        !resGhes.data ||
        !resRiscos.data ||
        !resAvaliacoes.data
      ) {
        setResumoSaude(null);
        setErroSaude(true);
        return;
      }

      const afastamentosSaude = resAfastamentos.data;
      const funcionariosSaude = resFuncionarios.data;
      const documentosSaude = resDocumentos.data;
      const revisoesSaude = resRevisoes.data;
      const periodosSaude = resPeriodos.data;
      const ghesSaude = resGhes.data;
      const riscosSaude = resRiscos.data;
      const avaliacoesSaude = resAvaliacoes.data;

      const hoje = hojeISO();
      const limite = somarDias(hoje, 30);

      const emAndamento = afastamentosSaude.filter(
        (item) => item.situacao === "em_andamento"
      );

      const ativos = funcionariosSaude.filter(
        (item) => item.situacao === "ativo"
      );

      const ghesAtivos = ghesSaude.filter(
        (ghe) => ghe.situacao === "ativo"
      );

      setResumoSaude({
        emAndamento: emAndamento.length,

        retornosPrevistos: emAndamento.filter(
          (item) =>
            item.previsaoRetorno !== "" &&
            item.previsaoRetorno >= hoje &&
            item.previsaoRetorno <= limite
        ).length,

        previsaoVencida: emAndamento.filter(
          (item) =>
            item.previsaoRetorno !== "" && item.previsaoRetorno < hoje
        ).length,

        revisoesPendentes: revisoesSaude.filter(
          (item) => item.situacao === "pendente_revisao"
        ).length,

        documentosSemVigente: documentosSaude.filter(
          (documento) =>
            !revisoesSaude.some(
              (revisao) =>
                revisao.documentoId === documento.id &&
                revisao.situacao === "vigente"
            )
        ).length,

        ativosSemHistorico: ativos.filter(
          (funcionario) =>
            !periodosSaude.some(
              (periodo) => periodo.funcionarioId === funcionario.id
            )
        ).length,

        cadastrosIncompletos: ativos.filter(
          (funcionario) => !funcionario.setor || !funcionario.funcao
        ).length,

        riscosSemGhe: riscosSaude.filter((risco) => risco.gheId === null)
          .length,

        ghesSemTrabalhadores: ghesAtivos.filter(
          (ghe) =>
            !periodosSaude.some(
              (periodo) =>
                periodo.gheId === ghe.id &&
                periodo.dataInicio <= hoje &&
                (periodo.dataFim === "" || periodo.dataFim >= hoje)
            )
        ).length,

        ghesSemAvaliacao: ghesAtivos.filter(
          (ghe) => !avaliacoesSaude.some((item) => item.gheId === ghe.id)
        ).length,
      });

      setErroSaude(false);
    }

    void carregarSaude();

    return () => {
      componenteAtivo = false;
    };
  }, []);

  /*
   * PGR
   */

  const riscosCriticos =
    pgr.filter(
      (risco) =>
        risco.classificacao ===
        "Crítico"
    ).length;

  const riscosAltos =
    pgr.filter(
      (risco) =>
        risco.classificacao ===
        "Alto"
    ).length;

  const acoesPgrPendentes =
    pgr.filter(
      (risco) =>
        risco.status ===
        "Pendente"
    ).length;

  const acoesPgrAndamento =
    pgr.filter(
      (risco) =>
        risco.status ===
        "Em andamento"
    ).length;

  const acoesPgrConcluidas =
    pgr.filter(
      (risco) =>
        risco.status ===
        "Concluído"
    ).length;

  const prazosPgrVencidos =
    pgr.filter(
      prazoPgrVencido
    ).length;

  /*
   * EPIs
   */

  const quantidadeEpis =
    epis.reduce(
      (total, epi) =>
        total +
        Number(
          epi.quantidade ?? 0
        ),
      0
    );

  const episEstoqueBaixo =
    epis.filter((epi) => {
      const quantidade =
        Number(
          epi.quantidade ?? 0
        );

      return (
        quantidade > 0 &&
        quantidade < 5
      );
    }).length;

  const episSemEstoque =
    epis.filter(
      (epi) =>
        Number(
          epi.quantidade ?? 0
        ) === 0
    ).length;

  const episVencidos =
    epis.filter(
      (epi) =>
        validadeVencida(
          epi.validade ?? ""
        )
    ).length;

  const episProximosVencimento =
    epis.filter(
      (epi) =>
        proximoDoVencimento(
          epi.validade ?? ""
        )
    ).length;

  /*
   * CHECKLISTS
   */

  const conformidadeChecklists =
    checklists.length > 0
      ? Math.round(
          checklists.reduce(
            (total, checklist) =>
              total +
              calcularConformidadeChecklist(
                checklist
              ),
            0
          ) /
            checklists.length
        )
      : 0;

  const checklistsCriticos =
    checklists.filter(
      (checklist) =>
        calcularConformidadeChecklist(
          checklist
        ) < 75
    ).length;

  /*
   * DDS
   */

  const ddsUltimos30Dias =
    dds.filter(
      (item) =>
        dentroDosUltimosDias(
          item.data ?? "",
          30
        )
    ).length;

  const totalParticipacoesDDS =
    dds.reduce(
      (total, item) =>
        total +
        Number(
          item.participantes ?? 0
        ),
      0
    );

  /*
   * AUDITORIAS
   */

  const conformidadeAuditorias =
    auditorias.length > 0
      ? Math.round(
          auditorias.reduce(
            (total, auditoria) =>
              total +
              Number(
                auditoria.conformidade ??
                  0
              ),
            0
          ) /
            auditorias.length
        )
      : 0;

  const naoConformidades =
    auditorias.reduce(
      (total, auditoria) =>
        total +
        Number(
          auditoria.naoConformidades ??
            0
        ),
      0
    );

  const auditoriasPendentes =
    auditorias.filter(
      (auditoria) =>
        auditoria.status ===
          "Pendente" ||
        auditoria.status ===
          "Em andamento"
    ).length;

  const auditoriasVencidas =
    auditorias.filter(
      prazoAuditoriaVencido
    ).length;

  /*
   * ACIDENTES
   */

  const acidentesReais =
    acidentes.filter(
      (item) =>
        item.tipo ===
        "Acidente"
    ).length;

  const ocorrenciasGraves =
    acidentes.filter(
      (item) =>
        item.gravidade ===
          "Grave" ||
        item.gravidade ===
          "Crítica"
    ).length;

  const afastamentos =
    acidentes.filter(
      (item) =>
        item.afastamento
    ).length;

  /*
   * GRÁFICO
   */

  const distribuicaoRiscos =
    useMemo(() => {
      const classificacoes: PgrItem["classificacao"][] =
        [
          "Baixo",
          "Médio",
          "Alto",
          "Crítico",
        ];

      return classificacoes.map(
        (classificacao) => ({
          name: classificacao,

          value:
            pgr.filter(
              (risco) =>
                risco.classificacao ===
                classificacao
            ).length,

          color:
            coresRisco[
              classificacao
            ],
        })
      );
    }, [pgr]);

  /*
   * RISCOS RECENTES
   */

  const riscosRecentes =
    useMemo(
      () =>
        [...pgr]
          .reverse()
          .slice(0, 3),
      [pgr]
    );

  /*
   * ALERTAS
   */

  const totalAlertas =
    riscosCriticos +
    prazosPgrVencidos +
    episEstoqueBaixo +
    episSemEstoque +
    episVencidos +
    episProximosVencimento +
    checklistsCriticos +
    auditoriasVencidas +
    ocorrenciasGraves;

  return (
    <main
      style={{
        width: "100%",
        minWidth: 0,
        padding: mobile
          ? "18px 14px 30px"
          : tablet
            ? "24px 20px 34px"
            : "32px",
        boxSizing: "border-box",
        overflow: "hidden",
        background: "#F8FAFC",
      }}
    >
      <PageHeader
  title="Painel Geral"
  subtitle="Acompanhe os principais indicadores de segurança do sistema."
  icon={LayoutDashboard}
>
        <Button
          onClick={() => {
            void gerarPDF();
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <FileText size={18} />
            Gerar Relatório
          </span>
        </Button>
      </PageHeader>

      {(carregando || erroBanco) && (
        <div
          style={{
            width: "100%",
            minWidth: 0,
            marginBottom: 18,
            padding: "12px 14px",
            boxSizing: "border-box",
            border: erroBanco
              ? "1px solid #FECACA"
              : "1px solid #DBEAFE",
            borderRadius: 12,
            background: erroBanco
              ? "#FEF2F2"
              : "#EFF6FF",
            color: erroBanco
              ? "#B91C1C"
              : "#1D4ED8",
            fontSize: "calc(11px * var(--sk-text-scale, 1))",
            fontWeight: 650,
            lineHeight: 1.5,
          }}
        >
          {erroBanco
            ? erroBanco
            : "Carregando indicadores do Supabase..."}
        </div>
      )}

<SectionTitle
  eyebrow="VISÃO GERAL"
  titulo="Panorama da Segurança"
  subtitulo="Indicadores principais para acompanhamento da operação."
  mobile={mobile}
/>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: mobile
            ? "minmax(0, 1fr)"
            : "repeat(auto-fit, minmax(220px, 1fr))",
          gap: mobile ? 12 : 18,
          marginBottom: 14,
          minWidth: 0,
        }}
      >
        <StatCard
          title="Inventário PGR"
          value={pgr.length}
          icon={<ShieldCheck size={22} />}
          color="#2563EB"
        />

        <StatCard
          title="Riscos Críticos"
          value={riscosCriticos}
          icon={<TriangleAlert size={22} />}
          color="#DC2626"
        />

        <StatCard
          title="Acidentes"
          value={acidentesReais}
          icon={<Ambulance size={22} />}
          color="#7C3AED"
        />

        <StatCard
          title="Alertas Ativos"
          value={totalAlertas}
          icon={<AlertTriangle size={22} />}
          color="#F59E0B"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: mobile
            ? "minmax(0, 1fr)"
            : "repeat(auto-fit, minmax(190px, 1fr))",
          gap: mobile ? 10 : 12,
          marginBottom: mobile ? 24 : 34,
          minWidth: 0,
        }}
      >
        <MiniCard
          titulo="EPIs"
          valor={epis.length}
          detalhe={`${quantidadeEpis} unidade(s) em estoque`}
          icon={<HardHat size={19} />}
          mobile={mobile}
        />

        <MiniCard
          titulo="Checklists"
          valor={checklists.length}
          detalhe={`${conformidadeChecklists}% de conformidade`}
          icon={<ClipboardCheck size={19} />}
          mobile={mobile}
        />

        <MiniCard
          titulo="DDS"
          valor={dds.length}
          detalhe={`${ddsUltimos30Dias} nos últimos 30 dias`}
          icon={<BookOpen size={19} />}
          mobile={mobile}
        />

        <MiniCard
          titulo="Auditorias"
          valor={auditorias.length}
          detalhe={`${conformidadeAuditorias}% de conformidade`}
          icon={<ClipboardList size={19} />}
          mobile={mobile}
        />
      </div>

      <SectionTitle
        eyebrow="GESTÃO PREVENTIVA"
        titulo="Riscos e plano de controle"
        subtitulo="Leitura gerencial do inventário e das medidas de controle do PGR."
        mobile={mobile}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: telaMedia
            ? "minmax(0, 1fr)"
            : "minmax(0, 1.45fr) minmax(330px, .75fr)",
          gap: mobile ? 14 : 20,
          marginBottom: mobile ? 26 : 34,
          minWidth: 0,
        }}
      >
        <Painel
          titulo="Distribuição dos Riscos"
          subtitulo="Classificação dos riscos cadastrados no inventário do PGR."
          mobile={mobile}
        >
          {pgr.length === 0 ? (
            <EstadoVazio texto="Nenhum risco cadastrado no PGR." />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: mobile
                  ? "minmax(0, 1fr)"
                  : "minmax(260px, 1fr) 190px",
                gap: mobile ? 16 : 24,
                alignItems: "center",
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: "100%",
                  minWidth: 0,
                  height: mobile ? 230 : 290,
                  position: "relative",
                }}
              >
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={distribuicaoRiscos}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={mobile ? 54 : 68}
                      outerRadius={mobile ? 84 : 106}
                      paddingAngle={4}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {distribuicaoRiscos.map(
                        (item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                          />
                        )
                      )}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    pointerEvents: "none",
                  }}
                >
                  <strong
                    style={{
                      color: "#0F172A",
                      fontSize: mobile ? "calc(24px * var(--sk-text-scale, 1))" : "calc(28px * var(--sk-text-scale, 1))",
                      fontWeight: 850,
                      lineHeight: 1,
                    }}
                  >
                    {pgr.length}
                  </strong>

                  <span
                    style={{
                      marginTop: 5,
                      color: "#94A3B8",
                      fontSize: "calc(9px * var(--sk-text-scale, 1))",
                      fontWeight: 750,
                      letterSpacing: ".6px",
                      textTransform: "uppercase",
                    }}
                  >
                    riscos
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: mobile
                    ? "grid"
                    : "flex",
                  gridTemplateColumns: mobile
                    ? "repeat(2, minmax(0, 1fr))"
                    : undefined,
                  flexDirection: mobile
                    ? undefined
                    : "column",
                  gap: 10,
                }}
              >
                {distribuicaoRiscos.map(
                  (item) => (
                    <Legenda
                      key={item.name}
                      titulo={item.name}
                      valor={item.value}
                      cor={item.color}
                    />
                  )
                )}
              </div>
            </div>
          )}
        </Painel>

        <Painel
          titulo="Plano de Controle"
          subtitulo="Situação das medidas definidas para os riscos cadastrados."
          mobile={mobile}
        >
          <ResumoLinha
            titulo="Concluídas"
            valor={acoesPgrConcluidas}
            cor="#16A34A"
          />

          <ResumoLinha
            titulo="Em andamento"
            valor={acoesPgrAndamento}
            cor="#F59E0B"
          />

          <ResumoLinha
            titulo="Pendentes"
            valor={acoesPgrPendentes}
            cor="#64748B"
          />

          <ResumoLinha
            titulo="Riscos altos"
            valor={riscosAltos}
            cor="#F97316"
          />

          <ResumoLinha
            titulo="Prazos vencidos"
            valor={prazosPgrVencidos}
            cor="#DC2626"
          />

          <button
            type="button"
            onClick={() =>
              navigate("/pgr")
            }
            style={botaoLink}
          >
            Abrir PGR
            <ArrowRight size={16} />
          </button>
        </Painel>
      </div>

      <SectionTitle
        eyebrow="DESEMPENHO OPERACIONAL"
        titulo="Conformidade e capacitação"
        subtitulo="Indicadores gerados a partir dos registros operacionais do sistema."
        mobile={mobile}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: tablet
            ? "minmax(0, 1fr)"
            : "repeat(2, minmax(0, 1fr))",
          gap: mobile ? 14 : 20,
          marginBottom: mobile ? 26 : 34,
          minWidth: 0,
        }}
      >
        <Painel
          titulo="Conformidade Operacional"
          subtitulo="Média de conformidade registrada nos processos de inspeção."
          mobile={mobile}
        >
          <IndicadorProgresso
            titulo="Checklists"
            valor={conformidadeChecklists}
            cor={corConformidade(
              conformidadeChecklists
            )}
          />

          <IndicadorProgresso
            titulo="Auditorias"
            valor={conformidadeAuditorias}
            cor={corConformidade(
              conformidadeAuditorias
            )}
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: mobilePequeno
                ? "minmax(0, 1fr)"
                : "repeat(2, minmax(0, 1fr))",
              gap: 12,
              marginTop: 20,
            }}
          >
            <DadoPequeno
              titulo="Não conformidades"
              valor={naoConformidades}
            />

            <DadoPequeno
              titulo="Auditorias pendentes"
              valor={auditoriasPendentes}
            />
          </div>
        </Painel>

        <Painel
          titulo="DDS e Capacitação"
          subtitulo="Acompanhamento dos diálogos de segurança registrados."
          mobile={mobile}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: mobilePequeno
                ? "minmax(0, 1fr)"
                : "repeat(2, minmax(0, 1fr))",
              gap: 12,
            }}
          >
            <DadoDestaque
              titulo="DDS realizados"
              valor={dds.length}
              icon={<BookOpen size={20} />}
            />

            <DadoDestaque
              titulo="Participações"
              valor={totalParticipacoesDDS}
              icon={<Activity size={20} />}
            />

            <DadoDestaque
              titulo="Últimos 30 dias"
              valor={ddsUltimos30Dias}
              icon={<Clock3 size={20} />}
            />

            <DadoDestaque
              titulo="Checklists críticos"
              valor={checklistsCriticos}
              icon={<TriangleAlert size={20} />}
            />
          </div>
        </Painel>
      </div>

      <SectionTitle
        eyebrow="PRIORIDADES"
        titulo="Pontos que exigem atenção"
        subtitulo="Alertas consolidados e registros recentes do inventário."
        mobile={mobile}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: telaMedia
            ? "minmax(0, 1fr)"
            : "minmax(340px, .85fr) minmax(0, 1.3fr)",
          gap: mobile ? 14 : 20,
          marginBottom: mobile ? 26 : 34,
          minWidth: 0,
        }}
      >
        <Painel
          titulo="Alertas Prioritários"
          subtitulo="Itens que demandam acompanhamento da gestão."
          mobile={mobile}
        >
          {totalAlertas === 0 ? (
            <div
              style={{
                minHeight: 190,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "0 10px",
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
                  background: "#F0FDF4",
                  color: "#16A34A",
                }}
              >
                <CircleCheckBig size={25} />
              </div>

              <strong
                style={{
                  marginTop: 12,
                  color: "#0F172A",
                  fontSize: "calc(13px * var(--sk-text-scale, 1))",
                }}
              >
                Nenhum alerta prioritário
              </strong>

              <span
                style={{
                  marginTop: 4,
                  maxWidth: 290,
                  color: "#94A3B8",
                  fontSize: "calc(10px * var(--sk-text-scale, 1))",
                  lineHeight: 1.6,
                }}
              >
                Os principais controles estão dentro dos parâmetros acompanhados pelo sistema.
              </span>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                minWidth: 0,
              }}
            >
              {riscosCriticos > 0 && (
                <Alerta
                  titulo="Riscos críticos"
                  texto={`${riscosCriticos} risco(s) classificados como críticos.`}
                  tipo="critico"
                />
              )}

              {prazosPgrVencidos > 0 && (
                <Alerta
                  titulo="PGR com prazo vencido"
                  texto={`${prazosPgrVencidos} medida(s) de controle estão atrasadas.`}
                  tipo="critico"
                />
              )}

              {episSemEstoque > 0 && (
                <Alerta
                  titulo="EPIs sem estoque"
                  texto={`${episSemEstoque} equipamento(s) estão sem unidades disponíveis.`}
                  tipo="critico"
                />
              )}

              {episEstoqueBaixo > 0 && (
                <Alerta
                  titulo="Estoque baixo"
                  texto={`${episEstoqueBaixo} EPI(s) possuem menos de 5 unidades.`}
                  tipo="atencao"
                />
              )}

              {episVencidos > 0 && (
                <Alerta
                  titulo="EPIs vencidos"
                  texto={`${episVencidos} EPI(s) possuem validade vencida.`}
                  tipo="critico"
                />
              )}

              {episProximosVencimento > 0 && (
                <Alerta
                  titulo="Validade próxima"
                  texto={`${episProximosVencimento} EPI(s) vencem nos próximos 30 dias.`}
                  tipo="atencao"
                />
              )}

              {checklistsCriticos > 0 && (
                <Alerta
                  titulo="Checklists críticos"
                  texto={`${checklistsCriticos} checklist(s) possuem conformidade inferior a 75%.`}
                  tipo="atencao"
                />
              )}

              {auditoriasVencidas > 0 && (
                <Alerta
                  titulo="Ações de auditoria atrasadas"
                  texto={`${auditoriasVencidas} ação(ões) possuem prazo vencido.`}
                  tipo="atencao"
                />
              )}

              {ocorrenciasGraves > 0 && (
                <Alerta
                  titulo="Ocorrências graves"
                  texto={`${ocorrenciasGraves} ocorrência(s) possuem gravidade Grave ou Crítica.`}
                  tipo="critico"
                />
              )}
            </div>
          )}
        </Painel>

        <Painel
          titulo="Riscos Recentes"
          subtitulo="Últimos registros adicionados ao inventário do PGR."
          mobile={mobile}
        >
          {riscosRecentes.length === 0 ? (
            <EstadoVazio texto="Nenhum risco cadastrado." />
          ) : (
            <div style={{ minWidth: 0 }}>
              {riscosRecentes.map(
                (risco, index) => (
                  <div
                    key={risco.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: mobile
                        ? "minmax(0, 1fr)"
                        : "minmax(130px, 1fr) minmax(180px, 1.5fr) auto",
                      alignItems: mobile
                        ? "start"
                        : "center",
                      gap: mobile ? 9 : 14,
                      padding: mobile
                        ? "14px 0"
                        : "15px 2px",
                      borderBottom:
                        index ===
                        riscosRecentes.length - 1
                          ? "none"
                          : "1px solid #E2E8F0",
                      minWidth: 0,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          color: "#0F172A",
                          fontSize: "calc(12px * var(--sk-text-scale, 1))",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {risco.setor}
                      </strong>

                      <div
                        style={{
                          marginTop: 3,
                          color: "#94A3B8",
                          fontSize: "calc(10px * var(--sk-text-scale, 1))",
                        }}
                      >
                        {risco.categoria}
                      </div>
                    </div>

                    <div
                      style={{
                        minWidth: 0,
                        color: "#475569",
                        fontSize: "calc(12px * var(--sk-text-scale, 1))",
                        lineHeight: 1.5,
                        overflowWrap: "anywhere",
                      }}
                    >
                      {risco.perigo}
                    </div>

                    <div
                      style={{
                        justifySelf: mobile
                          ? "start"
                          : "end",
                      }}
                    >
                      <Badge
                        color={
                          risco.classificacao ===
                          "Crítico"
                            ? "red"
                            : risco.classificacao ===
                                "Alto"
                              ? "orange"
                              : risco.classificacao ===
                                  "Médio"
                                ? "yellow"
                                : "green"
                        }
                      >
                        {risco.classificacao}
                      </Badge>
                    </div>
                  </div>
                )
              )}

              <button
                type="button"
                onClick={() =>
                  navigate("/pgr")
                }
                style={botaoLink}
              >
                Ver inventário completo
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </Painel>
      </div>

      <SectionTitle
        eyebrow="CONTROLE OPERACIONAL"
        titulo="Recursos e ocorrências"
        subtitulo="Situação de EPIs e registros de ocorrências de SST."
        mobile={mobile}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: tablet
            ? "minmax(0, 1fr)"
            : "repeat(2, minmax(0, 1fr))",
          gap: mobile ? 14 : 20,
          marginBottom: mobile ? 26 : 34,
          minWidth: 0,
        }}
      >
        <Painel
          titulo="Controle de EPIs"
          subtitulo="Situação atual do estoque e da validade dos equipamentos."
          mobile={mobile}
        >
          <ResumoLinha
            titulo="Itens cadastrados"
            valor={epis.length}
            cor="#2563EB"
          />

          <ResumoLinha
            titulo="Unidades em estoque"
            valor={quantidadeEpis}
            cor="#16A34A"
          />

          <ResumoLinha
            titulo="Estoque baixo"
            valor={episEstoqueBaixo}
            cor="#F59E0B"
          />

          <ResumoLinha
            titulo="Sem estoque"
            valor={episSemEstoque}
            cor="#DC2626"
          />

          <ResumoLinha
            titulo="Validade vencida"
            valor={episVencidos}
            cor="#DC2626"
          />

          <ResumoLinha
            titulo="Próximos do vencimento"
            valor={episProximosVencimento}
            cor="#F59E0B"
          />

          <button
            type="button"
            onClick={() =>
              navigate("/epis")
            }
            style={botaoLink}
          >
            Abrir Gestão de EPIs
            <ArrowRight size={16} />
          </button>
        </Painel>

        <Painel
          titulo="Ocorrências de SST"
          subtitulo="Resumo dos acidentes, incidentes e afastamentos registrados."
          mobile={mobile}
        >
          <ResumoLinha
            titulo="Registros"
            valor={acidentes.length}
            cor="#2563EB"
          />

          <ResumoLinha
            titulo="Acidentes"
            valor={acidentesReais}
            cor="#DC2626"
          />

          <ResumoLinha
            titulo="Graves / críticos"
            valor={ocorrenciasGraves}
            cor="#F97316"
          />

          <ResumoLinha
            titulo="Com afastamento"
            valor={afastamentos}
            cor="#7C3AED"
          />

          <button
            type="button"
            onClick={() =>
              navigate("/acidentes")
            }
            style={botaoLink}
          >
            Abrir Ocorrências
            <ArrowRight size={16} />
          </button>
        </Painel>
      </div>

      <SectionTitle
        eyebrow="SAÚDE OCUPACIONAL"
        titulo="Afastamentos e documentação técnica"
        subtitulo="Indicadores calculados a partir dos afastamentos, dos laudos LTCAT e do histórico profissional cadastrados."
        mobile={mobile}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: tablet
            ? "minmax(0, 1fr)"
            : "repeat(2, minmax(0, 1fr))",
          gap: mobile ? 14 : 20,
          marginBottom: mobile ? 26 : 34,
          minWidth: 0,
        }}
      >
        <Painel
          titulo="Afastamentos"
          subtitulo="Situação dos afastamentos registrados."
          mobile={mobile}
        >
          {resumoSaude === null ? (
            <EstadoVazio
              texto={
                erroSaude
                  ? "Não foi possível carregar os indicadores de saúde ocupacional."
                  : "Carregando indicadores..."
              }
            />
          ) : (
            <>
              <ResumoLinha
                titulo="Em andamento"
                valor={resumoSaude.emAndamento}
                cor="#2563EB"
              />

              <ResumoLinha
                titulo="Retornos previstos em até 30 dias"
                valor={resumoSaude.retornosPrevistos}
                cor="#F59E0B"
              />

              <ResumoLinha
                titulo="Previsão de retorno vencida"
                valor={resumoSaude.previsaoVencida}
                cor="#DC2626"
              />

              <button
                type="button"
                onClick={() =>
                  navigate("/afastamentos")
                }
                style={botaoLink}
              >
                Abrir Afastamentos
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </Painel>

        <Painel
          titulo="Documentação técnica e PPP"
          subtitulo="Pendências de LTCAT e de dados profissionais."
          mobile={mobile}
        >
          {resumoSaude === null ? (
            <EstadoVazio
              texto={
                erroSaude
                  ? "Não foi possível carregar os indicadores de saúde ocupacional."
                  : "Carregando indicadores..."
              }
            />
          ) : (
            <>
              <ResumoLinha
                titulo="Revisões de LTCAT pendentes de revisão"
                valor={resumoSaude.revisoesPendentes}
                cor="#F59E0B"
              />

              <ResumoLinha
                titulo="Documentos LTCAT sem revisão vigente validada"
                valor={resumoSaude.documentosSemVigente}
                cor="#DC2626"
              />

              <ResumoLinha
                titulo="Funcionários ativos sem histórico profissional"
                valor={resumoSaude.ativosSemHistorico}
                cor="#F59E0B"
              />

              <ResumoLinha
                titulo="Funcionários ativos sem setor ou função"
                valor={resumoSaude.cadastrosIncompletos}
                cor="#64748B"
              />

            <ResumoLinha
                titulo="Riscos do PGR sem GHE"
                valor={resumoSaude.riscosSemGhe}
                cor="#F59E0B"
              />

              <ResumoLinha
                titulo="GHEs ativos sem trabalhadores hoje"
                valor={resumoSaude.ghesSemTrabalhadores}
                cor="#64748B"
              />

              <ResumoLinha
                titulo="GHEs ativos sem avaliação no LTCAT"
                valor={resumoSaude.ghesSemAvaliacao}
                cor="#DC2626"
              />

              <button
                type="button"
                onClick={() => navigate("/ltcat")}
                style={botaoLink}
              >
                Abrir LTCAT
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => navigate("/ppp")}
                style={{
                  ...botaoLink,
                  marginTop: 0,
                }}
              >
                Abrir PPP
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </Painel>
      </div>

      <SectionTitle
        eyebrow="NAVEGAÇÃO"
        titulo="Acesso rápido"
        subtitulo="Atalhos para os principais módulos operacionais do SafeKitchen."
        mobile={mobile}
      />

      <Painel
        titulo="Módulos do sistema"
        subtitulo="Acesse diretamente a área que deseja consultar ou atualizar."
        mobile={mobile}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: mobile
              ? "minmax(0, 1fr)"
              : "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 10,
            minWidth: 0,
          }}
        >
          <Atalho
            titulo="PGR"
            icon={<ShieldCheck size={20} />}
            onClick={() =>
              navigate("/pgr")
            }
          />

<Atalho
  titulo="Gestão de Riscos"
  icon={<TriangleAlert size={20} />}
  onClick={() =>
    navigate("/riscos")
  }
/>

          <Atalho
            titulo="Acidentes"
            icon={<Ambulance size={20} />}
            onClick={() =>
              navigate("/acidentes")
            }
          />

          <Atalho
            titulo="EPIs"
            icon={<HardHat size={20} />}
            onClick={() =>
              navigate("/epis")
            }
          />

          <Atalho
            titulo="Checklists"
            icon={<ClipboardCheck size={20} />}
            onClick={() =>
              navigate("/checklists")
            }
          />

          <Atalho
            titulo="DDS"
            icon={<BookOpen size={20} />}
            onClick={() =>
              navigate("/dds")
            }
          />

          <Atalho
            titulo="Auditorias"
            icon={<ClipboardList size={20} />}
            onClick={() =>
              navigate("/auditorias")
            }
          />

          <Atalho
            titulo="Funcionários"
            icon={<Users size={20} />}
            onClick={() =>
              navigate("/funcionarios")
            }
          />

          <Atalho
            titulo="Afastamentos"
            icon={<CalendarClock size={20} />}
            onClick={() =>
              navigate("/afastamentos")
            }
          />

          <Atalho
            titulo="LTCAT"
            icon={<FileText size={20} />}
            onClick={() =>
              navigate("/ltcat")
            }
          />

          <Atalho
            titulo="PPP"
            icon={<ClipboardList size={20} />}
            onClick={() =>
              navigate("/ppp")
            }
           />

          <Atalho
            titulo="GHE"
            icon={<Layers3 size={20} />}
            onClick={() =>
              navigate("/ghe")
            }
          />
        </div>
      </Painel>
    </main>
  );
}

/*
 * COMPONENTES VISUAIS
 */

function SectionTitle({
  eyebrow,
  titulo,
  subtitulo,
  mobile = false,
}: {
  eyebrow: string;
  titulo: string;
  subtitulo: string;
  mobile?: boolean;
}) {
  return (
    <div
      style={{
        marginBottom: mobile ? 13 : 16,
        minWidth: 0,
      }}
    >
      <span
        style={{
          color: "#2563EB",
          fontSize: "calc(9px * var(--sk-text-scale, 1))",
          fontWeight: 850,
          letterSpacing: ".85px",
          textTransform: "uppercase",
        }}
      >
        {eyebrow}
      </span>

      <h2
        style={{
          margin: "6px 0 0",
          color: "#0F172A",
          fontSize: mobile ? "calc(17px * var(--sk-text-scale, 1))" : "calc(19px * var(--sk-text-scale, 1))",
          fontWeight: 850,
          letterSpacing: "-.35px",
          lineHeight: 1.25,
          overflowWrap: "anywhere",
        }}
      >
        {titulo}
      </h2>

      <p
        style={{
          margin: "5px 0 0",
          maxWidth: 700,
          color: "#64748B",
          fontSize: "calc(10px * var(--sk-text-scale, 1))",
          lineHeight: 1.55,
          overflowWrap: "anywhere",
        }}
      >
        {subtitulo}
      </p>
    </div>
  );
}

function Painel({
  titulo,
  subtitulo,
  children,
  mobile = false,
}: {
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
  mobile?: boolean;
}) {
  return (
    <section
      style={{
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: mobile ? 14 : 17,
        boxShadow:
          "0 10px 30px rgba(15, 23, 42, .045)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: mobile
            ? "16px 17px 14px"
            : "19px 22px 16px",
          borderBottom: "1px solid #EEF2F7",
          background:
            "linear-gradient(180deg, #FFFFFF 0%, #FCFDFE 100%)",
          minWidth: 0,
        }}
      >
        <h3
          style={{
            margin: 0,
            color: "#0F172A",
            fontSize: mobile ? "calc(14px * var(--sk-text-scale, 1))" : "calc(15px * var(--sk-text-scale, 1))",
            fontWeight: 820,
            lineHeight: 1.3,
            letterSpacing: "-.2px",
            overflowWrap: "anywhere",
          }}
        >
          {titulo}
        </h3>

        {subtitulo && (
          <p
            style={{
              margin: "5px 0 0",
              color: "#94A3B8",
              fontSize: "calc(10px * var(--sk-text-scale, 1))",
              lineHeight: 1.5,
              overflowWrap: "anywhere",
            }}
          >
            {subtitulo}
          </p>
        )}
      </div>

      <div
        style={{
          padding: mobile ? 17 : 22,
          minWidth: 0,
        }}
      >
        {children}
      </div>
    </section>
  );
}

function MiniCard({
  titulo,
  valor,
  detalhe,
  icon,
  mobile = false,
}: {
  titulo: string;
  valor: number;
  detalhe: string;
  icon: ReactNode;
  mobile?: boolean;
}) {
  return (
    <div
      style={{
        width: "100%",
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: mobile
          ? "14px 15px"
          : "15px 16px",
        boxSizing: "border-box",
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        borderRadius: 13,
        boxShadow:
          "0 7px 22px rgba(15, 23, 42, .035)",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          borderRadius: 11,
          background: "#EFF6FF",
          color: "#2563EB",
        }}
      >
        {icon}
      </div>

      <div
        style={{
          minWidth: 0,
          flex: 1,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <span
            style={{
              color: "#64748B",
              fontSize: "calc(9px * var(--sk-text-scale, 1))",
              fontWeight: 850,
              letterSpacing: ".55px",
              textTransform: "uppercase",
            }}
          >
            {titulo}
          </span>

          <strong
            style={{
              flexShrink: 0,
              color: "#0F172A",
              fontSize: "calc(19px * var(--sk-text-scale, 1))",
              fontWeight: 850,
            }}
          >
            {valor}
          </strong>
        </div>

        <div
          style={{
            marginTop: 3,
            color: "#94A3B8",
            fontSize: "calc(9px * var(--sk-text-scale, 1))",
            lineHeight: 1.4,
            whiteSpace: mobile
              ? "normal"
              : "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {detalhe}
        </div>
      </div>
    </div>
  );
}

function Legenda({
  titulo,
  valor,
  cor,
}: {
  titulo: string;
  valor: number;
  cor: string;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        padding: "10px 11px",
        border: "1px solid #EEF2F7",
        borderRadius: 10,
        background: "#F8FAFC",
      }}
    >
      <div
        style={{
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          gap: 8,
          color: "#475569",
          fontSize: "calc(10px * var(--sk-text-scale, 1))",
          fontWeight: 650,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            flexShrink: 0,
            borderRadius: "50%",
            background: cor,
            boxShadow: `0 0 0 3px ${cor}18`,
          }}
        />
        <span
          style={{
            overflowWrap: "anywhere",
          }}
        >
          {titulo}
        </span>
      </div>

      <strong
        style={{
          minWidth: 28,
          flexShrink: 0,
          padding: "3px 7px",
          borderRadius: 7,
          background: "#FFFFFF",
          color: "#0F172A",
          fontSize: "calc(11px * var(--sk-text-scale, 1))",
          textAlign: "center",
        }}
      >
        {valor}
      </strong>
    </div>
  );
}

function ResumoLinha({
  titulo,
  valor,
  cor,
}: {
  titulo: string;
  valor: number;
  cor: string;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "11px 0",
        borderBottom: "1px solid #F1F5F9",
      }}
    >
      <div
        style={{
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          gap: 9,
          color: "#475569",
          fontSize: "calc(11px * var(--sk-text-scale, 1))",
          lineHeight: 1.4,
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            flexShrink: 0,
            borderRadius: "50%",
            background: cor,
            boxShadow: `0 0 0 3px ${cor}16`,
          }}
        />

        <span
          style={{
            overflowWrap: "anywhere",
          }}
        >
          {titulo}
        </span>
      </div>

      <strong
        style={{
          minWidth: 31,
          flexShrink: 0,
          padding: "4px 8px",
          borderRadius: 8,
          background: "#F8FAFC",
          color: "#0F172A",
          fontSize: "calc(11px * var(--sk-text-scale, 1))",
          textAlign: "center",
        }}
      >
        {valor}
      </strong>
    </div>
  );
}

function IndicadorProgresso({
  titulo,
  valor,
  cor,
}: {
  titulo: string;
  valor: number;
  cor: string;
}) {
  return (
    <div
      style={{
        marginBottom: 20,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 8,
          color: "#475569",
          fontSize: "calc(11px * var(--sk-text-scale, 1))",
        }}
      >
        <span>{titulo}</span>

        <strong
          style={{
            flexShrink: 0,
            color: cor,
            fontSize: "calc(12px * var(--sk-text-scale, 1))",
          }}
        >
          {valor}%
        </strong>
      </div>

      <div
        style={{
          width: "100%",
          height: 9,
          background: "#EEF2F7",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${valor}%`,
            height: "100%",
            background: cor,
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
}

function DadoPequeno({
  titulo,
  valor,
}: {
  titulo: string;
  valor: number;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        padding: 14,
        background: "#F8FAFC",
        borderRadius: 11,
        border: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          color: "#64748B",
          fontSize: "calc(9px * var(--sk-text-scale, 1))",
          fontWeight: 700,
          lineHeight: 1.4,
          overflowWrap: "anywhere",
        }}
      >
        {titulo}
      </div>

      <strong
        style={{
          display: "block",
          marginTop: 6,
          color: "#0F172A",
          fontSize: "calc(21px * var(--sk-text-scale, 1))",
          fontWeight: 850,
        }}
      >
        {valor}
      </strong>
    </div>
  );
}

function DadoDestaque({
  titulo,
  valor,
  icon,
}: {
  titulo: string;
  valor: number;
  icon: ReactNode;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        padding: 14,
        background: "#F8FAFC",
        border: "1px solid #E2E8F0",
        borderRadius: 12,
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 9,
          background: "#EFF6FF",
          color: "#2563EB",
        }}
      >
        {icon}
      </div>

      <strong
        style={{
          display: "block",
          marginTop: 10,
          color: "#0F172A",
          fontSize: "calc(21px * var(--sk-text-scale, 1))",
          fontWeight: 850,
        }}
      >
        {valor}
      </strong>

      <div
        style={{
          marginTop: 3,
          color: "#64748B",
          fontSize: "calc(9px * var(--sk-text-scale, 1))",
          lineHeight: 1.4,
          overflowWrap: "anywhere",
        }}
      >
        {titulo}
      </div>
    </div>
  );
}

function Alerta({
  titulo,
  texto,
  tipo,
}: {
  titulo: string;
  texto: string;
  tipo: "critico" | "atencao";
}) {
  const critico =
    tipo === "critico";

  return (
    <div
      style={{
        width: "100%",
        minWidth: 0,
        display: "flex",
        gap: 11,
        padding: 13,
        boxSizing: "border-box",
        borderRadius: 11,
        border: `1px solid ${
          critico
            ? "#FECACA"
            : "#FDE68A"
        }`,
        borderLeft: `3px solid ${
          critico
            ? "#DC2626"
            : "#F59E0B"
        }`,
        background: critico
          ? "#FEF2F2"
          : "#FFFBEB",
      }}
    >
      <AlertTriangle
        size={17}
        color={
          critico
            ? "#DC2626"
            : "#D97706"
        }
        style={{
          flexShrink: 0,
          marginTop: 1,
        }}
      />

      <div style={{ minWidth: 0 }}>
        <strong
          style={{
            color: critico
              ? "#991B1B"
              : "#92400E",
            fontSize: "calc(10px * var(--sk-text-scale, 1))",
            overflowWrap: "anywhere",
          }}
        >
          {titulo}
        </strong>

        <div
          style={{
            marginTop: 3,
            color: "#64748B",
            fontSize: "calc(9px * var(--sk-text-scale, 1))",
            lineHeight: 1.55,
            overflowWrap: "anywhere",
          }}
        >
          {texto}
        </div>
      </div>
    </div>
  );
}

function Atalho({
  titulo,
  icon,
  onClick,
}: {
  titulo: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: "100%",
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        minHeight: 58,
        padding: "10px 12px",
        boxSizing: "border-box",
        border: "1px solid #E2E8F0",
        borderRadius: 11,
        background: "#F8FAFC",
        color: "#334155",
        cursor: "pointer",
        fontWeight: 700,
        fontSize: "calc(10px * var(--sk-text-scale, 1))",
      }}
    >
      <span
        style={{
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <span
          style={{
            width: 34,
            height: 34,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            borderRadius: 9,
            background: "#EFF6FF",
            color: "#2563EB",
          }}
        >
          {icon}
        </span>

        <span
          style={{
            overflowWrap: "anywhere",
          }}
        >
          {titulo}
        </span>
      </span>

      <ArrowRight
        size={15}
        color="#94A3B8"
        style={{ flexShrink: 0 }}
      />
    </button>
  );
}

function EstadoVazio({
  texto,
}: {
  texto: string;
}) {
  return (
    <div
      style={{
        minHeight: 180,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        boxSizing: "border-box",
        color: "#94A3B8",
        textAlign: "center",
      }}
    >
      <div
        style={{
          width: 46,
          height: 46,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 13,
          background: "#F1F5F9",
          color: "#64748B",
        }}
      >
        <ShieldCheck size={23} />
      </div>

      <span
        style={{
          marginTop: 10,
          maxWidth: 300,
          fontSize: "calc(10px * var(--sk-text-scale, 1))",
          lineHeight: 1.55,
        }}
      >
        {texto}
      </span>
    </div>
  );
}

/*
 * REGRAS
 */

function prazoPgrVencido(
  risco: PgrItem
) {
  if (
    !risco.prazo ||
    risco.status ===
      "Concluído"
  ) {
    return false;
  }

  return (
    new Date(
      `${risco.prazo}T23:59:59`
    ).getTime() <
    new Date().getTime()
  );
}

function validadeVencida(
  validade: string
) {
  if (!validade) {
    return false;
  }

  return (
    new Date(
      `${validade}T23:59:59`
    ).getTime() <
    new Date().getTime()
  );
}

function proximoDoVencimento(
  validade: string
) {
  if (!validade) {
    return false;
  }

  const hoje =
    new Date();

  const data =
    new Date(
      `${validade}T23:59:59`
    );

  if (
    data.getTime() <
    hoje.getTime()
  ) {
    return false;
  }

  const diferenca =
    data.getTime() -
    hoje.getTime();

  const dias =
    diferenca /
    (
      1000 *
      60 *
      60 *
      24
    );

  return dias <= 30;
}

function calcularConformidadeChecklist(
  checklist: ChecklistItem
) {
  const itens = [
    checklist.epis,
    checklist.piso,
    checklist.extintor,
    checklist.exaustao,
    checklist.iluminacao,
    checklist.facas,
    checklist.quimicos,
    checklist.emergencia,
  ];

  const conformes =
    itens.filter(
      Boolean
    ).length;

  return Math.round(
    (
      conformes /
      itens.length
    ) *
      100
  );
}

function dentroDosUltimosDias(
  data: string,
  dias: number
) {
  if (!data) {
    return false;
  }

  const registro =
    new Date(
      `${data}T12:00:00`
    );

  const hoje =
    new Date();

  const limite =
    new Date();

  limite.setDate(
    hoje.getDate() -
      dias
  );

  return (
    registro.getTime() >=
      limite.getTime() &&
    registro.getTime() <=
      hoje.getTime()
  );
}

function prazoAuditoriaVencido(
  auditoria: AuditoriaItem
) {
  if (
    !auditoria.prazo ||
    auditoria.status ===
      "Concluída"
  ) {
    return false;
  }

  return (
    new Date(
      `${auditoria.prazo}T23:59:59`
    ).getTime() <
    new Date().getTime()
  );
}

function corConformidade(
  valor: number
) {
  if (valor >= 90) {
    return "#16A34A";
  }

  if (valor >= 75) {
    return "#2563EB";
  }

  if (valor >= 50) {
    return "#F59E0B";
  }

  return "#DC2626";
}

const botaoLink = {
  width: "100%",

  display: "flex",

  alignItems:
    "center",

  justifyContent:
    "space-between",

  gap: 10,

  marginTop: 16,

  padding: "11px 0 0",

  border: "none",

  borderTop:
    "1px solid #F1F5F9",

  background:
    "transparent",

  color:
    "#2563EB",

  fontSize: "calc(11px * var(--sk-text-scale, 1))",

  fontWeight: 700,

  lineHeight: 1.4,

  cursor: "pointer",
};