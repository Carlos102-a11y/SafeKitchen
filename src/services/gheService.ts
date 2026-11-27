import type { PostgrestError } from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

import type {
    Ghe,
    GheEntrada,
    RiscoGhe,
    SituacaoGhe,
  } from "../models/Ghe";

import type { ResultadoServico } from "./funcionariosService";

interface GheRow {
  id: number;
  codigo: string;
  nome: string;
  setor: string;
  estabelecimento: string;
  descricao_ambiente: string;
  descricao_atividades: string;
  situacao: SituacaoGhe;
  observacoes: string;
}

const CAMPOS_GHE =
  "id, codigo, nome, setor, estabelecimento, descricao_ambiente, descricao_atividades, situacao, observacoes";

function converter(linha: GheRow): Ghe {
  return {
    id: linha.id,
    codigo: linha.codigo,
    nome: linha.nome,
    setor: linha.setor ?? "",
    estabelecimento: linha.estabelecimento ?? "",
    descricaoAmbiente: linha.descricao_ambiente ?? "",
    descricaoAtividades: linha.descricao_atividades ?? "",
    situacao: linha.situacao,
    observacoes: linha.observacoes ?? "",
  };
}

function criarPayload(entrada: GheEntrada) {
  return {
    codigo: entrada.codigo.trim(),
    nome: entrada.nome.trim(),
    setor: entrada.setor.trim(),
    estabelecimento: entrada.estabelecimento.trim(),
    descricao_ambiente: entrada.descricaoAmbiente.trim(),
    descricao_atividades: entrada.descricaoAtividades.trim(),
    situacao: entrada.situacao,
    observacoes: entrada.observacoes.trim(),
  };
}

function registrarErro(operacao: string, error: PostgrestError) {
  console.error(`GHE (${operacao}):`, error.code, error.message);
}

function traduzirErro(error: PostgrestError, mensagemPadrao: string) {
  if (error.code === "23505") {
    return "Já existe um GHE com este código.";
  }

  if (error.code === "23514") {
    return "Os dados informados não atendem às regras de validação. Revise o código, o nome e a situação.";
  }

  if (error.code === "23503") {
    return "Este GHE possui vínculos (riscos, trabalhadores ou documentos) e não pode ser excluído. Altere a situação para Arquivado.";
  }

  if (error.code === "42501") {
    return "Você não tem permissão para realizar esta operação.";
  }

  if (/failed to fetch|network/i.test(error.message)) {
    return "Falha de conexão. Verifique sua internet e tente novamente.";
  }

  return mensagemPadrao;
}

export async function listarGhes(): Promise<ResultadoServico<Ghe[]>> {
  const { data, error } = await supabase
    .from("ghes")
    .select(CAMPOS_GHE)
    .order("codigo", { ascending: true });

  if (error) {
    registrarErro("listar", error);

    return {
      data: null,
      erro: traduzirErro(error, "Não foi possível carregar os GHEs."),
    };
  }

  return {
    data: ((data ?? []) as GheRow[]).map(converter),
    erro: null,
  };
}

export async function criarGhe(
  entrada: GheEntrada
): Promise<ResultadoServico<Ghe>> {
  const { data, error } = await supabase
    .from("ghes")
    .insert(criarPayload(entrada))
    .select(CAMPOS_GHE)
    .single();

  if (error || !data) {
    if (error) {
      registrarErro("criar", error);
    }

    return {
      data: null,
      erro: error
        ? traduzirErro(error, "Não foi possível cadastrar o GHE.")
        : "Não foi possível cadastrar o GHE.",
    };
  }

  return { data: converter(data as GheRow), erro: null };
}

export async function atualizarGhe(
  id: number,
  entrada: GheEntrada
): Promise<ResultadoServico<Ghe>> {
  const { data, error } = await supabase
    .from("ghes")
    .update(criarPayload(entrada))
    .eq("id", id)
    .select(CAMPOS_GHE)
    .single();

  if (error || !data) {
    if (error) {
      registrarErro("atualizar", error);
    }

    return {
      data: null,
      erro: error
        ? traduzirErro(error, "Não foi possível atualizar o GHE.")
        : "Não foi possível atualizar o GHE.",
    };
  }

  return { data: converter(data as GheRow), erro: null };
}

export async function excluirGhe(
  id: number
): Promise<{ erro: string | null }> {
  const { data, error } = await supabase
    .from("ghes")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    registrarErro("excluir", error);

    return {
      erro: traduzirErro(error, "Não foi possível excluir o GHE."),
    };
  }

  if (!data || data.length === 0) {
    return { erro: "O GHE não foi encontrado ou já foi excluído." };
  }

  return { erro: null };
}

interface RiscoGheRow {
    id: number;
    setor: string;
    atividade: string;
    perigo: string;
    categoria: string;
    classificacao: string;
    ghe_id: number;
  }
  
  export async function listarRiscosComGhe(): Promise<
    ResultadoServico<RiscoGhe[]>
  > {
    const { data, error } = await supabase
      .from("pgr")
      .select("id, setor, atividade, perigo, categoria, classificacao, ghe_id")
      .not("ghe_id", "is", null)
      .order("id", { ascending: true });
  
    if (error) {
      registrarErro("listar riscos", error);
  
      return {
        data: null,
        erro: traduzirErro(
          error,
          "Não foi possível carregar os riscos vinculados."
        ),
      };
    }
  
    return {
      data: ((data ?? []) as RiscoGheRow[]).map((linha) => ({
        id: linha.id,
        setor: linha.setor,
        atividade: linha.atividade,
        perigo: linha.perigo,
        categoria: linha.categoria,
        classificacao: linha.classificacao,
        gheId: linha.ghe_id,
      })),
      erro: null,
    };
  }
  
  export async function vincularRiscos(
    vinculos: { riscoId: number; gheId: number }[]
  ): Promise<{ sucessos: number[]; erro: string | null }> {
    const resultados = await Promise.all(
      vinculos.map(async (vinculo) => {
        const { data, error } = await supabase
          .from("pgr")
          .update({ ghe_id: vinculo.gheId })
          .eq("id", vinculo.riscoId)
          .select("id");
  
        if (error) {
          registrarErro("vincular risco", error);
          return null;
        }
  
        return data && data.length > 0 ? vinculo.riscoId : null;
      })
    );
  
    const sucessos = resultados.filter(
      (id): id is number => id !== null
    );
  
    return {
      sucessos,
      erro:
        sucessos.length === vinculos.length
          ? null
          : "Alguns riscos não puderam ser vinculados. Tente novamente.",
    };
  }