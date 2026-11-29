import { Router } from 'express'
import {
  anexarDocumento,
  anexarDocumentoCorrecao,
  buscarPendencias,
  buscarMinhaSolicitacao,
  criarSolicitacao,
  criarSolicitacaoEquivalenciaEquiparacao,
  devolverSolicitacaoParaCorrecao,
  encaminharSolicitacaoParaAnalise,
  enviarSolicitacao,
  indeferirSolicitacaoAdministrativamente,
  listarDocumentosConferencia,
  listarFilaConferencia,
  listarMinhasSolicitacoes,
  reenviarSolicitacao,
  visualizarDocumentoConferencia,
} from '../controllers/solicitacao.controller.js'
import { autenticarJWT, autorizarPerfis } from '../middlewares/auth.middleware.js'
import { validarSchema } from '../middlewares/validar-schema.middleware.js'
import { receberDocumento } from '../middlewares/upload-documento.middleware.js'
import {
  validarIdDocumento,
  validarIdSolicitacao,
  validarTitularidadeUpload,
  validarTitularidadeUploadCorrecao,
} from '../middlewares/solicitacao.middleware.js'
import {
  criarSolicitacaoEquivalenciaEquiparacaoSchema,
  criarSolicitacaoSchema,
  motivoTriagemSchema,
} from '../schemas/solicitacao.schema.js'

export const solicitacaoRouter = Router()

solicitacaoRouter.get(
  '/fila-conferencia',
  autenticarJWT,
  autorizarPerfis('SEC'),
  listarFilaConferencia,
)
solicitacaoRouter.get(
  '/:id/documentos-conferencia',
  autenticarJWT,
  autorizarPerfis('SEC'),
  validarIdSolicitacao,
  listarDocumentosConferencia,
)
solicitacaoRouter.get(
  '/:id/documentos/:documentoId/arquivo',
  autenticarJWT,
  autorizarPerfis('SEC'),
  validarIdSolicitacao,
  validarIdDocumento,
  visualizarDocumentoConferencia,
)
solicitacaoRouter.post(
  '/:id/encaminhar-analise',
  autenticarJWT,
  autorizarPerfis('SEC'),
  validarIdSolicitacao,
  encaminharSolicitacaoParaAnalise,
)
solicitacaoRouter.post(
  '/:id/devolver',
  autenticarJWT,
  autorizarPerfis('SEC'),
  validarIdSolicitacao,
  validarSchema(motivoTriagemSchema),
  devolverSolicitacaoParaCorrecao,
)
solicitacaoRouter.post(
  '/:id/indeferir-administrativo',
  autenticarJWT,
  autorizarPerfis('SEC'),
  validarIdSolicitacao,
  validarSchema(motivoTriagemSchema),
  indeferirSolicitacaoAdministrativamente,
)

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
solicitacaoRouter.get('/:id/pendencias', validarIdSolicitacao, buscarPendencias)
solicitacaoRouter.post(
  '/:id/documentos-correcao',
  validarIdSolicitacao,
  validarTitularidadeUploadCorrecao,
  receberDocumento,
  anexarDocumentoCorrecao,
)
solicitacaoRouter.post('/:id/reenviar', validarIdSolicitacao, reenviarSolicitacao)
solicitacaoRouter.post('/:id/enviar', validarIdSolicitacao, enviarSolicitacao)
solicitacaoRouter.get('/minhas', listarMinhasSolicitacoes)
solicitacaoRouter.get('/:id', validarIdSolicitacao, buscarMinhaSolicitacao)
