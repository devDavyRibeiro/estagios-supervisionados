import { basename } from 'node:path'
import { Op, type Transaction } from 'sequelize'
import { sequelize } from '../database.js'
import { AlunoModel } from '../models/Aluno.js'
import { ConcedenteModel } from '../models/Concedente.js'
import { CursoModel } from '../models/Curso.js'
import { DocumentoModel } from '../models/Documento.js'
import { HistoricoStatusModel } from '../models/HistoricoStatus.js'
import { SolicitacaoModel } from '../models/Solicitacao.js'
import type {
  CriarSolicitacao,
  CriarSolicitacaoEquivalenciaEquiparacao,
  TipoDocumento,
} from '../schemas/solicitacao.schema.js'
import { SolicitacaoError } from '../utils/solicitacao-error.js'

const statusEnvioPermitidos = new Set(['Rascunho', 'Aguardando correção'])
const tiposDocumentoComprobatorio = new Set([
  'COMPROVANTE_VINCULO',
  'DESCRICAO_TECNICA',
  'RELATORIO_ORIENTADOR',
  'OUTRO',
])
const agora = (): Date => new Date()

async function obterAluno(usuarioId: number): Promise<AlunoModel> {
  const aluno = await AlunoModel.findOne({ where: { usuario_id: usuarioId } })
  if (!aluno) throw new SolicitacaoError(403, 'A conta autenticada não está vinculada a um cadastro de aluno.')
  return aluno
}

async function obterAlunoElegivel(usuarioId: number, transaction: Transaction) {
  const aluno = await AlunoModel.findOne({
    where: { usuario_id: usuarioId },
    transaction,
  })
  if (!aluno) {
    throw new SolicitacaoError(403, 'A conta autenticada não está vinculada a um cadastro de aluno.')
  }
  if (aluno.curso_id === null) {
    throw new SolicitacaoError(422, 'A solicitação não pode ser criada: sem curso vinculado, a matrícula é irregular.')
  }
  if (aluno.situacao_matricula !== 'Regular') {
    throw new SolicitacaoError(422, 'A solicitação não pode ser criada: a matrícula do aluno não está regular.')
  }

  return { aluno, cursoId: aluno.curso_id }
}

async function criarRascunho(
  usuarioId: number,
  aluno: AlunoModel,
  cursoId: number,
  dados: {
    modalidade: string
    concedente_id: number | null
    responsavel_seguro: string | null
    descricao_atividade: string | null
    carga_horaria_solicitada: number | null
  },
  transaction: Transaction,
) {
  const dataCriacao = agora()
  const solicitacao = await SolicitacaoModel.create({
    aluno_id: aluno.id,
    curso_id: cursoId,
    status: 'Rascunho',
    criada_em: dataCriacao,
    enviada_em: null,
    ...dados,
  }, { transaction })

  await HistoricoStatusModel.create({
    solicitacao_id: solicitacao.id,
    status_anterior: null,
    status_novo: 'Rascunho',
    autor_id: usuarioId,
    motivo: 'Solicitação criada pelo aluno.',
    data_hora: dataCriacao,
  }, { transaction })

  return serializarRegistro(solicitacao)
}

function serializarRegistro(registro: { get(options: { plain: true }): unknown }): Record<string, unknown> {
  return registro.get({ plain: true }) as Record<string, unknown>
}

export const solicitacaoService = {
  criar: async (usuarioId: number, dados: CriarSolicitacao) => sequelize.transaction(async (transaction) => {
    const { aluno, cursoId } = await obterAlunoElegivel(usuarioId, transaction)

    const concedente = await ConcedenteModel.findByPk(dados.concedente_id, { transaction })
    if (!concedente) throw new SolicitacaoError(400, 'A empresa concedente informada não foi encontrada.')

    return criarRascunho(usuarioId, aluno, cursoId, {
      modalidade: 'Estágio Regular',
      concedente_id: concedente.id,
      responsavel_seguro: dados.responsavel_seguro,
      descricao_atividade: null,
      carga_horaria_solicitada: null,
    }, transaction)
  }),

  criarEquivalenciaEquiparacao: async (
    usuarioId: number,
    dados: CriarSolicitacaoEquivalenciaEquiparacao,
  ) => sequelize.transaction(async (transaction) => {
    const { aluno, cursoId } = await obterAlunoElegivel(usuarioId, transaction)
    if (dados.modalidade === 'Equiparação Acadêmica') {
      const curso = await CursoModel.findByPk(cursoId, { transaction })
      if (!curso) {
        throw new SolicitacaoError(422, 'A solicitação não pode ser criada: o curso do aluno não foi encontrado.')
      }
      if (!curso.permite_equiparacao) {
        throw new SolicitacaoError(
          422,
          'O PPC do curso não contempla equiparação acadêmica.',
        )
      }
    }

    return criarRascunho(usuarioId, aluno, cursoId, {
      modalidade: dados.modalidade,
      concedente_id: null,
      responsavel_seguro: null,
      descricao_atividade: dados.descricao_atividade,
      carga_horaria_solicitada: dados.carga_horaria_solicitada,
    }, transaction)
  }),

  validarUpload: async (solicitacaoId: number, usuarioId: number): Promise<void> => {
    const aluno = await obterAluno(usuarioId)
    const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
    if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    if (solicitacao.aluno_id !== aluno.id) {
      throw new SolicitacaoError(403, 'Você não tem permissão para alterar esta solicitação.')
    }
    if (!statusEnvioPermitidos.has(solicitacao.status)) {
      throw new SolicitacaoError(409, 'Documentos só podem ser anexados em rascunhos ou solicitações aguardando correção.')
    }
  },

  adicionarDocumento: async (
    solicitacaoId: number,
    usuarioId: number,
    tipo: TipoDocumento,
    nomeArquivo: string,
    caminhoSeguro: string,
  ) => sequelize.transaction(async (transaction) => {
    const aluno = await AlunoModel.findOne({
      where: { usuario_id: usuarioId },
      transaction,
    })
    if (!aluno) throw new SolicitacaoError(403, 'A conta autenticada não está vinculada a um cadastro de aluno.')

    const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
    if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    if (solicitacao.aluno_id !== aluno.id) {
      throw new SolicitacaoError(403, 'Você não tem permissão para alterar esta solicitação.')
    }
    if (!statusEnvioPermitidos.has(solicitacao.status)) {
      throw new SolicitacaoError(409, 'Documentos só podem ser anexados em rascunhos ou solicitações aguardando correção.')
    }

    const documento = await DocumentoModel.create({
      solicitacao_id: solicitacao.id,
      tipo,
      nome_arquivo: basename(nomeArquivo).slice(0, 255),
      caminho_seguro: caminhoSeguro,
      enviado_por: usuarioId,
      data_envio: agora(),
    }, { transaction })

    const { caminho_seguro: _caminhoSeguro, ...dadosDocumento } =
      documento.get({ plain: true }) as Record<string, unknown> & { caminho_seguro: string }
    return dadosDocumento
  }),

  enviar: async (solicitacaoId: number, usuarioId: number) => sequelize.transaction(async (transaction) => {
    const aluno = await AlunoModel.findOne({
      where: { usuario_id: usuarioId },
      transaction,
    })
    if (!aluno) throw new SolicitacaoError(403, 'A conta autenticada não está vinculada a um cadastro de aluno.')

    const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
    if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    if (solicitacao.aluno_id !== aluno.id) {
      throw new SolicitacaoError(403, 'Você não tem permissão para enviar esta solicitação.')
    }
    if (!statusEnvioPermitidos.has(solicitacao.status)) {
      throw new SolicitacaoError(409, 'Somente solicitações em rascunho ou aguardando correção podem ser enviadas.')
    }

    const documentos = await DocumentoModel.findAll({
      where: {
        solicitacao_id: solicitacao.id,
        ...(solicitacao.modalidade === 'Estágio Regular'
          ? { tipo: { [Op.in]: ['TCE', 'PAE'] } }
          : { tipo: { [Op.in]: Array.from(tiposDocumentoComprobatorio) } }),
      },
      attributes: ['tipo'],
      transaction,
    })
    const tiposAnexados = new Set(documentos.map(({ tipo }) => tipo))
    if (solicitacao.modalidade === 'Estágio Regular') {
      if (!tiposAnexados.has('TCE') || !tiposAnexados.has('PAE')) {
        throw new SolicitacaoError(422, 'Anexe ao menos um documento TCE e um documento PAE antes de enviar.')
      }
    } else if (documentos.length === 0) {
      throw new SolicitacaoError(422, 'Anexe ao menos um documento comprobatório antes de enviar.')
    }

    const dataEnvio = agora()
    const statusAnterior = solicitacao.status
    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: statusAnterior,
      status_novo: 'Enviado',
      autor_id: usuarioId,
      motivo: 'Documentação obrigatória enviada pelo aluno.',
      data_hora: dataEnvio,
    }, { transaction })
    await solicitacao.update({ status: 'Enviado' }, { transaction })

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Enviado',
      status_novo: 'Em conferência',
      autor_id: usuarioId,
      motivo: 'Solicitação encaminhada para conferência da Secretaria.',
      data_hora: dataEnvio,
    }, { transaction })

    await solicitacao.update({
      status: 'Em conferência',
      enviada_em: dataEnvio,
    }, { transaction })

    return serializarRegistro(solicitacao)
  }),

  listarMinhas: async (usuarioId: number) => {
    const aluno = await obterAluno(usuarioId)
    const solicitacoes = await SolicitacaoModel.findAll({
      where: { aluno_id: aluno.id },
      order: [['criada_em', 'DESC']],
    })
    return solicitacoes.map(serializarRegistro)
  },

  buscarMinha: async (solicitacaoId: number, usuarioId: number) => {
    const aluno = await obterAluno(usuarioId)
    const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId)
    if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    if (solicitacao.aluno_id !== aluno.id) {
      throw new SolicitacaoError(403, 'Você não tem permissão para consultar esta solicitação.')
    }

    const documentos = await DocumentoModel.findAll({
      where: { solicitacao_id: solicitacao.id },
      attributes: ['id', 'solicitacao_id', 'tipo', 'nome_arquivo', 'enviado_por', 'data_envio'],
      order: [['data_envio', 'ASC']],
    })
    const historico = await HistoricoStatusModel.findAll({
      where: { solicitacao_id: solicitacao.id },
      order: [['data_hora', 'ASC'], ['id', 'ASC']],
    })

    return {
      ...serializarRegistro(solicitacao),
      documentos: documentos.map(serializarRegistro),
      historico_status: historico.map(serializarRegistro),
    }
  },
}
