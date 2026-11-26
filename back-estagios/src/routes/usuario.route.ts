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
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import {
  validarAtualizacaoSenhaUsuario,
  validarAtualizacaoUsuario,
  validarCriacaoUsuario,
  validarLoginUsuario,
} from '../middlewares/usuario.middleware.js'

export const usuarioRouter = Router()

// Cadastro e login são públicos.
usuarioRouter.post('/login', validarLoginUsuario, loginUsuario)

// As consultas, alterações e exclusões exigem um JWT válido.
usuarioRouter.use(autenticarJWT,autorizarPerfis('ADM','SEC'))

usuarioRouter.route('/').post(validarCriacaoUsuario, criarUsuario)
usuarioRouter.get('/', listarUsuarios)

usuarioRouter.route('/:id')
  .get(buscarUsuario)
  .put(validarAtualizacaoUsuario, atualizarUsuario)
  .patch(validarAtualizacaoSenhaUsuario, atualizarSenha)
  .delete(excluirUsuario)
