import { DatePipe } from '@angular/common'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser'
import type { Subscription } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type { DocumentoConferencia, SolicitacaoFilaConferencia } from '../core/api.types'

@Component({
  selector: 'app-triagem',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './triagem.component.html',
})
export class TriagemComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly formBuilder = inject(FormBuilder)
  private readonly sanitizer = inject(DomSanitizer)
  private arquivoUrl: string | null = null
  private documentosSubscription: Subscription | null = null
  private arquivoSubscription: Subscription | null = null

  readonly fila = signal<SolicitacaoFilaConferencia[]>([])
  readonly selecionada = signal<SolicitacaoFilaConferencia | null>(null)
  readonly documentos = signal<DocumentoConferencia[]>([])
  readonly pdfUrl = signal<SafeResourceUrl | null>(null)
  readonly nomePdf = signal('')
  readonly documentoCarregando = signal<number | null>(null)
  readonly carregando = signal(true)
  readonly carregandoDocumentos = signal(false)
  readonly executandoAcao = signal(false)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly formulario = this.formBuilder.nonNullable.group({
    motivo: ['', [Validators.required, Validators.maxLength(2000)]],
  })

  ngOnInit(): void {
    this.carregarFila()
  }

  ngOnDestroy(): void {
    this.documentosSubscription?.unsubscribe()
    this.arquivoSubscription?.unsubscribe()
    this.fecharPdf()
  }

  carregarFila(): void {
    this.carregando.set(true)
    this.erro.set('')
    this.api.get<SolicitacaoFilaConferencia[]>('/solicitacoes/fila-conferencia').subscribe({
      next: (fila) => {
        this.fila.set(fila)
        this.carregando.set(false)
        const idSelecionado = this.selecionada()?.id
        if (idSelecionado && !fila.some((solicitacao) => solicitacao.id === idSelecionado)) {
          this.limparSelecao()
        }
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila de conferência.'))
        this.carregando.set(false)
      },
    })
  }

  selecionar(solicitacao: SolicitacaoFilaConferencia): void {
    this.documentosSubscription?.unsubscribe()
    this.arquivoSubscription?.unsubscribe()
    this.documentoCarregando.set(null)
    this.selecionada.set(solicitacao)
    this.documentos.set([])
    this.formulario.reset({ motivo: '' })
    this.erro.set('')
    this.sucesso.set('')
    this.fecharPdf()
    this.carregandoDocumentos.set(true)
    this.documentosSubscription = this.api.get<DocumentoConferencia[]>(
      `/solicitacoes/${solicitacao.id}/documentos-conferencia`,
    ).subscribe({
      next: (documentos) => {
        this.documentos.set(documentos)
        this.carregandoDocumentos.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os documentos da solicitação.'))
        this.carregandoDocumentos.set(false)
      },
    })
  }

  abrirPdf(documento: DocumentoConferencia): void {
    const solicitacao = this.selecionada()
    if (!solicitacao) return

    this.arquivoSubscription?.unsubscribe()
    this.fecharPdf()
    this.erro.set('')
    this.documentoCarregando.set(documento.id)
    this.arquivoSubscription = this.api.getBlob(
      `/solicitacoes/${solicitacao.id}/documentos/${documento.id}/arquivo`,
    ).subscribe({
      next: (arquivo) => {
        this.fecharPdf()
        this.arquivoUrl = URL.createObjectURL(arquivo)
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.arquivoUrl))
        this.nomePdf.set(documento.nome_arquivo)
        this.documentoCarregando.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível abrir o documento para conferência.'))
        this.documentoCarregando.set(null)
      },
    })
  }

  fecharPdf(): void {
    if (this.arquivoUrl) URL.revokeObjectURL(this.arquivoUrl)
    this.arquivoUrl = null
    this.pdfUrl.set(null)
    this.nomePdf.set('')
  }

  encaminhar(): void {
    this.executarAcao('encaminhar-analise', {}, 'Solicitação encaminhada para análise acadêmica.')
  }

  devolver(): void {
    this.executarAcaoComMotivo('devolver', 'Solicitação devolvida para correção.')
  }

  indeferir(): void {
    this.executarAcaoComMotivo('indeferir-administrativo', 'Solicitação indeferida.')
  }

  motivoInvalido(): boolean {
    const motivo = this.formulario.controls.motivo
    return motivo.touched && (motivo.invalid || motivo.value.trim().length < 5)
  }

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }

  private executarAcaoComMotivo(
    acao: 'devolver' | 'indeferir-administrativo',
    mensagem: string,
  ): void {
    const motivo = this.formulario.controls.motivo
    if (this.formulario.invalid || motivo.value.trim().length < 5) {
      this.formulario.markAllAsTouched()
      return
    }

    this.executarAcao(acao, { motivo: motivo.value.trim() }, mensagem)
  }

  private executarAcao(
    acao: 'encaminhar-analise' | 'devolver' | 'indeferir-administrativo',
    dados: Record<string, string>,
    mensagem: string,
  ): void {
    const solicitacao = this.selecionada()
    if (!solicitacao || this.executandoAcao()) return

    this.erro.set('')
    this.sucesso.set('')
    this.executandoAcao.set(true)
    this.api.post(
      `/solicitacoes/${solicitacao.id}/${acao}`,
      dados,
    ).subscribe({
      next: () => {
        this.executandoAcao.set(false)
        this.sucesso.set(mensagem)
        this.limparSelecao()
        this.carregarFila()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível concluir a triagem.'))
        this.executandoAcao.set(false)
      },
    })
  }

  private limparSelecao(): void {
    this.documentosSubscription?.unsubscribe()
    this.arquivoSubscription?.unsubscribe()
    this.documentoCarregando.set(null)
    this.selecionada.set(null)
    this.documentos.set([])
    this.formulario.reset({ motivo: '' })
    this.fecharPdf()
  }
}
