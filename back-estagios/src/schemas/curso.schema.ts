import { z } from 'zod'

const nome = z.string().trim().min(1).max(150)

export const cursoCreateSchema = z.object({
  nome,
  carga_horaria_estagio: z.number().int().positive(),
  permite_equiparacao: z.boolean().default(false),
}).strict()

export const cursoUpdateSchema = z.object({
  nome: nome.optional(),
  carga_horaria_estagio: z.number().int().positive().optional(),
  permite_equiparacao: z.boolean().optional(),
}).strict()
  .refine((value) => Object.keys(value).length > 0, 'Informe ao menos um campo para atualizar.')

export type CursoCreate = z.infer<typeof cursoCreateSchema>
export type CursoUpdate = z.infer<typeof cursoUpdateSchema>
