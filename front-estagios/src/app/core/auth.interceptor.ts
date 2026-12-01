import { inject } from '@angular/core'
import { HttpErrorResponse } from '@angular/common/http'
import type { HttpInterceptorFn } from '@angular/common/http'
import { catchError, throwError } from 'rxjs'
import { AuthService } from './auth.service'

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).token()
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request

  return next(authorizedRequest).pipe(catchError((error: unknown) => {
    const status = error instanceof HttpErrorResponse ? error.status : 'desconhecido'
    console.error(`[API] ${request.method} ${request.url} falhou (status ${status}).`)
    return throwError(() => error)
  }))
}
