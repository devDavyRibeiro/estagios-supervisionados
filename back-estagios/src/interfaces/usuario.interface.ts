export interface IUser {
  id: number
  nome: string
  email: string
  senha_hash: string
  perfil: string
  ativo: boolean
}

export interface ILoginUser {
  email: string
  senha_hash: string
}

export type ICreateUser = Omit<IUser, 'id'>
export type IUpdateUser = Omit<ICreateUser,'senha_hash'>
export type IUpdateSenha = Pick<ICreateUser,'senha_hash'>
export type IUserResponse = Omit<IUser, 'senha_hash'>

export function toUsuarioResponse(usuario: IUser): IUserResponse {
  const { senha_hash: _senhaHash, ...dadosPublicos } = usuario
  return dadosPublicos
}
