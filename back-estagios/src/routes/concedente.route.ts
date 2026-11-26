import { Router } from 'express'
import {
  atualizarConcedente,
  buscarConcedente,
  criarConcedente,
  excluirConcedente,
  listarConcedentes,
} from '../controllers/concedente.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'

export const concedenteRouter = Router()
concedenteRouter.use(autenticarJWT, autorizarPerfis('ADM', 'SEC'))
concedenteRouter.route('/')
  .get(listarConcedentes)
  .post(criarConcedente)
concedenteRouter.route('/:id')
  .get(buscarConcedente)
  .put(atualizarConcedente)
  .delete(excluirConcedente)
