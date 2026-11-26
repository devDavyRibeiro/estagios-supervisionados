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

export const concedenteCreateSchema = z.object({
  razao_social: nome,
  identificador: z.string().trim().min(1).max(50),
  contato: z.string().trim().min(1).max(100),
  situacao_convenio_declarada: z.string().trim().min(1).max(50),
}).strict()

export const concedenteUpdateSchema = concedenteCreateSchema.partial().strict()
  .refine((value) => Object.keys(value).length > 0, 'Informe ao menos um campo para atualizar.')

export type CursoCreate = z.infer<typeof cursoCreateSchema>
export type CursoUpdate = z.infer<typeof cursoUpdateSchema>
export type AlunoCreate = z.infer<typeof alunoCreateSchema>
export type AlunoUpdate = z.infer<typeof alunoUpdateSchema>
export type AlunoFilter = z.infer<typeof alunoFilterSchema>
export type ConcedenteCreate = z.infer<typeof concedenteCreateSchema>
export type ConcedenteUpdate = z.infer<typeof concedenteUpdateSchema>
