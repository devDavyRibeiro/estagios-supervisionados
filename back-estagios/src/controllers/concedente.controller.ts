import type { Request, Response } from 'express'
import {
  concedenteCreateSchema,
  concedenteUpdateSchema,
} from '../schemas/cadastro.schema.js'
import { concedenteService } from '../services/cadastro.service.js'
import { responderErro } from '../utils/http-error.js'
import {
  atualizarRegistro,
  buscarPorId,
  excluirRegistro,
  responderValidacao,
} from './cadastro.helpers.js'

export async function listarConcedentes(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await concedenteService.listar())
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar concedentes.')
  }
}

export async function buscarConcedente(req: Request, res: Response): Promise<void> {
  await buscarPorId(req, res, 'Concedente', concedenteService.buscar)
}

export async function criarConcedente(req: Request, res: Response): Promise<void> {
  const validacao = concedenteCreateSchema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error)
    return
  }

  try {
    res.status(201).json(await concedenteService.criar(validacao.data))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar concedente.')
  }
}

export async function atualizarConcedente(req: Request, res: Response): Promise<void> {
  await atualizarRegistro(req, res, 'Concedente', concedenteUpdateSchema, concedenteService.atualizar)
}

export async function excluirConcedente(req: Request, res: Response): Promise<void> {
  await excluirRegistro(req, res, 'Concedente', concedenteService.excluir)
}
