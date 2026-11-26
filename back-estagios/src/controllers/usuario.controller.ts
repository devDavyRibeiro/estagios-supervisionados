import type { Request, Response } from 'express'
import { compare, hash } from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { AlunoModel } from '../models/Aluno.js'
import { UserModel } from '../models/User.js'
import { dadosAlunoUsuarioSchema } from '../schemas/cadastro.schema.js'
import {
  usuarioCreateSchema,
  usuarioIdSchema,
  usuarioLoginSchema,
  usuarioPasswordUpdateSchema,
  usuarioUpdateSchema,
} from '../schemas/usuario.schema.js'
import { UserClass } from '../classes/user.class.js'
import {
  toUsuarioResponse,
  type ICreateUser,
  type IUser,
} from '../interfaces/usuario.interface.js'
import { responderErro } from '../utils/http-error.js'

function responderValidacao(res: Response, detalhes: unknown): void {
  res.status(400).json({ erro: 'Dados inválidos.', detalhes })
}

function lerId(value: unknown): number | null {
  const resultado = usuarioIdSchema.safeParse(value)
  return resultado.success ? resultado.data : null
}

function obterHashRounds(): number {
  const rounds = Number(process.env.HASH)
  if (!Number.isInteger(rounds) || rounds < 4 || rounds > 31) {
    throw new Error('A variável HASH deve definir um número de rounds bcrypt entre 4 e 31.')
  }
  return rounds
}

export async function criarUsuario(req: Request, res: Response): Promise<void> {
  const validacao = usuarioCreateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error.flatten())
    return
  }

  const {
    nome,
    email,
    senha_hash,
    perfil,
    ativo,
    matricula,
    curso_id,
    situacao_matricula,
  } = validacao.data
  const ehAluno = ['ALU', 'ALUNO'].includes(perfil.toUpperCase())
  const dadosAluno = ehAluno
    ? dadosAlunoUsuarioSchema.safeParse({ matricula, curso_id, situacao_matricula })
    : null

  if (dadosAluno && !dadosAluno.success) {
    responderValidacao(res, dadosAluno.error.flatten())
    return
  }

  try {
    if (await UserClass.isExistEmail(email)) {
      res.status(400).json({ erro: 'Email já existente.' })
      return
    }

    const dadosUsuario: ICreateUser = {
      nome,
      email,
      senha_hash: await hash(senha_hash, obterHashRounds()),
      perfil,
      ativo,
    }

    let usuarioNovo: UserModel
    if (dadosAluno?.success) {
      const database = UserModel.sequelize
      if (!database) throw new Error('O banco de dados não está configurado.')

      usuarioNovo = await database.transaction(async (transaction) => {
        const novoUsuario = await UserModel.create(dadosUsuario, { transaction })
        await AlunoModel.create({
          ...dadosAluno.data,
          usuario_id: novoUsuario.id,
        }, { transaction })
        return novoUsuario
      })
    } else {
      usuarioNovo = await UserModel.create(dadosUsuario)
    }

    res.status(201).json(toUsuarioResponse(usuarioNovo.get({ plain: true }) as IUser))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar o usuário.')
  }
}

export async function loginUsuario(req: Request, res: Response): Promise<void> {
  const validacao = usuarioLoginSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error.flatten())
    return
  }

  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    console.error('A variável JWT_SECRET não está configurada.')
    res.status(500).json({ erro: 'A autenticação não está configurada no servidor.' })
    return
  }

  try {
    const { email, senha_hash } = validacao.data
    const usuario = await UserModel.findOne({ where: { email } })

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
    responderErro(res, error, 'Não foi possível realizar o login.')
  }
}

export async function listarUsuarios(_req: Request, res: Response): Promise<void> {
  try {
    const usuarios = await UserModel.findAll({
      attributes: ['nome', 'email', 'perfil', 'ativo'],
      order: [['id', 'ASC']],
    })
    res.status(200).json(usuarios)
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar os usuários.')
  }
}

export async function buscarUsuario(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id)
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

    res.status(200).json(toUsuarioResponse(usuario.get({ plain: true }) as IUser))
  } catch (error) {
    responderErro(res, error, 'Não foi possível buscar o usuário.')
  }
}

export async function atualizarUsuario(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  const validacao = usuarioUpdateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error.flatten())
    return
  }

  try {
    if (validacao.data.email && await UserClass.isExistEmail(validacao.data.email, id)) {
      res.status(400).json({ erro: 'Email já existente.' })
      return
    }

    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({ erro: 'Usuário não encontrado.' })
      return
    }

    await usuario.update(validacao.data)
    res.status(200).json({ mensagem: 'Usuário atualizado com sucesso.' })
  } catch (error) {
    responderErro(res, error, 'Não foi possível atualizar o usuário.')
  }
}

export async function excluirUsuario(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id)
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

    await usuario.destroy()
    res.status(204).send()
  } catch (error) {
    responderErro(res, error, 'Não foi possível excluir o usuário.')
  }
}

export async function atualizarSenha(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  const validacao = usuarioPasswordUpdateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error.flatten())
    return
  }

  try {
    const usuario = await UserModel.findByPk(id)
    if (!usuario) {
      res.status(404).json({ erro: 'Usuário não encontrado.' })
      return
    }

    const senhaHash = await hash(validacao.data.senha_hash, obterHashRounds())
    await usuario.update({ senha_hash: senhaHash })
    res.status(200).json({ mensagem: 'Senha atualizada com sucesso.' })
  } catch (error) {
    responderErro(res, error, 'Não foi possível atualizar a senha.')
  }
}
