import { mkdirSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { RequestHandler } from 'express'
import multer from 'multer'
import { enviarDocumentoSchema, enviarRelatorioSchema } from '../schemas/solicitacao.schema.js'
import { diretorioUploadPrivado, removerArquivoUpload } from '../utils/upload-file.js'

mkdirSync(diretorioUploadPrivado, { recursive: true })

class ArquivoPdfInvalidoError extends Error {}

async function possuiCabecalhoPdf(caminho: string): Promise<boolean> {
  const arquivo = await open(caminho, 'r')
  try {
    const cabecalho = Buffer.alloc(5)
    const { bytesRead } = await arquivo.read(cabecalho, 0, cabecalho.length, 0)
    return bytesRead === cabecalho.length && cabecalho.toString('ascii') === '%PDF-'
  } finally {
    await arquivo.close()
  }
}

const multerUpload = multer({
  storage: multer.diskStorage({
    destination: diretorioUploadPrivado,
    filename: (_req, _file, callback) => callback(null, `${randomUUID()}.pdf`),
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 1,
    parts: 2,
  },
  fileFilter: (_req, file, callback) => {
    const extensaoPdf = extname(file.originalname).toLowerCase() === '.pdf'
    if (file.mimetype !== 'application/pdf' || !extensaoPdf) {
      callback(new ArquivoPdfInvalidoError('Envie somente arquivos PDF.'))
      return
    }

    callback(null, true)
  },
})

function receberPdf(
  schema: typeof enviarDocumentoSchema | typeof enviarRelatorioSchema,
  mensagemTipoInvalido: string,
  mensagemArquivoObrigatorio: string,
): RequestHandler {
  return (req, res, next) => {
    multerUpload.single('arquivo')(req, res, async (error: unknown) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ erro: 'O arquivo excede o limite de 5 MB.' })
        return
      }

      const mensagem = error instanceof ArquivoPdfInvalidoError
        ? error.message
        : error instanceof multer.MulterError
          ? 'Upload inválido. Envie um único arquivo no campo arquivo.'
          : 'Não foi possível processar o arquivo enviado.'
      res.status(400).json({ erro: mensagem })
      return
    }

    const validacao = schema.safeParse(req.body)
    if (!validacao.success || !req.file) {
      if (req.file) await removerArquivoUpload(req.file.path)
      res.status(400).json({
        erro: !req.file ? mensagemArquivoObrigatorio : mensagemTipoInvalido,
        ...(validacao.success ? {} : { detalhes: validacao.error.flatten() }),
      })
      return
    }

    try {
      if (!await possuiCabecalhoPdf(req.file.path)) {
        await removerArquivoUpload(req.file.path)
        res.status(400).json({ erro: 'O conteúdo enviado não é um documento PDF válido.' })
        return
      }
    } catch (verificationError) {
      await removerArquivoUpload(req.file.path)
      console.error('Não foi possível verificar o arquivo PDF enviado.', verificationError)
      res.status(500).json({ erro: 'Não foi possível verificar o arquivo enviado.' })
      return
    }

    req.body = validacao.data
    next()
    })
  }
}

export const receberDocumento = receberPdf(
  enviarDocumentoSchema,
  'Tipo de documento inválido.',
  'O arquivo do documento é obrigatório.',
)

export const receberRelatorio = receberPdf(
  enviarRelatorioSchema,
  'Tipo de relatório inválido.',
  'O arquivo do relatório é obrigatório.',
)
