import { resolve } from 'node:path'
import { unlink } from 'node:fs/promises'

export const diretorioUploadPrivado = resolve(process.env.UPLOAD_DIR ?? 'private-uploads')

export async function removerArquivoUpload(caminho: string): Promise<void> {
  try {
    await unlink(caminho)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return
    console.error('Não foi possível remover o arquivo de upload.', error)
  }
}
