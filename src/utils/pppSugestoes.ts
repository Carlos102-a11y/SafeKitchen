import type { Ghe } from "../models/Ghe";

import type {
  AvaliacaoLtcat,
  DocumentoLtcat,
  RevisaoLtcat,
} from "../models/Ltcat";

import { ROTULO_SITUACAO_REVISAO } from "../models/Ltcat";

import type {
  ExposicaoPpp,
  ExposicaoPppEntrada,
  PeriodoProfissional,
  RiscoPgrResumo,
  TipoAgente,
} from "../models/Ppp";

import { sobrepoe, textoIntervalo } from "./pppPendencias";

export interface SugestaoPpp {
  chave: string;
  origem: "ltcat" | "pgr";
  descricao: string;
  rotuloFonte: string;
  avisos: string[];
  entrada: ExposicaoPppEntrada;
}

export interface ResultadoSugestoes {
  sugestoes: SugestaoPpp[];
  avisos: string[];
}

interface Contexto {
  funcionarioId: number;
  periodos: PeriodoProfissional[];
  ghesPorId: Map<number, Ghe>;
  avaliacoes: AvaliacaoLtcat[];
  revisoesPorId: Map<number, RevisaoLtcat>;
  documentosPorId: Map<number, DocumentoLtcat>;
  riscos: RiscoPgrResumo[];
  exposicoes: ExposicaoPpp[];
}

const INICIO_ABERTO = "0000-01-01";
const FIM_ABERTO = "9999-12-31";

function tipoPorCategoria(categoria: string): TipoAgente | null {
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

function maior(a: string, b: string) {
  return a >= b ? a : b;
}

function menorFim(a: string, b: string) {
  if (!a) {
    return b;
  }

  if (!b) {
    return a;
  }

  return a <= b ? a : b;
}

function resumir(texto: string, limite: number) {
  const limpo = texto.trim();

  return limpo.length <= limite
    ? limpo
    : `${limpo.slice(0, limite).trimEnd()}...`;
}

export function calcularSugestoes(ctx: Contexto): ResultadoSugestoes {
  const sugestoes: SugestaoPpp[] = [];
  const avisos: string[] = [];
  const informativosAvisados = new Set<number>();

  const ordenados = [...ctx.periodos].sort((a, b) =>
    a.dataInicio.localeCompare(b.dataInicio)
  );

  ordenados.forEach((periodo) => {
    const rotuloPeriodo = `Período ${textoIntervalo(periodo.dataInicio, periodo.dataFim)}`;

    if (periodo.gheId === null) {
      avisos.push(
        `${rotuloPeriodo}: sem GHE vinculado, portanto sem sugestões para este período.`
      );

      return;
    }

    const ghe = ctx.ghesPorId.get(periodo.gheId);

    if (!ghe) {
      avisos.push(`${rotuloPeriodo}: o GHE vinculado não foi encontrado.`);

      return;
    }

    const riscosGhe = ctx.riscos.filter((risco) => risco.gheId === ghe.id);

    const informativos = riscosGhe.filter(
      (risco) => tipoPorCategoria(risco.categoria) === null
    );

    if (informativos.length > 0 && !informativosAvisados.has(ghe.id)) {
      informativosAvisados.add(ghe.id);

      avisos.push(
        `${ghe.codigo}: ${informativos.length} risco(s) ergonômico(s) ou de acidente no PGR não são sugeridos (fora do escopo de agentes nocivos). Registre manualmente, se necessário.`
      );
    }

    let usouLtcat = false;

    ctx.avaliacoes
      .filter((avaliacao) => avaliacao.gheId === ghe.id)
      .forEach((avaliacao) => {
        const revisao = ctx.revisoesPorId.get(avaliacao.revisaoId);

        if (!revisao || revisao.situacao === "arquivado") {
          return;
        }

        const semPeriodoRevisao =
          revisao.periodoInicio === "" && revisao.periodoFim === "";

        if (
          !sobrepoe(
            periodo.dataInicio,
            periodo.dataFim,
            revisao.periodoInicio || INICIO_ABERTO,
            revisao.periodoFim || FIM_ABERTO
          )
        ) {
          return;
        }

        usouLtcat = true;

        const periodoInicio = maior(
          periodo.dataInicio,
          revisao.periodoInicio || INICIO_ABERTO
        );

        const periodoFim = menorFim(periodo.dataFim, revisao.periodoFim);

        const jaRegistrada = ctx.exposicoes.some(
          (exposicao) =>
            exposicao.ltcatAvaliacaoId === avaliacao.id &&
            exposicao.periodoInicio === periodoInicio
        );

        if (jaRegistrada) {
          return;
        }

        const ausencia = avaliacao.situacaoLaudo === "ausencia_agente";

        const documento = ctx.documentosPorId.get(revisao.documentoId);

        const avisosItem: string[] = [];

        if (avaliacao.situacaoLaudo === "nao_informada") {
          avisosItem.push(
            "A situação conforme o laudo ainda não foi preenchida na avaliação do LTCAT."
          );
        }

        if (
          !ausencia &&
          avaliacao.tipoAvaliacao === "nao_informada"
        ) {
          avisosItem.push("Tipo de avaliação não informado no LTCAT.");
        }

        if (revisao.situacao !== "vigente") {
          avisosItem.push(
            `A revisão ${revisao.numero} está "${ROTULO_SITUACAO_REVISAO[revisao.situacao]}" e não tem vigência validada no sistema.`
          );
        }

        if (!revisao.responsavelNome || !revisao.registroProfissional) {
          avisosItem.push(
            "Responsável técnico ou registro profissional não informados na revisão."
          );
        }

        if (revisao.temporalidade === "extemporaneo") {
          avisosItem.push(
            "LTCAT extemporâneo: confirme no laudo que não houve alteração no ambiente."
          );
        }

        if (semPeriodoRevisao) {
          avisosItem.push(
            "A revisão não informa o período avaliado: confira se ela cobre este período."
          );
        } else if (
          periodoInicio !== periodo.dataInicio ||
          periodoFim !== periodo.dataFim
        ) {
          avisosItem.push(
            "O período do trabalhador excede o período avaliado: o intervalo foi limitado ao coberto pelo LTCAT."
          );
        }

        sugestoes.push({
          chave: `ltcat-${periodo.id}-${avaliacao.id}`,
          origem: "ltcat",
          descricao: ausencia
            ? `Ausência de agente nocivo (${avaliacao.tipoAgente}) conforme o LTCAT`
            : avaliacao.agente,
          rotuloFonte: `LTCAT "${documento?.titulo ?? "documento"}", revisão ${revisao.numero} - ${ghe.codigo}`,
          avisos: avisosItem,
          entrada: {
            funcionarioId: ctx.funcionarioId,
            periodoInicio,
            periodoFim,
            setor: periodo.setor || ghe.setor,
            atividade: resumir(
              periodo.atividades || ghe.descricaoAtividades,
              120
            ),
            tipoAgente: ausencia ? "ausencia" : avaliacao.tipoAgente,
            agente: ausencia ? "" : avaliacao.agente,
            tipoAvaliacao: avaliacao.tipoAvaliacao,
            resultado: avaliacao.resultado,
            unidade: avaliacao.unidade,
            metodologia: avaliacao.metodologia,
            medidasColetivas: avaliacao.medidasColetivas,
            epiId: avaliacao.epiId,
            epiEficaz: avaliacao.epiEficaz,
            ltcatRevisaoId: revisao.id,
            pgrId: avaliacao.pgrId,
            fonteDescricao: "",
            responsavelNome: revisao.responsavelNome,
            responsavelRegistro: revisao.registroProfissional,
            observacoes: "",
            gheId: ghe.id,
            ltcatAvaliacaoId: avaliacao.id,
          },
        });
      });

    if (usouLtcat) {
      return;
    }

    const elegiveis = riscosGhe.filter(
      (risco) => tipoPorCategoria(risco.categoria) !== null
    );

    if (elegiveis.length === 0) {
      avisos.push(
        `${rotuloPeriodo}: o ${ghe.codigo} não tem avaliações no LTCAT que cubram o período nem riscos físicos, químicos ou biológicos no PGR.`
      );

      return;
    }

    elegiveis.forEach((risco) => {
      const tipo = tipoPorCategoria(risco.categoria);

      if (!tipo) {
        return;
      }

      const jaRegistrada = ctx.exposicoes.some(
        (exposicao) =>
          exposicao.pgrId === risco.id &&
          exposicao.ltcatAvaliacaoId === null &&
          exposicao.periodoInicio === periodo.dataInicio
      );

      if (jaRegistrada) {
        return;
      }

      sugestoes.push({
        chave: `pgr-${periodo.id}-${risco.id}`,
        origem: "pgr",
        descricao: risco.perigo,
        rotuloFonte: `PGR: ${risco.setor} - ${risco.perigo} (${ghe.codigo})`,
        avisos: [
          "Origem apenas PGR: o PGR não comprova, por si só, exposição previdenciária. Confirme em laudo técnico (LTCAT) antes de usar.",
          "Avaliação, resultado e responsável técnico não constam: preencha depois do registro.",
        ],
        entrada: {
          funcionarioId: ctx.funcionarioId,
          periodoInicio: periodo.dataInicio,
          periodoFim: periodo.dataFim,
          setor: periodo.setor || ghe.setor,
          atividade: resumir(
            periodo.atividades || ghe.descricaoAtividades,
            120
          ),
          tipoAgente: tipo,
          agente: risco.perigo,
          tipoAvaliacao: "nao_informada",
          resultado: "",
          unidade: "",
          metodologia: "",
          medidasColetivas: "",
          epiId: null,
          epiEficaz: "nao_informado",
          ltcatRevisaoId: null,
          pgrId: risco.id,
          fonteDescricao: "",
          responsavelNome: "",
          responsavelRegistro: "",
          observacoes: "",
          gheId: ghe.id,
          ltcatAvaliacaoId: null,
        },
      });
    });
  });

  return { sugestoes, avisos };
}