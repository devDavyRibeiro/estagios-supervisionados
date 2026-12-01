import type { Request, Response } from 'express'
import { solicitacaoService } from '../services/solicitacao.service.js'
import type {
  CriarSolicitacao,
  CriarSolicitacaoEquivalenciaEquiparacao,
  AvaliarPae,
  AvaliarEquivalencia,
  MotivoTriagem,
  FormalizarSolicitacao,
  TipoDocumento,
  TipoRelatorio,
  AvaliarRelatorio,
} from '../schemas/solicitacao.schema.js'
import { SolicitacaoError } from '../utils/solicitacao-error.js'
import { removerArquivoUpload } from '../utils/upload-file.js'

function responderErroSolicitacao(res: Response, error: unknown, mensagem: string): void {
  if (error instanceof SolicitacaoError) {
    res.status(error.status).json({ erro: error.message })
    return
  }

  console.error(mensagem, error)
  res.status(500).json({ erro: mensagem })
}

function contexto(req: Request, res: Response): { usuarioId: number; solicitacaoId: number } {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  const solicitacaoId = res.locals.solicitacaoId as number | undefined
  return {
    usuarioId: usuario.id,
    solicitacaoId: solicitacaoId ?? Number(req.params.id),
  }
}

export async function criarSolicitacao(req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(201).json(await solicitacaoService.criar(usuario.id, req.body as CriarSolicitacao))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível criar a solicitação.')
  }
}

export async function criarSolicitacaoEquivalenciaEquiparacao(req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(201).json(await solicitacaoService.criarEquivalenciaEquiparacao(
      usuario.id,
      req.body as CriarSolicitacaoEquivalenciaEquiparacao,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível criar a solicitação.')
  }
}

export async function anexarDocumento(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  if (!req.file) {
    res.status(400).json({ erro: 'O arquivo do documento é obrigatório.' })
    return
  }

  try {
    const documento = await solicitacaoService.adicionarDocumento(
      solicitacaoId,
      usuarioId,
      (req.body as { tipo: TipoDocumento }).tipo,
      req.file.originalname,
      req.file.path,
    )
    res.status(201).json(documento)
  } catch (error) {
    await removerArquivoUpload(req.file.path)
    responderErroSolicitacao(res, error, 'Não foi possível anexar o documento.')
  }
}

export async function anexarDocumentoCorrecao(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  if (!req.file) {
    res.status(400).json({ erro: 'O arquivo do documento é obrigatório.' })
    return
  }

  try {
    const documento = await solicitacaoService.adicionarDocumentoCorrecao(
      solicitacaoId,
      usuarioId,
      (req.body as { tipo: TipoDocumento }).tipo,
      req.file.originalname,
      req.file.path,
    )
    res.status(201).json(documento)
  } catch (error) {
    await removerArquivoUpload(req.file.path)
    responderErroSolicitacao(res, error, 'Não foi possível anexar o documento corrigido.')
  }
}

export async function anexarRelatorio(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  if (!req.file) {
    res.status(400).json({ erro: 'O arquivo do relatório é obrigatório.' })
    return
  }

  try {
    res.status(201).json(await solicitacaoService.adicionarRelatorio(
      solicitacaoId,
      usuarioId,
      (req.body as { tipo: TipoRelatorio }).tipo,
      req.file.originalname,
      req.file.path,
    ))
  } catch (error) {
    await removerArquivoUpload(req.file.path)
    responderErroSolicitacao(res, error, 'Não foi possível anexar o relatório final.')
  }
}

export async function enviarSolicitacao(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  try {
    res.status(200).json(await solicitacaoService.enviar(solicitacaoId, usuarioId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível enviar a solicitação.')
  }
}

export async function listarMinhasSolicitacoes(_req: Request, res: Response): Promise<void> {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.listarMinhas(usuario.id))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível listar suas solicitações.')
  }
}

export async function buscarMinhaSolicitacao(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  try {
    res.status(200).json(await solicitacaoService.buscarMinha(solicitacaoId, usuarioId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar a solicitação.')
  }
}

export async function buscarPendencias(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  try {
    res.status(200).json(await solicitacaoService.buscarPendencias(solicitacaoId, usuarioId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar as pendências da solicitação.')
  }
}

export async function reenviarSolicitacao(req: Request, res: Response): Promise<void> {
  const { usuarioId, solicitacaoId } = contexto(req, res)
  try {
    res.status(200).json(await solicitacaoService.reenviar(solicitacaoId, usuarioId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível reenviar a solicitação para conferência.')
  }
}

export async function listarFilaConferencia(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await solicitacaoService.listarFilaConferencia())
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar a fila de conferência.')
  }
}

export async function listarFilaAssinatura(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await solicitacaoService.listarFilaAssinatura())
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar a fila de assinatura da Direção.')
  }
}

export async function buscarDossieFormalizacao(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  try {
    res.status(200).json(await solicitacaoService.buscarDossieFormalizacao(solicitacaoId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar o dossiê para formalização.')
  }
}

export async function formalizarSolicitacao(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.formalizar(
      solicitacaoId,
      usuario.id,
      req.body as FormalizarSolicitacao,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível formalizar a solicitação.')
  }
}

export async function visualizarDocumentoFormalizacao(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const documentoId = res.locals.documentoId as number
  try {
    const arquivo = await solicitacaoService.buscarArquivoFormalizacao(solicitacaoId, documentoId)
    res.type('application/pdf')
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`)
    res.sendFile(arquivo.caminho, (error) => {
      if (!error) return
      if (res.headersSent) {
        console.error('Falha ao transmitir documento para formalização.', error)
        return
      }

      const status = 'code' in error && error.code === 'ENOENT' ? 404 : 500
      console.error('Falha ao transmitir documento para formalização.', error)
      res.status(status).json({
        erro: status === 404 ? 'O arquivo do documento não foi encontrado.' : 'Não foi possível transmitir o documento.',
      })
    })
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível abrir o documento para formalização.')
  }
}

export async function listarDocumentosConferencia(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  try {
    res.status(200).json(await solicitacaoService.listarDocumentosConferencia(solicitacaoId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar os documentos da solicitação.')
  }
}

export async function visualizarDocumentoConferencia(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const documentoId = res.locals.documentoId as number
  try {
    const arquivo = await solicitacaoService.buscarArquivoConferencia(solicitacaoId, documentoId)
    res.type('application/pdf')
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`)
    res.sendFile(arquivo.caminho, (error) => {
      if (!error) return
      if (res.headersSent) {
        console.error('Falha ao transmitir documento para conferência.', error)
        return
      }

      const status = 'code' in error && error.code === 'ENOENT' ? 404 : 500
      console.error('Falha ao transmitir documento para conferência.', error)
      res.status(status).json({
        erro: status === 404 ? 'O arquivo do documento não foi encontrado.' : 'Não foi possível transmitir o documento.',
      })
    })
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível abrir o documento para conferência.')
  }
}

export async function encaminharSolicitacaoParaAnalise(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.encaminharParaAnalise(solicitacaoId, usuario.id))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível encaminhar a solicitação para análise acadêmica.')
  }
}

export async function devolverSolicitacaoParaCorrecao(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.devolverParaCorrecao(
      solicitacaoId,
      usuario.id,
      (req.body as MotivoTriagem).motivo,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível devolver a solicitação para correção.')
  }
}

export async function indeferirSolicitacaoAdministrativamente(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.indeferirAdministrativamente(
      solicitacaoId,
      usuario.id,
      (req.body as MotivoTriagem).motivo,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível indeferir a solicitação.')
  }
}

export async function listarFilaAnaliseAcademica(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await solicitacaoService.listarFilaAnaliseAcademica())
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar a fila de análise acadêmica.')
  }
}

export async function buscarDossiePae(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  try {
    res.status(200).json(await solicitacaoService.buscarDossiePae(solicitacaoId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar o dossiê do PAE.')
  }
}

export async function visualizarDocumentoAcademico(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const documentoId = res.locals.documentoId as number
  try {
    const arquivo = await solicitacaoService.buscarArquivoAnalise(solicitacaoId, documentoId)
    res.type('application/pdf')
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`)
    res.sendFile(arquivo.caminho, (error) => {
      if (!error) return
      if (res.headersSent) {
        console.error('Falha ao transmitir documento para avaliação acadêmica.', error)
        return
      }

      const status = 'code' in error && error.code === 'ENOENT' ? 404 : 500
      console.error('Falha ao transmitir documento para avaliação acadêmica.', error)
      res.status(status).json({
        erro: status === 404 ? 'O arquivo do documento não foi encontrado.' : 'Não foi possível transmitir o documento.',
      })
    })
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível abrir o documento para avaliação acadêmica.')
  }
}

export async function avaliarSolicitacaoPae(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.avaliarPae(
      solicitacaoId,
      usuario.id,
      req.body as AvaliarPae,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível registrar o parecer técnico-pedagógico.')
  }
}

export async function listarFilaAvaliacaoRelatorio(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await solicitacaoService.listarFilaAvaliacaoRelatorio())
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar a fila de relatórios finais.')
  }
}

export async function buscarDossieRelatorio(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  try {
    res.status(200).json(await solicitacaoService.buscarDossieRelatorio(solicitacaoId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar o dossiê do relatório final.')
  }
}

export async function visualizarRelatorio(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const documentoId = res.locals.documentoId as number
  try {
    const arquivo = await solicitacaoService.buscarArquivoRelatorio(solicitacaoId, documentoId)
    res.type('application/pdf')
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`)
    res.sendFile(arquivo.caminho, (error) => {
      if (!error) return
      if (res.headersSent) {
        console.error('Falha ao transmitir relatório para avaliação.', error)
        return
      }

      const status = 'code' in error && error.code === 'ENOENT' ? 404 : 500
      console.error('Falha ao transmitir relatório para avaliação.', error)
      res.status(status).json({
        erro: status === 404 ? 'O arquivo do relatório não foi encontrado.' : 'Não foi possível transmitir o relatório.',
      })
    })
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível abrir o relatório para avaliação.')
  }
}

export async function avaliarRelatorio(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.avaliarRelatorio(
      solicitacaoId,
      usuario.id,
      req.body as AvaliarRelatorio,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível registrar a avaliação do relatório final.')
  }
}

export async function listarFilaEquivalenciaEquiparacao(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json(await solicitacaoService.listarFilaEquivalenciaEquiparacao())
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível carregar a fila de equivalência/equiparação.')
  }
}

export async function buscarDossieEquivalencia(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  try {
    res.status(200).json(await solicitacaoService.buscarDossieEquivalencia(solicitacaoId))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível consultar o dossiê de equivalência/equiparação.')
  }
}

export async function visualizarDocumentoEquivalencia(_req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const documentoId = res.locals.documentoId as number
  try {
    const arquivo = await solicitacaoService.buscarArquivoEquivalencia(solicitacaoId, documentoId)
    res.type('application/pdf')
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`)
    res.sendFile(arquivo.caminho, (error) => {
      if (!error) return
      if (res.headersSent) {
        console.error('Falha ao transmitir comprovante para avaliação de equivalência.', error)
        return
      }

      const status = 'code' in error && error.code === 'ENOENT' ? 404 : 500
      console.error('Falha ao transmitir comprovante para avaliação de equivalência.', error)
      res.status(status).json({
        erro: status === 404 ? 'O arquivo do documento não foi encontrado.' : 'Não foi possível transmitir o documento.',
      })
    })
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível abrir o comprovante para avaliação de equivalência.')
  }
}

export async function avaliarSolicitacaoEquivalencia(req: Request, res: Response): Promise<void> {
  const solicitacaoId = res.locals.solicitacaoId as number
  const usuario = res.locals.usuarioAutenticado as { id: number }
  try {
    res.status(200).json(await solicitacaoService.avaliarEquivalencia(
      solicitacaoId,
      usuario.id,
      req.body as AvaliarEquivalencia,
    ))
  } catch (error) {
    responderErroSolicitacao(res, error, 'Não foi possível registrar o parecer de equivalência/equiparação.')
  }
}
