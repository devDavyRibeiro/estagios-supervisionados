import type {
  UsuarioLogin,
  UsuarioPasswordUpdate,
  UsuarioUpdate,
} from '../schemas/usuario.schema.js'
import type { UsuarioCreate } from '../schemas/usuario.schema.js'

export interface IUser {
  id: number
  nome: string
  email: string
  senha_hash: string
  perfil: string
  ativo: boolean
}

export type ILoginUser = UsuarioLogin
export type ICreateUser = Pick<UsuarioCreate, 'nome' | 'email' | 'senha_hash' | 'perfil' | 'ativo'>
export type IUpdateUser = UsuarioUpdate
export type IUpdateSenha = UsuarioPasswordUpdate
export type IUserResponse = Omit<IUser, 'senha_hash'>

export function toUsuarioResponse(usuario: IUser): IUserResponse {
  const { senha_hash: _senhaHash, ...dadosPublicos } = usuario
  return dadosPublicos
}
