import { HttpClient } from '@angular/common/http'
import { Injectable, computed, inject, signal } from '@angular/core'
import { tap } from 'rxjs'
import type { Observable } from 'rxjs'
import { environment } from '../../environments/environment'

export interface UsuarioSessao {
  id: number
  nome: string
  email: string
  perfil: string
  ativo: boolean
}

interface Sessao {
  token: string
  usuario: UsuarioSessao
}

interface RespostaLogin extends Sessao {}

const CHAVE_SESSAO = 'estagios-supervisionados.sessao'

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient)
  private readonly sessao = signal<Sessao | null>(this.carregarSessao())

  readonly usuario = computed(() => this.sessao()?.usuario ?? null)
  readonly token = computed(() => this.sessao()?.token ?? null)
  readonly autenticado = computed(() => Boolean(this.token()))

  entrar(email: string, senha: string): Observable<RespostaLogin> {
    return this.http.post<RespostaLogin>(`${environment.apiUrl}/usuarios/login`, {
      email,
      senha_hash: senha,
    }).pipe(tap((resposta) => {
      this.sessao.set(resposta)
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(resposta))
      }
    }))
  }

  sair(): void {
    this.sessao.set(null)
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(CHAVE_SESSAO)
  }

  isGestor(): boolean {
    const perfil = this.usuario()?.perfil.trim().toUpperCase()
    return perfil === 'ADM' || perfil === 'ADMIN' || perfil === 'ADMINISTRADOR'
      || perfil === 'SEC' || perfil === 'SECRETARIA'
  }

  isAluno(): boolean {
    const perfil = this.usuario()?.perfil.trim().toUpperCase()
    return perfil === 'ALU' || perfil === 'ALUNO'
  }

  isSecretaria(): boolean {
    const perfil = this.usuario()?.perfil.trim().toUpperCase()
    return perfil === 'SEC' || perfil === 'SECRETARIA'
  }

  isDirecao(): boolean {
    return this.usuario()?.perfil.trim().toUpperCase() === 'DIR'
  }

  isAvaliadorAcademico(): boolean {
    const perfil = this.usuario()?.perfil.trim().toUpperCase()
    return perfil === 'PROF' || perfil === 'COORD'
  }

  nomePerfil(): string {
    const perfil = this.usuario()?.perfil.trim().toUpperCase()
    const nomes: Record<string, string> = {
      ADM: 'Administrador',
      ADMIN: 'Administrador',
      ADMINISTRADOR: 'Administrador',
      SEC: 'Secretaria',
      SECRETARIA: 'Secretaria',
      ALU: 'Aluno',
      ALUNO: 'Aluno',
      PROF: 'Professor',
      COORD: 'Coordenação',
      DIR: 'Direção',
    }
    return perfil ? nomes[perfil] ?? perfil : 'Visitante'
  }

  private carregarSessao(): Sessao | null {
    if (typeof sessionStorage === 'undefined') return null
    const armazenada = sessionStorage.getItem(CHAVE_SESSAO)
    if (!armazenada) return null

    try {
      const valor: unknown = JSON.parse(armazenada)
      if (typeof valor !== 'object' || valor === null || !('token' in valor) || !('usuario' in valor)) {
        sessionStorage.removeItem(CHAVE_SESSAO)
        return null
      }

      const sessao = valor as Partial<Sessao>
      if (
        typeof sessao.token !== 'string'
        || typeof sessao.usuario !== 'object'
        || sessao.usuario === null
        || typeof sessao.usuario.id !== 'number'
        || typeof sessao.usuario.nome !== 'string'
        || typeof sessao.usuario.email !== 'string'
        || typeof sessao.usuario.perfil !== 'string'
      ) {
        sessionStorage.removeItem(CHAVE_SESSAO)
        return null
      }

      return sessao as Sessao
    } catch {
      sessionStorage.removeItem(CHAVE_SESSAO)
      return null
    }
  }
}
