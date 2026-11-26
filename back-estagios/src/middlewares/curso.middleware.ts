import {
  cursoCreateSchema,
  cursoUpdateSchema,
} from '../schemas/cadastro.schema.js'
import { validarSchema } from './validar-schema.middleware.js'

export const validarCriacaoCurso = validarSchema(cursoCreateSchema)
export const validarAtualizacaoCurso = validarSchema(cursoUpdateSchema)
