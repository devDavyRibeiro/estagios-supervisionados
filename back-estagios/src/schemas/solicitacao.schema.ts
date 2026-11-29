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

export type CriarSolicitacao = z.infer<typeof criarSolicitacaoSchema>
export type CriarSolicitacaoEquivalenciaEquiparacao =
  z.infer<typeof criarSolicitacaoEquivalenciaEquiparacaoSchema>
export type TipoDocumento = z.infer<typeof enviarDocumentoSchema>['tipo']
export type MotivoTriagem = z.infer<typeof motivoTriagemSchema>
