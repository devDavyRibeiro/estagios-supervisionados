import type { Request, Response } from 'express'
import type { AlunoCreate, AlunoFilter } from '../schemas/aluno.schema.js'
import { alunoService } from '../services/cadastro.service.js'
import { responderErro } from '../utils/http-error.js'
import {
  atualizarRegistro,
  buscarPorId,
  excluirRegistro,
} from './cadastro.helpers.js'

export async function listarAlunos(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await alunoService.listar(res.locals.dadosValidados as AlunoFilter))
  } catch (error) {
    responderErro(res, error, 'Não foi possível listar alunos.')
  }
}

export async function buscarAluno(req: Request, res: Response): Promise<void> {
  await buscarPorId(req, res, 'Aluno', alunoService.buscar)
}
export async function buscarAlunoMe(req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    const aluno = await alunoService.buscarPorUsuarioId(usuario.id)
    if (!aluno) {
      res.status(404).json({ erro: 'Registro de aluno não encontrado.' })
      return
    }
    res.status(200).json(aluno)
  } catch (error) {
    responderErro(res, error, 'Não foi possível buscar aluno.')
  }
}

export async function criarAluno(req: Request, res: Response): Promise<void> {
  try {
    res.status(201).json(await alunoService.criar(req.body as AlunoCreate))
  } catch (error) {
    responderErro(res, error, 'Não foi possível criar aluno.')
  }
}

export async function atualizarAluno(req: Request, res: Response): Promise<void> {
  await atualizarRegistro(req, res, 'Aluno', alunoService.atualizar)
}

export async function excluirAluno(req: Request, res: Response): Promise<void> {
  await excluirRegistro(req, res, 'Aluno', alunoService.excluir)
}
