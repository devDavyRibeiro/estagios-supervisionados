import type { RequestHandler } from 'express'
import { ConcedenteModel } from '../models/Concedente.js'

function normalizarPerfil(perfil: string | undefined): string | undefined {
  const valor = perfil?.trim().toUpperCase()
  if (valor === 'ALUNO') return 'ALU'
  if (valor === 'ADMIN' || valor === 'ADMINISTRADOR') return 'ADM'
  if (valor === 'SECRETARIA') return 'SEC'
  return valor
}

export const validarTitularidadeAtualizacaoConcedente: RequestHandler = async (req, res, next) => {
  const usuario = res.locals.usuarioAutenticado as { id: number; perfil?: string } | undefined
  const perfil = normalizarPerfil(usuario?.perfil)
  if (perfil === 'ADM' || perfil === 'SEC') {
    next()
    return
  }
  if (perfil !== 'ALU' || !usuario) {
    res.status(403).json({ erro: 'Seu perfil não tem permissão para atualizar concedentes.' })
    return
  }

  const parametroId = req.params.id
  if (typeof parametroId !== 'string' || !/^[1-9]\d*$/.test(parametroId)) {
    next()
    return
  }

  const id = Number(parametroId)
  if (!Number.isSafeInteger(id)) {
    next()
    return
  }

  try {
    const concedente = await ConcedenteModel.findByPk(id)
    if (concedente && concedente.criado_por !== usuario.id) {
      res.status(403).json({ erro: 'Você só pode editar concedentes criadas por você.' })
      return
    }
    next()
  } catch (error) {
    console.error('Não foi possível validar a titularidade da concedente.', error)
    res.status(500).json({ erro: 'Não foi possível validar a titularidade da concedente.' })
  }
}
