import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import {
  atualizarAluno,
  buscarAlunoMe,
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
  buscarPorUsuarioId: vi.fn(),
}))

vi.mock('../src/services/cadastro.service.js', () => ({
  alunoService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    buscarPorUsuarioId: mocks.buscarPorUsuarioId,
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
  it('busca o aluno vinculado ao usuário autenticado', async () => {
    const aluno = { id: 21, usuario_id: 7 }
    mocks.buscarPorUsuarioId.mockResolvedValue(aluno)
    const res = responseMock()

    await buscarAlunoMe({} as Request, {
      ...res,
      locals: { usuarioAutenticado: { id: 7 } },
    } as Response)

    expect(mocks.buscarPorUsuarioId).toHaveBeenCalledWith(7)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith(aluno)
  })

  it('retorna 404 quando o usuário autenticado não tem cadastro de aluno', async () => {
    mocks.buscarPorUsuarioId.mockResolvedValue(null)
    const res = responseMock()

    await buscarAlunoMe({} as Request, {
      ...res,
      locals: { usuarioAutenticado: { id: 7 } },
    } as Response)

    expect(res.status).toHaveBeenCalledWith(404)
  })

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

  it.each([
    ['omitido', { usuario_id: 7, matricula: '20260002', situacao_matricula: 'Regular' }],
    ['nulo', { usuario_id: 7, matricula: '20260002', curso_id: null, situacao_matricula: 'Regular' }],
    ['vazio', { usuario_id: 7, matricula: '20260002', curso_id: '', situacao_matricula: 'Regular' }],
  ])('aceita curso %s e define matrícula irregular', (_caso, body) => {
    const { req, next } = executarMiddleware(validarCriacaoAluno, body)

    expect(req.body).toEqual({
      usuario_id: 7,
      matricula: '20260002',
      curso_id: null,
      situacao_matricula: 'Irregular',
    })
    expect(next).toHaveBeenCalledOnce()
  })

  it('aceita criação sem matrícula e situação', () => {
    const { req, next } = executarMiddleware(validarCriacaoAluno, {
      usuario_id: 7,
    })

    expect(req.body).toMatchObject({
      usuario_id: 7,
      curso_id: null,
      situacao_matricula: 'Irregular',
    })
    expect(req.body.matricula).toBeUndefined()
    expect(next).toHaveBeenCalledOnce()
  })

  it('define situação regular quando o curso existe e a situação foi omitida', () => {
    const { req, next } = executarMiddleware(validarCriacaoAluno, {
      usuario_id: 7,
      curso_id: 2,
    })

    expect(req.body).toMatchObject({
      usuario_id: 7,
      curso_id: 2,
      situacao_matricula: 'Regular',
    })
    expect(req.body.matricula).toBeUndefined()
    expect(next).toHaveBeenCalledOnce()
  })

  it('aceita remover o curso na atualização e marca matrícula irregular', () => {
    const { req, next } = executarMiddleware(validarAtualizacaoAluno, {
      curso_id: null,
      situacao_matricula: 'Regular',
    })

    expect(req.body).toEqual({
      curso_id: null,
      situacao_matricula: 'Irregular',
    })
    expect(next).toHaveBeenCalledOnce()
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

  it('ignora filtro de curso vazio', () => {
    const { res, next } = executarMiddleware(validarFiltrosAluno, undefined, {
      curso_id: '',
    })

    expect(res.locals.dadosValidados).toEqual({})
    expect(next).toHaveBeenCalledOnce()
  })
})
