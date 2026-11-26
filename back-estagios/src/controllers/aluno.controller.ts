import type { Request, Response } from 'express'
import {
  alunoCreateSchema,
  alunoFilterSchema,
  alunoUpdateSchema,
} from '../schemas/cadastro.schema.js'
import { alunoService } from '../services/cadastro.service.js'
import { responderErro } from '../utils/http-error.js'
import {
  atualizarRegistro,
  buscarPorId,
  excluirRegistro,
  responderValidacao,
} from './cadastro.helpers.js'

export async function listarAlunos(req: Request, res: Response): Promise<void> {
  const filtros = alunoFilterSchema.safeParse(req.query)
  if (!filtros.success) {
    responderValidacao(res, filtros.error)
    return
  }

  try {
    res.status(200).json(await alunoService.listar(filtros.data))
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar alunos.')
  }
}

export async function buscarAluno(req: Request, res: Response): Promise<void> {
  await buscarPorId(req, res, 'Aluno', alunoService.buscar)
}

export async function criarAluno(req: Request, res: Response): Promise<void> {
  const validacao = alunoCreateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error)
    return
  }

  try {
    res.status(201).json(await alunoService.criar(validacao.data))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar aluno.')
  }
}

export async function atualizarAluno(req: Request, res: Response): Promise<void> {
  await atualizarRegistro(req, res, 'Aluno', alunoUpdateSchema, alunoService.atualizar)
}

export async function excluirAluno(req: Request, res: Response): Promise<void> {
  await excluirRegistro(req, res, 'Aluno', alunoService.excluir)
}
