import { HttpErrorResponse } from '@angular/common/http'

export function mensagemErro(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback
  if (error.status === 0) return 'Não foi possível conectar à API. Verifique se o backend está em execução.'

  const body: unknown = error.error
  if (typeof body === 'object' && body !== null && 'erro' in body && typeof body.erro === 'string') {
    return body.erro
  }
  if (error.status === 401) return 'Sua sessão expirou. Entre novamente.'
  if (error.status === 403) return 'Seu perfil não tem permissão para esta operação.'
  return `${fallback} (HTTP ${error.status}).`
}
