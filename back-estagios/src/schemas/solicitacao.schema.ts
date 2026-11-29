import { z } from 'zod'

export const criarSolicitacaoSchema = z.object({
  concedente_id: z.number().int().positive(),
  responsavel_seguro: z.enum(['Concedente', 'Instituição']),
}).strict()

export const enviarDocumentoSchema = z.object({
  tipo: z.enum(['TCE', 'PAE']),
}).strict()

export type CriarSolicitacao = z.infer<typeof criarSolicitacaoSchema>
export type TipoDocumento = z.infer<typeof enviarDocumentoSchema>['tipo']
