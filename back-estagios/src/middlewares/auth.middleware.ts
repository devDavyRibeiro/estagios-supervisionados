import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'

export const autenticarJWT: RequestHandler = (req, res, next) => {
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    res.status(500).json({ erro: 'A autenticação não está configurada no servidor.' })
    return
  }

  const authorization = req.get('authorization')
  const [scheme, token, ...rest] = authorization?.trim().split(/\s+/) ?? []

  if (scheme?.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
    res.status(401).json({ erro: 'Envie um token JWT no cabeçalho Authorization: Bearer <token>.' })
    return
  }

  try {
    const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] })
    if (typeof payload === 'string' || !payload.sub) {
      res.status(401).json({ erro: 'Token inválido.' })
      return
    }

    const id = Number(payload.sub)
    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(401).json({ erro: 'Token inválido.' })
      return
    }

    res.locals.usuarioAutenticado = {
      id,
      perfil: typeof payload.perfil === 'string' ? payload.perfil : undefined,
    }
    next()
  } catch {
    res.status(401).json({ erro: 'Token inválido ou expirado.' })
  }
}

const perfisCadastroPermitidos = new Set([
  'ADM',
  'ADMIN',
  'ADMINISTRADOR',
  'SEC',
  'SECRETARIA',
  'PROF',
  'COORD',
  'DIR',
  'ALU',
])

export const autorizarPerfis: (...perfis: string[]) => RequestHandler = (...perfis) => {
  const permitidos = new Set(perfis.map((perfil) => perfil.toUpperCase()))
  return (_req, res, next) => {
    const usuario = res.locals.usuarioAutenticado as { perfil?: string } | undefined
    const perfil = usuario?.perfil?.trim().toUpperCase()
    const perfilCadastro = perfil === 'ADMIN' || perfil === 'ADMINISTRADOR' ? 'ADM'
      : perfil === 'SECRETARIA' ? 'SEC'
        : perfil === 'ALUNO' ? 'ALU' : perfil

    if (!perfil || !perfisCadastroPermitidos.has(perfilCadastro ?? '') || !permitidos.has(perfilCadastro ?? '')) {
      res.status(403).json({ erro: 'Seu perfil não tem permissão para acessar este recurso.' })
      return
    }

    next()
  }
}
