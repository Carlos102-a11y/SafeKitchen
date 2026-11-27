export type SituacaoRevisao =
  | "em_elaboracao"
  | "vigente"
  | "pendente_revisao"
  | "substituido"
  | "arquivado";

export type ProfissaoResponsavel =
  | ""
  | "engenheiro_seguranca"
  | "medico_trabalho"
  | "outro";

export type Temporalidade =
  | "nao_informada"
  | "contemporaneo"
  | "extemporaneo";

export interface DocumentoLtcat {
  id: number;
  titulo: string;
  estabelecimento: string;
  abrangencia: string;
  observacoes: string;
}

export type DocumentoLtcatEntrada = Omit<DocumentoLtcat, "id">;

export interface RevisaoLtcat {
  id: number;
  documentoId: number;
  numero: number;
  situacao: SituacaoRevisao;
  dataElaboracao: string;
  dataRevisao: string;
  periodoInicio: string;
  periodoFim: string;
  responsavelNome: string;
  responsavelProfissao: ProfissaoResponsavel;
  registroProfissional: string;
  temporalidade: Temporalidade;
  motivoRevisao: string;
  artRrtNumero: string;
  vigenciaValidadaEm: string;
  vigenciaValidadaPor: string;
  arquivoPath: string;
  arquivoNome: string;
  arquivoTamanho: number | null;
  observacoes: string;
}

/* Dados editáveis no formulário. Arquivo e validação de vigência
   são gravados por operações próprias. */
export type RevisaoLtcatEntrada = Pick<
  RevisaoLtcat,
  | "documentoId"
  | "numero"
  | "situacao"
  | "dataElaboracao"
  | "dataRevisao"
  | "periodoInicio"
  | "periodoFim"
  | "responsavelNome"
  | "responsavelProfissao"
  | "registroProfissional"
  | "temporalidade"
  | "motivoRevisao"
  | "artRrtNumero"
  | "observacoes"
>;

export type TipoAgenteLtcat = "fisico" | "quimico" | "biologico";

export type SituacaoLaudo =
  | "nao_informada"
  | "agente_presente"
  | "ausencia_agente";

export type TipoAvaliacaoLtcat =
  | "nao_informada"
  | "qualitativa"
  | "quantitativa";

export type PerfilExposicao =
  | "nao_informado"
  | "ocasional"
  | "intermitente"
  | "permanente";

export type EficaciaEpi = "nao_informado" | "sim" | "nao";

export interface AvaliacaoLtcat {
  id: number;
  revisaoId: number;
  gheId: number;
  pgrId: number | null;
  tipoAgente: TipoAgenteLtcat;
  agente: string;
  situacaoLaudo: SituacaoLaudo;
  tipoAvaliacao: TipoAvaliacaoLtcat;
  perfilExposicao: PerfilExposicao;
  resultado: string;
  unidade: string;
  metodologia: string;
  instrumentos: string;
  medidasColetivas: string;
  epiId: number | null;
  epiEficaz: EficaciaEpi;
  conclusao: string;
  observacoes: string;
}

export type AvaliacaoLtcatEntrada = Omit<AvaliacaoLtcat, "id">;

export const ROTULO_SITUACAO_REVISAO: Record<SituacaoRevisao, string> = {
  em_elaboracao: "Em elaboração",
  vigente: "Vigente (validada)",
  pendente_revisao: "Pendente de revisão",
  substituido: "Substituído",
  arquivado: "Arquivado",
};

export const ROTULO_PROFISSAO: Record<ProfissaoResponsavel, string> = {
  "": "Não informada",
  engenheiro_seguranca: "Engenheiro de segurança do trabalho",
  medico_trabalho: "Médico do trabalho",
  outro: "Outro profissional",
};

export const ROTULO_TEMPORALIDADE: Record<Temporalidade, string> = {
  nao_informada: "Não informada",
  contemporaneo: "Contemporâneo ao período trabalhado",
  extemporaneo: "Extemporâneo",
};

export const ROTULO_TIPO_AGENTE_LTCAT: Record<TipoAgenteLtcat, string> = {
  fisico: "Físico",
  quimico: "Químico",
  biologico: "Biológico",
};

export const ROTULO_SITUACAO_LAUDO: Record<SituacaoLaudo, string> = {
  nao_informada: "Situação conforme o laudo: a preencher",
  agente_presente: "Agente presente (conforme o laudo)",
  ausencia_agente: "Ausência de agente nocivo (conforme o laudo)",
};

export const ROTULO_TIPO_AVALIACAO_LTCAT: Record<TipoAvaliacaoLtcat, string> = {
  nao_informada: "Não informada",
  qualitativa: "Qualitativa",
  quantitativa: "Quantitativa",
};

export const ROTULO_PERFIL_EXPOSICAO: Record<PerfilExposicao, string> = {
  nao_informado: "Não informado",
  ocasional: "Ocasional",
  intermitente: "Intermitente",
  permanente: "Permanente",
};

export const ROTULO_EFICACIA_EPI: Record<EficaciaEpi, string> = {
  nao_informado: "Não informada",
  sim: "Sim, conforme o responsável técnico",
  nao: "Não",
};