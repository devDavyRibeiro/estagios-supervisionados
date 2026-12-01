import { describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import {
  validarAtualizacaoConcedente,
  validarCriacaoConcedente,
} from '../src/middlewares/concedente.middleware.js'

function executarMiddleware(middleware: RequestHandler, body: unknown) {
  const req = { body } as Request
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
  }
  const next = vi.fn() as unknown as NextFunction & ReturnType<typeof vi.fn>

  middleware(req, res, next)
  return { req, res, next }
}

describe('concedentes', () => {
  it.each([
    ['criação', validarCriacaoConcedente],
    ['atualização', validarAtualizacaoConcedente],
  ])('rejeita dados inválidos na %s', (_operacao, middleware) => {
    const { res, next } = executarMiddleware(middleware, {})

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })

  it('normaliza os dados antes de chamar next', () => {
    const { req, res, next } = executarMiddleware(validarCriacaoConcedente, {
      razao_social: ' Universidade ',
      identificador: ' 123 ',
      contato: ' contato@example.test ',
      situacao_convenio_declarada: ' Ativo ',
    })

    expect(req.body).toEqual({
      razao_social: 'Universidade',
      identificador: '123',
      contato: 'contato@example.test',
      situacao_convenio_declarada: 'Ativo',
    })
    expect(next).toHaveBeenCalledOnce()
    expect(res.status).not.toHaveBeenCalled()
  })
})
