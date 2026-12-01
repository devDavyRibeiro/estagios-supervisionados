import { z } from 'zod'

const matriculaSchema = z.preprocess(
  (value) => value === '' || value === undefined ? undefined : value,
  z.string().trim().min(1).max(50).optional(),
)

const cursoIdCriacaoSchema = z.preprocess(
  (value) => value === '' || value === undefined ? null : value,
  z.number().int().positive().nullable(),
)

const cursoIdAtualizacaoSchema = z.preprocess(
  (value) => value === '' ? null : value,
  z.number().int().positive().nullable(),
)

const alunoCreateBaseSchema = z.object({
  usuario_id: z.number().int().positive(),
  matricula: matriculaSchema,
  curso_id: cursoIdCriacaoSchema,
  situacao_matricula: z.enum(['Regular', 'Irregular']).optional(),
}).strict()

const alunoUsuarioCreateBaseSchema = alunoCreateBaseSchema.omit({ usuario_id: true })

function marcarSemCursoComoIrregular<
  T extends { curso_id: number | null; situacao_matricula?: 'Regular' | 'Irregular' },
>(dados: T): T & { situacao_matricula: 'Regular' | 'Irregular' } {
  return {
    ...dados,
    situacao_matricula: dados.curso_id === null
      ? 'Irregular'
      : dados.situacao_matricula ?? 'Regular',
  }
}

export const alunoCreateSchema = alunoCreateBaseSchema.transform(marcarSemCursoComoIrregular)

export const dadosAlunoUsuarioSchema = alunoUsuarioCreateBaseSchema
  .transform(marcarSemCursoComoIrregular)

export const alunoUpdateSchema = z.object({
  matricula: matriculaSchema,
  curso_id: cursoIdAtualizacaoSchema.optional(),
  situacao_matricula: z.enum(['Regular', 'Irregular']).optional(),
}).strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), 'Informe ao menos um campo para atualizar.')
  .transform((dados) => dados.curso_id === null
    ? { ...dados, situacao_matricula: 'Irregular' as const }
    : dados)

export const alunoFilterSchema = z.object({
  curso_id: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.coerce.number().int().positive().optional(),
  ),
  situacao_matricula: z.enum(['Regular', 'Irregular']).optional(),
}).strict()

export type AlunoCreate = z.infer<typeof alunoCreateSchema>
export type AlunoUpdate = z.infer<typeof alunoUpdateSchema>
export type AlunoFilter = z.infer<typeof alunoFilterSchema>
