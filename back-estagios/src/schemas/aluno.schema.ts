import { z } from 'zod'

export const alunoCreateSchema = z.object({
  usuario_id: z.number().int().positive(),
  matricula: z.string().trim().min(1).max(50),
  curso_id: z.number().int().positive(),
  situacao_matricula: z.enum(['Regular', 'Irregular']),
}).strict()

export const alunoUpdateSchema = z.object({
  matricula: z.string().trim().min(1).max(50).optional(),
  curso_id: z.number().int().positive().optional(),
  situacao_matricula: z.enum(['Regular', 'Irregular']).optional(),
}).strict()
  .refine((value) => Object.keys(value).length > 0, 'Informe ao menos um campo para atualizar.')

export const alunoFilterSchema = z.object({
  curso_id: z.coerce.number().int().positive().optional(),
  situacao_matricula: z.enum(['Regular', 'Irregular']).optional(),
}).strict()

export const dadosAlunoUsuarioSchema = alunoCreateSchema.omit({ usuario_id: true })

export type AlunoCreate = z.infer<typeof alunoCreateSchema>
export type AlunoUpdate = z.infer<typeof alunoUpdateSchema>
export type AlunoFilter = z.infer<typeof alunoFilterSchema>
