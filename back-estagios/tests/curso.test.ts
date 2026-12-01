import { afterEach, describe, expect, it, vi } from 'vitest'
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import express from 'express'
import jwt from 'jsonwebtoken'
import { criarCurso } from '../src/controllers/curso.controller.js'
import {
  validarAtualizacaoCurso,
  validarCriacaoCurso,
} from '../src/middlewares/curso.middleware.js'
import { cursoRouter } from '../src/routes/curso.route.js'

const mocks = vi.hoisted(() => ({
  criar: vi.fn(),
}))

vi.mock('../src/services/cadastro.service.js', () => ({
  cursoService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: mocks.criar,
    atualizar: vi.fn(),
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

function executarMiddleware(middleware: RequestHandler, body: unknown) {
  const req = { body } as Request
  const res = responseMock()
  const next = vi.fn() as unknown as NextFunction & ReturnType<typeof vi.fn>

  middleware(req, res, next)
  return { req, res, next }
}

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

describe('cursos', () => {
  it('preserva permite_equiparacao=true no cadastro', async () => {
    const body = {
      nome: 'Engenharia de Software',
      carga_horaria_estagio: 240,
      permite_equiparacao: true,
    }
    mocks.criar.mockResolvedValue({ id: 2, ...body })
    const res = responseMock()

    await criarCurso({ body } as Request, res)

    expect(mocks.criar).toHaveBeenCalledWith(body)
    expect(res.status).toHaveBeenCalledWith(201)
    expect(res.json).toHaveBeenCalledWith({ id: 2, ...body })
  })

  it('aplica false por padrão sem perder o false explícito', async () => {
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

    const body = { nome: 'Sistemas', carga_horaria_estagio: 200, permite_equiparacao: false }
    mocks.criar.mockResolvedValue({ id: 3, ...body })
    const controllerRes = responseMock()
    await criarCurso({ body } as Request, controllerRes)
    expect(mocks.criar).toHaveBeenCalledWith(body)
    expect(controllerRes.status).toHaveBeenCalledWith(201)
  })

  it.each([
    ['criação', validarCriacaoCurso],
    ['atualização', validarAtualizacaoCurso],
  ])('rejeita dados inválidos na %s', (_operacao, middleware) => {
    const { res, next } = executarMiddleware(middleware, {})

    expect(res.status).toHaveBeenCalledWith(400)
    expect(next).not.toHaveBeenCalled()
  })

  it('responde 403 a um aluno autenticado que tenta listar cursos', async () => {
    const secret = 'segredo-de-teste'
    vi.stubEnv('JWT_SECRET', secret)
    const token = jwt.sign({ perfil: 'ALU' }, secret, {
      algorithm: 'HS256',
      subject: '7',
    })
    const app = express()
    app.use('/api/cursos', cursoRouter)
    const server = app.listen(0)

    try {
      await new Promise<void>((resolve, reject) => {
        server.once('listening', resolve)
        server.once('error', reject)
      })
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Servidor de teste sem porta TCP.')

      const response = await fetch(`http://127.0.0.1:${address.port}/api/cursos`, {
        headers: { authorization: `Bearer ${token}` },
      })

      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({
        erro: 'Seu perfil não tem permissão para acessar este recurso.',
      })
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve())
      })
    }
  })
})
