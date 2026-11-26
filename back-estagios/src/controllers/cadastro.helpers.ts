import type { Request, Response } from 'express'
import { z } from 'zod'
import { responderErro } from '../utils/http-error.js'

export function validarId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

export function responderValidacao(res: Response, error: z.ZodError): void {
  res.status(400).json({ erro: 'Dados inválidos.', detalhes: error.flatten() })
}

export async function buscarPorId(
  req: Request,
  res: Response,
  entidade: string,
  buscar: (id: number) => Promise<unknown>,
): Promise<void> {
  const id = validarId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  try {
    const registro = await buscar(id)
    if (!registro) {
      res.status(404).json({ erro: `Registro de ${entidade.toLowerCase()} não encontrado.` })
      return
    }
    res.status(200).json(registro)
  } catch (error) {
    responderErro(res, error, `Não foi possível buscar ${entidade.toLowerCase()}.`)
  }
}

export async function atualizarRegistro<T extends object>(
  req: Request,
  res: Response,
  entidade: string,
  schema: z.ZodType<T>,
  salvar: (id: number, dados: T) => Promise<unknown>,
): Promise<void> {
  const id = validarId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  const validacao = schema.safeParse(req.body)
  if (!validacao.success) {
    responderValidacao(res, validacao.error)
    return
  }

  try {
    const registro = await salvar(id, validacao.data)
    if (!registro) {
      res.status(404).json({ erro: `Registro de ${entidade.toLowerCase()} não encontrado.` })
      return
    }
    res.status(200).json(registro)
  } catch (error) {
    responderErro(res, error, `Não foi possível atualizar ${entidade.toLowerCase()}.`)
  }
}

export async function excluirRegistro(
  req: Request,
  res: Response,
  entidade: string,
  remover: (id: number) => Promise<boolean>,
): Promise<void> {
  const id = validarId(req.params.id)
  if (id === null) {
    res.status(400).json({ erro: 'O id informado é inválido.' })
    return
  }

  try {
    if (!(await remover(id))) {
      res.status(404).json({ erro: `Registro de ${entidade.toLowerCase()} não encontrado.` })
      return
    }
    res.status(204).send()
  } catch (error) {
    responderErro(res, error, `Não foi possível excluir ${entidade.toLowerCase()}.`)
  }
}
