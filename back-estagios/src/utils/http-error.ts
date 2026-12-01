import type { Response } from 'express'
import { ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize'

export function responderErro(res: Response, error: unknown, mensagem: string): void {
  if (error instanceof UniqueConstraintError || error instanceof ForeignKeyConstraintError) {
    res.status(400).json({ erro: 'Os dados violam uma restrição de integridade do cadastro.' })
    return
  }

  console.error(mensagem, error)
  res.status(500).json({ erro: mensagem })
}
