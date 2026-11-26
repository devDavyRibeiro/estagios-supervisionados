import { Router } from 'express'
import {
  atualizarAluno,
  buscarAluno,
  criarAluno,
  excluirAluno,
  listarAlunos,
} from '../controllers/aluno.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import {
  validarAtualizacaoAluno,
  validarCriacaoAluno,
  validarFiltrosAluno,
} from '../middlewares/aluno.middleware.js'

export const alunoRouter = Router()
alunoRouter.use(autenticarJWT, autorizarPerfis('ADM', 'SEC'))
alunoRouter.route('/')
  .get(validarFiltrosAluno, listarAlunos)
  .post(validarCriacaoAluno, criarAluno)
alunoRouter.route('/:id')
  .get(buscarAluno)
  .put(validarAtualizacaoAluno, atualizarAluno)
  .delete(excluirAluno)
