import type { Request, Response } from 'express'
import { User } from '../models/User.js'
import {
  toUsuarioResponse,
  type ICreateUser,
  type IUser,
  type IUpdateUser,
} from '../interfaces/usuario.interface.js'

type IdParams = { id: string }

function isValidId(rawId: string): number | null {
  const id = Number(rawId)
  return Number.isInteger(id) && id > 0 ? id : null
}

function hasRequiredUserFields(body: Partial<ICreateUser>): body is ICreateUser {
  return (
    typeof body.nome === 'string' && body.nome.trim().length > 0 &&
    typeof body.email === 'string' && body.email.trim().length > 0 &&
    typeof body.senha_hash === 'string' && body.senha_hash.length > 0 &&
    typeof body.perfil === 'string' && body.perfil.trim().length > 0 &&
    typeof body.ativo === 'boolean'
  )
}

export async function criarUsuario(
  req: Request<Record<string, never>, unknown, Partial<ICreateUser>>,
  res: Response,
): Promise<void> {
  if (!hasRequiredUserFields(req.body)) {
    res.status(400).json({
      erro: 'Informe nome, email, senha_hash, perfil e ativo com valores válidos.',
    })
    return
  }

  try {
    const usuario = await User.create({
      nome: req.body.nome.trim(),
      email: req.body.email.trim(),
      senha_hash: req.body.senha_hash,
      perfil: req.body.perfil.trim(),
      ativo: req.body.ativo,
    })

    res.status(201).json(toUsuarioResponse(usuario.get({ plain: true }) as IUser))
  } catch (error) {
    console.error('Erro ao criar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível criar o usuário.' })
  }
}

export async function listarUsuarios(_req: Request, res: Response): Promise<void> {
  try {
    const usuarios = await User.findAll({ order: [['id', 'ASC']] })
    res.json(usuarios.map((usuario) =>
      toUsuarioResponse(usuario.get({ plain: true }) as IUser),
    ))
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
    const usuario = await User.findByPk(id)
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
  req: Request<IdParams, unknown, IUpdateUser>,
  res: Response,
): Promise<void> {
  const id = isValidId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  const camposPermitidos: (keyof IUpdateUser)[] = [
    'nome', 'email', 'senha_hash', 'perfil', 'ativo',
  ]
  const atualizacoes: IUpdateUser = {}

  for (const campo of camposPermitidos) {
    if (Object.hasOwn(req.body, campo)) {
      const valor = (req.body as Partial<Record<keyof IUpdateUser, unknown>>)[campo]
      if (campo === 'ativo') {
        if (typeof valor !== 'boolean') {
          res.status(400).json({ erro: `O campo ${campo} tem um valor inválido.` })
          return
        }
        atualizacoes.ativo = valor
        continue
      }

      if (typeof valor !== 'string' || !valor.trim()) {
        res.status(400).json({ erro: `O campo ${campo} tem um valor inválido.` })
        return
      }

      const valorTratado = valor.trim()
      switch (campo) {
        case 'nome': atualizacoes.nome = valorTratado; break
        case 'email': atualizacoes.email = valorTratado; break
        case 'senha_hash': atualizacoes.senha_hash = valorTratado; break
        case 'perfil': atualizacoes.perfil = valorTratado; break
      }
    }
  }

  if (Object.keys(atualizacoes).length === 0) {
    res.status(400).json({ erro: 'Informe ao menos um campo para atualizar.' })
    return
  }

  try {
    const usuario = await User.findByPk(id)
    if (!usuario) {
      res.status(404).json({ erro: 'Usuário não encontrado.' })
      return
    }

    await usuario.update(atualizacoes)
    res.json(toUsuarioResponse(usuario.get({ plain: true }) as IUser))
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error)
    res.status(500).json({ erro: 'Não foi possível atualizar o usuário.' })
  }
}

export async function excluirUsuario(
  req: Request<IdParams>,
  res: Response,
): Promise<void> {
  const id = isValidId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  try {
    const usuario = await User.findByPk(id)
    if (!usuario) {
      res.status(404).json({ erro: 'Usuário não encontrado.' })
      return
    }

    await usuario.destroy()
    res.status(204).send()
  } catch (error) {
    console.error('Erro ao excluir usuário:', error)
    res.status(500).json({ erro: 'Não foi possível excluir o usuário.' })
  }
}
