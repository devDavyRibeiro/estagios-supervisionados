import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import type { Subscription } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type {
  DossieFormalizacao,
  DocumentoDossiePae,
  HistoricoFormalizacao,
  ParecerFormalizacao,
  RespostaFormalizacao,
  SolicitacaoFilaAssinatura,
} from '../core/api.types'

const avisoLegal = 'Atenção: A assinatura realizada nesta etapa possui caráter estritamente demonstrativo/acadêmico no âmbito deste protótipo e não substitui a assinatura eletrônica oficial ou integração com o SEI.'
const observacoesPadrao = 'Ciência e assinatura simulada registradas pela Direção.'

@Component({
  selector: 'app-formalizacao-direcao-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './formalizacao-direcao.page.html',
})
export class FormalizacaoDirecaoPage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly sanitizer = inject(DomSanitizer)
  private routeSubscription: Subscription | null = null
  private requestSubscription: Subscription | null = null
  private documentSubscription: Subscription | null = null
  private arquivoUrl: string | null = null

  readonly fila = signal<SolicitacaoFilaAssinatura[]>([])
  readonly dossie = signal<DossieFormalizacao | null>(null)
  readonly solicitacaoId = signal<number | null>(null)
  readonly carregando = signal(true)
  readonly enviando = signal(false)
  readonly documentoCarregando = signal<number | null>(null)
  readonly mostrarConfirmacao = signal(false)
  readonly observacoes = signal(observacoesPadrao)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly pdfUrl = signal<SafeResourceUrl | null>(null)
  readonly nomePdf = signal('')
  readonly avisoLegal = avisoLegal

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const rawId = params.get('id')
      if (rawId === null) {
        this.solicitacaoId.set(null)
        this.dossie.set(null)
        this.carregarFila()
        return
      }

      const id = Number(rawId)
      if (!Number.isSafeInteger(id) || id < 1) {
        this.erro.set('O identificador da solicitação é inválido.')
        this.carregando.set(false)
        return
      }
      this.carregarDossie(id)
    })
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe()
    this.requestSubscription?.unsubscribe()
    this.documentSubscription?.unsubscribe()
    this.fecharPdf()
  }

  carregarFila(): void {
    this.requestSubscription?.unsubscribe()
    this.erro.set('')
    this.carregando.set(true)
    this.requestSubscription = this.api.get<SolicitacaoFilaAssinatura[]>(
      '/solicitacoes/fila-assinatura',
    ).subscribe({
      next: (fila) => {
        this.fila.set(fila)
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila de formalização.'))
        this.carregando.set(false)
      },
    })
  }

  carregarDossie(id: number): void {
    this.requestSubscription?.unsubscribe()
    this.documentSubscription?.unsubscribe()
    this.fecharPdf()
    this.solicitacaoId.set(id)
    this.dossie.set(null)
    this.erro.set('')
    this.carregando.set(true)
    this.requestSubscription = this.api.get<DossieFormalizacao>(
      `/solicitacoes/${id}/dossie-consolidado`,
    ).subscribe({
      next: (dossie) => {
        this.dossie.set(dossie)
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar o dossiê para formalização.'))
        this.carregando.set(false)
      },
    })
  }

  aprovacoesSecretaria(): HistoricoFormalizacao[] {
    return (this.dossie()?.historico_status ?? []).filter((registro) =>
      registro.status_anterior === 'Em conferência'
      && registro.status_novo === 'Em análise acadêmica'
      && registro.autor?.perfil === 'SEC')
  }

  pareceresFavoraveis(): ParecerFormalizacao[] {
    return (this.dossie()?.pareceres ?? []).filter((parecer) =>
      parecer.resultado === 'Deferido'
      && ['PROF', 'COORD'].includes(parecer.avaliador?.perfil ?? ''))
  }

  atualizarObservacoes(event: Event): void {
    this.observacoes.set((event.target as HTMLTextAreaElement).value)
  }

  abrirPdf(documento: DocumentoDossiePae): void {
    const id = this.solicitacaoId()
    if (!id || !documento.url_acesso || this.enviando()) return

    this.documentSubscription?.unsubscribe()
    this.fecharPdf()
    this.erro.set('')
    this.documentoCarregando.set(documento.id)
    this.documentSubscription = this.api.getBlob(
      `/solicitacoes/${id}/documentos/${documento.id}/arquivo-formalizacao`,
    ).subscribe({
      next: (arquivo) => {
        this.arquivoUrl = URL.createObjectURL(arquivo)
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.arquivoUrl))
        this.nomePdf.set(documento.nome_arquivo)
        this.documentoCarregando.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível abrir o documento PDF.'))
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

  abrirConfirmacao(): void {
    if (!this.podeFormalizar()) return
    this.erro.set('')
    this.mostrarConfirmacao.set(true)
  }

  cancelarConfirmacao(): void {
    if (!this.enviando()) this.mostrarConfirmacao.set(false)
  }

  podeFormalizar(): boolean {
    return this.dossie()?.status === 'Aguardando assinatura'
      && this.observacoes().trim().length > 0
      && !this.enviando()
  }

  confirmarFormalizacao(): void {
    const id = this.solicitacaoId()
    if (!id || !this.podeFormalizar()) return

    this.erro.set('')
    this.sucesso.set('')
    this.enviando.set(true)
    this.api.post<RespostaFormalizacao>(`/solicitacoes/${id}/formalizar`, {
      observacoes: this.observacoes().trim(),
    }).subscribe({
      next: (resposta) => {
        this.enviando.set(false)
        this.mostrarConfirmacao.set(false)
        this.sucesso.set(`${resposta.simulacao.aviso} Status final: ${resposta.status}.`)
        void this.router.navigate(['/formalizacao-direcao'])
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível concluir a formalização simulada.'))
        this.enviando.set(false)
      },
    })
  }

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }
}
