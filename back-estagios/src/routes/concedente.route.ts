import { Router } from 'express'
import {
  atualizarConcedente,
  buscarConcedente,
  criarConcedente,
  excluirConcedente,
  listarConcedentes,
} from '../controllers/concedente.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import {
  validarAtualizacaoConcedente,
  validarCriacaoConcedente,
} from '../middlewares/concedente.middleware.js'

export const concedenteRouter = Router()
concedenteRouter.use(autenticarJWT)

concedenteRouter.route('/')
.get(listarConcedentes)
.post(validarCriacaoConcedente, criarConcedente)

concedenteRouter.route('/:id')
.get(buscarConcedente)
.put(validarAtualizacaoConcedente, atualizarConcedente)

concedenteRouter.use(autorizarPerfis('ADM', 'SEC'))

concedenteRouter.route('/:id')
  .delete(excluirConcedente)
