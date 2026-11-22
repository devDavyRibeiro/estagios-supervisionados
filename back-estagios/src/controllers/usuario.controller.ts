import type { Request, Response } from 'express'
import { hash } from 'bcryptjs'
import { UserModel } from '../models/User.js'
import {
  toUsuarioResponse,
  type ICreateUser,
  type IUser,
  type IUpdateUser,
  IUserResponse,
} from '../interfaces/usuario.interface.js'
import { UserClass } from '../classes/user.class.js';

type IdParams = { id: string }

function isValidId(rawId: string | undefined | null): number | null {
  const id = Number(rawId)
  return Number.isInteger(id) && id > 0 ? id : null
}

function hasRequiredUserFields(body: Partial<ICreateUser>): body is ICreateUser {
  return (
    typeof body.nome === 'string' && body.nome.length > 0 &&
    typeof body.email === 'string' && body.email.length > 0 &&
    typeof body.senha_hash === 'string' && body.senha_hash.length > 0 &&
    typeof body.perfil === 'string' && body.perfil.length > 0 &&
    typeof body.ativo === 'boolean'
  )
}

export async function criarUsuario(req: Request, res: Response): Promise<void> {
  try {
    const {senha_hash,email,...usuario} = req.body as ICreateUser
    if (await UserClass.isExistEmail(req.body.email)) {
      res.status(400).json({
        erro: 'Email já existente',
      })
      return
    }
    const usuarioNovo = await UserModel.create({
      senha_hash: await hash(senha_hash, process.env.HASH!),
      email,
      ...usuario

    })
    res.status(201).json(toUsuarioResponse(usuarioNovo.get({ plain: true }) as IUser))
  } catch (error) {
    console.error('Erro ao criar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível criar o usuário.' })
  }
}

export async function listarUsuarios(_req: Request, res: Response): Promise<void> {
  try {
    const usuarios = await UserModel.findAll({
      attributes:['nome','email','perfil','ativo'],
      order: [['id', 'ASC']] 
    }) as IUserResponse[]
    res.json(usuarios)
  } catch (error) {
    console.error('Erro ao listar usuários:', error)
    res.status(500).json({ erro: 'Não foi possível listar os usuários.' })
  }
}

export async function buscarUsuario(
  req: Request<IdParams>,
  res: Response,
): Promise<void> {
  const id = isValidId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({ erro: 'Usuário não encontrado.' })
      return
    }

    res.json(toUsuarioResponse(usuario.get({ plain: true }) as IUser))
  } catch (error) {
    console.error('Erro ao buscar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível buscar o usuário.' })
  }
}

export async function atualizarUsuario(
  req: Request,
  res: Response,
): Promise<void> {
  const id = isValidId(req.params.id as string)
  if (id === null) {
    res.status(400).json({mensage: 'O id informado é inválido.' })
    return
  }
  const { senha_hash, ...camposAtualizados } = req.body as IUpdateUser
  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({mensage: 'Usuário não encontrado.' })
      return
    }
    const atualizacoes: Partial<ICreateUser> = { ...camposAtualizados }

    if (Object.keys(atualizacoes).length === 0) {
      res.status(400).json({ erro: 'Informe ao menos um campo para atualizar.' })
      return
    }

    await usuario.update(atualizacoes)
    res.status(200).json({mensage:'Usuário atualizado com sucesso'})
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error)
    res.status(500).json({mensage: 'Não foi possível atualizar o usuário.' })
  }
}

export async function excluirUsuario(
  req: Request,
  res: Response,
): Promise<void> {
  const id = isValidId(req.params.id as string)
  if (id === null) {
    res.status(400).json({mensage: 'O id informado é inválido.' })
    return
  }

  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({mensage: 'Usuário não encontrado.' })
      return
    }

    await usuario.destroy()
    res.status(204).send()
  } catch (error) {
    console.error('Erro ao excluir usuário:', error)
    res.status(500).json({mensage: 'Não foi possível excluir o usuário.' })
  }
}
