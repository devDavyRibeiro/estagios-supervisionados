import { Router } from 'express'
import {
  atualizarAluno,
  buscarAluno,
  criarAluno,
  excluirAluno,
  listarAlunos,
} from '../controllers/aluno.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'

export const alunoRouter = Router()
alunoRouter.use(autenticarJWT, autorizarPerfis('ADM', 'SEC'))
alunoRouter.route('/')
  .get(listarAlunos)
  .post(criarAluno)
alunoRouter.route('/:id')
  .get(buscarAluno)
  .put(atualizarAluno)
  .delete(excluirAluno)
