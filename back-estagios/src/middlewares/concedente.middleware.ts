import {
  concedenteCreateSchema,
  concedenteUpdateSchema,
} from '../schemas/concedente.schema.js'
import { validarSchema } from './validar-schema.middleware.js'

export const validarCriacaoConcedente = validarSchema(concedenteCreateSchema)
export const validarAtualizacaoConcedente = validarSchema(concedenteUpdateSchema)
