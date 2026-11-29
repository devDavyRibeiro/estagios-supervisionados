import { Component, OnInit, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { forkJoin } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type { Concedente, DocumentoSolicitacao, HistoricoSolicitacao, Solicitacao } from '../core/api.types'

interface SolicitacaoDetalhe extends Solicitacao {
  documentos: DocumentoSolicitacao[]
  historico_status: HistoricoSolicitacao[]
}

interface CriarResposta {
  id: number
}

@Component({
  selector: 'app-solicitacoes',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './solicitacoes.component.html',
})
export class SolicitacoesComponent implements OnInit {
  private readonly api = inject(ApiService)
  private readonly formBuilder = inject(FormBuilder)

  readonly concedentes = signal<Concedente[]>([])
  readonly solicitacoes = signal<Solicitacao[]>([])
  readonly selecionada = signal<SolicitacaoDetalhe | null>(null)
  readonly mostrarCriacao = signal(false)
  readonly carregando = signal(true)
  readonly carregandoDetalhe = signal(false)
  readonly enviando = signal(false)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly tipoDocumento = signal<'TCE' | 'PAE'>('TCE')
  readonly arquivoSelecionado = signal<File | null>(null)
  readonly modoConcedente = signal<'nova' | 'existente'>('nova')
  readonly formulario = this.formBuilder.group({
    concedente_id: this.formBuilder.control<number | null>(null),
    responsavel_seguro: this.formBuilder.nonNullable.control('Concedente', Validators.required),
  })
  readonly formularioConcedente = this.formBuilder.nonNullable.group({
    razao_social: ['', [Validators.required, Validators.maxLength(150)]],
    identificador: ['', [Validators.required, Validators.maxLength(50)]],
    contato: ['', [Validators.required, Validators.maxLength(100)]],
    situacao_convenio_declarada: ['', [Validators.required, Validators.maxLength(50)]],
  })

  ngOnInit(): void {
    this.carregar()
  }

  alternarCriacao(): void {
    this.erro.set('')
    this.sucesso.set('')
    this.mostrarCriacao.update((value) => !value)
  }

  definirModoConcedente(modo: 'nova' | 'existente'): void {
    this.modoConcedente.set(modo)
    this.erro.set('')
    if (modo === 'nova') this.formulario.controls.concedente_id.setErrors(null)
  }

  criar(): void {
    this.erro.set('')
    this.sucesso.set('')
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched()
      return
    }

    const dados = this.formulario.getRawValue()
    if (this.modoConcedente() === 'nova') {
      if (this.formularioConcedente.invalid) {
        this.formularioConcedente.markAllAsTouched()
        return
      }

      this.enviando.set(true)
      this.api.post<Concedente>('/concedentes', this.formularioConcedente.getRawValue()).subscribe({
        next: (concedente) => {
          this.concedentes.update((atuais) => [...atuais, concedente])
          this.formulario.controls.concedente_id.setValue(concedente.id)
          this.definirModoConcedente('existente')
          this.registrarSolicitacao(concedente.id, true)
        },
        error: (error: unknown) => {
          this.erro.set(mensagemErro(error, 'Não foi possível cadastrar a concedente.'))
          this.enviando.set(false)
        },
      })
      return
    }

    if (dados.concedente_id === null) {
      this.formulario.controls.concedente_id.setErrors({ required: true })
      this.formulario.controls.concedente_id.markAsTouched()
      return
    }

    this.enviando.set(true)
    this.registrarSolicitacao(dados.concedente_id, false)
  }

  private registrarSolicitacao(concedenteId: number, concedenteCriada: boolean): void {
    const responsavelSeguro = this.formulario.getRawValue().responsavel_seguro
    const dados = { concedente_id: concedenteId, responsavel_seguro: responsavelSeguro }
    this.enviando.set(true)
    this.api.post<CriarResposta>('/solicitacoes', dados).subscribe({
      next: (resposta) => {
        this.enviando.set(false)
        this.mostrarCriacao.set(false)
        this.formulario.reset({ concedente_id: null, responsavel_seguro: 'Concedente' })
        this.formularioConcedente.reset()
        this.modoConcedente.set('nova')
        this.sucesso.set('Rascunho criado. Agora anexe o TCE e o PAE.')
        this.carregar(resposta.id)
      },
      error: (error: unknown) => {
        this.erro.set(concedenteCriada
          ? `A concedente foi cadastrada, mas a solicitação não foi criada. ${mensagemErro(error, 'Tente novamente selecionando a concedente cadastrada.')}`
          : mensagemErro(error, 'Não foi possível criar a solicitação.'))
        this.enviando.set(false)
      },
    })
  }

  selecionar(id: number): void {
    this.erro.set('')
    this.sucesso.set('')
    this.carregarDetalhe(id)
  }

  alterarTipo(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value
    if (valor === 'TCE' || valor === 'PAE') this.tipoDocumento.set(valor)
  }

  selecionarArquivo(event: Event): void {
    const input = event.target as HTMLInputElement
    this.arquivoSelecionado.set(input.files?.[0] ?? null)
  }

  anexar(input: HTMLInputElement): void {
    const solicitacao = this.selecionada()
    const arquivo = this.arquivoSelecionado()
    if (!solicitacao || !arquivo) {
      this.erro.set('Escolha um arquivo PDF antes de anexar.')
      return
    }

    const formData = new FormData()
    formData.append('tipo', this.tipoDocumento())
    formData.append('arquivo', arquivo)
    this.erro.set('')
    this.sucesso.set('')
    this.enviando.set(true)
    this.api.post<DocumentoSolicitacao>(`/solicitacoes/${solicitacao.id}/documentos`, formData).subscribe({
      next: () => {
        input.value = ''
        this.arquivoSelecionado.set(null)
        this.enviando.set(false)
        this.sucesso.set(`${this.tipoDocumento()} anexado com sucesso.`)
        this.carregarDetalhe(solicitacao.id)
        this.carregarLista()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível anexar o documento.'))
        this.enviando.set(false)
      },
    })
  }

  enviar(): void {
    const solicitacao = this.selecionada()
    if (!solicitacao || !this.possuiDocumentosObrigatorios(solicitacao)) return

    this.erro.set('')
    this.sucesso.set('')
    this.enviando.set(true)
    this.api.post<Solicitacao>(`/solicitacoes/${solicitacao.id}/enviar`, {}).subscribe({
      next: () => {
        this.enviando.set(false)
        this.sucesso.set('Solicitação enviada para conferência da Secretaria.')
        this.carregarDetalhe(solicitacao.id)
        this.carregarLista()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível enviar a solicitação.'))
        this.enviando.set(false)
      },
    })
  }

  podeAnexar(solicitacao: SolicitacaoDetalhe): boolean {
    return solicitacao.status === 'Rascunho' || solicitacao.status === 'Aguardando correção'
  }

  possuiDocumentosObrigatorios(solicitacao: SolicitacaoDetalhe): boolean {
    const tipos = new Set(solicitacao.documentos.map((documento) => documento.tipo))
    return tipos.has('TCE') && tipos.has('PAE')
  }

  nomeConcedente(id: number): string {
    return this.concedentes().find((concedente) => concedente.id === id)?.razao_social ?? `Concedente #${id}`
  }

  formatarData(valor: string | null | undefined): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR')
  }

  private carregar(selecionarId?: number): void {
    this.carregando.set(true)
    this.erro.set('')
    forkJoin({
      concedentes: this.api.get<Concedente[]>('/concedentes'),
      solicitacoes: this.api.get<Solicitacao[]>('/solicitacoes/minhas'),
    }).subscribe({
      next: ({ concedentes, solicitacoes }) => {
        this.concedentes.set(concedentes)
        this.solicitacoes.set(solicitacoes)
        this.carregando.set(false)
        const id = selecionarId ?? this.selecionada()?.id ?? solicitacoes[0]?.id
        if (id && solicitacoes.some((item) => item.id === id)) this.carregarDetalhe(id)
        else this.selecionada.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar as solicitações.'))
        this.carregando.set(false)
      },
    })
  }

  private carregarLista(): void {
    this.api.get<Solicitacao[]>('/solicitacoes/minhas').subscribe({
      next: (solicitacoes) => this.solicitacoes.set(solicitacoes),
      error: (error: unknown) => this.erro.set(mensagemErro(error, 'Não foi possível atualizar a lista.')),
    })
  }

  private carregarDetalhe(id: number): void {
    this.carregandoDetalhe.set(true)
    this.api.get<SolicitacaoDetalhe>(`/solicitacoes/${id}`).subscribe({
      next: (solicitacao) => {
        this.selecionada.set(solicitacao)
        this.carregandoDetalhe.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os detalhes da solicitação.'))
        this.carregandoDetalhe.set(false)
      },
    })
  }
}
