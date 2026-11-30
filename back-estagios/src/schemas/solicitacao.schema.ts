import { z } from 'zod'

export const criarSolicitacaoSchema = z.object({
  concedente_id: z.number().int().positive(),
  responsavel_seguro: z.enum(['Concedente', 'Instituição']),
}).strict()

export const criarSolicitacaoEquivalenciaEquiparacaoSchema = z.object({
  modalidade: z.enum(['Equivalência Profissional', 'Equiparação Acadêmica']),
  descricao_atividade: z.string().trim().min(1).max(5000),
  carga_horaria_solicitada: z.number().int().positive(),
}).strict()

export const enviarDocumentoSchema = z.object({
  tipo: z.enum([
    'TCE',
    'PAE',
    'COMPROVANTE_VINCULO',
    'DESCRICAO_TECNICA',
    'RELATORIO_ORIENTADOR',
    'OUTRO',
  ]),
}).strict()

export const motivoTriagemSchema = z.object({
  motivo: z.string().trim().min(5).max(2000),
}).strict()

export const itensChecklistPae = [
  'descricao_atividades',
  'tecnicas_ferramentas',
  'carga_horaria_vigencia',
  'compatibilidade_ppc',
  'alinhamento_datas_tce_pae',
  'perfil_concedente',
  'responsabilidade_seguro',
] as const

const checklistPaeSchema = z.array(z.object({
  item: z.enum(itensChecklistPae),
  conforme: z.boolean(),
  observacao: z.string().trim().max(1000).optional(),
}).strict()).length(itensChecklistPae.length).refine(
  (checklist) => new Set(checklist.map(({ item }) => item)).size === itensChecklistPae.length
    && itensChecklistPae.every((item) => checklist.some((criterio) => criterio.item === item)),
  'Informe cada critério do checklist uma única vez.',
)

const checklistAprovacaoSchema = z.object({
  decisao: z.literal('APROVAR'),
  checklist: checklistPaeSchema,
  justificativa: z.string().trim().max(2000).optional(),
}).strict().refine(
  ({ checklist }) => checklist.every(({ conforme }) => conforme),
  { message: 'A aprovação exige todos os critérios marcados como conformes.', path: ['checklist'] },
)

const checklistDevolucaoSchema = z.object({
  decisao: z.literal('DEVOLVER'),
  checklist: checklistPaeSchema,
  justificativa: z.string().trim().min(5).max(2000),
}).strict()

export const avaliarPaeSchema = z.discriminatedUnion('decisao', [
  checklistAprovacaoSchema,
  checklistDevolucaoSchema,
])

export type CriarSolicitacao = z.infer<typeof criarSolicitacaoSchema>
export type CriarSolicitacaoEquivalenciaEquiparacao =
  z.infer<typeof criarSolicitacaoEquivalenciaEquiparacaoSchema>
export type TipoDocumento = z.infer<typeof enviarDocumentoSchema>['tipo']
export type MotivoTriagem = z.infer<typeof motivoTriagemSchema>
export type AvaliarPae = z.infer<typeof avaliarPaeSchema>
