import { inject } from '@angular/core'
import type { CanActivateFn } from '@angular/router'
import { Router } from '@angular/router'
import { AuthService } from './auth.service'

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService)
  const router = inject(Router)
  return auth.autenticado()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
}

export const loginGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  return auth.autenticado() ? inject(Router).createUrlTree(['/dashboard']) : true
}

export const gestorGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  const router = inject(Router)
  if (auth.isGestor()) return true
  return router.createUrlTree([auth.isAluno() ? '/solicitacoes' : '/dashboard'])
}

export const alunoGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  const router = inject(Router)
  return auth.isAluno() ? true : router.createUrlTree(['/dashboard'])
}

export const secretariaGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  const router = inject(Router)
  return auth.isSecretaria()
    ? true
    : router.createUrlTree([auth.isAluno() ? '/solicitacoes' : '/dashboard'])
}

export const direcaoGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  const router = inject(Router)
  return auth.isDirecao()
    ? true
    : router.createUrlTree([auth.isAluno() ? '/solicitacoes' : '/dashboard'])
}

export const avaliadorAcademicoGuard: CanActivateFn = () => {
  const auth = inject(AuthService)
  const router = inject(Router)
  return auth.isAvaliadorAcademico()
    ? true
    : router.createUrlTree([auth.isAluno() ? '/solicitacoes' : '/dashboard'])
}
