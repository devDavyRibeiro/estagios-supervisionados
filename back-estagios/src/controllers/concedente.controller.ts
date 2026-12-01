import type { Request, Response } from 'express'
import type { ConcedenteCreate } from '../schemas/concedente.schema.js'
import { concedenteService } from '../services/cadastro.service.js'
import { responderErro } from '../utils/http-error.js'
import {
  atualizarRegistro,
  buscarPorId,
  excluirRegistro,
} from './cadastro.helpers.js'

export async function listarConcedentes(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await concedenteService.listar())
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar concedentes.')
  }
}

export async function listarMinhasConcedentes(_req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await concedenteService.listarMinhas(usuario.id))
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar suas concedentes.')
  }
}

export async function buscarConcedente(req: Request, res: Response): Promise<void> {
  await buscarPorId(req, res, 'Concedente', concedenteService.buscar)
}

export async function criarConcedente(req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(201).json(await concedenteService.criar(req.body as ConcedenteCreate, usuario.id))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar concedente.')
  }
}

export async function atualizarConcedente(req: Request, res: Response): Promise<void> {
  await atualizarRegistro(req, res, 'Concedente', concedenteService.atualizar)
}

export async function excluirConcedente(req: Request, res: Response): Promise<void> {
  await excluirRegistro(req, res, 'Concedente', concedenteService.excluir)
}
