import type { Request, Response } from 'express'
import { compare, hash } from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { UserModel } from '../models/User.js'
import {
  toUsuarioResponse,
  type ICreateUser,
  type ILoginUser,
  type IUser,
  type IUpdateUser,
  type IUserResponse,
  type IUpdateSenha
} from '../interfaces/usuario.interface.js'
import { UserClass } from '../classes/user.class.js';

type IdParams = { id: string }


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
      senha_hash: await hash(senha_hash, Number(process.env.HASH!)),
      email,
      ...usuario

    })
    res.status(201).json(toUsuarioResponse(usuarioNovo.get({ plain: true }) as IUser))
  } catch (error) {
    console.error('Erro ao criar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível criar o usuário.' })
  }
}

export async function loginUsuario(req: Request, res: Response): Promise<void> {
  const { email, senha_hash } = req.body as Partial<ILoginUser>
  if (typeof email !== 'string' || !email.trim() || typeof senha_hash !== 'string' || !senha_hash) {
    res.status(400).json({ erro: 'Informe email e senha.' })
    return
  }

  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    console.error('A variável JWT_SECRET não está configurada.')
    res.status(500).json({ erro: 'A autenticação não está configurada no servidor.' })
    return
  }

  try {
    const usuario = await UserModel.findOne({
      where: { email: email.trim() },
    })

    if (!usuario || !usuario.ativo || !(await compare(senha_hash, usuario.senha_hash))) {
      res.status(401).json({ erro: 'Email ou senha inválidos.' })
      return
    }

    const token = jwt.sign(
      { perfil: usuario.perfil },
      jwtSecret,
      {
        algorithm: 'HS256',
        subject: String(usuario.id),
        expiresIn: '1d',
      },
    )

    res.status(200).json({
      token,
      usuario: toUsuarioResponse(usuario.get({ plain: true }) as IUser),
    })
  } catch (error) {
    console.error('Erro ao autenticar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível realizar o login.' })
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
  const id = UserClass.isValidId(req.params.id)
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
  const id = UserClass.isValidId(req.params.id as string)
  if (id === null) {
    res.status(400).json({mensage: 'O id informado é inválido.' })
    return
  }
  const atualizacoes = req.body as IUpdateUser
  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({mensage: 'Usuário não encontrado.' })
      return
    }
  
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
  const id = UserClass.isValidId(req.params.id as string)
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

export async function atualizarSenha(req:Request,res:Response):Promise<void>{
  const id = UserClass.isValidId(req.params.id as string)
  const {senha_hash} = req.body as IUpdateSenha 
  if (id === null) {
    res.status(400).json({mensage: 'O id informado é inválido.' })
    return
  }
  const atualizacao = await hash(senha_hash, Number(process.env.HASH!))
  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({mensage: 'Usuário não encontrado.' })
      return
    }
  
    if (Object.keys(atualizacao).length === 0) {
      res.status(400).json({ erro: 'Informe ao menos um campo para atualizar.' })
      return
    }

    await usuario.update({senha_hash:atualizacao})
    res.status(200).json({mensage:'Usuário atualizado com sucesso'})
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error)
    res.status(500).json({mensage: 'Não foi possível atualizar o usuário.' })
  }
} 
