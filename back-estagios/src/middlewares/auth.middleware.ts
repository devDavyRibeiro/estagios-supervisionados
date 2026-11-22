import type { RequestHandler } from 'express'
import { verify } from 'jsonwebtoken'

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
    const payload = verify(token, jwtSecret, { algorithms: ['HS256'] })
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
