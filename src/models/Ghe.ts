export type SituacaoGhe = "ativo" | "arquivado";

export interface Ghe {
  id: number;
  codigo: string;
  nome: string;
  setor: string;
  estabelecimento: string;
  descricaoAmbiente: string;
  descricaoAtividades: string;
  situacao: SituacaoGhe;
  observacoes: string;
}

export type GheEntrada = Omit<Ghe, "id">;

export interface RiscoGhe {
  id: number;
  setor: string;
  atividade: string;
  perigo: string;
  categoria: string;
  classificacao: string;
  gheId: number;
}

export const ROTULO_SITUACAO_GHE: Record<SituacaoGhe, string> = {
  ativo: "Ativo",
  arquivado: "Arquivado",
};