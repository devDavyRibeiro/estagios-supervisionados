import { DatePipe } from '@angular/common'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, RouterLink } from '@angular/router'
import type { Subscription } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type {
  DocumentoDossieRelatorio,
  DossieRelatorio,
  ParecerRelatorio,
  SolicitacaoFilaAvaliacaoRelatorio,
} from '../core/api.types'

type DecisaoRelatorio = 'APROVAR' | 'DEVOLVER'

@Component({
  selector: 'app-avaliacao-relatorio',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './avaliacao-relatorio.component.html',
})
export class AvaliacaoRelatorioComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly sanitizer = inject(DomSanitizer)
  private filaSubscription: Subscription | null = null
  private dossieSubscription: Subscription | null = null
  private arquivoSubscription: Subscription | null = null
  private parecerSubscription: Subscription | null = null
  private arquivoUrl: string | null = null

  readonly fila = signal<SolicitacaoFilaAvaliacaoRelatorio[]>([])
  readonly solicitacaoId = signal<number | null>(null)
  readonly dossie = signal<DossieRelatorio | null>(null)
  readonly justificativa = signal('')
  readonly decisaoPendente = signal<DecisaoRelatorio | null>(null)
  readonly carregandoFila = signal(true)
  readonly carregandoDossie = signal(false)
  readonly enviandoParecer = signal(false)
  readonly documentoCarregando = signal<number | null>(null)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly pdfUrl = signal<SafeResourceUrl | null>(null)
  readonly nomePdf = signal('')

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id')
    if (rawId !== null) {
      const id = Number(rawId)
      if (!Number.isSafeInteger(id) || id < 1) {
        this.erro.set('O identificador da solicitação é inválido.')
        this.carregandoFila.set(false)
        return
      }
      this.solicitacaoId.set(id)
    }
    this.carregarFila()
  }

  ngOnDestroy(): void {
    this.filaSubscription?.unsubscribe()
    this.dossieSubscription?.unsubscribe()
    this.arquivoSubscription?.unsubscribe()
    this.parecerSubscription?.unsubscribe()
    this.fecharPdf()
  }

  carregarFila(): void {
    this.filaSubscription?.unsubscribe()
    this.carregandoFila.set(true)
    this.erro.set('')
    this.filaSubscription = this.api.get<SolicitacaoFilaAvaliacaoRelatorio[]>(
      '/solicitacoes/fila-avaliacao-final',
    ).subscribe({
      next: (fila) => {
        this.fila.set(fila)
        this.carregandoFila.set(false)
        const id = this.solicitacaoId()
        if (id && fila.some((item) => item.id === id)) this.carregarDossie(id)
        else if (id) this.erro.set('A solicitação não está mais disponível para avaliação final.')
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila de relatórios finais.'))
        this.carregandoFila.set(false)
      },
    })
  }

  carregarDossie(id: number): void {
    this.dossieSubscription?.unsubscribe()
    this.arquivoSubscription?.unsubscribe()
    this.documentoCarregando.set(null)
    this.fecharPdf()
    this.erro.set('')
    this.carregandoDossie.set(true)
    this.dossieSubscription = this.api.get<DossieRelatorio>(
      `/solicitacoes/${id}/dossie-relatorio-final`,
    ).subscribe({
      next: (dossie) => {
        this.dossie.set(dossie)
        this.solicitacaoId.set(id)
        this.justificativa.set('')
        this.carregandoDossie.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar o dossiê do relatório final.'))
        this.carregandoDossie.set(false)
      },
    })
  }

  abrirPdf(documento: DocumentoDossieRelatorio): void {
    const id = this.solicitacaoId()
    if (!id || this.enviandoParecer()) return

    this.arquivoSubscription?.unsubscribe()
    this.fecharPdf()
    this.erro.set('')
    this.documentoCarregando.set(documento.id)
    this.arquivoSubscription = this.api.getBlob(
      `/solicitacoes/${id}/documentos/${documento.id}/arquivo-relatorio`,
    ).subscribe({
      next: (arquivo) => {
        this.arquivoUrl = URL.createObjectURL(arquivo)
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.arquivoUrl))
        this.nomePdf.set(documento.nome_arquivo)
        this.documentoCarregando.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível abrir o relatório final.'))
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

  atualizarJustificativa(event: Event): void {
    this.justificativa.set((event.target as HTMLTextAreaElement).value)
  }

  abrirConfirmacao(decisao: DecisaoRelatorio): void {
    if (this.justificativa().trim().length < 5 || this.enviandoParecer()) return
    this.erro.set('')
    this.decisaoPendente.set(decisao)
  }

  cancelarConfirmacao(): void {
    if (!this.enviandoParecer()) this.decisaoPendente.set(null)
  }

  confirmarParecer(): void {
    const id = this.solicitacaoId()
    const decisao = this.decisaoPendente()
    const justificativa = this.justificativa().trim()
    if (!id || !decisao || justificativa.length < 5) return

    this.erro.set('')
    this.sucesso.set('')
    this.enviandoParecer.set(true)
    this.parecerSubscription = this.api.post<{
      status: string
      parecer: ParecerRelatorio
    }>(`/solicitacoes/${id}/avaliar-relatorio`, { decisao, justificativa }).subscribe({
      next: (resultado) => {
        this.dossie.update((dossie) => dossie
          ? {
            ...dossie,
            status: resultado.status,
            pareceres: [...dossie.pareceres, resultado.parecer],
          }
          : dossie)
        this.fila.update((fila) => fila.filter((item) => item.id !== id))
        this.sucesso.set(decisao === 'APROVAR'
          ? 'Relatório homologado e estágio concluído.'
          : 'Relatório devolvido para adequação.')
        this.enviandoParecer.set(false)
        this.decisaoPendente.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível registrar o parecer técnico.'))
        this.enviandoParecer.set(false)
      },
    })
  }

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }
}
