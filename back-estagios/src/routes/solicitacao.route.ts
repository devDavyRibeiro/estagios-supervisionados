import { Router } from 'express'
import {
  anexarDocumento,
  anexarDocumentoCorrecao,
  avaliarSolicitacaoEquivalencia,
  avaliarSolicitacaoPae,
  buscarDossieFormalizacao,
  buscarDossieEquivalencia,
  buscarDossiePae,
  buscarPendencias,
  buscarMinhaSolicitacao,
  criarSolicitacao,
  criarSolicitacaoEquivalenciaEquiparacao,
  devolverSolicitacaoParaCorrecao,
  encaminharSolicitacaoParaAnalise,
  enviarSolicitacao,
  formalizarSolicitacao,
  indeferirSolicitacaoAdministrativamente,
  listarDocumentosConferencia,
  listarFilaConferencia,
  listarFilaAssinatura,
  listarFilaAnaliseAcademica,
  listarFilaEquivalenciaEquiparacao,
  listarMinhasSolicitacoes,
  reenviarSolicitacao,
  visualizarDocumentoAcademico,
  visualizarDocumentoConferencia,
  visualizarDocumentoEquivalencia,
  visualizarDocumentoFormalizacao,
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
  avaliarEquivalenciaSchema,
  criarSolicitacaoSchema,
  avaliarPaeSchema,
  formalizarSolicitacaoSchema,
  motivoTriagemSchema,
} from '../schemas/solicitacao.schema.js'

export const solicitacaoRouter = Router()

solicitacaoRouter.get(
  '/fila-assinatura',
  autenticarJWT,
  autorizarPerfis('DIR'),
  listarFilaAssinatura,
)
solicitacaoRouter.get(
  '/:id/dossie-consolidado',
  autenticarJWT,
  autorizarPerfis('DIR'),
  validarIdSolicitacao,
  buscarDossieFormalizacao,
)
solicitacaoRouter.get(
  '/:id/documentos/:documentoId/arquivo-formalizacao',
  autenticarJWT,
  autorizarPerfis('DIR'),
  validarIdSolicitacao,
  validarIdDocumento,
  visualizarDocumentoFormalizacao,
)
solicitacaoRouter.post(
  '/:id/formalizar',
  autenticarJWT,
  autorizarPerfis('DIR'),
  validarIdSolicitacao,
  validarSchema(formalizarSolicitacaoSchema),
  formalizarSolicitacao,
)

solicitacaoRouter.get(
  '/fila-analise-academica',
  autenticarJWT,
  autorizarPerfis('PROF', 'COORD'),
  listarFilaAnaliseAcademica,
)
solicitacaoRouter.get(
  '/:id/dossie-pae',
  autenticarJWT,
  autorizarPerfis('PROF', 'COORD'),
  validarIdSolicitacao,
  buscarDossiePae,
)
solicitacaoRouter.get(
  '/:id/documentos/:documentoId/arquivo-academico',
  autenticarJWT,
  autorizarPerfis('PROF', 'COORD'),
  validarIdSolicitacao,
  validarIdDocumento,
  visualizarDocumentoAcademico,
)
solicitacaoRouter.post(
  '/:id/parecer-pae',
  autenticarJWT,
  autorizarPerfis('PROF', 'COORD'),
  validarIdSolicitacao,
  validarSchema(avaliarPaeSchema),
  avaliarSolicitacaoPae,
)
solicitacaoRouter.get(
  '/fila-equivalencia-equiparacao',
  autenticarJWT,
  autorizarPerfis('COORD', 'PROF'),
  listarFilaEquivalenciaEquiparacao,
)
solicitacaoRouter.get(
  '/:id/dossie-equivalencia',
  autenticarJWT,
  autorizarPerfis('COORD', 'PROF'),
  validarIdSolicitacao,
  buscarDossieEquivalencia,
)
solicitacaoRouter.get(
  '/:id/documentos/:documentoId/arquivo-equivalencia',
  autenticarJWT,
  autorizarPerfis('COORD', 'PROF'),
  validarIdSolicitacao,
  validarIdDocumento,
  visualizarDocumentoEquivalencia,
)
solicitacaoRouter.post(
  '/:id/parecer-equivalencia',
  autenticarJWT,
  autorizarPerfis('COORD', 'PROF'),
  validarIdSolicitacao,
  validarSchema(avaliarEquivalenciaSchema),
  avaliarSolicitacaoEquivalencia,
)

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
