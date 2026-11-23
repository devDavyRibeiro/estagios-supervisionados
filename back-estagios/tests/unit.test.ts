import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Request, Response, NextFunction } from 'express'
import { Op } from 'sequelize'

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  findAll: vi.fn(),
  findByPk: vi.fn(),
  create: vi.fn(),
  hash: vi.fn(),
  compare: vi.fn(),
  sign: vi.fn(),
  verify: vi.fn(),
}))

vi.mock('../src/models/User.js', () => ({
  UserModel: {
    findOne: mocks.findOne,
    findAll: mocks.findAll,
    findByPk: mocks.findByPk,
    create: mocks.create,
  },
}))

vi.mock('bcryptjs', () => ({ hash: mocks.hash, compare: mocks.compare }))
vi.mock('jsonwebtoken', () => ({ default: { sign: mocks.sign, verify: mocks.verify } }))

import {
  atualizarSenha,
  atualizarUsuario,
  buscarUsuario,
  criarUsuario,
  excluirUsuario,
  listarUsuarios,
  loginUsuario,
} from '../src/controllers/usuario.controller.js'
import { autenticarJWT } from '../src/middlewares/auth.middleware.js'
import { UserClass } from '../src/classes/user.class.js'
import { toUsuarioResponse } from '../src/interfaces/usuario.interface.js'

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
    locals: {} as Record<string, unknown>,
  } as unknown as Response & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
    send: ReturnType<typeof vi.fn>
    locals: Record<string, unknown>
  }
}

type RequestMockOptions = {
  body?: unknown
  id?: string
  authorization?: string
}

type RequestMockWithGet = { get: ReturnType<typeof vi.fn> }

function requestMock(options: RequestMockOptions & { id: string }): Request<{ id: string }> & RequestMockWithGet
function requestMock(options?: RequestMockOptions): Request & RequestMockWithGet
function requestMock(options: RequestMockOptions = {}): Request & RequestMockWithGet {
  return {
    body: options.body,
    params: options.id === undefined ? {} : { id: options.id },
    get: vi.fn((name: string) => name.toLowerCase() === 'authorization' ? options.authorization : undefined),
  } as unknown as Request & { get: ReturnType<typeof vi.fn> }
}

function usuario(overrides: Record<string, unknown> = {}) {
  const dados = {
    id: 7,
    nome: 'Ana Silva',
    email: 'ana@example.test',
    senha_hash: 'hash-stored',
    perfil: 'admin',
    ativo: true,
    ...overrides,
  }
  return {
    ...dados,
    get: vi.fn(() => ({ ...dados })),
    update: vi.fn().mockResolvedValue(undefined),
    destroy: vi.fn().mockResolvedValue(undefined),
  }
}

const entradaCadastro = {
  nome: 'Ana Silva',
  email: 'ana@example.test',
  senha_hash: 'senha-teste',
  perfil: 'admin',
  ativo: true,
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('HASH', '10')
  vi.stubEnv('JWT_SECRET', 'segredo-dummy-de-testes')
  mocks.hash.mockResolvedValue('hash-gerado')
  mocks.compare.mockResolvedValue(true)
  mocks.sign.mockReturnValue('jwt-dummy')
})

describe('UserClass', () => {
  it('considera email ausente inexistente sem consultar o banco', async () => {
    await expect(UserClass.isExistEmail()).resolves.toBe(false)
    await expect(UserClass.isExistEmail('')).resolves.toBe(false)
    expect(mocks.findOne).not.toHaveBeenCalled()
  })

  it('retorna false quando o email não foi encontrado', async () => {
    mocks.findOne.mockResolvedValue(null)
    await expect(UserClass.isExistEmail('ana@example.test')).resolves.toBe(false)
    expect(mocks.findOne).toHaveBeenCalledWith({ where: { email: 'ana@example.test' } })
  })

  it('retorna true quando o email já existe', async () => {
    mocks.findOne.mockResolvedValue({ id: 3 })
    await expect(UserClass.isExistEmail('ana@example.test')).resolves.toBe(true)
  })

  it('exclui o usuário atual da consulta de duplicidade', async () => {
    mocks.findOne.mockResolvedValue(null)
    await UserClass.isExistEmail('ana@example.test', 7)
    expect(mocks.findOne).toHaveBeenCalledWith({
      where: { email: 'ana@example.test', id: { [Op.ne]: 7 } },
    })
  })

  it.each([
    ['1', 1], ['42', 42], ['0', null], ['-1', null], ['1.5', null], ['abc', null], ['', null],
  ])('valida id %s', (entrada, esperado) => {
    expect(UserClass.isValidId(entrada)).toBe(esperado)
  })

  it('rejeita id ausente ou nulo', () => {
    expect(UserClass.isValidId(undefined)).toBeNull()
    expect(UserClass.isValidId(null)).toBeNull()
  })
})

describe('toUsuarioResponse', () => {
  it('remove o hash da senha e preserva os dados públicos', () => {
    expect(toUsuarioResponse({
      id: 7,
      nome: 'Ana Silva',
      email: 'ana@example.test',
      senha_hash: 'segredo',
      perfil: 'admin',
      ativo: true,
    })).toEqual({
      id: 7,
      nome: 'Ana Silva',
      email: 'ana@example.test',
      perfil: 'admin',
      ativo: true,
    })
  })
})

describe('criarUsuario', () => {
  it('cadastra o usuário com senha em hash e não devolve o hash', async () => {
    const novo = usuario()
    mocks.findOne.mockResolvedValue(null)
    mocks.create.mockResolvedValue(novo)
    const res = responseMock()

    await criarUsuario(requestMock({ body: entradaCadastro }), res)

    expect(mocks.hash).toHaveBeenCalledWith('senha-teste', 10)
    expect(mocks.create).toHaveBeenCalledWith({ ...entradaCadastro, senha_hash: 'hash-gerado' })
    expect(res.status).toHaveBeenCalledWith(201)
    expect(res.json).toHaveBeenCalledWith(expect.not.objectContaining({ senha_hash: expect.anything() }))
  })

  it('rejeita email duplicado sem criar usuário', async () => {
    mocks.findOne.mockResolvedValue({ id: 9 })
    const res = responseMock()

    await criarUsuario(requestMock({ body: entradaCadastro }), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({ erro: 'Email já existente' })
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it.each(['consulta de email', 'hash da senha', 'criação no banco'])(
    'responde 500 quando falha %s', async (origem) => {
      const erro = new Error('erro controlado')
      if (origem === 'consulta de email') mocks.findOne.mockRejectedValue(erro)
      if (origem === 'hash da senha') {
        mocks.findOne.mockResolvedValue(null)
        mocks.hash.mockRejectedValue(erro)
      }
      if (origem === 'criação no banco') {
        mocks.findOne.mockResolvedValue(null)
        mocks.create.mockRejectedValue(erro)
      }
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const res = responseMock()

      await criarUsuario(requestMock({ body: entradaCadastro }), res)

      expect(res.status).toHaveBeenCalledWith(500)
      expect(res.json).toHaveBeenCalledWith({ erro: 'Não foi possível criar o usuário.' })
      log.mockRestore()
    },
  )
})

describe('loginUsuario', () => {
  it.each([
    [{ email: '', senha_hash: 'senha' }],
    [{ email: 'ana@example.test', senha_hash: '' }],
    [{ email: 3, senha_hash: 'senha' }],
    [{ email: 'ana@example.test', senha_hash: 9 }],
    [{}],
  ])('valida campos obrigatórios: %j', async (body) => {
    const res = responseMock()
    await loginUsuario(requestMock({ body }), res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(mocks.findOne).not.toHaveBeenCalled()
  })

  it('retorna 500 se JWT_SECRET não estiver configurado', async () => {
    vi.stubEnv('JWT_SECRET', '')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = responseMock()
    await loginUsuario(requestMock({ body: { email: 'ana@example.test', senha_hash: 'senha' } }), res)
    expect(res.status).toHaveBeenCalledWith(500)
    expect(mocks.findOne).not.toHaveBeenCalled()
    log.mockRestore()
  })

  it('retorna 401 quando email não existe', async () => {
    mocks.findOne.mockResolvedValue(null)
    const res = responseMock()
    await loginUsuario(requestMock({ body: { email: 'ana@example.test', senha_hash: 'senha' } }), res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(mocks.compare).not.toHaveBeenCalled()
  })

  it('retorna 401 para usuário inativo', async () => {
    mocks.findOne.mockResolvedValue(usuario({ ativo: false }))
    const res = responseMock()
    await loginUsuario(requestMock({ body: { email: 'ana@example.test', senha_hash: 'senha' } }), res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(mocks.compare).not.toHaveBeenCalled()
  })

  it('retorna 401 para senha incorreta', async () => {
    mocks.findOne.mockResolvedValue(usuario())
    mocks.compare.mockResolvedValue(false)
    const res = responseMock()
    await loginUsuario(requestMock({ body: { email: 'ana@example.test', senha_hash: 'senha' } }), res)
    expect(res.status).toHaveBeenCalledWith(401)
  })

  it('gera JWT e resposta sem hash para credenciais válidas', async () => {
    mocks.findOne.mockResolvedValue(usuario())
    const res = responseMock()
    await loginUsuario(requestMock({ body: { email: ' ana@example.test ', senha_hash: 'senha' } }), res)
    expect(mocks.findOne).toHaveBeenCalledWith({ where: { email: 'ana@example.test' } })
    expect(mocks.sign).toHaveBeenCalledWith({ perfil: 'admin' }, 'segredo-dummy-de-testes', {
      algorithm: 'HS256', subject: '7', expiresIn: '1d',
    })
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({ token: 'jwt-dummy', usuario: expect.not.objectContaining({ senha_hash: expect.anything() }) })
  })

  it.each(['banco de dados', 'comparação de senha', 'assinatura do token'])(
    'responde 500 em erro de %s', async (origem) => {
      const erro = new Error('erro controlado')
      mocks.findOne.mockResolvedValue(usuario())
      if (origem === 'banco de dados') mocks.findOne.mockRejectedValue(erro)
      if (origem === 'comparação de senha') mocks.compare.mockRejectedValue(erro)
      if (origem === 'assinatura do token') mocks.sign.mockImplementation(() => { throw erro })
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const res = responseMock()
      await loginUsuario(requestMock({ body: { email: 'ana@example.test', senha_hash: 'senha' } }), res)
      expect(res.status).toHaveBeenCalledWith(500)
      log.mockRestore()
    },
  )
})

describe('listarUsuarios', () => {
  it('retorna a lista com seleção e ordenação configuradas', async () => {
    const lista = [{ nome: 'Ana Silva', email: 'ana@example.test', perfil: 'admin', ativo: true }]
    mocks.findAll.mockResolvedValue(lista)
    const res = responseMock()
    await listarUsuarios(requestMock(), res)
    expect(mocks.findAll).toHaveBeenCalledWith({
      attributes: ['nome', 'email', 'perfil', 'ativo'],
      order: [['id', 'ASC']],
    })
    expect(res.json).toHaveBeenCalledWith(lista)
  })

  it('retorna 500 se a consulta falhar', async () => {
    mocks.findAll.mockRejectedValue(new Error('db'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = responseMock()
    await listarUsuarios(requestMock(), res)
    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.json).toHaveBeenCalledWith({ erro: 'Não foi possível listar os usuários.' })
    log.mockRestore()
  })
})

describe('buscarUsuario', () => {
  it.each(['abc', '0', '-2', '1.2'])('retorna 400 para id inválido %s', async (id) => {
    const res = responseMock()
    await buscarUsuario(requestMock({ id }), res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(mocks.findByPk).not.toHaveBeenCalled()
  })

  it('retorna 404 se o usuário não existe', async () => {
    mocks.findByPk.mockResolvedValue(null)
    const res = responseMock()
    await buscarUsuario(requestMock({ id: '7' }), res)
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('retorna usuário sem hash quando encontrado', async () => {
    const achado = usuario()
    mocks.findByPk.mockResolvedValue(achado)
    const res = responseMock()
    await buscarUsuario(requestMock({ id: '7' }), res)
    expect(mocks.findByPk).toHaveBeenCalledWith(7)
    expect(res.json).toHaveBeenCalledWith(expect.not.objectContaining({ senha_hash: expect.anything() }))
  })

  it('retorna 500 se a busca falhar', async () => {
    mocks.findByPk.mockRejectedValue(new Error('db'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = responseMock()
    await buscarUsuario(requestMock({ id: '7' }), res)
    expect(res.status).toHaveBeenCalledWith(500)
    log.mockRestore()
  })
})

describe('atualizarUsuario', () => {
  it('retorna 400 para id inválido', async () => {
    const res = responseMock()
    await atualizarUsuario(requestMock({ id: 'x', body: { nome: 'Novo nome' } }), res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(mocks.findByPk).not.toHaveBeenCalled()
  })

  it('retorna 404 se o usuário não existe', async () => {
    mocks.findByPk.mockResolvedValue(null)
    const res = responseMock()
    await atualizarUsuario(requestMock({ id: '7', body: { nome: 'Novo nome' } }), res)
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('retorna 400 para objeto de atualização vazio', async () => {
    mocks.findByPk.mockResolvedValue(usuario())
    const res = responseMock()
    await atualizarUsuario(requestMock({ id: '7', body: {} }), res)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('atualiza os campos permitidos', async () => {
    const existente = usuario()
    mocks.findByPk.mockResolvedValue(existente)
    const res = responseMock()
    const body = { nome: 'Ana Atualizada' }
    await atualizarUsuario(requestMock({ id: '7', body }), res)
    expect(existente.update).toHaveBeenCalledWith(body)
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it.each(['busca do usuário', 'update no banco'])(
    'retorna 500 se falhar na %s', async (origem) => {
      const erro = new Error('db')
      const existente = usuario()
      mocks.findByPk.mockResolvedValue(existente)
      if (origem === 'busca do usuário') mocks.findByPk.mockRejectedValue(erro)
      else existente.update.mockRejectedValue(erro)
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const res = responseMock()
      await atualizarUsuario(requestMock({ id: '7', body: { nome: 'Novo nome' } }), res)
      expect(res.status).toHaveBeenCalledWith(500)
      log.mockRestore()
    },
  )
})

describe('excluirUsuario', () => {
  it('retorna 400 para id inválido', async () => {
    const res = responseMock()
    await excluirUsuario(requestMock({ id: 'x' }), res)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('retorna 404 se usuário não existe', async () => {
    mocks.findByPk.mockResolvedValue(null)
    const res = responseMock()
    await excluirUsuario(requestMock({ id: '7' }), res)
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('exclui usuário e retorna 204 sem corpo', async () => {
    const existente = usuario()
    mocks.findByPk.mockResolvedValue(existente)
    const res = responseMock()
    await excluirUsuario(requestMock({ id: '7' }), res)
    expect(existente.destroy).toHaveBeenCalledOnce()
    expect(res.status).toHaveBeenCalledWith(204)
    expect(res.send).toHaveBeenCalledOnce()
  })

  it.each(['busca do usuário', 'exclusão no banco'])(
    'retorna 500 se falhar na %s', async (origem) => {
      const erro = new Error('db')
      const existente = usuario()
      mocks.findByPk.mockResolvedValue(existente)
      if (origem === 'busca do usuário') mocks.findByPk.mockRejectedValue(erro)
      else existente.destroy.mockRejectedValue(erro)
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const res = responseMock()
      await excluirUsuario(requestMock({ id: '7' }), res)
      expect(res.status).toHaveBeenCalledWith(500)
      log.mockRestore()
    },
  )
})

describe('atualizarSenha', () => {
  it('retorna 400 para id inválido', async () => {
    const res = responseMock()
    await atualizarSenha(requestMock({ id: '0', body: { senha_hash: 'nova' } }), res)
    expect(res.status).toHaveBeenCalledWith(400)
    expect(mocks.hash).not.toHaveBeenCalled()
  })

  it('retorna 404 se usuário não existe', async () => {
    mocks.findByPk.mockResolvedValue(null)
    const res = responseMock()
    await atualizarSenha(requestMock({ id: '7', body: { senha_hash: 'nova' } }), res)
    expect(mocks.hash).toHaveBeenCalledWith('nova', 10)
    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('grava hash da senha e retorna 200', async () => {
    const existente = usuario()
    mocks.findByPk.mockResolvedValue(existente)
    const res = responseMock()
    await atualizarSenha(requestMock({ id: '7', body: { senha_hash: 'nova' } }), res)
    expect(existente.update).toHaveBeenCalledWith({ senha_hash: 'hash-gerado' })
    expect(res.status).toHaveBeenCalledWith(200)
  })

  it('retorna 500 se a busca falhar', async () => {
    mocks.findByPk.mockRejectedValue(new Error('db'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = responseMock()
    await atualizarSenha(requestMock({ id: '7', body: { senha_hash: 'nova' } }), res)
    expect(res.status).toHaveBeenCalledWith(500)
    log.mockRestore()
  })

  it('retorna 500 se a atualização falhar', async () => {
    const existente = usuario()
    mocks.findByPk.mockResolvedValue(existente)
    existente.update.mockRejectedValue(new Error('db'))
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = responseMock()
    await atualizarSenha(requestMock({ id: '7', body: { senha_hash: 'nova' } }), res)
    expect(res.status).toHaveBeenCalledWith(500)
    log.mockRestore()
  })

  it('propaga rejeição do hash, que ocorre antes do try no código atual', async () => {
    mocks.hash.mockRejectedValue(new Error('hash indisponível'))
    await expect(atualizarSenha(
      requestMock({ id: '7', body: { senha_hash: 'nova' } }),
      responseMock(),
    )).rejects.toThrow('hash indisponível')
  })
})

describe('autenticarJWT', () => {
  const next = vi.fn() as unknown as NextFunction & ReturnType<typeof vi.fn>

  beforeEach(() => next.mockClear())

  it('retorna 500 se JWT_SECRET estiver ausente', () => {
    vi.stubEnv('JWT_SECRET', '')
    const res = responseMock()
    autenticarJWT(requestMock({ authorization: 'Bearer token' }), res, next)
    expect(res.status).toHaveBeenCalledWith(500)
    expect(mocks.verify).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  it.each([undefined, '', 'token', 'Basic abc', 'Bearer', 'Bearer a b'])(
    'rejeita cabeçalho Authorization inválido: %s', (authorization) => {
      const res = responseMock()
      autenticarJWT(requestMock({ authorization }), res, next)
      expect(res.status).toHaveBeenCalledWith(401)
      expect(mocks.verify).not.toHaveBeenCalled()
    },
  )

  it('verifica assinatura HS256, preenche locals e chama next', () => {
    mocks.verify.mockReturnValue({ sub: '7', perfil: 'admin' })
    const res = responseMock()
    autenticarJWT(requestMock({ authorization: 'Bearer token-dummy' }), res, next)
    expect(mocks.verify).toHaveBeenCalledWith('token-dummy', 'segredo-dummy-de-testes', { algorithms: ['HS256'] })
    expect(res.locals.usuarioAutenticado).toEqual({ id: 7, perfil: 'admin' })
    expect(next).toHaveBeenCalledOnce()
  })

  it('permite perfil ausente sem inventar valor', () => {
    mocks.verify.mockReturnValue({ sub: '7' })
    const res = responseMock()
    autenticarJWT(requestMock({ authorization: 'Bearer token-dummy' }), res, next)
    expect(res.locals.usuarioAutenticado).toEqual({ id: 7, perfil: undefined })
  })

  it.each([
    'payload-string', null, {}, { sub: '' }, { sub: 'abc' }, { sub: '0' }, { sub: '-1' },
    { sub: '1.5' }, { sub: '9007199254740992' },
  ])('rejeita payload inválido %j', (payload) => {
    mocks.verify.mockReturnValue(payload)
    const res = responseMock()
    autenticarJWT(requestMock({ authorization: 'Bearer token-dummy' }), res, next)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('retorna 401 se a validação do JWT lançar erro', () => {
    mocks.verify.mockImplementation(() => { throw new Error('expirado') })
    const res = responseMock()
    autenticarJWT(requestMock({ authorization: 'Bearer token-dummy' }), res, next)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ erro: 'Token inválido ou expirado.' })
    expect(next).not.toHaveBeenCalled()
  })
})
