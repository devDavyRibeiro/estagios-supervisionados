import { Router } from 'express'
import {
  anexarDocumento,
  buscarMinhaSolicitacao,
  criarSolicitacao,
  criarSolicitacaoEquivalenciaEquiparacao,
  enviarSolicitacao,
  listarMinhasSolicitacoes,
} from '../controllers/solicitacao.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import { validarSchema } from '../middlewares/validar-schema.middleware.js'
import { receberDocumento } from '../middlewares/upload-documento.middleware.js'
import { validarIdSolicitacao, validarTitularidadeUpload } from '../middlewares/solicitacao.middleware.js'
import {
  criarSolicitacaoEquivalenciaEquiparacaoSchema,
  criarSolicitacaoSchema,
} from '../schemas/solicitacao.schema.js'

export const solicitacaoRouter = Router()
solicitacaoRouter.use(autenticarJWT, autorizarPerfis('ALU'))
solicitacaoRouter.post('/', validarSchema(criarSolicitacaoSchema), criarSolicitacao)
solicitacaoRouter.post(
  '/equivalencia-equiparacao',
  validarSchema(criarSolicitacaoEquivalenciaEquiparacaoSchema),
  criarSolicitacaoEquivalenciaEquiparacao,
)
solicitacaoRouter.post(
  '/:id/documentos',
  validarIdSolicitacao,
  validarTitularidadeUpload,
  receberDocumento,
  anexarDocumento,
)
solicitacaoRouter.post('/:id/enviar', validarIdSolicitacao, enviarSolicitacao)
solicitacaoRouter.get('/minhas', listarMinhasSolicitacoes)
solicitacaoRouter.get('/:id', validarIdSolicitacao, buscarMinhaSolicitacao)
