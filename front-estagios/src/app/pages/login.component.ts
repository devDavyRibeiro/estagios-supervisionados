import { Component, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { mensagemErro } from '../core/api-error'
import { AuthService } from '../core/auth.service'

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder)
  private readonly auth = inject(AuthService)
  private readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)

  readonly enviando = signal(false)
  readonly erro = signal('')
  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  })

  entrar(): void {
    this.erro.set('')
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }

    this.enviando.set(true)
    const { email, senha } = this.form.getRawValue()
    this.auth.entrar(email, senha).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl')
        const destino = returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
          ? returnUrl
          : '/dashboard'
        void this.router.navigateByUrl(destino)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível entrar. Confira seus dados.'))
        this.enviando.set(false)
      },
    })
  }
}
