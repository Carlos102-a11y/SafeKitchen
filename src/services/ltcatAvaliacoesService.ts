import type { PostgrestError } from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

import type {
  AvaliacaoLtcat,
  AvaliacaoLtcatEntrada,
  EficaciaEpi,
  PerfilExposicao,
  SituacaoLaudo,
  TipoAgenteLtcat,
  TipoAvaliacaoLtcat,
} from "../models/Ltcat";

import type { ResultadoServico } from "./funcionariosService";

interface AvaliacaoRow {
  id: number;
  revisao_id: number;
  ghe_id: number;
  pgr_id: number | null;
  tipo_agente: TipoAgenteLtcat;
  agente: string;
  situacao_laudo: SituacaoLaudo;
  tipo_avaliacao: TipoAvaliacaoLtcat;
  perfil_exposicao: PerfilExposicao;
  resultado: string;
  unidade: string;
  metodologia: string;
  instrumentos: string;
  medidas_coletivas: string;
  epi_id: number | null;
  epi_eficaz: EficaciaEpi;
  conclusao: string;
  observacoes: string;
}

const CAMPOS_AVALIACAO =
  "id, revisao_id, ghe_id, pgr_id, tipo_agente, agente, situacao_laudo, tipo_avaliacao, perfil_exposicao, resultado, unidade, metodologia, instrumentos, medidas_coletivas, epi_id, epi_eficaz, conclusao, observacoes";

const MENSAGEM_TRAVADA =
  "Esta revisão está validada, substituída ou arquivada: as avaliações não podem ser alteradas. Registre uma nova revisão (você pode copiar as avaliações da anterior).";

function converter(linha: AvaliacaoRow): AvaliacaoLtcat {
  return {
    id: linha.id,
    revisaoId: linha.revisao_id,
    gheId: linha.ghe_id,
    pgrId: linha.pgr_id ?? null,
    tipoAgente: linha.tipo_agente,
    agente: linha.agente ?? "",
    situacaoLaudo: linha.situacao_laudo,
    tipoAvaliacao: linha.tipo_avaliacao,
    perfilExposicao: linha.perfil_exposicao,
    resultado: linha.resultado ?? "",
    unidade: linha.unidade ?? "",
    metodologia: linha.metodologia ?? "",
    instrumentos: linha.instrumentos ?? "",
    medidasColetivas: linha.medidas_coletivas ?? "",
    epiId: linha.epi_id ?? null,
    epiEficaz: linha.epi_eficaz,
    conclusao: linha.conclusao ?? "",
    observacoes: linha.observacoes ?? "",
  };
}

function payloadCompleto(entrada: AvaliacaoLtcatEntrada) {
  return {
    revisao_id: entrada.revisaoId,
    ghe_id: entrada.gheId,
    pgr_id: entrada.pgrId,
    ...payloadEdicao(entrada),
  };
}

function payloadEdicao(entrada: AvaliacaoLtcatEntrada) {
  return {
    tipo_agente: entrada.tipoAgente,
    agente: entrada.agente.trim(),
    situacao_laudo: entrada.situacaoLaudo,
    tipo_avaliacao: entrada.tipoAvaliacao,
    perfil_exposicao: entrada.perfilExposicao,
    resultado: entrada.resultado.trim(),
    unidade: entrada.unidade.trim(),
    metodologia: entrada.metodologia.trim(),
    instrumentos: entrada.instrumentos.trim(),
    medidas_coletivas: entrada.medidasColetivas.trim(),
    epi_id: entrada.epiId,
    epi_eficaz: entrada.epiEficaz,
    conclusao: entrada.conclusao.trim(),
    observacoes: entrada.observacoes.trim(),
  };
}

function registrarErro(operacao: string, error: PostgrestError) {
  console.error(
    `LTCAT avaliações (${operacao}):`,
    error.code,
    error.message
  );
}

function traduzirErro(error: PostgrestError, mensagemPadrao: string) {
  if (error.code === "42501" || error.code === "PGRST116") {
    return MENSAGEM_TRAVADA;
  }

  if (error.code === "23505") {
    return "Esta avaliação (risco ou declaração de ausência) já existe nesta revisão para o GHE.";
  }

  if (error.code === "23514") {
    return "Os dados informados não atendem às regras de validação.";
  }

  if (error.code === "23503") {
    return "O GHE, a revisão, o risco ou o EPI informado não existe ou não pertence à sua conta.";
  }

  if (/failed to fetch|network/i.test(error.message)) {
    return "Falha de conexão. Verifique sua internet e tente novamente.";
  }

  return mensagemPadrao;
}

export async function listarAvaliacoes(): Promise<
  ResultadoServico<AvaliacaoLtcat[]>
> {
  const { data, error } = await supabase
    .from("ltcat_avaliacoes")
    .select(CAMPOS_AVALIACAO)
    .order("revisao_id", { ascending: true })
    .order("ghe_id", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    registrarErro("listar", error);

    return {
      data: null,
      erro: traduzirErro(error, "Não foi possível carregar as avaliações."),
    };
  }

  return {
    data: ((data ?? []) as AvaliacaoRow[]).map(converter),
    erro: null,
  };
}

export async function criarAvaliacoes(
  entradas: AvaliacaoLtcatEntrada[]
): Promise<ResultadoServico<AvaliacaoLtcat[]>> {
  if (entradas.length === 0) {
    return { data: [], erro: null };
  }

  const { data, error } = await supabase
    .from("ltcat_avaliacoes")
    .insert(entradas.map(payloadCompleto))
    .select(CAMPOS_AVALIACAO);

  if (error) {
    registrarErro("criar", error);

    return {
      data: null,
      erro: traduzirErro(error, "Não foi possível registrar as avaliações."),
    };
  }

  return {
    data: ((data ?? []) as AvaliacaoRow[]).map(converter),
    erro: null,
  };
}

export async function atualizarAvaliacao(
  id: number,
  entrada: AvaliacaoLtcatEntrada
): Promise<ResultadoServico<AvaliacaoLtcat>> {
  const { data, error } = await supabase
    .from("ltcat_avaliacoes")
    .update(payloadEdicao(entrada))
    .eq("id", id)
    .select(CAMPOS_AVALIACAO)
    .single();

  if (error || !data) {
    if (error) {
      registrarErro("atualizar", error);
    }

    return {
      data: null,
      erro: error
        ? traduzirErro(error, "Não foi possível atualizar a avaliação.")
        : "Não foi possível atualizar a avaliação.",
    };
  }

  return { data: converter(data as AvaliacaoRow), erro: null };
}

export async function excluirAvaliacao(
  id: number
): Promise<{ erro: string | null }> {
  const { data, error } = await supabase
    .from("ltcat_avaliacoes")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    registrarErro("excluir", error);

    return {
      erro: traduzirErro(error, "Não foi possível excluir a avaliação."),
    };
  }

  if (!data || data.length === 0) {
    return { erro: MENSAGEM_TRAVADA };
  }

  return { erro: null };
}