import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import {
  atualizarAluno,
  criarAluno,
} from '../src/controllers/aluno.controller.js'
import {
  validarAtualizacaoAluno,
  validarCriacaoAluno,
  validarFiltrosAluno,
} from '../src/middlewares/aluno.middleware.js'

const mocks = vi.hoisted(() => ({
  criar: vi.fn(),
  atualizar: vi.fn(),
}))

vi.mock('../src/services/cadastro.service.js', () => ({
  alunoService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: mocks.criar,
    atualizar: mocks.atualizar,
    excluir: vi.fn(),
  },
}))

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
  }
}

function executarMiddleware(middleware: RequestHandler, body: unknown, query: unknown = {}) {
  const req = { body, query } as Request
  const res = {
    ...responseMock(),
    locals: {},
  } as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
    locals: Record<string, unknown>
  }
  const next = vi.fn() as unknown as NextFunction & ReturnType<typeof vi.fn>

  middleware(req, res, next)
  return { req, res, next }
}

afterEach(() => vi.clearAllMocks())

describe('alunos', () => {
  it.each(['Regular', 'Irregular'] as const)(
    'cria aluno com situação de matrícula %s',
    async (situacao_matricula) => {
      const body = { usuario_id: 7, matricula: '20260001', curso_id: 2, situacao_matricula }
      mocks.criar.mockResolvedValue({ id: 1, ...body })
      const res = responseMock()

      await criarAluno({ body } as Request, res)

      expect(mocks.criar).toHaveBeenCalledWith(body)
      expect(res.status).toHaveBeenCalledWith(201)
    },
  )

  it('atualiza somente a situação acadêmica ou o curso', async () => {
    mocks.atualizar.mockResolvedValue({ id: 4, situacao_matricula: 'Irregular' })
    const res = responseMock()

    await atualizarAluno({
      body: { situacao_matricula: 'Irregular' },
      params: { id: '4' },
    } as unknown as Request, res)

    expect(mocks.atualizar).toHaveBeenCalledWith(4, { situacao_matricula: 'Irregular' })
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it.each([
    ['criação', validarCriacaoAluno],
    ['atualização', validarAtualizacaoAluno],
  ])('rejeita dados inválidos na %s', (_operacao, middleware) => {
    const { res, next } = executarMiddleware(middleware, {})

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })

  it('normaliza os filtros de listagem no middleware', () => {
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

  it('rejeita filtros de listagem inválidos', () => {
    const { res, next } = executarMiddleware(validarFiltrosAluno, undefined, {
      situacao_matricula: 'Pendente',
    })

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })
})
