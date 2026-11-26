import type { RequestHandler } from 'express'
import type { z } from 'zod'

export function validarSchema(schema: z.ZodType, origem: 'body' | 'query' = 'body'): RequestHandler {
  return (req, res, next) => {
    const validacao = schema.safeParse(origem === 'body' ? req.body : req.query)
    if (!validacao.success) {
      res.status(400).json({
        erro: 'Dados inválidos.',
        detalhes: validacao.error.flatten(),
      })
      return
    }

    if (origem === 'body') {
      req.body = validacao.data
    } else {
      res.locals.dadosValidados = validacao.data
    }
    next()
  }
}
