import { Component, OnInit, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { RouterLink } from '@angular/router'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type { Concedente } from '../core/api.types'

@Component({
  selector: 'app-perfil-aluno',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './perfil-aluno.component.html',
})
export class PerfilAlunoComponent implements OnInit {
  private readonly api = inject(ApiService)
  private readonly formBuilder = inject(FormBuilder)

  readonly concedentes = signal<Concedente[]>([])
  readonly selecionada = signal<Concedente | null>(null)
  readonly carregando = signal(true)
  readonly salvando = signal(false)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly formulario = this.formBuilder.nonNullable.group({
    razao_social: ['', [Validators.required, Validators.maxLength(150)]],
    identificador: ['', [Validators.required, Validators.maxLength(50)]],
    contato: ['', [Validators.required, Validators.maxLength(100)]],
    situacao_convenio_declarada: ['', [Validators.required, Validators.maxLength(50)]],
  })

  ngOnInit(): void {
    this.carregar()
  }

  editar(concedente: Concedente): void {
    this.erro.set('')
    this.sucesso.set('')
    this.selecionada.set(concedente)
    this.formulario.reset({
      razao_social: concedente.razao_social,
      identificador: concedente.identificador,
      contato: concedente.contato,
      situacao_convenio_declarada: concedente.situacao_convenio_declarada,
    })
  }

  salvar(): void {
    const concedente = this.selecionada()
    this.erro.set('')
    this.sucesso.set('')
    if (!concedente) return
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched()
      return
    }

    this.salvando.set(true)
    this.api.put<Concedente>(`/concedentes/${concedente.id}`, this.formulario.getRawValue()).subscribe({
      next: (atualizada) => {
        this.concedentes.update((atuais) =>
          atuais.map((item) => item.id === atualizada.id ? atualizada : item),
        )
        this.selecionada.set(atualizada)
        this.salvando.set(false)
        this.sucesso.set('Dados da concedente atualizados.')
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível atualizar a concedente.'))
        this.salvando.set(false)
      },
    })
  }

  private carregar(): void {
    this.carregando.set(true)
    this.erro.set('')
    this.api.get<Concedente[]>('/concedentes/minhas').subscribe({
      next: (concedentes) => {
        this.concedentes.set(concedentes)
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar as concedentes criadas por você.'))
        this.carregando.set(false)
      },
    })
  }
}
