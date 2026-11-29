import { basename } from 'node:path'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { realpath } from 'node:fs/promises'
import { Op, type Transaction } from 'sequelize'
import { sequelize } from '../database.js'
import { AlunoModel } from '../models/Aluno.js'
import { ConcedenteModel } from '../models/Concedente.js'
import { CursoModel } from '../models/Curso.js'
import { DocumentoModel } from '../models/Documento.js'
import { HistoricoStatusModel } from '../models/HistoricoStatus.js'
import { SolicitacaoModel } from '../models/Solicitacao.js'
import { UserModel } from '../models/User.js'
import type {
  CriarSolicitacao,
  CriarSolicitacaoEquivalenciaEquiparacao,
  TipoDocumento,
} from '../schemas/solicitacao.schema.js'
import { SolicitacaoError } from '../utils/solicitacao-error.js'
import { diretorioUploadPrivado } from '../utils/upload-file.js'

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

async function obterSolicitacaoEmConferencia(solicitacaoId: number, transaction?: Transaction) {
  const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
  if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
  if (solicitacao.status !== 'Em conferência') {
    throw new SolicitacaoError(409, 'A solicitação não está aguardando conferência documental.')
  }
  return solicitacao
}

async function obterSolicitacaoDoAluno(
  solicitacaoId: number,
  usuarioId: number,
  transaction?: Transaction,
) {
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
  return solicitacao
}

async function resolverArquivoPrivado(caminhoSeguro: string): Promise<string> {
  let diretorioReal: string
  let arquivoReal: string
  try {
    diretorioReal = await realpath(diretorioUploadPrivado)
    arquivoReal = await realpath(resolve(caminhoSeguro))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new SolicitacaoError(404, 'O arquivo do documento não foi encontrado.')
    }
    throw error
  }

  const caminhoRelativo = relative(diretorioReal, arquivoReal)
  if (
    caminhoRelativo === ''
    || caminhoRelativo === '..'
    || caminhoRelativo.startsWith(`..${sep}`)
    || isAbsolute(caminhoRelativo)
  ) {
    throw new SolicitacaoError(404, 'O arquivo do documento não foi encontrado.')
  }
  return arquivoReal
}

async function alterarStatusConferencia(
  solicitacaoId: number,
  usuarioId: number,
  statusNovo: string,
  motivo: string,
) {
  return sequelize.transaction(async (transaction) => {
    await obterSolicitacaoEmConferencia(solicitacaoId, transaction)
    const [atualizadas] = await SolicitacaoModel.update(
      { status: statusNovo },
      {
        where: { id: solicitacaoId, status: 'Em conferência' },
        transaction,
      },
    )
    if (atualizadas !== 1) {
      throw new SolicitacaoError(409, 'A solicitação não está mais aguardando conferência documental.')
    }

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacaoId,
      status_anterior: 'Em conferência',
      status_novo: statusNovo,
      autor_id: usuarioId,
      motivo,
      data_hora: new Date(),
    }, { transaction })

    const atualizada = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
    if (!atualizada) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    return serializarRegistro(atualizada)
  })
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

  validarUploadCorrecao: async (solicitacaoId: number, usuarioId: number): Promise<void> => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId)
    if (solicitacao.status !== 'Aguardando correção') {
      throw new SolicitacaoError(422, 'Documentos corrigidos só podem ser anexados quando a solicitação aguarda correção.')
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

  adicionarDocumentoCorrecao: async (
    solicitacaoId: number,
    usuarioId: number,
    tipo: TipoDocumento,
    nomeArquivo: string,
    caminhoSeguro: string,
  ) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId, transaction)
    if (solicitacao.status !== 'Aguardando correção') {
      throw new SolicitacaoError(422, 'Documentos corrigidos só podem ser anexados quando a solicitação aguarda correção.')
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

  buscarPendencias: async (solicitacaoId: number, usuarioId: number) => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId)
    if (solicitacao.status !== 'Aguardando correção') {
      throw new SolicitacaoError(422, 'A solicitação não está aguardando correção.')
    }

    const [documentos, ultimaDevolucao] = await Promise.all([
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        attributes: ['id', 'tipo', 'nome_arquivo', 'enviado_por', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacao.id, status_novo: 'Aguardando correção' },
        order: [['data_hora', 'DESC'], ['id', 'DESC']],
      }),
    ])

    return {
      ...serializarRegistro(solicitacao),
      documentos: documentos.map(serializarRegistro),
      motivo_pendencia: ultimaDevolucao?.motivo ?? null,
    }
  },

  reenviar: async (solicitacaoId: number, usuarioId: number) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId, transaction)
    if (solicitacao.status !== 'Aguardando correção') {
      throw new SolicitacaoError(422, 'Somente solicitações aguardando correção podem ser reenviadas.')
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
        throw new SolicitacaoError(422, 'Anexe ao menos um documento TCE e um documento PAE antes de reenviar.')
      }
    } else if (documentos.length === 0) {
      throw new SolicitacaoError(422, 'Anexe ao menos um documento comprobatório antes de reenviar.')
    }

    const dataEnvio = agora()
    const [atualizadas] = await SolicitacaoModel.update({
      status: 'Em conferência',
      enviada_em: dataEnvio,
    }, {
      where: { id: solicitacao.id, status: 'Aguardando correção' },
      transaction,
    })
    if (atualizadas !== 1) {
      throw new SolicitacaoError(422, 'A solicitação não está mais aguardando correção.')
    }

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Aguardando correção',
      status_novo: 'Em conferência',
      autor_id: usuarioId,
      motivo: 'Solicitação reenviada pelo aluno após correção de pendências',
      data_hora: dataEnvio,
    }, { transaction })

    const atualizada = await SolicitacaoModel.findByPk(solicitacao.id, { transaction })
    if (!atualizada) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    return serializarRegistro(atualizada)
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
    if (!solicitacoes.length) return []

    const historicoDevolucoes = await HistoricoStatusModel.findAll({
      where: {
        solicitacao_id: { [Op.in]: solicitacoes.map(({ id }) => id) },
        status_novo: 'Aguardando correção',
      },
      attributes: ['solicitacao_id', 'motivo'],
      order: [['data_hora', 'ASC'], ['id', 'ASC']],
    })
    const motivosPorSolicitacao = new Map<number, string>()
    for (const historico of historicoDevolucoes) {
      motivosPorSolicitacao.set(historico.solicitacao_id, historico.motivo)
    }

    return solicitacoes.map((solicitacao) => ({
      ...serializarRegistro(solicitacao),
      motivo_pendencia: motivosPorSolicitacao.get(solicitacao.id) ?? null,
    }))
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

  listarFilaConferencia: async () => {
    const solicitacoes = await SolicitacaoModel.findAll({
      where: { status: 'Em conferência' },
      attributes: ['id', 'modalidade', 'status', 'criada_em', 'enviada_em'],
      include: [{
        model: AlunoModel,
        attributes: ['id', 'matricula'],
        include: [
          { model: UserModel, attributes: ['id', 'nome'] },
          { model: CursoModel, attributes: ['id', 'nome'] },
        ],
      }],
      order: [['enviada_em', 'ASC'], ['id', 'ASC']],
    })
    return solicitacoes.map(serializarRegistro)
  },

  listarDocumentosConferencia: async (solicitacaoId: number) => {
    const solicitacao = await obterSolicitacaoEmConferencia(solicitacaoId)
    const documentos = await DocumentoModel.findAll({
      where: { solicitacao_id: solicitacao.id },
      attributes: ['id', 'tipo', 'nome_arquivo', 'data_envio'],
      order: [['data_envio', 'ASC'], ['id', 'ASC']],
    })
    return documentos.map((documento) => ({
      ...serializarRegistro(documento),
      url_acesso: `/api/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo`,
    }))
  },

  buscarArquivoConferencia: async (solicitacaoId: number, documentoId: number) => {
    const solicitacao = await obterSolicitacaoEmConferencia(solicitacaoId)
    const documento = await DocumentoModel.findOne({
      where: { id: documentoId, solicitacao_id: solicitacao.id },
    })
    if (!documento) throw new SolicitacaoError(404, 'Documento não encontrado.')

    return {
      caminho: await resolverArquivoPrivado(documento.caminho_seguro),
      nome: basename(documento.nome_arquivo),
    }
  },

  encaminharParaAnalise: (solicitacaoId: number, usuarioId: number) => alterarStatusConferencia(
    solicitacaoId,
    usuarioId,
    'Em análise acadêmica',
    'Documentação conferida e aprovada pela Secretaria',
  ),

  devolverParaCorrecao: (solicitacaoId: number, usuarioId: number, motivo: string) =>
    alterarStatusConferencia(solicitacaoId, usuarioId, 'Aguardando correção', motivo.trim()),

  indeferirAdministrativamente: (solicitacaoId: number, usuarioId: number, motivo: string) =>
    alterarStatusConferencia(solicitacaoId, usuarioId, 'Indeferido', motivo.trim()),
}
