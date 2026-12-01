import {
  cursoCreateSchema,
  cursoUpdateSchema,
} from '../schemas/curso.schema.js'
import { validarSchema } from './validar-schema.middleware.js'

export const validarCriacaoCurso = validarSchema(cursoCreateSchema)
export const validarAtualizacaoCurso = validarSchema(cursoUpdateSchema)
