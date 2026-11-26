import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Request, Response } from 'express'
import express from 'express'
import jwt from 'jsonwebtoken'
import { cursoRouter } from '../src/routes/curso.route.js'
import {
  atualizarAluno,
  criarAluno,
} from '../src/controllers/aluno.controller.js'
import { criarCurso } from '../src/controllers/curso.controller.js'

const mocks = vi.hoisted(() => ({
  cursoCriar: vi.fn(),
  alunoCriar: vi.fn(),
  alunoAtualizar: vi.fn(),
}))

vi.mock('../src/services/cadastro.service.js', () => ({
  cursoService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: mocks.cursoCriar,
    atualizar: vi.fn(),
    excluir: vi.fn(),
  },
  alunoService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: mocks.alunoCriar,
    atualizar: mocks.alunoAtualizar,
    excluir: vi.fn(),
  },
  concedenteService: {
    listar: vi.fn(),
    buscar: vi.fn(),
    criar: vi.fn(),
    atualizar: vi.fn(),
    excluir: vi.fn(),
  },
}))

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
  } as unknown as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
    send: ReturnType<typeof vi.fn>
  }
}

function requestMock(body: unknown, params: Record<string, string> = {}) {
  return { body, params } as unknown as Request
}

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

describe('cadastro de cursos', () => {
  it('preserva permite_equiparacao=true no cadastro', async () => {
    const body = {
      nome: 'Engenharia de Software',
      carga_horaria_estagio: 240,
      permite_equiparacao: true,
    }
    mocks.cursoCriar.mockResolvedValue({ id: 2, ...body })
    const res = responseMock()

    await criarCurso(requestMock(body), res)

    expect(mocks.cursoCriar).toHaveBeenCalledWith(body)
    expect(res.status).toHaveBeenCalledWith(201)
    expect(res.json).toHaveBeenCalledWith({ id: 2, ...body })
  })

  it('usa false por padrão sem perder o valor explícito false', async () => {
    const body = { nome: 'Sistemas', carga_horaria_estagio: 200, permite_equiparacao: false }
    mocks.cursoCriar.mockResolvedValue({ id: 3, ...body })
    const res = responseMock()

    await criarCurso(requestMock({ nome: body.nome, carga_horaria_estagio: body.carga_horaria_estagio }), res)

    expect(mocks.cursoCriar).toHaveBeenCalledWith(body)
    expect(res.status).toHaveBeenCalledWith(201)
  })
})

describe('cadastro e atualização de alunos', () => {
  it.each(['Regular', 'Irregular'] as const)(
    'aceita situação de matrícula %s',
    async (situacao_matricula) => {
      const body = { usuario_id: 7, matricula: '20260001', curso_id: 2, situacao_matricula }
      mocks.alunoCriar.mockResolvedValue({ id: 1, ...body })
      const res = responseMock()

      await criarAluno(requestMock(body), res)

      expect(mocks.alunoCriar).toHaveBeenCalledWith(body)
      expect(res.status).toHaveBeenCalledWith(201)
    },
  )

  it('rejeita situação de matrícula fora da lista permitida', async () => {
    const res = responseMock()
    await criarAluno(requestMock({
      usuario_id: 7,
      matricula: '20260001',
      curso_id: 2,
      situacao_matricula: 'Pendente',
    }), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(mocks.alunoCriar).not.toHaveBeenCalled()
  })

  it('permite atualizar somente a situação acadêmica ou o curso', async () => {
    mocks.alunoAtualizar.mockResolvedValue({ id: 4, situacao_matricula: 'Irregular' })
    const res = responseMock()

    await atualizarAluno(requestMock({ situacao_matricula: 'Irregular' }, { id: '4' }), res)

    expect(mocks.alunoAtualizar).toHaveBeenCalledWith(4, { situacao_matricula: 'Irregular' })
    expect(res.status).toHaveBeenCalledWith(200)
  })
})

describe('autorização HTTP de cadastros', () => {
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
