import {
  usuarioCreateSchema,
  usuarioLoginSchema,
  usuarioPasswordUpdateSchema,
  usuarioUpdateSchema,
} from '../schemas/usuario.schema.js'
import { validarSchema } from './validar-schema.middleware.js'

export const validarCriacaoUsuario = validarSchema(usuarioCreateSchema)
export const validarLoginUsuario = validarSchema(usuarioLoginSchema)
export const validarAtualizacaoUsuario = validarSchema(usuarioUpdateSchema)
export const validarAtualizacaoSenhaUsuario = validarSchema(usuarioPasswordUpdateSchema)
