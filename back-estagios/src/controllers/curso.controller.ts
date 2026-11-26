import type { Request, Response } from 'express'
import { cursoCreateSchema, cursoUpdateSchema } from '../schemas/cadastro.schema.js'
import { cursoService } from '../services/cadastro.service.js'
import { responderErro } from '../utils/http-error.js'
import {
  atualizarRegistro,
  buscarPorId,
  excluirRegistro,
  responderValidacao,
} from './cadastro.helpers.js'

export async function listarCursos(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await cursoService.listar())
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar cursos.')
  }
}

export async function buscarCurso(req: Request, res: Response): Promise<void> {
  await buscarPorId(req, res, 'Curso', cursoService.buscar)
}

export async function criarCurso(req: Request, res: Response): Promise<void> {
  const validacao = cursoCreateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error)
    return
  }

  try {
    res.status(201).json(await cursoService.criar(validacao.data))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar curso.')
  }
}

export async function atualizarCurso(req: Request, res: Response): Promise<void> {
  await atualizarRegistro(req, res, 'Curso', cursoUpdateSchema, cursoService.atualizar)
}

export async function excluirCurso(req: Request, res: Response): Promise<void> {
  await excluirRegistro(req, res, 'Curso', cursoService.excluir)
}
