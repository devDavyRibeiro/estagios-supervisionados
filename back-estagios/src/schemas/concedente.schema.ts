import { z } from 'zod'

const nome = z.string().trim().min(1).max(150)

export const concedenteCreateSchema = z.object({
  razao_social: nome,
  identificador: z.string().trim().min(1).max(50),
  contato: z.string().trim().min(1).max(100),
  situacao_convenio_declarada: z.string().trim().min(1).max(50),
}).strict()

export const concedenteUpdateSchema = concedenteCreateSchema.partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'Informe ao menos um campo para atualizar.')

export type ConcedenteCreate = z.infer<typeof concedenteCreateSchema>
export type ConcedenteUpdate = z.infer<typeof concedenteUpdateSchema>
