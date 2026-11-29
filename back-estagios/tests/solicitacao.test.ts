import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Server } from 'node:http'
import type { Express } from 'express'
import jwt from 'jsonwebtoken'
import { AlunoModel } from '../src/models/Aluno.js'
import { ConcedenteModel } from '../src/models/Concedente.js'
import { CursoModel } from '../src/models/Curso.js'
import { DocumentoModel } from '../src/models/Documento.js'
import { HistoricoStatusModel } from '../src/models/HistoricoStatus.js'
import { SolicitacaoModel } from '../src/models/Solicitacao.js'
import { UserModel } from '../src/models/User.js'

const segredo = 'segredo-de-teste'
const diretorioTemporario = mkdtempSync(join(tmpdir(), 'solicitacoes-'))
const variaveisOriginais = {
  db: process.env.DB_STORAGE,
  uploads: process.env.UPLOAD_DIR,
  jwt: process.env.JWT_SECRET,
}

let app: Express
let server: Server
let baseUrl: string
let sequelize: (typeof import('../src/database.js'))['sequelize']
let usuarioRegularId: number
let usuarioOutroId: number
let alunoRegularId: number
let cursoId: number
let concedenteId: number

function token(usuarioId: number): string {
  return jwt.sign({ perfil: 'ALU' }, segredo, {
    algorithm: 'HS256',
    subject: String(usuarioId),
  })
}

function headers(usuarioId: number): HeadersInit {
  return {
    authorization: `Bearer ${token(usuarioId)}`,
    'content-type': 'application/json',
  }
}

async function criarSolicitacao(usuarioId = usuarioRegularId): Promise<number> {
  const response = await fetch(`${baseUrl}/api/solicitacoes`, {
    method: 'POST',
    headers: headers(usuarioId),
    body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Concedente' }),
  })
  expect(response.status).toBe(201)
  const body = await response.json() as { id: number }
  return body.id
}

async function anexarDocumento(solicitacaoId: number, tipo: 'TCE' | 'PAE'): Promise<Response> {
  const form = new FormData()
  form.append('tipo', tipo)
  form.append('arquivo', new Blob([`%PDF-1.7 ${tipo}`], { type: 'application/pdf' }), `${tipo}.pdf`)
  return fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    body: form,
  })
}

beforeAll(async () => {
  process.env.DB_STORAGE = ':memory:'
  process.env.UPLOAD_DIR = join(diretorioTemporario, 'uploads')
  process.env.JWT_SECRET = segredo

  const [appModule, databaseModule] = await Promise.all([
    import('../src/app.js'),
    import('../src/database.js'),
  ])
  app = appModule.app
  sequelize = databaseModule.sequelize
  await sequelize.sync({ force: true })

  server = app.listen(0)
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Servidor de teste sem porta TCP.')
  baseUrl = `http://127.0.0.1:${address.port}`
})

beforeEach(async () => {
  const diretorioUploads = join(diretorioTemporario, 'uploads')
  rmSync(diretorioUploads, { recursive: true, force: true })
  mkdirSync(diretorioUploads, { recursive: true })

  await HistoricoStatusModel.destroy({ where: {} })
  await DocumentoModel.destroy({ where: {} })
  await SolicitacaoModel.destroy({ where: {} })
  await AlunoModel.destroy({ where: {} })
  await ConcedenteModel.destroy({ where: {} })
  await CursoModel.destroy({ where: {} })
  await UserModel.destroy({ where: {} })

  const curso = await CursoModel.create({
    nome: 'Engenharia de Software',
    carga_horaria_estagio: 240,
    permite_equiparacao: false,
  })
  const concedente = await ConcedenteModel.create({
    razao_social: 'Empresa Exemplo Ltda.',
    identificador: '00.000.000/0001-00',
    contato: 'contato@example.test',
    situacao_convenio_declarada: 'Ativo',
  })
  const regular = await UserModel.create({
    nome: 'Aluno Regular',
    email: 'regular@example.test',
    senha_hash: 'hash',
    perfil: 'ALU',
    ativo: true,
  })
  const outro = await UserModel.create({
    nome: 'Outro Aluno',
    email: 'outro@example.test',
    senha_hash: 'hash',
    perfil: 'ALU',
    ativo: true,
  })
  const aluno = await AlunoModel.create({
    usuario_id: regular.id,
    matricula: '20260001',
    curso_id: curso.id,
    situacao_matricula: 'Regular',
  })
  await AlunoModel.create({
    usuario_id: outro.id,
    matricula: '20260002',
    curso_id: curso.id,
    situacao_matricula: 'Regular',
  })

  usuarioRegularId = regular.id
  usuarioOutroId = outro.id
  alunoRegularId = aluno.id
  cursoId = curso.id
  concedenteId = concedente.id
})

afterAll(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
  }
  if (sequelize) await sequelize.close()
  rmSync(diretorioTemporario, { recursive: true, force: true })

  if (variaveisOriginais.db === undefined) delete process.env.DB_STORAGE
  else process.env.DB_STORAGE = variaveisOriginais.db
  if (variaveisOriginais.uploads === undefined) delete process.env.UPLOAD_DIR
  else process.env.UPLOAD_DIR = variaveisOriginais.uploads
  if (variaveisOriginais.jwt === undefined) delete process.env.JWT_SECRET
  else process.env.JWT_SECRET = variaveisOriginais.jwt
})

describe('solicitações de estágio regular', () => {
  it('bloqueia a criação se a matrícula do aluno estiver irregular', async () => {
    const aluno = await AlunoModel.findOne({ where: { usuario_id: usuarioRegularId } })
    await aluno?.update({ situacao_matricula: 'Irregular' })

    const response = await fetch(`${baseUrl}/api/solicitacoes`, {
      method: 'POST',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Concedente' }),
    })

    expect(response.status).toBe(422)
    expect((await response.json()).erro).toMatch(/matrícula.*regular/i)
  })

  it('bloqueia a criação se o aluno não tiver curso vinculado', async () => {
    const aluno = await AlunoModel.findOne({ where: { usuario_id: usuarioRegularId } })
    await aluno?.update({ curso_id: null, situacao_matricula: 'Regular' })

    const response = await fetch(`${baseUrl}/api/solicitacoes`, {
      method: 'POST',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Concedente' }),
    })

    expect(response.status).toBe(422)
    expect((await response.json()).erro).toMatch(/sem curso.*irregular/i)
    expect(await SolicitacaoModel.count()).toBe(0)
  })

  it('cria solicitação sem documentos no estado Rascunho', async () => {
    const response = await fetch(`${baseUrl}/api/solicitacoes`, {
      method: 'POST',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Instituição' }),
    })
    const body = await response.json() as {
      aluno_id: number
      curso_id: number
      modalidade: string
      status: string
      enviada_em: string | null
    }

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      aluno_id: alunoRegularId,
      curso_id: cursoId,
      modalidade: 'Estágio Regular',
      status: 'Rascunho',
      enviada_em: null,
    })
    expect(await DocumentoModel.count()).toBe(0)
  })

  it('rejeita contratação própria de seguro pelo aluno', async () => {
    const response = await fetch(`${baseUrl}/api/solicitacoes`, {
      method: 'POST',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Aluno' }),
    })

    expect(response.status).toBe(400)
    expect(await SolicitacaoModel.count()).toBe(0)
  })

  it('rejeita upload que não seja PDF', async () => {
    const solicitacaoId = await criarSolicitacao()
    const form = new FormData()
    form.append('tipo', 'TCE')
    form.append('arquivo', new Blob(['texto que não é um PDF'], { type: 'application/pdf' }), 'arquivo.pdf')
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
      body: form,
    })

    expect(response.status).toBe(400)
    expect((await response.json()).erro).toMatch(/PDF/)
    expect(await DocumentoModel.count()).toBe(0)
    expect(readdirSync(join(diretorioTemporario, 'uploads'))).toHaveLength(0)
  })

  it('bloqueia o envio quando falta TCE ou PAE', async () => {
    const solicitacaoId = await criarSolicitacao()
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/enviar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })

    expect(response.status).toBe(422)
    expect((await response.json()).erro).toMatch(/TCE.*PAE/)
    expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Rascunho')
  })

  it('anexa TCE e PAE e registra as transições de envio na auditoria', async () => {
    const solicitacaoId = await criarSolicitacao()
    expect((await anexarDocumento(solicitacaoId, 'TCE')).status).toBe(201)
    expect((await anexarDocumento(solicitacaoId, 'PAE')).status).toBe(201)

    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/enviar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })
    const body = await response.json() as { status: string; enviada_em: string }
    const detalheResponse = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}`, {
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })
    const detalhe = await detalheResponse.json() as {
      documentos: Array<Record<string, unknown>>
      historico_status: Array<{ status_anterior: string | null; status_novo: string }>
    }

    expect(response.status).toBe(200)
    expect(body.status).toBe('Em conferência')
    expect(body.enviada_em).toBeTruthy()
    expect(detalhe.documentos.map((documento) => documento.tipo).sort()).toEqual(['PAE', 'TCE'])
    expect(detalhe.documentos.every((documento) => !('caminho_seguro' in documento))).toBe(true)
    expect(detalhe.historico_status.map(({ status_anterior, status_novo }) => [status_anterior, status_novo]))
      .toEqual([[null, 'Rascunho'], ['Rascunho', 'Enviado'], ['Enviado', 'Em conferência']])
    expect(readdirSync(join(diretorioTemporario, 'uploads')).every((name) =>
      /^[0-9a-f-]{36}\.pdf$/i.test(name))).toBe(true)
  })

  it('nega consulta da solicitação de outro aluno', async () => {
    const solicitacaoId = await criarSolicitacao(usuarioOutroId)
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}`, {
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })

    expect(response.status).toBe(403)
  })
})
