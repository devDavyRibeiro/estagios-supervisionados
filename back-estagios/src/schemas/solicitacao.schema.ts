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

export const enviarRelatorioSchema = z.object({
  tipo: z.literal('RELATORIO_FINAL'),
}).strict()

export const avaliarRelatorioSchema = z.object({
  decisao: z.enum(['APROVAR', 'DEVOLVER']),
  justificativa: z.string().trim().min(5).max(2000),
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
).superRefine((checklist, context) => {
  checklist.forEach((criterio, index) => {
    if (!criterio.conforme && (criterio.observacao?.length ?? 0) < 5) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [index, 'observacao'],
        message: 'Justifique cada critério pendente com ao menos 5 caracteres.',
      })
    }
  })
})

const checklistAprovacaoSchema = z.object({
  decisao: z.literal('APROVAR'),
  checklist: checklistPaeSchema,
}).strict().refine(
  ({ checklist }) => checklist.every(({ conforme }) => conforme),
  { message: 'A aprovação exige todos os critérios marcados como conformes.', path: ['checklist'] },
)

const checklistDevolucaoSchema = z.object({
  decisao: z.literal('DEVOLVER'),
  checklist: checklistPaeSchema,
}).strict()

export const avaliarPaeSchema = z.discriminatedUnion('decisao', [
  checklistAprovacaoSchema,
  checklistDevolucaoSchema,
])

export const resultadosParecerEquivalencia = [
  'Deferido Integralmente',
  'Deferido Parcialmente',
  'Indeferido',
] as const

export const avaliarEquivalenciaSchema = z.object({
  resultado: z.enum(resultadosParecerEquivalencia),
  horas_reconhecidas: z.number().int().positive().optional(),
  justificativa: z.string().trim().min(10).max(2000),
}).strict().superRefine((dados, context) => {
  if (dados.resultado === 'Deferido Parcialmente' && dados.horas_reconhecidas === undefined) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['horas_reconhecidas'],
      message: 'Informe as horas reconhecidas para o deferimento parcial.',
    })
  }
  if (dados.resultado !== 'Deferido Parcialmente' && dados.horas_reconhecidas !== undefined) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['horas_reconhecidas'],
      message: 'As horas reconhecidas só podem ser informadas no deferimento parcial.',
    })
  }
})

export const formalizarSolicitacaoSchema = z.object({
  observacoes: z.string().trim().min(1).max(2000),
}).strict()

export type CriarSolicitacao = z.infer<typeof criarSolicitacaoSchema>
export type CriarSolicitacaoEquivalenciaEquiparacao =
  z.infer<typeof criarSolicitacaoEquivalenciaEquiparacaoSchema>
export type TipoDocumento = z.infer<typeof enviarDocumentoSchema>['tipo']
export type TipoRelatorio = z.infer<typeof enviarRelatorioSchema>['tipo']
export type MotivoTriagem = z.infer<typeof motivoTriagemSchema>
export type AvaliarPae = z.infer<typeof avaliarPaeSchema>
export type AvaliarEquivalencia = z.infer<typeof avaliarEquivalenciaSchema>
export type AvaliarRelatorio = z.infer<typeof avaliarRelatorioSchema>
export type FormalizarSolicitacao = z.infer<typeof formalizarSolicitacaoSchema>
