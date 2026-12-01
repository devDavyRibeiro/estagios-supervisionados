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
import { ParecerModel } from '../models/Parecer.js'
import { SolicitacaoModel } from '../models/Solicitacao.js'
import { UserModel } from '../models/User.js'
import { itensChecklistPae } from '../schemas/solicitacao.schema.js'
import type {
  CriarSolicitacao,
  CriarSolicitacaoEquivalenciaEquiparacao,
  AvaliarEquivalencia,
  AvaliarPae,
  AvaliarRelatorio,
  TipoDocumento,
  TipoRelatorio,
  FormalizarSolicitacao,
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
const modalidadesAnaliseEquivalencia = new Set([
  'Equivalência Profissional',
  'Equiparação Acadêmica',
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

async function obterSolicitacaoEmAnalise(solicitacaoId: number, transaction?: Transaction) {
  const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
  if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
  if (solicitacao.status !== 'Em análise acadêmica') {
    throw new SolicitacaoError(409, 'A solicitação não está em análise acadêmica.')
  }
  return solicitacao
}

async function obterSolicitacaoPaeEmAnalise(solicitacaoId: number, transaction?: Transaction) {
  const solicitacao = await obterSolicitacaoEmAnalise(solicitacaoId, transaction)
  if (solicitacao.modalidade !== 'Estágio Regular') {
    throw new SolicitacaoError(404, 'Solicitação de estágio regular não encontrada para avaliação do PAE.')
  }
  return solicitacao
}

async function obterSolicitacaoRelatorioEmAvaliacao(
  solicitacaoId: number,
  transaction?: Transaction,
) {
  const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
  if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
  if (solicitacao.modalidade !== 'Estágio Regular') {
    throw new SolicitacaoError(404, 'Solicitação de estágio regular não encontrada para avaliação do relatório.')
  }
  if (solicitacao.status !== 'Em avaliação final') {
    throw new SolicitacaoError(409, 'A solicitação não está aguardando avaliação do relatório final.')
  }

  const relatorioFinal = await DocumentoModel.findOne({
    where: { solicitacao_id: solicitacao.id, tipo: 'RELATORIO_FINAL' },
    order: [['data_envio', 'DESC'], ['id', 'DESC']],
    transaction,
  })
  if (!relatorioFinal) {
    throw new SolicitacaoError(422, 'Não foi encontrado um relatório final para avaliação.')
  }
  return solicitacao
}

async function obterSolicitacaoAguardandoAssinatura(
  solicitacaoId: number,
  transaction?: Transaction,
) {
  const solicitacao = await SolicitacaoModel.findByPk(solicitacaoId, { transaction })
  if (!solicitacao) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
  if (solicitacao.status !== 'Aguardando assinatura') {
    throw new SolicitacaoError(422, 'A solicitação não está aguardando assinatura da Direção.')
  }
  return solicitacao
}

function checklistAprovadoValido(value: unknown): boolean {
  if (!Array.isArray(value) || value.length !== itensChecklistPae.length) return false
  const criterios = value as Array<{ item?: unknown; conforme?: unknown }>
  const itens = new Set(criterios.map(({ item }) => item))
  return criterios.every(({ conforme }) => conforme === true)
    && itens.size === itensChecklistPae.length
    && itensChecklistPae.every((item) => itens.has(item))
}

async function validarPrecedenciasFormalizacao(
  solicitacao: SolicitacaoModel,
  transaction: Transaction,
): Promise<void> {
  if (solicitacao.modalidade !== 'Estágio Regular') {
    throw new SolicitacaoError(422, 'Somente solicitações de estágio regular podem ser formalizadas nesta etapa.')
  }

  const documentos = await DocumentoModel.findAll({
    where: {
      solicitacao_id: solicitacao.id,
      tipo: { [Op.in]: ['TCE', 'PAE'] },
    },
    attributes: ['tipo'],
    transaction,
  })
  const tiposDocumentos = new Set(documentos.map(({ tipo }) => tipo))
  if (!tiposDocumentos.has('TCE') || !tiposDocumentos.has('PAE')) {
    throw new SolicitacaoError(422, 'A formalização exige os documentos TCE e PAE anexados.')
  }

  const aprovacaoSecretaria = await HistoricoStatusModel.findOne({
    where: {
      solicitacao_id: solicitacao.id,
      status_anterior: 'Em conferência',
      status_novo: 'Em análise acadêmica',
    },
    include: [{
      model: UserModel,
      attributes: ['id', 'perfil'],
      where: { perfil: 'SEC' },
      required: true,
    }],
    order: [['data_hora', 'DESC'], ['id', 'DESC']],
    transaction,
  })
  if (!aprovacaoSecretaria) {
    throw new SolicitacaoError(422, 'A aprovação da Secretaria não foi registrada no histórico da solicitação.')
  }

  const aprovacaoAcademica = await HistoricoStatusModel.findOne({
    where: {
      solicitacao_id: solicitacao.id,
      status_anterior: 'Em análise acadêmica',
      status_novo: 'Aguardando assinatura',
    },
    include: [{
      model: UserModel,
      attributes: ['id', 'perfil'],
      where: { perfil: { [Op.in]: ['PROF', 'COORD'] } },
      required: true,
    }],
    order: [['data_hora', 'DESC'], ['id', 'DESC']],
    transaction,
  })
  if (!aprovacaoAcademica) {
    throw new SolicitacaoError(422, 'A aprovação do Professor Responsável não foi registrada no histórico.')
  }
  const dataAprovacaoSecretaria = aprovacaoSecretaria.data_hora.getTime()
  const dataAprovacaoAcademica = aprovacaoAcademica.data_hora.getTime()
  const aprovacoesEmOrdem = dataAprovacaoSecretaria < dataAprovacaoAcademica
    || (dataAprovacaoSecretaria === dataAprovacaoAcademica
      && aprovacaoSecretaria.id < aprovacaoAcademica.id)
  if (!aprovacoesEmOrdem) {
    throw new SolicitacaoError(422, 'A aprovação da Secretaria deve preceder o parecer acadêmico.')
  }

  const parecer = await ParecerModel.findOne({
    where: {
      solicitacao_id: solicitacao.id,
      avaliador_id: aprovacaoAcademica.autor_id,
      resultado: 'Deferido',
      data: { [Op.gte]: aprovacaoSecretaria.data_hora },
    },
    order: [['data', 'DESC'], ['id', 'DESC']],
    transaction,
  })
  if (!parecer || !checklistAprovadoValido(parecer.checklist)) {
    throw new SolicitacaoError(422, 'Não foi encontrado um parecer acadêmico favorável com checklist válido.')
  }
}

async function obterSolicitacaoEquivalenciaEmAnalise(
  solicitacaoId: number,
  transaction?: Transaction,
) {
  const solicitacao = await obterSolicitacaoEmAnalise(solicitacaoId, transaction)
  if (!modalidadesAnaliseEquivalencia.has(solicitacao.modalidade)) {
    throw new SolicitacaoError(404, 'Solicitação de equivalência/equiparação não encontrada.')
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

async function obterDestinoAposCorrecao(solicitacaoId: number, transaction?: Transaction) {
  const ultimaDevolucao = await HistoricoStatusModel.findOne({
    where: { solicitacao_id: solicitacaoId, status_novo: 'Aguardando correção' },
    order: [['data_hora', 'DESC'], ['id', 'DESC']],
    transaction,
  })
  if (!ultimaDevolucao) {
    throw new SolicitacaoError(409, 'Não foi possível identificar a origem da pendência no histórico.')
  }

  const autor = await UserModel.findByPk(ultimaDevolucao.autor_id, {
    attributes: ['perfil'],
    transaction,
  })
  if (autor?.perfil === 'PROF' || autor?.perfil === 'COORD') {
    return {
      ultimaDevolucao,
      destino: 'Em análise acadêmica',
      origem: autor.perfil === 'PROF' ? 'Professor responsável' : 'Coordenação',
    } as const
  }
  if (autor?.perfil === 'SEC') {
    return {
      ultimaDevolucao,
      destino: 'Em conferência',
      origem: 'Secretaria',
    } as const
  }

  throw new SolicitacaoError(409, 'Não foi possível identificar o perfil responsável pela pendência.')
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

    const estagioAtivo = await SolicitacaoModel.findOne({
      where: {
        aluno_id: aluno.id,
        modalidade: 'Estágio Regular',
        status: {
          [Op.in]: [
            'Enviado',
            'Em conferência',
            'Aguardando correção',
            'Em análise acadêmica',
            'Aguardando assinatura',
            'Formalizado',
            'Em execução',
            'Em avaliação final',
          ],
        },
      },
      transaction,
    })
    if (estagioAtivo) {
      throw new SolicitacaoError(409, 'Conclua o estágio regular em andamento antes de abrir outro.')
    }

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

  validarUploadRelatorio: async (solicitacaoId: number, usuarioId: number): Promise<void> => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId)
    if (solicitacao.modalidade !== 'Estágio Regular') {
      throw new SolicitacaoError(422, 'Relatórios finais só podem ser enviados em solicitações de estágio regular.')
    }
    if (solicitacao.status === 'Em execução') return
    if (solicitacao.status === 'Aguardando correção') {
      const ultimaDevolucao = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacao.id, status_novo: 'Aguardando correção' },
        order: [['data_hora', 'DESC'], ['id', 'DESC']],
      })
      if (ultimaDevolucao?.status_anterior === 'Em avaliação final') return
    }
    throw new SolicitacaoError(409, 'O relatório final só pode ser enviado durante a execução ou após devolução do parecer final.')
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

  adicionarRelatorio: async (
    solicitacaoId: number,
    usuarioId: number,
    tipo: TipoRelatorio,
    nomeArquivo: string,
    caminhoSeguro: string,
  ) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId, transaction)
    if (solicitacao.modalidade !== 'Estágio Regular') {
      throw new SolicitacaoError(422, 'Relatórios finais só podem ser enviados em solicitações de estágio regular.')
    }

    const statusAnterior = solicitacao.status
    if (statusAnterior !== 'Em execução' && statusAnterior !== 'Aguardando correção') {
      throw new SolicitacaoError(409, 'A solicitação não está disponível para envio do relatório final.')
    }
    if (statusAnterior === 'Aguardando correção') {
      const ultimaDevolucao = await HistoricoStatusModel.findOne({
        where: { solicitacao_id: solicitacao.id, status_novo: 'Aguardando correção' },
        order: [['data_hora', 'DESC'], ['id', 'DESC']],
        transaction,
      })
      if (ultimaDevolucao?.status_anterior !== 'Em avaliação final') {
        throw new SolicitacaoError(409, 'A solicitação aguarda correção em uma etapa anterior ao relatório final.')
      }
    }

    const dataEnvio = agora()
    const documento = await DocumentoModel.create({
      solicitacao_id: solicitacao.id,
      tipo,
      nome_arquivo: basename(nomeArquivo).slice(0, 255),
      caminho_seguro: caminhoSeguro,
      enviado_por: usuarioId,
      data_envio: dataEnvio,
    }, { transaction })

    const [atualizadas] = await SolicitacaoModel.update(
      { status: 'Em avaliação final' },
      {
        where: { id: solicitacao.id, status: statusAnterior },
        transaction,
      },
    )
    if (atualizadas !== 1) {
      throw new SolicitacaoError(409, 'A solicitação não está mais disponível para envio do relatório final.')
    }

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: statusAnterior,
      status_novo: 'Em avaliação final',
      autor_id: usuarioId,
      motivo: statusAnterior === 'Aguardando correção'
        ? 'Relatório final corrigido reenviado pelo aluno para avaliação.'
        : 'Relatório final enviado pelo aluno para avaliação.',
      data_hora: dataEnvio,
    }, { transaction })

    const { caminho_seguro: _caminhoSeguro, ...dadosDocumento } =
      documento.get({ plain: true }) as Record<string, unknown> & { caminho_seguro: string }
    return {
      documento: dadosDocumento,
      status: 'Em avaliação final',
    }
  }),

  buscarPendencias: async (solicitacaoId: number, usuarioId: number) => {
    const solicitacao = await obterSolicitacaoDoAluno(solicitacaoId, usuarioId)
    if (solicitacao.status !== 'Aguardando correção') {
      throw new SolicitacaoError(422, 'A solicitação não está aguardando correção.')
    }

    const [documentos, etapaCorrecao] = await Promise.all([
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        attributes: ['id', 'tipo', 'nome_arquivo', 'enviado_por', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      obterDestinoAposCorrecao(solicitacao.id),
    ])

    return {
      ...serializarRegistro(solicitacao),
      documentos: documentos.map(serializarRegistro),
      motivo_pendencia: etapaCorrecao.ultimaDevolucao.motivo,
      origem_pendencia: etapaCorrecao.origem,
      destino_apos_correcao: etapaCorrecao.destino,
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

    const etapaCorrecao = await obterDestinoAposCorrecao(solicitacao.id, transaction)
    const dataEnvio = agora()
    const [atualizadas] = await SolicitacaoModel.update({
      status: etapaCorrecao.destino,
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
      status_novo: etapaCorrecao.destino,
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

  listarFilaAssinatura: async () => {
    const solicitacoes = await SolicitacaoModel.findAll({
      where: { status: 'Aguardando assinatura' },
      attributes: [
        'id',
        'modalidade',
        'status',
        'criada_em',
        'enviada_em',
        'concedente_id',
      ],
      include: [
        {
          model: AlunoModel,
          attributes: ['id', 'matricula'],
          include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        },
        { model: CursoModel, attributes: ['id', 'nome'] },
        { model: ConcedenteModel, attributes: ['id', 'razao_social'] },
      ],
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

  listarFilaAnaliseAcademica: async () => {
    const solicitacoes = await SolicitacaoModel.findAll({
      where: { status: 'Em análise acadêmica', modalidade: 'Estágio Regular' },
      attributes: ['id', 'modalidade', 'status', 'criada_em', 'enviada_em', 'concedente_id'],
      include: [
        {
          model: AlunoModel,
          attributes: ['id', 'matricula'],
          include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        },
        { model: CursoModel, attributes: ['id', 'nome'] },
      ],
      order: [['enviada_em', 'ASC'], ['id', 'ASC']],
    })
    return solicitacoes.map(serializarRegistro)
  },

  buscarDossiePae: async (solicitacaoId: number) => {
    const solicitacao = await obterSolicitacaoPaeEmAnalise(solicitacaoId)
    const [
      aluno,
      curso,
      concedente,
      documentos,
      historico,
      pareceres,
    ] = await Promise.all([
      AlunoModel.findByPk(solicitacao.aluno_id, {
        attributes: ['id', 'matricula', 'situacao_matricula'],
        include: [{ model: UserModel, attributes: ['id', 'nome', 'email'] }],
      }),
      CursoModel.findByPk(solicitacao.curso_id),
      solicitacao.concedente_id
        ? ConcedenteModel.findByPk(solicitacao.concedente_id)
        : Promise.resolve(null),
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        attributes: ['id', 'solicitacao_id', 'tipo', 'nome_arquivo', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      HistoricoStatusModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        order: [['data_hora', 'ASC'], ['id', 'ASC']],
      }),
      ParecerModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        order: [['data', 'ASC'], ['id', 'ASC']],
      }),
    ])

    return {
      ...serializarRegistro(solicitacao),
      aluno: aluno ? serializarRegistro(aluno) : null,
      curso: curso ? serializarRegistro(curso) : null,
      concedente: concedente ? serializarRegistro(concedente) : null,
      documentos: documentos.map((documento) => ({
        ...serializarRegistro(documento),
        url_acesso: ['TCE', 'PAE'].includes(documento.tipo)
          ? `/api/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo-academico`
          : null,
      })),
      historico_status: historico.map(serializarRegistro),
      pareceres: pareceres.map(serializarRegistro),
    }
  },

  listarFilaAvaliacaoRelatorio: async () => {
    const solicitacoes = await SolicitacaoModel.findAll({
      where: { status: 'Em avaliação final', modalidade: 'Estágio Regular' },
      attributes: ['id', 'modalidade', 'status', 'criada_em', 'enviada_em'],
      include: [
        {
          model: AlunoModel,
          attributes: ['id', 'matricula'],
          include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        },
        { model: CursoModel, attributes: ['id', 'nome', 'carga_horaria_estagio'] },
      ],
      order: [['enviada_em', 'ASC'], ['id', 'ASC']],
    })
    if (!solicitacoes.length) return []

    const relatorios = await DocumentoModel.findAll({
      where: {
        solicitacao_id: { [Op.in]: solicitacoes.map(({ id }) => id) },
        tipo: 'RELATORIO_FINAL',
      },
      attributes: ['solicitacao_id', 'data_envio'],
      order: [['data_envio', 'DESC'], ['id', 'DESC']],
    })
    const dataEnvioPorSolicitacao = new Map<number, Date>()
    for (const relatorio of relatorios) {
      if (!dataEnvioPorSolicitacao.has(relatorio.solicitacao_id)) {
        dataEnvioPorSolicitacao.set(relatorio.solicitacao_id, relatorio.data_envio)
      }
    }

    return solicitacoes
      .map((solicitacao) => ({
        ...serializarRegistro(solicitacao),
        relatorio_final_enviado_em: dataEnvioPorSolicitacao.get(solicitacao.id)?.toISOString() ?? null,
      }))
      .sort((a, b) => Date.parse(a.relatorio_final_enviado_em ?? '') - Date.parse(b.relatorio_final_enviado_em ?? ''))
  },

  buscarDossieRelatorio: async (solicitacaoId: number) => {
    const solicitacao = await obterSolicitacaoRelatorioEmAvaliacao(solicitacaoId)
    const [aluno, curso, concedente, documentos, historico, pareceres] = await Promise.all([
      AlunoModel.findByPk(solicitacao.aluno_id, {
        attributes: ['id', 'matricula', 'situacao_matricula'],
        include: [{ model: UserModel, attributes: ['id', 'nome', 'email'] }],
      }),
      CursoModel.findByPk(solicitacao.curso_id),
      solicitacao.concedente_id
        ? ConcedenteModel.findByPk(solicitacao.concedente_id)
        : Promise.resolve(null),
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id, tipo: 'RELATORIO_FINAL' },
        attributes: ['id', 'solicitacao_id', 'tipo', 'nome_arquivo', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      HistoricoStatusModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        order: [['data_hora', 'ASC'], ['id', 'ASC']],
      }),
      ParecerModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        include: [{ model: UserModel, attributes: ['id', 'nome', 'perfil'] }],
        order: [['data', 'ASC'], ['id', 'ASC']],
      }),
    ])

    return {
      ...serializarRegistro(solicitacao),
      aluno: aluno ? serializarRegistro(aluno) : null,
      curso: curso ? serializarRegistro(curso) : null,
      concedente: concedente ? serializarRegistro(concedente) : null,
      documentos: documentos.map((documento) => ({
        ...serializarRegistro(documento),
        url_acesso: `/api/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo-relatorio`,
      })),
      historico_status: historico.map(serializarRegistro),
      pareceres: pareceres.map(serializarRegistro),
    }
  },

  buscarArquivoRelatorio: async (solicitacaoId: number, documentoId: number) => {
    const solicitacao = await obterSolicitacaoRelatorioEmAvaliacao(solicitacaoId)
    const documento = await DocumentoModel.findOne({
      where: {
        id: documentoId,
        solicitacao_id: solicitacao.id,
        tipo: 'RELATORIO_FINAL',
      },
    })
    if (!documento) throw new SolicitacaoError(404, 'Relatório final não encontrado.')

    return {
      caminho: await resolverArquivoPrivado(documento.caminho_seguro),
      nome: basename(documento.nome_arquivo),
    }
  },

  avaliarRelatorio: async (
    solicitacaoId: number,
    usuarioId: number,
    dados: AvaliarRelatorio,
  ) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoRelatorioEmAvaliacao(solicitacaoId, transaction)
    const aprovado = dados.decisao === 'APROVAR'
    const statusNovo = aprovado ? 'Concluído' : 'Aguardando correção'
    const resultado = aprovado ? 'Deferido' : 'Aguardando correção'
    const justificativa = dados.justificativa.trim()
    const data = agora()

    const [atualizadas] = await SolicitacaoModel.update(
      { status: statusNovo },
      {
        where: { id: solicitacao.id, status: 'Em avaliação final' },
        transaction,
      },
    )
    if (atualizadas !== 1) {
      throw new SolicitacaoError(409, 'A solicitação não está mais aguardando avaliação do relatório final.')
    }

    const parecer = await ParecerModel.create({
      solicitacao_id: solicitacao.id,
      avaliador_id: usuarioId,
      resultado,
      justificativa,
      checklist: { justificativa },
      horas_reconhecidas: null,
      data,
    }, { transaction })

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Em avaliação final',
      status_novo: statusNovo,
      autor_id: usuarioId,
      motivo: justificativa,
      data_hora: data,
    }, { transaction })

    const atualizada = await SolicitacaoModel.findByPk(solicitacao.id, { transaction })
    if (!atualizada) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    return {
      ...serializarRegistro(atualizada),
      parecer: serializarRegistro(parecer),
    }
  }),

  buscarDossieFormalizacao: async (solicitacaoId: number) => {
    const solicitacao = await obterSolicitacaoAguardandoAssinatura(solicitacaoId)
    const [aluno, curso, concedente, documentos, historico, pareceres] = await Promise.all([
      AlunoModel.findByPk(solicitacao.aluno_id, {
        attributes: ['id', 'matricula', 'situacao_matricula'],
        include: [{ model: UserModel, attributes: ['id', 'nome', 'email'] }],
      }),
      CursoModel.findByPk(solicitacao.curso_id),
      solicitacao.concedente_id
        ? ConcedenteModel.findByPk(solicitacao.concedente_id)
        : Promise.resolve(null),
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        attributes: ['id', 'solicitacao_id', 'tipo', 'nome_arquivo', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      HistoricoStatusModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        include: [{ model: UserModel, attributes: ['id', 'nome', 'perfil'] }],
        order: [['data_hora', 'ASC'], ['id', 'ASC']],
      }),
      ParecerModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        include: [{ model: UserModel, attributes: ['id', 'nome', 'perfil'] }],
        order: [['data', 'ASC'], ['id', 'ASC']],
      }),
    ])

    return {
      ...serializarRegistro(solicitacao),
      aluno: aluno ? serializarRegistro(aluno) : null,
      curso: curso ? serializarRegistro(curso) : null,
      concedente: concedente ? serializarRegistro(concedente) : null,
      documentos: documentos.map((documento) => ({
        ...serializarRegistro(documento),
        url_acesso: ['TCE', 'PAE'].includes(documento.tipo)
          ? `/api/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo-formalizacao`
          : null,
      })),
      historico_status: historico.map(serializarRegistro),
      pareceres: pareceres.map(serializarRegistro),
    }
  },

  buscarArquivoAnalise: async (solicitacaoId: number, documentoId: number) => {
    const solicitacao = await obterSolicitacaoPaeEmAnalise(solicitacaoId)
    const documento = await DocumentoModel.findOne({
      where: {
        id: documentoId,
        solicitacao_id: solicitacao.id,
        tipo: { [Op.in]: ['TCE', 'PAE'] },
      },
    })
    if (!documento) throw new SolicitacaoError(404, 'Documento TCE/PAE não encontrado.')

    return {
      caminho: await resolverArquivoPrivado(documento.caminho_seguro),
      nome: basename(documento.nome_arquivo),
    }
  },

  buscarArquivoFormalizacao: async (solicitacaoId: number, documentoId: number) => {
    const solicitacao = await obterSolicitacaoAguardandoAssinatura(solicitacaoId)
    const documento = await DocumentoModel.findOne({
      where: {
        id: documentoId,
        solicitacao_id: solicitacao.id,
        tipo: { [Op.in]: ['TCE', 'PAE'] },
      },
    })
    if (!documento) throw new SolicitacaoError(404, 'Documento TCE/PAE não encontrado.')

    return {
      caminho: await resolverArquivoPrivado(documento.caminho_seguro),
      nome: basename(documento.nome_arquivo),
    }
  },

  avaliarPae: async (solicitacaoId: number, usuarioId: number, dados: AvaliarPae) =>
    sequelize.transaction(async (transaction) => {
      const solicitacao = await obterSolicitacaoPaeEmAnalise(solicitacaoId, transaction)
      const aprovado = dados.decisao === 'APROVAR'
      const statusNovo = aprovado ? 'Aguardando assinatura' : 'Aguardando correção'
      const resultado = aprovado ? 'Deferido' : 'Aguardando correção'
      const justificativa = aprovado
        ? 'Checklist técnico-pedagógico conforme; PAE aprovado para assinatura.'
        : dados.checklist
          .filter((criterio) => !criterio.conforme)
          .map((criterio) => `${criterio.item}: ${criterio.observacao?.trim() ?? ''}`)
          .join('\n')
      const data = new Date()

      const [atualizadas] = await SolicitacaoModel.update(
        { status: statusNovo },
        {
          where: { id: solicitacao.id, status: 'Em análise acadêmica' },
          transaction,
        },
      )
      if (atualizadas !== 1) {
        throw new SolicitacaoError(409, 'A solicitação não está mais em análise acadêmica.')
      }

      const parecer = await ParecerModel.create({
        solicitacao_id: solicitacao.id,
        avaliador_id: usuarioId,
        resultado,
        justificativa,
        checklist: dados.checklist,
        data,
      }, { transaction })

      await HistoricoStatusModel.create({
        solicitacao_id: solicitacao.id,
        status_anterior: 'Em análise acadêmica',
        status_novo: statusNovo,
        autor_id: usuarioId,
        motivo: justificativa,
        data_hora: data,
      }, { transaction })

      const atualizada = await SolicitacaoModel.findByPk(solicitacao.id, { transaction })
      if (!atualizada) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
      return {
        ...serializarRegistro(atualizada),
        parecer: serializarRegistro(parecer),
      }
    }),

  formalizar: async (
    solicitacaoId: number,
    usuarioId: number,
    dados: FormalizarSolicitacao,
  ) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoAguardandoAssinatura(solicitacaoId, transaction)
    await validarPrecedenciasFormalizacao(solicitacao, transaction)

    const dataHora = agora()
    const [atualizadasParaFormalizado] = await SolicitacaoModel.update(
      { status: 'Formalizado' },
      {
        where: { id: solicitacao.id, status: 'Aguardando assinatura' },
        transaction,
      },
    )
    if (atualizadasParaFormalizado !== 1) {
      throw new SolicitacaoError(422, 'A solicitação não está mais aguardando assinatura.')
    }

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Aguardando assinatura',
      status_novo: 'Formalizado',
      autor_id: usuarioId,
      motivo: 'Formalização e assinatura simulada concluída pela Direção',
      data_hora: dataHora,
    }, { transaction })

    const motivoLiberacao = dados.observacoes
      ? `Estágio liberado para execução após formalização simulada pela Direção. Observações: ${dados.observacoes}`
      : 'Estágio liberado para execução após formalização simulada pela Direção.'
    const [atualizadasParaExecucao] = await SolicitacaoModel.update(
      { status: 'Em execução' },
      {
        where: { id: solicitacao.id, status: 'Formalizado' },
        transaction,
      },
    )
    if (atualizadasParaExecucao !== 1) {
      throw new SolicitacaoError(409, 'Não foi possível concluir a transição para execução.')
    }

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Formalizado',
      status_novo: 'Em execução',
      autor_id: usuarioId,
      motivo: motivoLiberacao,
      data_hora: dataHora,
    }, { transaction })

    return {
      id: solicitacao.id,
      status: 'Em execução',
      simulacao: {
        academicaDemonstrativa: true,
        possuiValorJuridico: false,
        integraComSei: false,
        aviso: 'A assinatura realizada nesta etapa possui caráter estritamente demonstrativo/acadêmico no âmbito deste protótipo e não substitui a assinatura eletrônica oficial ou integração com o SEI.',
      },
    }
  }),

  listarFilaEquivalenciaEquiparacao: async () => {
    const solicitacoes = await SolicitacaoModel.findAll({
      where: {
        status: 'Em análise acadêmica',
        modalidade: { [Op.in]: Array.from(modalidadesAnaliseEquivalencia) },
      },
      attributes: [
        'id',
        'modalidade',
        'status',
        'criada_em',
        'enviada_em',
        'descricao_atividade',
        'carga_horaria_solicitada',
      ],
      include: [
        {
          model: AlunoModel,
          attributes: ['id', 'matricula'],
          include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        },
        { model: CursoModel, attributes: ['id', 'nome'] },
      ],
      order: [['enviada_em', 'ASC'], ['id', 'ASC']],
    })
    return solicitacoes.map(serializarRegistro)
  },

  buscarDossieEquivalencia: async (solicitacaoId: number) => {
    const solicitacao = await obterSolicitacaoEquivalenciaEmAnalise(solicitacaoId)
    const [aluno, curso, documentos, historico, pareceres] = await Promise.all([
      AlunoModel.findByPk(solicitacao.aluno_id, {
        attributes: ['id', 'matricula', 'situacao_matricula'],
        include: [{ model: UserModel, attributes: ['id', 'nome', 'email'] }],
      }),
      CursoModel.findByPk(solicitacao.curso_id),
      DocumentoModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        attributes: ['id', 'solicitacao_id', 'tipo', 'nome_arquivo', 'data_envio'],
        order: [['data_envio', 'ASC'], ['id', 'ASC']],
      }),
      HistoricoStatusModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        order: [['data_hora', 'ASC'], ['id', 'ASC']],
      }),
      ParecerModel.findAll({
        where: { solicitacao_id: solicitacao.id },
        include: [{ model: UserModel, attributes: ['id', 'nome'] }],
        order: [['data', 'ASC'], ['id', 'ASC']],
      }),
    ])

    return {
      ...serializarRegistro(solicitacao),
      aluno: aluno ? serializarRegistro(aluno) : null,
      curso: curso ? serializarRegistro(curso) : null,
      documentos: documentos.map((documento) => ({
        ...serializarRegistro(documento),
        url_acesso: `/api/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo-equivalencia`,
      })),
      historico_status: historico.map(serializarRegistro),
      pareceres: pareceres.map(serializarRegistro),
    }
  },

  buscarArquivoEquivalencia: async (solicitacaoId: number, documentoId: number) => {
    const solicitacao = await obterSolicitacaoEquivalenciaEmAnalise(solicitacaoId)
    const documento = await DocumentoModel.findOne({
      where: { id: documentoId, solicitacao_id: solicitacao.id },
    })
    if (!documento) throw new SolicitacaoError(404, 'Documento de equivalência/equiparação não encontrado.')

    return {
      caminho: await resolverArquivoPrivado(documento.caminho_seguro),
      nome: basename(documento.nome_arquivo),
    }
  },

  avaliarEquivalencia: async (
    solicitacaoId: number,
    usuarioId: number,
    dados: AvaliarEquivalencia,
  ) => sequelize.transaction(async (transaction) => {
    const solicitacao = await obterSolicitacaoEquivalenciaEmAnalise(solicitacaoId, transaction)
    if (dados.resultado === 'Deferido Parcialmente') {
      if (solicitacao.carga_horaria_solicitada === null) {
        throw new SolicitacaoError(422, 'A solicitação não possui carga horária solicitada para validar o deferimento parcial.')
      }
      if (dados.horas_reconhecidas === undefined
        || dados.horas_reconhecidas > solicitacao.carga_horaria_solicitada) {
        throw new SolicitacaoError(
          422,
          `As horas reconhecidas devem ser maiores que zero e não podem exceder ${solicitacao.carga_horaria_solicitada} horas solicitadas.`,
        )
      }
    }

    const statusNovo = dados.resultado === 'Deferido Integralmente'
      ? 'Deferido'
      : dados.resultado === 'Deferido Parcialmente'
        ? 'Parcial'
        : 'Indeferido'
    const justificativa = dados.justificativa.trim()
    const data = agora()
    const [atualizadas] = await SolicitacaoModel.update(
      { status: statusNovo },
      {
        where: { id: solicitacao.id, status: 'Em análise acadêmica' },
        transaction,
      },
    )
    if (atualizadas !== 1) {
      throw new SolicitacaoError(409, 'A solicitação não está mais em análise acadêmica.')
    }

    const parecer = await ParecerModel.create({
      solicitacao_id: solicitacao.id,
      avaliador_id: usuarioId,
      resultado: dados.resultado,
      justificativa,
      checklist: { justificativa },
      horas_reconhecidas: dados.horas_reconhecidas ?? null,
      data,
    }, { transaction })

    await HistoricoStatusModel.create({
      solicitacao_id: solicitacao.id,
      status_anterior: 'Em análise acadêmica',
      status_novo: statusNovo,
      autor_id: usuarioId,
      motivo: justificativa,
      data_hora: data,
    }, { transaction })

    const atualizada = await SolicitacaoModel.findByPk(solicitacao.id, { transaction })
    if (!atualizada) throw new SolicitacaoError(404, 'Solicitação não encontrada.')
    return {
      ...serializarRegistro(atualizada),
      parecer: serializarRegistro(parecer),
    }
  }),
}
