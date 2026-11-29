import { Router } from 'express'
import {
  atualizarConcedente,
  buscarConcedente,
  criarConcedente,
  excluirConcedente,
  listarConcedentes,
  listarMinhasConcedentes,
} from '../controllers/concedente.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import { validarTitularidadeAtualizacaoConcedente } from '../middlewares/concedente-owner.middleware.js'
import {
  validarAtualizacaoConcedente,
  validarCriacaoConcedente,
} from '../middlewares/concedente.middleware.js'

export const concedenteRouter = Router()
concedenteRouter.use(autenticarJWT)

concedenteRouter.get('/minhas', listarMinhasConcedentes)
concedenteRouter.route('/')
.get(listarConcedentes)
.post(validarCriacaoConcedente, criarConcedente)

concedenteRouter.route('/:id')
.get(buscarConcedente)
.put(validarAtualizacaoConcedente, validarTitularidadeAtualizacaoConcedente, atualizarConcedente)

concedenteRouter.use(autorizarPerfis('ADM', 'SEC'))

concedenteRouter.route('/:id')
  .delete(excluirConcedente)
