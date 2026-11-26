import {
  alunoCreateSchema,
  alunoFilterSchema,
  alunoUpdateSchema,
} from '../schemas/cadastro.schema.js'
import { validarSchema } from './validar-schema.middleware.js'

export const validarCriacaoAluno = validarSchema(alunoCreateSchema)
export const validarAtualizacaoAluno = validarSchema(alunoUpdateSchema)
export const validarFiltrosAluno = validarSchema(alunoFilterSchema, 'query')
