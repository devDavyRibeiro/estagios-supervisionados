import { Router } from 'express'
import {
    atualizarSenha,
  atualizarUsuario,
  buscarUsuario,
  criarUsuario,
  excluirUsuario,
  listarUsuarios,
  loginUsuario,
} from '../controllers/usuario.controller.js'
import { autenticarJWT } from '../middlewares/auth.middleware.js'

export const usuarioRouter = Router()

// Cadastro e login são públicos.
usuarioRouter.post('/login', loginUsuario)
usuarioRouter.route('/')
  .post(criarUsuario)

// As consultas, alterações e exclusões exigem um JWT válido.
usuarioRouter.use(autenticarJWT)

usuarioRouter.get('/', listarUsuarios)

usuarioRouter.route('/:id')
  .get(buscarUsuario)
  .put(atualizarUsuario)
  .patch(atualizarSenha)
  .delete(excluirUsuario)
