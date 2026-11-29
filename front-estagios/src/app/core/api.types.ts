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
  status: 'Aguardando correção' | 'Em conferência'
  documentos: DocumentoSolicitacao[]
  motivo_pendencia: string | null
}
