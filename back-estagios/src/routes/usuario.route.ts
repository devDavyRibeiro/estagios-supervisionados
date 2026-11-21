import { Router } from 'express'
import {
  atualizarUsuario,
  buscarUsuario,
  criarUsuario,
  excluirUsuario,
  listarUsuarios,
} from '../controllers/usuario.controller.js'

export const usuarioRouter = Router()

usuarioRouter.route('/')
  .get(listarUsuarios)
  .post(criarUsuario)

usuarioRouter.route('/:id')
  .get(buscarUsuario)
  .put(atualizarUsuario)
  .patch(atualizarUsuario)
  .delete(excluirUsuario)
