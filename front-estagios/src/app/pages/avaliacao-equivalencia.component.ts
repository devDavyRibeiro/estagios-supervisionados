import { DatePipe } from '@angular/common'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, RouterLink } from '@angular/router'
import type { Subscription } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type {
  DossieEquivalencia,
  DocumentoDossieEquivalencia,
  ParecerEquivalencia,
  ResultadoParecerEquivalencia,
  SolicitacaoFilaEquivalencia,
} from '../core/api.types'

const resultados: ResultadoParecerEquivalencia[] = [
  'Deferido Integralmente',
  'Deferido Parcialmente',
  'Indeferido',
]

@Component({
  selector: 'app-avaliacao-equivalencia',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './avaliacao-equivalencia.component.html',
})
export class AvaliacaoEquivalenciaComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly sanitizer = inject(DomSanitizer)
  private filaSubscription: Subscription | null = null
  private dossieSubscription: Subscription | null = null
  private arquivoSubscription: Subscription | null = null
  private arquivoUrl: string | null = null

  readonly resultados = resultados
  readonly fila = signal<SolicitacaoFilaEquivalencia[]>([])
  readonly solicitacaoId = signal<number | null>(null)
  readonly dossie = signal<DossieEquivalencia | null>(null)
  readonly resultado = signal<ResultadoParecerEquivalencia | null>(null)
  readonly horasReconhecidas = signal<number | null>(null)
  readonly justificativa = signal('')
  readonly carregandoFila = signal(true)
  readonly carregandoDossie = signal(false)
  readonly enviandoParecer = signal(false)
  readonly documentoCarregando = signal<number | null>(null)
  readonly mostrarConfirmacao = signal(false)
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
    this.fecharPdf()
  }

  carregarFila(): void {
    this.filaSubscription?.unsubscribe()
    this.carregandoFila.set(true)
    this.erro.set('')
    this.filaSubscription = this.api.get<SolicitacaoFilaEquivalencia[]>(
      '/solicitacoes/fila-equivalencia-equiparacao',
    ).subscribe({
      next: (fila) => {
        this.fila.set(fila)
        this.carregandoFila.set(false)
        const id = this.solicitacaoId()
        if (id && fila.some((item) => item.id === id)) this.carregarDossie(id)
        else if (id) this.erro.set('A solicitação não está mais disponível para avaliação de equivalência/equiparação.')
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila de equivalência/equiparação.'))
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
    this.dossieSubscription = this.api.get<DossieEquivalencia>(
      `/solicitacoes/${id}/dossie-equivalencia`,
    ).subscribe({
      next: (dossie) => {
        this.dossie.set(dossie)
        this.solicitacaoId.set(id)
        this.reiniciarFormulario()
        this.carregandoDossie.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar o dossiê da solicitação.'))
        this.carregandoDossie.set(false)
      },
    })
  }

  atualizarResultado(event: Event): void {
    const valor = (event.target as HTMLInputElement).value
    if (resultados.includes(valor as ResultadoParecerEquivalencia)) {
      this.resultado.set(valor as ResultadoParecerEquivalencia)
      if (valor !== 'Deferido Parcialmente') this.horasReconhecidas.set(null)
    }
  }

  atualizarHoras(event: Event): void {
    const valor = (event.target as HTMLInputElement).value
    this.horasReconhecidas.set(valor === '' ? null : Number(valor))
  }

  atualizarJustificativa(event: Event): void {
    this.justificativa.set((event.target as HTMLTextAreaElement).value)
  }

  podeSubmeter(): boolean {
    const item = this.dossie()
    const resultado = this.resultado()
    if (!item || !resultado || this.enviandoParecer()) return false
    if (this.justificativa().trim().length < 10) return false
    if (resultado !== 'Deferido Parcialmente') return true

    const horas = this.horasReconhecidas()
    return horas !== null
      && Number.isInteger(horas)
      && horas > 0
      && item.carga_horaria_solicitada !== null
      && horas <= item.carga_horaria_solicitada
  }

  abrirConfirmacao(): void {
    if (!this.podeSubmeter()) return
    this.erro.set('')
    this.mostrarConfirmacao.set(true)
  }

  cancelarConfirmacao(): void {
    if (!this.enviandoParecer()) this.mostrarConfirmacao.set(false)
  }

  confirmarParecer(): void {
    const id = this.solicitacaoId()
    const resultado = this.resultado()
    if (!id || !resultado || !this.podeSubmeter()) return

    const dados = {
      resultado,
      justificativa: this.justificativa().trim(),
      ...(resultado === 'Deferido Parcialmente'
        ? { horas_reconhecidas: this.horasReconhecidas() }
        : {}),
    }
    this.erro.set('')
    this.sucesso.set('')
    this.enviandoParecer.set(true)
    this.api.post<{ status: string; parecer: ParecerEquivalencia }>(
      `/solicitacoes/${id}/parecer-equivalencia`,
      dados,
    ).subscribe({
      next: (resposta) => {
        this.dossie.update((dossie) => dossie
          ? { ...dossie, status: resposta.status }
          : dossie)
        this.fila.update((fila) => fila.filter((item) => item.id !== id))
        this.sucesso.set(`Parecer registrado: ${resultado}.`)
        this.enviandoParecer.set(false)
        this.mostrarConfirmacao.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível registrar o parecer de equivalência/equiparação.'))
        this.enviandoParecer.set(false)
      },
    })
  }

  abrirPdf(documento: DocumentoDossieEquivalencia): void {
    const id = this.solicitacaoId()
    if (!id || !documento.url_acesso || this.enviandoParecer()) return

    this.arquivoSubscription?.unsubscribe()
    this.fecharPdf()
    this.erro.set('')
    this.documentoCarregando.set(documento.id)
    this.arquivoSubscription = this.api.getBlob(
      `/solicitacoes/${id}/documentos/${documento.id}/arquivo-equivalencia`,
    ).subscribe({
      next: (arquivo) => {
        this.arquivoUrl = URL.createObjectURL(arquivo)
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.arquivoUrl))
        this.nomePdf.set(documento.nome_arquivo)
        this.documentoCarregando.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível abrir o comprovante para avaliação.'))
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

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }

  private reiniciarFormulario(): void {
    this.resultado.set(null)
    this.horasReconhecidas.set(null)
    this.justificativa.set('')
    this.mostrarConfirmacao.set(false)
  }
}
