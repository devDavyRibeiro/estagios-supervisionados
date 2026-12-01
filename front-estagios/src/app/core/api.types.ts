export type Registro = Record<string, unknown>

export interface OpcaoSelect {
  label: string
  value: string | number
}

export interface Curso {
  id: number
  nome: string
  carga_horaria_estagio: number
  permite_equiparacao: boolean
}

export interface Aluno {
  id: number
  usuario_id: number
  matricula: string
  curso_id: number | null
  situacao_matricula: string
  usuario?: { nome?: string; email?: string; perfil?: string }
  curso?: { nome?: string } | null
}

export interface Concedente {
  id: number
  razao_social: string
  identificador: string
  contato: string
  situacao_convenio_declarada: string
  criado_por?: number | null
}

export interface Solicitacao {
  id: number
  modalidade: string
  status: string
  concedente_id: number | null
  responsavel_seguro: string | null
  descricao_atividade: string | null
  carga_horaria_solicitada: number | null
  criada_em: string
  enviada_em: string | null
  motivo_pendencia?: string | null
  documentos?: DocumentoSolicitacao[]
  historico_status?: HistoricoSolicitacao[]
}

export interface DocumentoSolicitacao {
  id: number
  tipo: string
  nome_arquivo: string
  data_envio: string
}

export interface HistoricoSolicitacao {
  id: number
  status_anterior: string | null
  status_novo: string
  motivo: string
  data_hora: string
}

export interface SolicitacaoFilaConferencia {
  id: number
  modalidade: string
  status: string
  criada_em: string
  enviada_em: string | null
  aluno: {
    id: number
    matricula: string
    usuario: { id: number; nome: string }
    curso: { id: number; nome: string } | null
  }
}

export interface DocumentoConferencia extends DocumentoSolicitacao {
  url_acesso: string
}

export interface SolicitacaoCorrecao extends Solicitacao {
  status: 'Aguardando correção' | 'Em conferência' | 'Em análise acadêmica'
  documentos: DocumentoSolicitacao[]
  motivo_pendencia: string | null
  origem_pendencia: 'Secretaria' | 'Professor responsável' | 'Coordenação'
  destino_apos_correcao: 'Em conferência' | 'Em análise acadêmica'
}

export interface SolicitacaoFilaAnaliseAcademica {
  id: number
  modalidade: string
  status: 'Em análise acadêmica'
  criada_em: string
  enviada_em: string | null
  concedente_id: number | null
  aluno: {
    id: number
    matricula: string
    usuario: { id: number; nome: string }
  }
  curso: { id: number; nome: string } | null
}

export interface SolicitacaoFilaAssinatura {
  id: number
  modalidade: string
  status: 'Aguardando assinatura'
  criada_em: string
  enviada_em: string | null
  concedente_id: number | null
  aluno: {
    id: number
    matricula: string
    usuario: { id: number; nome: string }
  }
  curso: { id: number; nome: string } | null
  concedente: { id: number; razao_social: string } | null
}

export type ItemChecklistPae =
  | 'descricao_atividades'
  | 'tecnicas_ferramentas'
  | 'carga_horaria_vigencia'
  | 'compatibilidade_ppc'
  | 'alinhamento_datas_tce_pae'
  | 'perfil_concedente'
  | 'responsabilidade_seguro'

export interface ChecklistPae {
  item: ItemChecklistPae
  conforme: boolean
  observacao?: string
}

export interface DocumentoDossiePae extends DocumentoSolicitacao {
  solicitacao_id: number
  url_acesso: string | null
}

export interface ParecerPae {
  id: number
  solicitacao_id: number
  avaliador_id: number
  resultado: 'Deferido' | 'Aguardando correção'
  justificativa: string
  checklist: ChecklistPae[]
  data: string
  avaliador?: { id: number; nome: string }
}

export interface DossiePae extends Solicitacao {
  aluno: Aluno & {
    usuario?: { id: number; nome: string; email: string }
  }
  curso: Curso | null
  concedente: Concedente | null
  documentos: DocumentoDossiePae[]
  historico_status: HistoricoSolicitacao[]
  pareceres: ParecerPae[]
}

export interface SolicitacaoFilaAvaliacaoRelatorio {
  id: number
  modalidade: 'Estágio Regular'
  status: 'Em avaliação final'
  criada_em: string
  enviada_em: string | null
  relatorio_final_enviado_em: string | null
  aluno: {
    id: number
    matricula: string
    usuario: { id: number; nome: string }
  }
  curso: { id: number; nome: string } | null
}

export interface DocumentoDossieRelatorio extends DocumentoSolicitacao {
  solicitacao_id: number
  url_acesso: string
}

export interface ParecerRelatorio {
  id: number
  resultado: string
  justificativa: string
  data: string
  avaliador?: { id: number; nome: string; perfil: string }
}

export interface DossieRelatorio extends Solicitacao {
  aluno: Aluno & {
    usuario?: { id: number; nome: string; email: string }
  }
  curso: Curso | null
  concedente: Concedente | null
  documentos: DocumentoDossieRelatorio[]
  historico_status: HistoricoSolicitacao[]
  pareceres: ParecerRelatorio[]
}

export interface HistoricoFormalizacao extends HistoricoSolicitacao {
  autor?: { id: number; nome: string; perfil: string }
}

export interface ParecerFormalizacao extends ParecerPae {
  avaliador?: { id: number; nome: string; perfil: string }
}

export interface DossieFormalizacao extends Solicitacao {
  aluno: Aluno & {
    usuario?: { id: number; nome: string; email: string }
  }
  curso: Curso | null
  concedente: Concedente | null
  documentos: DocumentoDossiePae[]
  historico_status: HistoricoFormalizacao[]
  pareceres: ParecerFormalizacao[]
}

export interface RespostaFormalizacao {
  id: number
  status: 'Em execução'
  simulacao: {
    academicaDemonstrativa: true
    possuiValorJuridico: false
    integraComSei: false
    aviso: string
  }
}

export type ResultadoParecerEquivalencia =
  | 'Deferido Integralmente'
  | 'Deferido Parcialmente'
  | 'Indeferido'

export interface SolicitacaoFilaEquivalencia {
  id: number
  modalidade: 'Equivalência Profissional' | 'Equiparação Acadêmica'
  status: 'Em análise acadêmica'
  criada_em: string
  enviada_em: string | null
  descricao_atividade: string | null
  carga_horaria_solicitada: number | null
  aluno: {
    id: number
    matricula: string
    usuario: { id: number; nome: string }
  }
  curso: { id: number; nome: string } | null
}

export interface DocumentoDossieEquivalencia extends DocumentoSolicitacao {
  solicitacao_id: number
  url_acesso: string
}

export interface ParecerEquivalencia {
  id: number
  solicitacao_id: number
  avaliador_id: number
  resultado: ResultadoParecerEquivalencia
  justificativa: string
  checklist: { justificativa: string } | ChecklistPae[]
  horas_reconhecidas: number | null
  data: string
  avaliador?: { id: number; nome: string }
}

export interface DossieEquivalencia extends Solicitacao {
  aluno: Aluno & {
    usuario?: { id: number; nome: string; email: string }
  }
  curso: Curso | null
  documentos: DocumentoDossieEquivalencia[]
  historico_status: HistoricoSolicitacao[]
  pareceres: ParecerEquivalencia[]
}
