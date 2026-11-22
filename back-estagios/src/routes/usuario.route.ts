import { Router } from 'express'
import {
  atualizarUsuario,
  buscarUsuario,
  criarUsuario,
  excluirUsuario,
  listarUsuarios,
  loginUsuario,
} from '../controllers/usuario.controller.js'

export const usuarioRouter = Router()

usuarioRouter.route('/')
  .get(listarUsuarios)
  .post(criarUsuario)

usuarioRouter.post('/login', loginUsuario)

usuarioRouter.route('/:id')
  .get(buscarUsuario)
  .put(atualizarUsuario)
  .patch(atualizarUsuario)
  .delete(excluirUsuario)
