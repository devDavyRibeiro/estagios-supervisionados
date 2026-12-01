import type { RequestHandler } from 'express'
import { z } from 'zod'
import { solicitacaoService } from '../services/solicitacao.service.js'
import { SolicitacaoError } from '../utils/solicitacao-error.js'

const idSchema = z.coerce.number().int().positive()

export const validarIdSolicitacao: RequestHandler = (req, res, next) => {
  const validacao = idSchema.safeParse(req.params.id)
  if (!validacao.success) {
    res.status(400).json({ erro: 'ID de solicitação inválido.' })
    return
  }

  res.locals.solicitacaoId = validacao.data
  next()
}

export const validarIdDocumento: RequestHandler = (req, res, next) => {
  const validacao = idSchema.safeParse(req.params.documentoId)
  if (!validacao.success) {
    res.status(400).json({ erro: 'ID de documento inválido.' })
    return
  }

  res.locals.documentoId = validacao.data
  next()
}

export const validarTitularidadeUpload: RequestHandler = async (_req, res, next) => {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  const solicitacaoId = res.locals.solicitacaoId as number

  try {
    await solicitacaoService.validarUpload(solicitacaoId, usuario.id)
    next()
  } catch (error) {
    if (error instanceof SolicitacaoError) {
      res.status(error.status).json({ erro: error.message })
      return
    }

    console.error('Não foi possível validar a solicitação para upload.', error)
    res.status(500).json({ erro: 'Não foi possível validar a solicitação para upload.' })
  }
}

export const validarTitularidadeUploadCorrecao: RequestHandler = async (_req, res, next) => {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  const solicitacaoId = res.locals.solicitacaoId as number

  try {
    await solicitacaoService.validarUploadCorrecao(solicitacaoId, usuario.id)
    next()
  } catch (error) {
    if (error instanceof SolicitacaoError) {
      res.status(error.status).json({ erro: error.message })
      return
    }

    console.error('Não foi possível validar a solicitação para correção.', error)
    res.status(500).json({ erro: 'Não foi possível validar a solicitação para correção.' })
  }
}

export const validarTitularidadeUploadRelatorio: RequestHandler = async (_req, res, next) => {
  const usuario = res.locals.usuarioAutenticado as { id: number }
  const solicitacaoId = res.locals.solicitacaoId as number

  try {
    await solicitacaoService.validarUploadRelatorio(solicitacaoId, usuario.id)
    next()
  } catch (error) {
    if (error instanceof SolicitacaoError) {
      res.status(error.status).json({ erro: error.message })
      return
    }

    console.error('Não foi possível validar a solicitação para envio de relatório.', error)
    res.status(500).json({ erro: 'Não foi possível validar a solicitação para envio de relatório.' })
  }
}
