import { describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import {
  validarAtualizacaoAluno,
  validarCriacaoAluno,
  validarFiltrosAluno,
} from '../src/middlewares/aluno.middleware.js'
import {
  validarAtualizacaoConcedente,
  validarCriacaoConcedente,
} from '../src/middlewares/concedente.middleware.js'
import {
  validarAtualizacaoCurso,
  validarCriacaoCurso,
} from '../src/middlewares/curso.middleware.js'
import {
  validarAtualizacaoSenhaUsuario,
  validarAtualizacaoUsuario,
  validarCriacaoUsuario,
  validarLoginUsuario,
} from '../src/middlewares/usuario.middleware.js'

function executarMiddleware(middleware: RequestHandler, body: unknown, query: unknown = {}) {
  const req = { body, query } as Request
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    locals: {},
  } as unknown as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
    locals: Record<string, unknown>
  }
  const next = vi.fn() as unknown as NextFunction & ReturnType<typeof vi.fn>

  middleware(req, res, next)
  return { req, res, next }
}

describe('middlewares de validação de payload', () => {
  it.each([
    ['criação de usuário', validarCriacaoUsuario],
    ['login de usuário', validarLoginUsuario],
    ['atualização de usuário', validarAtualizacaoUsuario],
    ['atualização de senha', validarAtualizacaoSenhaUsuario],
    ['criação de aluno', validarCriacaoAluno],
    ['atualização de aluno', validarAtualizacaoAluno],
    ['criação de curso', validarCriacaoCurso],
    ['atualização de curso', validarAtualizacaoCurso],
    ['criação de concedente', validarCriacaoConcedente],
    ['atualização de concedente', validarAtualizacaoConcedente],
  ])('rejeita payload inválido para %s com status 400', (_operacao, middleware) => {
    const { res, next } = executarMiddleware(middleware, {})

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      erro: 'Dados inválidos.',
    }))
    expect(next).not.toHaveBeenCalled()
  })

  it('encaminha os dados já transformados pelo schema', () => {
    const { req, res, next } = executarMiddleware(validarCriacaoCurso, {
      nome: '  Sistemas  ',
      carga_horaria_estagio: 200,
    })

    expect(req.body).toEqual({
      nome: 'Sistemas',
      carga_horaria_estagio: 200,
      permite_equiparacao: false,
    })
    expect(next).toHaveBeenCalledOnce()
    expect(res.status).not.toHaveBeenCalled()
  })

  it('valida e normaliza os filtros de listagem de alunos no middleware', () => {
    const { res, next } = executarMiddleware(validarFiltrosAluno, undefined, {
      curso_id: '2',
      situacao_matricula: 'Regular',
    })

    expect(res.locals.dadosValidados).toEqual({
      curso_id: 2,
      situacao_matricula: 'Regular',
    })
    expect(next).toHaveBeenCalledOnce()
  })

  it('rejeita filtros de listagem inválidos sem continuar a requisição', () => {
    const { res, next } = executarMiddleware(validarFiltrosAluno, undefined, {
      situacao_matricula: 'Pendente',
    })

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })
})
