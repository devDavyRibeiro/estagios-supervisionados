import { Component, inject, signal } from '@angular/core'
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router'
import { AuthService } from './core/auth.service'

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly auth = inject(AuthService)
  readonly menuOpen = signal(false)
  private readonly router = inject(Router)

  alternarMenu(): void {
    this.menuOpen.update((aberto) => !aberto)
  }

  fecharMenu(): void {
    this.menuOpen.set(false)
  }

  sair(): void {
    this.auth.sair()
    this.fecharMenu()
    void this.router.navigateByUrl('/login')
  }

  iniciais(nome: string): string {
    return nome.trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]?.toUpperCase() ?? '').join('')
  }
}
