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
import { ParecerModel } from '../src/models/Parecer.js'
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
let usuarioSecretariaId: number
let usuarioProfessorId: number
let usuarioCoordenacaoId: number
let usuarioDirecaoId: number
let alunoRegularId: number
let cursoId: number
let concedenteId: number

function token(usuarioId: number, perfil = 'ALU'): string {
  return jwt.sign({ perfil }, segredo, {
    algorithm: 'HS256',
    subject: String(usuarioId),
  })
}

function headers(usuarioId: number, perfil = 'ALU'): HeadersInit {
  return {
    authorization: `Bearer ${token(usuarioId, perfil)}`,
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

async function criarSolicitacaoEmConferencia(): Promise<number> {
  const solicitacaoId = await criarSolicitacao()
  await SolicitacaoModel.update(
    { status: 'Em conferência' },
    { where: { id: solicitacaoId } },
  )
  return solicitacaoId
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

async function criarEquivalenciaEmAnalise(
  modalidade: 'Equivalência Profissional' | 'Equiparação Acadêmica' = 'Equivalência Profissional',
): Promise<number> {
  if (modalidade === 'Equiparação Acadêmica') {
    await CursoModel.update({ permite_equiparacao: true }, { where: { id: cursoId } })
  }
  const response = await criarSolicitacaoEquivalenciaEquiparacao(usuarioRegularId, modalidade)
  expect(response.status).toBe(201)
  const { id } = await response.json() as { id: number }
  const upload = await anexarDocumento(id, 'COMPROVANTE_VINCULO')
  expect(upload.status).toBe(201)
  await SolicitacaoModel.update({
    status: 'Em análise acadêmica',
    enviada_em: new Date('2026-11-28T12:00:00.000Z'),
  }, { where: { id } })
  await HistoricoStatusModel.create({
    solicitacao_id: id,
    status_anterior: 'Em conferência',
    status_novo: 'Em análise acadêmica',
    autor_id: usuarioSecretariaId,
    motivo: 'Documentação conferida e encaminhada para análise acadêmica.',
    data_hora: new Date('2026-11-29T12:00:00.000Z'),
  })
  return id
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

async function anexarRelatorioFinal(solicitacaoId: number, usuarioId = usuarioRegularId): Promise<Response> {
  const form = new FormData()
  form.append('tipo', 'RELATORIO_FINAL')
  form.append('arquivo', new Blob(['%PDF-1.7 relatório final'], { type: 'application/pdf' }), 'relatorio-final.pdf')
  return fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/relatorios`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token(usuarioId)}` },
    body: form,
  })
}

async function anexarDocumentoCorrecao(
  solicitacaoId: number,
  tipo: 'TCE' | 'PAE' | 'COMPROVANTE_VINCULO' | 'DESCRICAO_TECNICA' | 'RELATORIO_ORIENTADOR' | 'OUTRO',
  usuarioId = usuarioRegularId,
): Promise<Response> {
  const form = new FormData()
  form.append('tipo', tipo)
  form.append('arquivo', new Blob([`%PDF-1.7 corrigido ${tipo}`], { type: 'application/pdf' }), `corrigido-${tipo}.pdf`)
  return fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos-correcao`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token(usuarioId)}` },
    body: form,
  })
}

async function criarSolicitacaoAguardandoCorrecao(): Promise<number> {
  const solicitacaoId = await criarSolicitacao()
  await anexarDocumento(solicitacaoId, 'TCE')
  await anexarDocumento(solicitacaoId, 'PAE')
  await SolicitacaoModel.update({
    status: 'Aguardando correção',
    enviada_em: new Date('2026-11-28T12:00:00.000Z'),
  }, { where: { id: solicitacaoId } })
  await HistoricoStatusModel.create({
    solicitacao_id: solicitacaoId,
    status_anterior: 'Em conferência',
    status_novo: 'Aguardando correção',
    autor_id: usuarioSecretariaId,
    motivo: 'Falta assinatura na página 3 do TCE.',
    data_hora: new Date('2026-11-29T12:00:00.000Z'),
  })
  return solicitacaoId
}

async function criarSolicitacaoEmAnaliseAcademica(): Promise<number> {
  const solicitacaoId = await criarSolicitacao()
  await anexarDocumento(solicitacaoId, 'TCE')
  await anexarDocumento(solicitacaoId, 'PAE')
  await SolicitacaoModel.update({
    status: 'Em análise acadêmica',
    enviada_em: new Date('2026-11-28T12:00:00.000Z'),
  }, { where: { id: solicitacaoId } })
  await HistoricoStatusModel.create({
    solicitacao_id: solicitacaoId,
    status_anterior: 'Em conferência',
    status_novo: 'Em análise acadêmica',
    autor_id: usuarioSecretariaId,
    motivo: 'Documentação conferida e aprovada pela Secretaria.',
    data_hora: new Date('2026-11-29T12:00:00.000Z'),
  })
  return solicitacaoId
}

async function criarSolicitacaoAguardandoAssinatura(aprovadaPreviamente = true): Promise<number> {
  const solicitacaoId = await criarSolicitacao()
  expect((await anexarDocumento(solicitacaoId, 'TCE')).status).toBe(201)
  expect((await anexarDocumento(solicitacaoId, 'PAE')).status).toBe(201)

  if (aprovadaPreviamente) {
    await HistoricoStatusModel.create({
      solicitacao_id: solicitacaoId,
      status_anterior: 'Em conferência',
      status_novo: 'Em análise acadêmica',
      autor_id: usuarioSecretariaId,
      motivo: 'Documentação conferida e aprovada pela Secretaria',
      data_hora: new Date('2026-11-29T12:00:00.000Z'),
    })
    await ParecerModel.create({
      solicitacao_id: solicitacaoId,
      avaliador_id: usuarioProfessorId,
      resultado: 'Deferido',
      justificativa: 'PAE aprovado para formalização.',
      checklist: checklistPae(),
      data: new Date('2026-11-29T13:00:00.000Z'),
    })
    await HistoricoStatusModel.create({
      solicitacao_id: solicitacaoId,
      status_anterior: 'Em análise acadêmica',
      status_novo: 'Aguardando assinatura',
      autor_id: usuarioProfessorId,
      motivo: 'PAE aprovado para assinatura.',
      data_hora: new Date('2026-11-29T13:00:00.000Z'),
    })
  }

  await SolicitacaoModel.update(
    { status: 'Aguardando assinatura' },
    { where: { id: solicitacaoId } },
  )
  return solicitacaoId
}

function checklistPae(conforme = true, justificarPendencias = true): Array<{
  item: string
  conforme: boolean
  observacao?: string
}> {
  return [
    'descricao_atividades',
    'tecnicas_ferramentas',
    'carga_horaria_vigencia',
    'compatibilidade_ppc',
    'alinhamento_datas_tce_pae',
    'perfil_concedente',
    'responsabilidade_seguro',
  ].map((item) => ({
    item,
    conforme,
    ...(!conforme && justificarPendencias
      ? { observacao: 'Este critério precisa de adequação.' }
      : {}),
  }))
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
  await ParecerModel.destroy({ where: {} })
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
  const secretaria = await UserModel.create({
    nome: 'Secretaria',
    email: 'secretaria@example.test',
    senha_hash: 'hash',
    perfil: 'SEC',
    ativo: true,
  })
  const professor = await UserModel.create({
    nome: 'Professor',
    email: 'professor@example.test',
    senha_hash: 'hash',
    perfil: 'PROF',
    ativo: true,
  })
  const coordenacao = await UserModel.create({
    nome: 'Coordenação',
    email: 'coordenacao@example.test',
    senha_hash: 'hash',
    perfil: 'COORD',
    ativo: true,
  })
  const direcao = await UserModel.create({
    nome: 'Direção',
    email: 'direcao@example.test',
    senha_hash: 'hash',
    perfil: 'DIR',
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
  usuarioSecretariaId = secretaria.id
  usuarioProfessorId = professor.id
  usuarioCoordenacaoId = coordenacao.id
  usuarioDirecaoId = direcao.id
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

  it('permite estágio regular e equivalência profissional quando o curso não permite equiparação', async () => {
    expect((await CursoModel.findByPk(cursoId))?.permite_equiparacao).toBe(false)

    const estagioRegular = await criarSolicitacao()
    const equivalenciaProfissional = await criarSolicitacaoEquivalenciaEquiparacao()

    expect(estagioRegular).toBeGreaterThan(0)
    expect(equivalenciaProfissional.status).toBe(201)
    expect((await equivalenciaProfissional.json()).modalidade).toBe('Equivalência Profissional')
  })

  describe('triagem documental da Secretaria', () => {
    it('rejeita ações de triagem para alunos e professores', async () => {
      const solicitacaoId = await criarSolicitacaoEmConferencia()

      for (const [usuarioId, perfil] of [
        [usuarioRegularId, 'ALU'],
        [usuarioProfessorId, 'PROF'],
      ] as const) {
        const encaminhar = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/encaminhar-analise`, {
          method: 'POST',
          headers: headers(usuarioId, perfil),
        })
        const devolver = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/devolver`, {
          method: 'POST',
          headers: headers(usuarioId, perfil),
          body: JSON.stringify({ motivo: 'Falta assinatura do responsável.' }),
        })

        expect(encaminhar.status).toBe(403)
        expect(devolver.status).toBe(403)
      }

      const filaAluno = await fetch(`${baseUrl}/api/solicitacoes/fila-conferencia`, {
        headers: headers(usuarioRegularId),
      })
      expect(filaAluno.status).toBe(403)
    })

    it('lista somente solicitações em conferência com dados resumidos do aluno', async () => {
      const emConferencia = await criarSolicitacaoEmConferencia()
      await criarSolicitacao(usuarioOutroId)
      const response = await fetch(`${baseUrl}/api/solicitacoes/fila-conferencia`, {
        headers: headers(usuarioSecretariaId, 'SEC'),
      })
      const fila = await response.json() as Array<{
        id: number
        status: string
        aluno: { matricula: string; usuario: { nome: string }; curso: { nome: string } }
      }>

      expect(response.status).toBe(200)
      expect(fila).toHaveLength(1)
      expect(fila[0]).toMatchObject({
        id: emConferencia,
        status: 'Em conferência',
        aluno: {
          matricula: '20260001',
          usuario: { nome: 'Aluno Regular' },
          curso: { nome: 'Engenharia de Software' },
        },
      })
    })

    it('disponibiliza documentos por link autenticado sem expor o caminho privado', async () => {
      const solicitacaoId = await criarSolicitacao()
      expect((await anexarDocumento(solicitacaoId, 'TCE')).status).toBe(201)
      await SolicitacaoModel.update({ status: 'Em conferência' }, { where: { id: solicitacaoId } })

      const documentosResponse = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos-conferencia`,
        { headers: headers(usuarioSecretariaId, 'SEC') },
      )
      const documentos = await documentosResponse.json() as Array<{
        id: number
        nome_arquivo: string
        url_acesso: string
        caminho_seguro?: string
      }>
      expect(documentosResponse.status).toBe(200)
      expect(documentos[0]).toMatchObject({
        nome_arquivo: 'TCE.pdf',
      })
      expect(documentos[0].url_acesso)
        .toBe(`/api/solicitacoes/${solicitacaoId}/documentos/${documentos[0].id}/arquivo`)
      expect(documentos[0].caminho_seguro).toBeUndefined()

      const arquivoResponse = await fetch(`${baseUrl}${documentos[0].url_acesso}`, {
        headers: headers(usuarioSecretariaId, 'SEC'),
      })
      expect(arquivoResponse.status).toBe(200)
      expect(arquivoResponse.headers.get('content-type')).toContain('application/pdf')
      expect(Buffer.from(await arquivoResponse.arrayBuffer()).toString('ascii')).toContain('%PDF-1.7')

      const arquivoAluno = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos/${documentos[0].id}/arquivo`,
        { headers: headers(usuarioRegularId) },
      )
      expect(arquivoAluno.status).toBe(403)
    })

    it.each([
      ['omitido', undefined],
      ['em branco', { motivo: '   ' }],
    ])('rejeita devolução com o motivo %s', async (_caso, body) => {
      const solicitacaoId = await criarSolicitacaoEmConferencia()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/devolver`, {
        method: 'POST',
        headers: headers(usuarioSecretariaId, 'SEC'),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })

      expect(response.status).toBe(400)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em conferência')
    })

    it('encaminha à análise acadêmica e registra a auditoria em uma transação', async () => {
      const solicitacaoId = await criarSolicitacaoEmConferencia()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/encaminhar-analise`, {
        method: 'POST',
        headers: headers(usuarioSecretariaId, 'SEC'),
      })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em análise acadêmica' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em análise acadêmica')
      expect(historico).toMatchObject({
        status_anterior: 'Em conferência',
        status_novo: 'Em análise acadêmica',
        autor_id: usuarioSecretariaId,
        motivo: 'Documentação conferida e aprovada pela Secretaria',
      })
    })

    it('devolve para correção com justificativa e audita o motivo', async () => {
      const solicitacaoId = await criarSolicitacaoEmConferencia()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/devolver`, {
        method: 'POST',
        headers: headers(usuarioSecretariaId, 'SEC'),
        body: JSON.stringify({ motivo: '  Falta assinatura na página 3 do TCE.  ' }),
      })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Aguardando correção' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando correção')
      expect(historico).toMatchObject({
        status_anterior: 'Em conferência',
        status_novo: 'Aguardando correção',
        autor_id: usuarioSecretariaId,
        motivo: 'Falta assinatura na página 3 do TCE.',
      })
    })

    it('indefer administrativo grava o motivo na auditoria', async () => {
      const solicitacaoId = await criarSolicitacaoEmConferencia()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/indeferir-administrativo`, {
        method: 'POST',
        headers: headers(usuarioSecretariaId, 'SEC'),
        body: JSON.stringify({ motivo: 'Documentação incompatível.' }),
      })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Indeferido' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Indeferido')
      expect(historico).toMatchObject({
        status_anterior: 'Em conferência',
        status_novo: 'Indeferido',
        autor_id: usuarioSecretariaId,
        motivo: 'Documentação incompatível.',
      })
    })

    it('rejeita encaminhamento quando a solicitação não está em conferência', async () => {
      const solicitacaoId = await criarSolicitacao()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/encaminhar-analise`, {
        method: 'POST',
        headers: headers(usuarioSecretariaId, 'SEC'),
      })

      expect(response.status).toBe(409)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Rascunho')
      expect(await HistoricoStatusModel.count({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em análise acadêmica' },
      })).toBe(0)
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

  describe('correção e reenvio de pendências', () => {
    it('rejeita reenvio quando o status não é Aguardando correção', async () => {
      const solicitacaoId = await criarSolicitacao()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/reenviar`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
      })

      expect(response.status).toBe(422)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Rascunho')
      expect(await HistoricoStatusModel.count({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em conferência' },
      })).toBe(0)
    })

    it('rejeita upload de correção quando o status não é Aguardando correção', async () => {
      const solicitacaoId = await criarSolicitacao()
      const response = await anexarDocumentoCorrecao(solicitacaoId, 'TCE')

      expect(response.status).toBe(422)
      expect(await DocumentoModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
      expect(readdirSync(join(diretorioTemporario, 'uploads'))).toHaveLength(0)
    })

    it('bloqueia reenvio se faltar documento obrigatório', async () => {
      const solicitacaoId = await criarSolicitacao()
      await SolicitacaoModel.update(
        { status: 'Aguardando correção' },
        { where: { id: solicitacaoId } },
      )
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/reenviar`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
      })

      expect(response.status).toBe(422)
      expect((await response.json()).erro).toMatch(/TCE.*PAE/)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando correção')
      expect(await HistoricoStatusModel.count({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em conferência' },
      })).toBe(0)
    })

    it('adiciona a versão corrigida sem remover o documento anterior', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoCorrecao()
      const documentoOriginal = await DocumentoModel.findOne({
        where: { solicitacao_id: solicitacaoId, tipo: 'TCE' },
      })
      const response = await anexarDocumentoCorrecao(solicitacaoId, 'TCE')
      const documentos = await DocumentoModel.findAll({
        where: { solicitacao_id: solicitacaoId, tipo: 'TCE' },
        order: [['id', 'ASC']],
      })

      expect(response.status).toBe(201)
      expect(documentos).toHaveLength(2)
      expect(documentos[0]?.id).toBe(documentoOriginal?.id)
      expect(documentos[0]?.caminho_seguro).toBe(documentoOriginal?.caminho_seguro)
      expect(readdirSync(join(diretorioTemporario, 'uploads'))).toHaveLength(3)
    })

    it('retorna justificativa e documentos somente ao aluno proprietário', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoCorrecao()
      const propria = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/pendencias`, {
        headers: headers(usuarioRegularId),
      })
      const listaResponse = await fetch(`${baseUrl}/api/solicitacoes/minhas`, {
        headers: headers(usuarioRegularId),
      })
      const body = await propria.json() as {
        status: string
        motivo_pendencia: string
        origem_pendencia: string
        destino_apos_correcao: string
        documentos: Array<{ tipo: string; caminho_seguro?: string }>
      }
      const lista = await listaResponse.json() as Array<{ id: number; motivo_pendencia: string | null }>
      const deOutroAluno = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/pendencias`, {
        headers: headers(usuarioOutroId),
      })

      expect(propria.status).toBe(200)
      expect(body.status).toBe('Aguardando correção')
      expect(body.motivo_pendencia).toBe('Falta assinatura na página 3 do TCE.')
      expect(body.origem_pendencia).toBe('Secretaria')
      expect(body.destino_apos_correcao).toBe('Em conferência')
      expect(body.documentos.map(({ tipo }) => tipo)).toEqual(['TCE', 'PAE'])
      expect(body.documentos.every((documento) => !('caminho_seguro' in documento))).toBe(true)
      expect(lista.find(({ id }) => id === solicitacaoId)?.motivo_pendencia)
        .toBe('Falta assinatura na página 3 do TCE.')
      expect(deOutroAluno.status).toBe(403)
    })

    it('reenvia com auditoria e atualiza o status e a data de envio', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoCorrecao()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/reenviar`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
      })
      const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em conferência' },
      })

      expect(response.status).toBe(200)
      expect(solicitacao?.status).toBe('Em conferência')
      expect(solicitacao?.enviada_em).toBeInstanceOf(Date)
      expect(historico).toMatchObject({
        status_anterior: 'Aguardando correção',
        status_novo: 'Em conferência',
        autor_id: usuarioRegularId,
        motivo: 'Solicitação reenviada pelo aluno após correção de pendências',
      })
    })

    it('devolve correção do professor diretamente para avaliação acadêmica', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const parecerResponse = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          decisao: 'DEVOLVER',
          checklist: checklistPae(false),
        }),
      })
      expect(parecerResponse.status).toBe(200)

      await anexarDocumentoCorrecao(solicitacaoId, 'TCE')
      await anexarDocumentoCorrecao(solicitacaoId, 'PAE')
      const pendenciasResponse = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/pendencias`, {
        headers: headers(usuarioRegularId),
      })
      const pendencias = await pendenciasResponse.json() as {
        origem_pendencia: string
        destino_apos_correcao: string
      }
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/reenviar`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
      })
      const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em análise acadêmica' },
        order: [['data_hora', 'DESC'], ['id', 'DESC']],
      })

      expect(pendenciasResponse.status).toBe(200)
      expect(pendencias).toMatchObject({
        origem_pendencia: 'Professor responsável',
        destino_apos_correcao: 'Em análise acadêmica',
      })
      expect(response.status).toBe(200)
      expect(solicitacao?.status).toBe('Em análise acadêmica')
      expect(historico).toMatchObject({
        status_anterior: 'Aguardando correção',
        status_novo: 'Em análise acadêmica',
        autor_id: usuarioRegularId,
        motivo: 'Solicitação reenviada pelo aluno após correção de pendências',
      })
      expect(await HistoricoStatusModel.count({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Em conferência' },
      })).toBe(0)
    })

    it('rejeita upload de correção para solicitação de outro aluno', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoCorrecao()
      const response = await anexarDocumentoCorrecao(solicitacaoId, 'TCE', usuarioOutroId)

      expect(response.status).toBe(403)
      expect(await DocumentoModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(2)
      expect(readdirSync(join(diretorioTemporario, 'uploads'))).toHaveLength(2)
    })
  })

  describe('avaliação técnico-pedagógica do PAE', () => {
    it('restringe a fila e as deliberações a PROF e COORD', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()

      for (const [usuarioId, perfil] of [
        [usuarioRegularId, 'ALU'],
        [usuarioSecretariaId, 'SEC'],
      ] as const) {
        const fila = await fetch(`${baseUrl}/api/solicitacoes/fila-analise-academica`, {
          headers: headers(usuarioId, perfil),
        })
        const deliberacao = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
          method: 'POST',
          headers: headers(usuarioId, perfil),
          body: JSON.stringify({ decisao: 'APROVAR', checklist: checklistPae() }),
        })
        expect(fila.status).toBe(403)
        expect(deliberacao.status).toBe(403)
      }

      const filaProfessor = await fetch(`${baseUrl}/api/solicitacoes/fila-analise-academica`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const filaCoordenacao = await fetch(`${baseUrl}/api/solicitacoes/fila-analise-academica`, {
        headers: headers(usuarioCoordenacaoId, 'COORD'),
      })
      expect(filaProfessor.status).toBe(200)
      expect(filaCoordenacao.status).toBe(200)
      expect(await filaProfessor.json()).toMatchObject([{
        id: solicitacaoId,
        status: 'Em análise acadêmica',
        aluno: { usuario: { nome: 'Aluno Regular' } },
      }])
    })

    it('mantém equivalência/equiparação fora da fila e das rotas de avaliação do PAE', async () => {
      const paeId = await criarSolicitacaoEmAnaliseAcademica()
      const equivalenciaId = await criarEquivalenciaEmAnalise('Equiparação Acadêmica')
      const filaResponse = await fetch(`${baseUrl}/api/solicitacoes/fila-analise-academica`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const fila = await filaResponse.json() as Array<{ id: number; modalidade: string }>
      const dossie = await fetch(`${baseUrl}/api/solicitacoes/${equivalenciaId}/dossie-pae`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const parecer = await fetch(`${baseUrl}/api/solicitacoes/${equivalenciaId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'APROVAR', checklist: checklistPae() }),
      })

      expect(filaResponse.status).toBe(200)
      expect(fila.map(({ id }) => id)).toEqual([paeId])
      expect(fila.every(({ modalidade }) => modalidade === 'Estágio Regular')).toBe(true)
      expect(dossie.status).toBe(404)
      expect(parecer.status).toBe(404)
      expect((await SolicitacaoModel.findByPk(equivalenciaId))?.status).toBe('Em análise acadêmica')
    })

    it('rejeita devolução se um critério pendente não tiver justificativa textual', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const semObservacao = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'DEVOLVER', checklist: checklistPae(false, false) }),
      })
      const observacaoEmBranco = checklistPae()
      observacaoEmBranco[0] = {
        item: 'descricao_atividades',
        conforme: false,
        observacao: '   ',
      }
      const respostaEmBranco = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'DEVOLVER', checklist: observacaoEmBranco }),
      })

      expect(semObservacao.status).toBe(400)
      expect(respostaEmBranco.status).toBe(400)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em análise acadêmica')
      expect(await ParecerModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
    })

    it('rejeita deliberação fora do status Em análise acadêmica', async () => {
      const solicitacaoId = await criarSolicitacao()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'APROVAR', checklist: checklistPae() }),
      })

      expect(response.status).toBe(409)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Rascunho')
      expect(await ParecerModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
    })

    it('aprova todos os critérios e grava parecer e auditoria atomicamente', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'APROVAR', checklist: checklistPae() }),
      })
      const parecer = await ParecerModel.findOne({ where: { solicitacao_id: solicitacaoId } })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Aguardando assinatura' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando assinatura')
      expect(parecer).toMatchObject({
        avaliador_id: usuarioProfessorId,
        resultado: 'Deferido',
        checklist: checklistPae(),
      })
      expect(historico).toMatchObject({
        status_anterior: 'Em análise acadêmica',
        status_novo: 'Aguardando assinatura',
        autor_id: usuarioProfessorId,
      })
    })

    it('devolve por incompatibilidade com justificativa em parecer e histórico', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const checklist = checklistPae()
      checklist[3] = {
        item: 'compatibilidade_ppc',
        conforme: false,
        observacao: 'Atividades sem relação com a área do curso.',
      }
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          decisao: 'DEVOLVER',
          checklist,
        }),
      })
      const parecer = await ParecerModel.findOne({ where: { solicitacao_id: solicitacaoId } })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Aguardando correção' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando correção')
      expect(parecer).toMatchObject({
        avaliador_id: usuarioProfessorId,
        resultado: 'Aguardando correção',
        justificativa: 'compatibilidade_ppc: Atividades sem relação com a área do curso.',
        checklist,
      })
      expect(historico).toMatchObject({
        status_anterior: 'Em análise acadêmica',
        status_novo: 'Aguardando correção',
        autor_id: usuarioProfessorId,
        motivo: 'compatibilidade_ppc: Atividades sem relação com a área do curso.',
      })
    })

    it('rejeita aprovação se um critério estiver marcado como incorreto', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const checklist = checklistPae()
      checklist[0] = {
        item: 'descricao_atividades',
        conforme: false,
        observacao: 'Atividades sem detalhamento suficiente.',
      }
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-pae`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'APROVAR', checklist }),
      })

      expect(response.status).toBe(400)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em análise acadêmica')
    })

    it('entrega dossiê e acesso autenticado somente a PDFs TCE/PAE', async () => {
      const solicitacaoId = await criarSolicitacaoEmAnaliseAcademica()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/dossie-pae`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const dossie = await response.json() as {
        curso: { nome: string }
        documentos: Array<{ id: number; tipo: string; url_acesso: string; caminho_seguro?: string }>
        pareceres: unknown[]
      }

      expect(response.status).toBe(200)
      expect(dossie.curso.nome).toBe('Engenharia de Software')
      expect(dossie.documentos.map(({ tipo }) => tipo)).toEqual(['TCE', 'PAE'])
      expect(dossie.documentos.every((documento) => !('caminho_seguro' in documento))).toBe(true)
      expect(dossie.pareceres).toHaveLength(0)

      const documento = dossie.documentos[0]
      const arquivo = await fetch(`${baseUrl}${documento.url_acesso}`, {
        headers: { authorization: `Bearer ${token(usuarioProfessorId, 'PROF')}` },
      })
      expect(arquivo.status).toBe(200)
      expect(arquivo.headers.get('content-type')).toContain('application/pdf')
    })
  })

  describe('avaliação acadêmica de equivalência e equiparação', () => {
    it('restringe a fila e os pareceres a PROF e COORD', async () => {
      const solicitacaoId = await criarEquivalenciaEmAnalise()

      for (const [usuarioId, perfil] of [
        [usuarioRegularId, 'ALU'],
        [usuarioSecretariaId, 'SEC'],
      ] as const) {
        const fila = await fetch(`${baseUrl}/api/solicitacoes/fila-equivalencia-equiparacao`, {
          headers: headers(usuarioId, perfil),
        })
        const parecer = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-equivalencia`, {
          method: 'POST',
          headers: headers(usuarioId, perfil),
          body: JSON.stringify({
            resultado: 'Indeferido',
            justificativa: 'Atividade sem correspondência com a matriz curricular.',
          }),
        })
        expect(fila.status).toBe(403)
        expect(parecer.status).toBe(403)
      }

      const filaProfessor = await fetch(`${baseUrl}/api/solicitacoes/fila-equivalencia-equiparacao`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const filaCoordenacao = await fetch(`${baseUrl}/api/solicitacoes/fila-equivalencia-equiparacao`, {
        headers: headers(usuarioCoordenacaoId, 'COORD'),
      })
      expect(filaProfessor.status).toBe(200)
      expect(filaCoordenacao.status).toBe(200)
      expect(await filaProfessor.json()).toMatchObject([{
        id: solicitacaoId,
        modalidade: 'Equivalência Profissional',
        status: 'Em análise acadêmica',
        carga_horaria_solicitada: 120,
      }])
    })

    it('lista ambas modalidades e exclui solicitações de outros tipos', async () => {
      const equivalenciaId = await criarEquivalenciaEmAnalise('Equivalência Profissional')
      const equiparacaoId = await criarEquivalenciaEmAnalise('Equiparação Acadêmica')
      const paeId = await criarSolicitacaoEmAnaliseAcademica()
      const response = await fetch(`${baseUrl}/api/solicitacoes/fila-equivalencia-equiparacao`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const fila = await response.json() as Array<{ id: number; modalidade: string }>

      expect(response.status).toBe(200)
      expect(fila.map(({ id }) => id)).toEqual(expect.arrayContaining([equivalenciaId, equiparacaoId]))
      expect(fila.some(({ id }) => id === paeId)).toBe(false)
    })

    it('entrega dossiê, histórico e comprovantes sem expor caminhos privados', async () => {
      const solicitacaoId = await criarEquivalenciaEmAnalise()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/dossie-equivalencia`, {
        headers: headers(usuarioProfessorId, 'PROF'),
      })
      const dossie = await response.json() as {
        modalidade: string
        descricao_atividade: string
        carga_horaria_solicitada: number
        aluno: { usuario: { nome: string } }
        documentos: Array<{ id: number; tipo: string; url_acesso: string; caminho_seguro?: string }>
        historico_status: Array<{ status_novo: string }>
      }

      expect(response.status).toBe(200)
      expect(dossie).toMatchObject({
        modalidade: 'Equivalência Profissional',
        descricao_atividade: 'Atividade profissional de desenvolvimento de sistemas.',
        carga_horaria_solicitada: 120,
        aluno: { usuario: { nome: 'Aluno Regular' } },
      })
      expect(dossie.documentos).toHaveLength(1)
      expect(dossie.documentos[0]?.tipo).toBe('COMPROVANTE_VINCULO')
      expect(dossie.documentos[0]).not.toHaveProperty('caminho_seguro')
      expect(dossie.historico_status.map(({ status_novo }) => status_novo)).toContain('Em análise acadêmica')

      const arquivo = await fetch(`${baseUrl}${dossie.documentos[0]?.url_acesso}`, {
        headers: { authorization: `Bearer ${token(usuarioProfessorId, 'PROF')}` },
      })
      expect(arquivo.status).toBe(200)
      expect(arquivo.headers.get('content-type')).toContain('application/pdf')
    })

    it('exige justificativa e horas no deferimento parcial', async () => {
      const solicitacaoId = await criarEquivalenciaEmAnalise()
      const semJustificativa = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ resultado: 'Indeferido', justificativa: '    ' }),
      })
      const semHoras = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          resultado: 'Deferido Parcialmente',
          justificativa: 'Reconhecer somente as atividades correlatas ao curso.',
        }),
      })

      expect(semJustificativa.status).toBe(400)
      expect(semHoras.status).toBe(400)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em análise acadêmica')
      expect(await ParecerModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
    })

    it('só aceita deliberação para solicitação de equivalência em análise acadêmica', async () => {
      const responseCriacao = await criarSolicitacaoEquivalenciaEquiparacao()
      const { id } = await responseCriacao.json() as { id: number }
      const response = await fetch(`${baseUrl}/api/solicitacoes/${id}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          resultado: 'Indeferido',
          justificativa: 'A documentação não comprova experiência compatível com o curso.',
        }),
      })

      expect(response.status).toBe(409)
      expect((await SolicitacaoModel.findByPk(id))?.status).toBe('Rascunho')
      expect(await ParecerModel.count({ where: { solicitacao_id: id } })).toBe(0)
    })

    it('grava deferimentos integral e parcial com transição e auditoria atômicas', async () => {
      const integralId = await criarEquivalenciaEmAnalise()
      const integralResponse = await fetch(`${baseUrl}/api/solicitacoes/${integralId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          resultado: 'Deferido Integralmente',
          justificativa: 'A experiência apresentada corresponde à carga horária e aos objetivos curriculares.',
        }),
      })
      const integralParecer = await ParecerModel.findOne({ where: { solicitacao_id: integralId } })
      const integralHistorico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: integralId, status_novo: 'Deferido' },
      })

      const parcialId = await criarEquivalenciaEmAnalise()
      const parcialResponse = await fetch(`${baseUrl}/api/solicitacoes/${parcialId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioCoordenacaoId, 'COORD'),
        body: JSON.stringify({
          resultado: 'Deferido Parcialmente',
          horas_reconhecidas: 80,
          justificativa: 'Reconhecer as atividades de suporte técnico correlatas ao curso.',
        }),
      })
      const parcialParecer = await ParecerModel.findOne({ where: { solicitacao_id: parcialId } })
      const parcialHistorico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: parcialId, status_novo: 'Parcial' },
      })

      expect(integralResponse.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(integralId))?.status).toBe('Deferido')
      expect(integralParecer).toMatchObject({
        avaliador_id: usuarioProfessorId,
        resultado: 'Deferido Integralmente',
        horas_reconhecidas: null,
      })
      expect(integralHistorico).toMatchObject({
        status_anterior: 'Em análise acadêmica',
        status_novo: 'Deferido',
        autor_id: usuarioProfessorId,
      })

      expect(parcialResponse.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(parcialId))?.status).toBe('Parcial')
      expect(parcialParecer).toMatchObject({
        avaliador_id: usuarioCoordenacaoId,
        resultado: 'Deferido Parcialmente',
        justificativa: 'Reconhecer as atividades de suporte técnico correlatas ao curso.',
        horas_reconhecidas: 80,
        checklist: { justificativa: 'Reconhecer as atividades de suporte técnico correlatas ao curso.' },
      })
      expect(parcialHistorico).toMatchObject({
        status_anterior: 'Em análise acadêmica',
        status_novo: 'Parcial',
        autor_id: usuarioCoordenacaoId,
      })
    })

    it('rejeita horas reconhecidas acima da carga solicitada', async () => {
      const solicitacaoId = await criarEquivalenciaEmAnalise()
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          resultado: 'Deferido Parcialmente',
          horas_reconhecidas: 121,
          justificativa: 'Reconhecer as atividades demonstradas no comprovante.',
        }),
      })

      expect(response.status).toBe(422)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em análise acadêmica')
      expect(await ParecerModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
    })

    it('registra indeferimento com justificativa e histórico', async () => {
      const solicitacaoId = await criarEquivalenciaEmAnalise()
      const justificativa = 'A documentação não comprova experiência compatível com o curso.'
      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/parecer-equivalencia`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ resultado: 'Indeferido', justificativa }),
      })
      const parecer = await ParecerModel.findOne({ where: { solicitacao_id: solicitacaoId } })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Indeferido' },
      })

      expect(response.status).toBe(200)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Indeferido')
      expect(parecer).toMatchObject({
        resultado: 'Indeferido',
        justificativa,
        horas_reconhecidas: null,
      })
      expect(historico).toMatchObject({
        status_anterior: 'Em análise acadêmica',
        status_novo: 'Indeferido',
        motivo: justificativa,
      })
    })
  })

  describe('formalização pela Direção', () => {
    it('nega a fila e a formalização para aluno, Secretaria e professor', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoAssinatura()

      for (const [usuarioId, perfil] of [
        [usuarioRegularId, 'ALU'],
        [usuarioSecretariaId, 'SEC'],
        [usuarioProfessorId, 'PROF'],
      ] as const) {
        const fila = await fetch(`${baseUrl}/api/solicitacoes/fila-assinatura`, {
          headers: headers(usuarioId, perfil),
        })
        const formalizar = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/formalizar`, {
          method: 'POST',
          headers: headers(usuarioId, perfil),
          body: JSON.stringify({ observacoes: 'Ciência e assinatura simulada registradas pela Direção.' }),
        })

        expect(fila.status).toBe(403)
        expect(formalizar.status).toBe(403)
      }

      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando assinatura')
    })

    it('recusa status incorreto ou ausência de aprovação anterior sem registrar formalização', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoAssinatura(false)
      await SolicitacaoModel.update({ status: 'Em análise acadêmica' }, { where: { id: solicitacaoId } })
      const statusIncorreto = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/formalizar`, {
        method: 'POST',
        headers: headers(usuarioDirecaoId, 'DIR'),
        body: JSON.stringify({ observacoes: 'Ciência e assinatura simulada registradas pela Direção.' }),
      })

      await SolicitacaoModel.update({ status: 'Aguardando assinatura' }, { where: { id: solicitacaoId } })
      const semAprovacao = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/formalizar`, {
        method: 'POST',
        headers: headers(usuarioDirecaoId, 'DIR'),
        body: JSON.stringify({ observacoes: 'Ciência e assinatura simulada registradas pela Direção.' }),
      })
      await HistoricoStatusModel.create({
        solicitacao_id: solicitacaoId,
        status_anterior: 'Em conferência',
        status_novo: 'Em análise acadêmica',
        autor_id: usuarioSecretariaId,
        motivo: 'Documentação conferida e aprovada pela Secretaria',
        data_hora: new Date('2026-11-29T12:00:00.000Z'),
      })
      const semParecerProfessor = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/formalizar`,
        {
          method: 'POST',
          headers: headers(usuarioDirecaoId, 'DIR'),
          body: JSON.stringify({ observacoes: 'Ciência e assinatura simulada registradas pela Direção.' }),
        },
      )

      expect(statusIncorreto.status).toBe(422)
      expect(semAprovacao.status).toBe(422)
      expect(semParecerProfessor.status).toBe(422)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Aguardando assinatura')
      expect(await HistoricoStatusModel.count({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Formalizado' },
      })).toBe(0)
    })

    it('exibe o dossiê consolidado e formaliza com transição e trilha de auditoria', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoAssinatura()
      const filaResponse = await fetch(`${baseUrl}/api/solicitacoes/fila-assinatura`, {
        headers: headers(usuarioDirecaoId, 'DIR'),
      })
      const fila = await filaResponse.json() as Array<{ id: number; status: string }>
      const dossieResponse = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/dossie-consolidado`,
        { headers: headers(usuarioDirecaoId, 'DIR') },
      )
      const dossie = await dossieResponse.json() as {
        aluno: { usuario: { nome: string } }
        documentos: Array<{ tipo: string; url_acesso: string | null }>
        historico_status: Array<{ status_novo: string; autor: { perfil: string } }>
        pareceres: Array<{ resultado: string; avaliador: { perfil: string } }>
      }

      expect(filaResponse.status).toBe(200)
      expect(fila).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: solicitacaoId, status: 'Aguardando assinatura' }),
      ]))
      expect(dossieResponse.status).toBe(200)
      expect(dossie.aluno.usuario.nome).toBe('Aluno Regular')
      expect(dossie.documentos.map(({ tipo }) => tipo)).toEqual(['TCE', 'PAE'])
      expect(dossie.documentos.every(({ url_acesso }) => url_acesso?.includes('arquivo-formalizacao')))
        .toBe(true)
      expect(dossie.historico_status).toEqual(expect.arrayContaining([
        expect.objectContaining({
          status_novo: 'Em análise acadêmica',
          autor: expect.objectContaining({ perfil: 'SEC' }),
        }),
      ]))
      expect(dossie.pareceres).toEqual(expect.arrayContaining([
        expect.objectContaining({
          resultado: 'Deferido',
          avaliador: expect.objectContaining({ perfil: 'PROF' }),
        }),
      ]))

      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/formalizar`, {
        method: 'POST',
        headers: headers(usuarioDirecaoId, 'DIR'),
        body: JSON.stringify({ observacoes: 'Ciência e assinatura simulada registradas pela Direção.' }),
      })
      const payload = await response.json() as {
        status: string
        simulacao: {
          academicaDemonstrativa: boolean
          possuiValorJuridico: boolean
          integraComSei: boolean
          aviso: string
        }
      }
      const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
      const historico = await HistoricoStatusModel.findAll({
        where: { solicitacao_id: solicitacaoId },
        order: [['id', 'ASC']],
      })

      expect(response.status).toBe(200)
      expect(payload.status).toBe('Em execução')
      expect(payload.simulacao).toMatchObject({
        academicaDemonstrativa: true,
        possuiValorJuridico: false,
        integraComSei: false,
      })
      expect(payload.simulacao.aviso).toMatch(/não substitui a assinatura eletrônica oficial.*SEI/)
      expect(solicitacao?.status).toBe('Em execução')
      expect(historico).toEqual(expect.arrayContaining([
        expect.objectContaining({
          status_anterior: 'Aguardando assinatura',
          status_novo: 'Formalizado',
          autor_id: usuarioDirecaoId,
          motivo: 'Formalização e assinatura simulada concluída pela Direção',
        }),
        expect.objectContaining({
          status_anterior: 'Formalizado',
          status_novo: 'Em execução',
          autor_id: usuarioDirecaoId,
        }),
      ]))
    })

    it('disponibiliza os PDFs somente à Direção enquanto aguarda assinatura', async () => {
      const solicitacaoId = await criarSolicitacaoAguardandoAssinatura()
      const documento = await DocumentoModel.findOne({
        where: { solicitacao_id: solicitacaoId, tipo: 'TCE' },
      })
      if (!documento) throw new Error('Documento TCE de teste não foi criado.')

      const autorizado = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos/${documento.id}/arquivo-formalizacao`,
        { headers: headers(usuarioDirecaoId, 'DIR') },
      )
      const naoAutorizado = await fetch(
        `${baseUrl}/api/solicitacoes/${solicitacaoId}/documentos/${documento.id}/arquivo-formalizacao`,
        { headers: headers(usuarioSecretariaId, 'SEC') },
      )

      expect(autorizado.status).toBe(200)
      expect(autorizado.headers.get('content-type')).toContain('application/pdf')
      expect(naoAutorizado.status).toBe(403)
    })
  })

  describe('relatório final de estágio', () => {
    it('rejeita o relatório final fora de Em execução', async () => {
      const solicitacaoId = await criarSolicitacao()
      const response = await anexarRelatorioFinal(solicitacaoId)

      expect(response.status).toBe(409)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Rascunho')
      expect(await DocumentoModel.count({
        where: { solicitacao_id: solicitacaoId, tipo: 'RELATORIO_FINAL' },
      })).toBe(0)
    })

    it('exige justificativa para devolver o relatório final', async () => {
      const solicitacaoId = await criarSolicitacao()
      await SolicitacaoModel.update({ status: 'Em execução' }, { where: { id: solicitacaoId } })
      expect((await anexarRelatorioFinal(solicitacaoId)).status).toBe(201)

      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/avaliar-relatorio`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({ decisao: 'DEVOLVER', justificativa: '   ' }),
      })

      expect(response.status).toBe(400)
      expect((await SolicitacaoModel.findByPk(solicitacaoId))?.status).toBe('Em avaliação final')
      expect(await ParecerModel.count({ where: { solicitacao_id: solicitacaoId } })).toBe(0)
    })

    it('aprova relatório final com transição, parecer e histórico', async () => {
      const solicitacaoId = await criarSolicitacao()
      await SolicitacaoModel.update({ status: 'Em execução' }, { where: { id: solicitacaoId } })
      expect((await anexarRelatorioFinal(solicitacaoId)).status).toBe(201)

      const response = await fetch(`${baseUrl}/api/solicitacoes/${solicitacaoId}/avaliar-relatorio`, {
        method: 'POST',
        headers: headers(usuarioProfessorId, 'PROF'),
        body: JSON.stringify({
          decisao: 'APROVAR',
          justificativa: 'Relatório aprovado com carga horária cumprida.',
        }),
      })
      const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
      const parecer = await ParecerModel.findOne({ where: { solicitacao_id: solicitacaoId } })
      const historico = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacaoId, status_novo: 'Concluído' },
      })

      expect(response.status).toBe(200)
      expect(solicitacao?.status).toBe('Concluído')
      expect(parecer).toMatchObject({
        avaliador_id: usuarioProfessorId,
        resultado: 'Deferido',
        justificativa: 'Relatório aprovado com carga horária cumprida.',
      })
      expect(historico).toMatchObject({
        status_anterior: 'Em avaliação final',
        status_novo: 'Concluído',
        autor_id: usuarioProfessorId,
        motivo: 'Relatório aprovado com carga horária cumprida.',
      })
    })

    it('bloqueia novo estágio enquanto um estágio regular anterior não estiver concluído', async () => {
      const anteriorId = await criarSolicitacao()
      await SolicitacaoModel.update(
        { status: 'Aguardando assinatura' },
        { where: { id: anteriorId } },
      )

      const bloqueada = await fetch(`${baseUrl}/api/solicitacoes`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
        body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Concedente' }),
      })
      expect(bloqueada.status).toBe(409)

      await SolicitacaoModel.update({ status: 'Concluído' }, { where: { id: anteriorId } })
      const permitida = await fetch(`${baseUrl}/api/solicitacoes`, {
        method: 'POST',
        headers: headers(usuarioRegularId),
        body: JSON.stringify({ concedente_id: concedenteId, responsavel_seguro: 'Concedente' }),
      })

      expect(permitida.status).toBe(201)
      expect(await SolicitacaoModel.count({ where: { aluno_id: alunoRegularId } })).toBe(2)
    })
  })
})
