import { Router } from 'express'
import {
  atualizarCurso,
  buscarCurso,
  criarCurso,
  excluirCurso,
  listarCursos,
} from '../controllers/curso.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import { validarAtualizacaoCurso, validarCriacaoCurso } from '../middlewares/curso.middleware.js'

export const cursoRouter = Router()
cursoRouter.use(autenticarJWT, autorizarPerfis('ADM', 'SEC'))
cursoRouter.route('/')
  .get(listarCursos)
  .post(validarCriacaoCurso, criarCurso)
cursoRouter.route('/:id')
  .get(buscarCurso)
  .put(validarAtualizacaoCurso, atualizarCurso)
  .delete(excluirCurso)
