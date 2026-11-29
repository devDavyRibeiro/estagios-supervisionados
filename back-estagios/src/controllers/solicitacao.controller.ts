import type { Request, Response } from 'express'
import { solicitacaoService } from '../services/solicitacao.service.js'
import type {
  CriarSolicitacao,
  CriarSolicitacaoEquivalenciaEquiparacao,
  TipoDocumento,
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
