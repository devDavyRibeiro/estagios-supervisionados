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

async function criarSolicitacaoEquivalenciaEquiparacao(
  usuarioId = usuarioRegularId,
  modalidade: 'Equivalência Profissional' | 'Equiparação Acadêmica' = 'Equivalência Profissional',
): Promise<Response> {
  return fetch(`${baseUrl}/api/solicitacoes/equivalencia-equiparacao`, {
    method: 'POST',
    headers: headers(usuarioId),
    body: JSON.stringify({
      modalidade,
      descricao_atividade: 'Atividade profissional de desenvolvimento de sistemas.',
      carga_horaria_solicitada: 120,
    }),
  })
}

async function anexarDocumento(
  solicitacaoId: number,
  tipo: 'TCE' | 'PAE' | 'COMPROVANTE_VINCULO' | 'DESCRICAO_TECNICA' | 'RELATORIO_ORIENTADOR' | 'OUTRO',
  usuarioId = usuarioRegularId,
): Promise<Response> {
  const form = new FormData()
  form.append('tipo', tipo)
  form.append('arquivo', new Blob([`%PDF-1.7 ${tipo}`], { type: 'application/pdf' }), `${tipo}.pdf`)
  return fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token(usuarioId)}` },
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

  it('bloqueia equiparação acadêmica quando o PPC não permite', async () => {
    const response = await criarSolicitacaoEquivalenciaEquiparacao(
      usuarioRegularId,
      'Equiparação Acadêmica',
    )

    expect(response.status).toBe(422)
    expect((await response.json()).erro).toMatch(/PPC.*não contempla equiparação acadêmica/i)
    expect(await SolicitacaoModel.count()).toBe(0)
  })

  it('cria rascunho de equivalência profissional com descrição e carga horária', async () => {
    const response = await criarSolicitacaoEquivalenciaEquiparacao()
    const body = await response.json() as {
      modalidade: string
      status: string
      concedente_id: number | null
      responsavel_seguro: string | null
      descricao_atividade: string
      carga_horaria_solicitada: number
    }

    expect(response.status).toBe(201)
    expect(body).toMatchObject({
      modalidade: 'Equivalência Profissional',
      status: 'Rascunho',
      concedente_id: null,
      responsavel_seguro: null,
      descricao_atividade: 'Atividade profissional de desenvolvimento de sistemas.',
      carga_horaria_solicitada: 120,
    })
  })

  it('rejeita upload não PDF para solicitação de equivalência', async () => {
    const solicitacaoResponse = await criarSolicitacaoEquivalenciaEquiparacao()
    const solicitacao = await solicitacaoResponse.json() as { id: number }
    const form = new FormData()
    form.append('tipo', 'COMPROVANTE_VINCULO')
    form.append('arquivo', new Blob(['arquivo de texto'], { type: 'application/pdf' }), 'comprovante.pdf')
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacao.id}/documentos`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
      body: form,
    })

    expect(response.status).toBe(400)
    expect((await response.json()).erro).toMatch(/PDF/)
    expect(await DocumentoModel.count()).toBe(0)
  })

  it('bloqueia o envio de equivalência sem documento comprobatório', async () => {
    const solicitacaoResponse = await criarSolicitacaoEquivalenciaEquiparacao()
    const solicitacao = await solicitacaoResponse.json() as { id: number }
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacao.id}/enviar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })

    expect(response.status).toBe(422)
    expect((await response.json()).erro).toMatch(/documento comprobatório/i)
    expect((await SolicitacaoModel.findByPk(solicitacao.id))?.status).toBe('Rascunho')
  })

  it('envia equivalência com comprovante e registra a auditoria', async () => {
    const solicitacaoResponse = await criarSolicitacaoEquivalenciaEquiparacao()
    const solicitacao = await solicitacaoResponse.json() as { id: number }
    expect((await anexarDocumento(solicitacao.id, 'COMPROVANTE_VINCULO')).status).toBe(201)
    const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacao.id}/enviar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })
    const detalheResponse = await fetch(`${baseUrl}/api/solicitacoes/${solicitacao.id}`, {
      headers: { authorization: `Bearer ${token(usuarioRegularId)}` },
    })
    const detalhe = await detalheResponse.json() as {
      status: string
      documentos: Array<{ tipo: string }>
      historico_status: Array<{ status_anterior: string | null; status_novo: string }>
    }

    expect(response.status).toBe(200)
    expect(detalhe.status).toBe('Em conferência')
    expect(detalhe.documentos.map(({ tipo }) => tipo)).toEqual(['COMPROVANTE_VINCULO'])
    expect(detalhe.historico_status.map(({ status_anterior, status_novo }) => [status_anterior, status_novo]))
      .toEqual([[null, 'Rascunho'], ['Rascunho', 'Enviado'], ['Enviado', 'Em conferência']])
  })

  it('nega upload quando a solicitação pertence a outro aluno', async () => {
    const solicitacaoResponse = await criarSolicitacaoEquivalenciaEquiparacao(usuarioOutroId)
    const solicitacao = await solicitacaoResponse.json() as { id: number }
    const response = await anexarDocumento(solicitacao.id, 'COMPROVANTE_VINCULO', usuarioRegularId)

    expect(response.status).toBe(403)
    expect(await DocumentoModel.count()).toBe(0)
    expect(readdirSync(join(diretorioTemporario, 'uploads'))).toHaveLength(0)
  })

  it('vincula concedentes ao aluno criador e restringe a edição ao proprietário', async () => {
    const criarResponse = await fetch(`${baseUrl}/api/concedentes`, {
      method: 'POST',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({
        razao_social: 'Concedente criada pelo aluno',
        identificador: '00.000.000/0001-77',
        contato: 'empresa@example.test',
        situacao_convenio_declarada: 'Ativo',
      }),
    })
    const criada = await criarResponse.json() as { id: number; criado_por: number }
    const minhasResponse = await fetch(`${baseUrl}/api/concedentes/minhas`, {
      headers: headers(usuarioRegularId),
    })
    const minhas = await minhasResponse.json() as Array<{ id: number }>
    const negada = await fetch(`${baseUrl}/api/concedentes/${criada.id}`, {
      method: 'PUT',
      headers: headers(usuarioOutroId),
      body: JSON.stringify({ contato: 'alteracao@example.test' }),
    })
    const atualizada = await fetch(`${baseUrl}/api/concedentes/${criada.id}`, {
      method: 'PUT',
      headers: headers(usuarioRegularId),
      body: JSON.stringify({ contato: 'novo-contato@example.test' }),
    })

    expect(criarResponse.status).toBe(201)
    expect(criada.criado_por).toBe(usuarioRegularId)
    expect(minhas.map(({ id }) => id)).toEqual([criada.id])
    expect(negada.status).toBe(403)
    expect(atualizada.status).toBe(200)
    expect((await atualizada.json()).contato).toBe('novo-contato@example.test')
  })
})
