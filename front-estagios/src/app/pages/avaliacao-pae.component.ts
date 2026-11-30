import { DatePipe } from '@angular/common'
import { HttpEventType } from '@angular/common/http'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, RouterLink } from '@angular/router'
import type { Subscription } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type {
  ChecklistPae,
  DossiePae,
  DocumentoDossiePae,
  ItemChecklistPae,
  ParecerPae,
  SolicitacaoFilaAnaliseAcademica,
} from '../core/api.types'
import { PaeChecklistFormComponent } from './pae-checklist-form.component'
import type { EstadoChecklistPae } from './pae-checklist-form.component'

type DecisaoPae = 'APROVAR' | 'DEVOLVER'

const itensChecklist: ItemChecklistPae[] = [
  'descricao_atividades',
  'tecnicas_ferramentas',
  'carga_horaria_vigencia',
  'compatibilidade_ppc',
  'alinhamento_datas_tce_pae',
  'perfil_concedente',
  'responsabilidade_seguro',
]

@Component({
  selector: 'app-avaliacao-pae',
  standalone: true,
  imports: [DatePipe, RouterLink, PaeChecklistFormComponent],
  templateUrl: './avaliacao-pae.component.html',
})
export class AvaliacaoPaeComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly sanitizer = inject(DomSanitizer)
  private filaSubscription: Subscription | null = null
  private dossieSubscription: Subscription | null = null
  private arquivoSubscription: Subscription | null = null
  private arquivoUrl: string | null = null

  readonly fila = signal<SolicitacaoFilaAnaliseAcademica[]>([])
  readonly solicitacaoId = signal<number | null>(null)
  readonly dossie = signal<DossiePae | null>(null)
  readonly checklist = signal<EstadoChecklistPae[]>(
    itensChecklist.map((item) => ({ item, conforme: null })),
  )
  readonly justificativa = signal('')
  readonly carregandoFila = signal(true)
  readonly carregandoDossie = signal(false)
  readonly enviandoParecer = signal(false)
  readonly documentoCarregando = signal<number | null>(null)
  readonly decisaoPendente = signal<DecisaoPae | null>(null)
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
    this.filaSubscription = this.api.get<SolicitacaoFilaAnaliseAcademica[]>(
      '/solicitacoes/fila-analise-academica',
    ).subscribe({
      next: (fila) => {
        this.fila.set(fila)
        this.carregandoFila.set(false)
        const id = this.solicitacaoId()
        if (id && fila.some((item) => item.id === id)) this.carregarDossie(id)
        else if (id) this.erro.set('A solicitação não está mais disponível para avaliação acadêmica.')
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila acadêmica.'))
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
    this.dossieSubscription = this.api.get<DossiePae>(`/solicitacoes/${id}/dossie-pae`).subscribe({
      next: (dossie) => {
        this.dossie.set(dossie)
        this.solicitacaoId.set(id)
        this.reiniciarChecklist()
        this.carregandoDossie.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar o dossiê do PAE.'))
        this.carregandoDossie.set(false)
      },
    })
  }

  abrirPdf(documento: DocumentoDossiePae): void {
    const id = this.solicitacaoId()
    if (!id || !documento.url_acesso || this.enviandoParecer()) return

    this.arquivoSubscription?.unsubscribe()
    this.fecharPdf()
    this.erro.set('')
    this.documentoCarregando.set(documento.id)
    this.arquivoSubscription = this.api.getBlob(
      `/solicitacoes/${id}/documentos/${documento.id}/arquivo-academico`,
    ).subscribe({
      next: (arquivo) => {
        this.arquivoUrl = URL.createObjectURL(arquivo)
        this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.arquivoUrl))
        this.nomePdf.set(documento.nome_arquivo)
        this.documentoCarregando.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível abrir o PDF para avaliação.'))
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

  atualizarChecklist(checklist: EstadoChecklistPae[]): void {
    this.checklist.set(checklist)
  }

  atualizarJustificativa(event: Event): void {
    this.justificativa.set((event.target as HTMLTextAreaElement).value)
  }

  checklistCompleto(): boolean {
    return this.checklist().length === itensChecklist.length
      && this.checklist().every(({ conforme }) => conforme !== null)
  }

  possuiPendencia(): boolean {
    return this.checklist().some(({ conforme }) => conforme === false)
  }

  podeAprovar(): boolean {
    return this.checklistCompleto()
      && this.checklist().every(({ conforme }) => conforme === true)
      && !this.enviandoParecer()
  }

  podeDevolver(): boolean {
    return this.checklistCompleto()
      && this.possuiPendencia()
      && this.justificativa().trim().length >= 5
      && !this.enviandoParecer()
  }

  abrirConfirmacao(decisao: DecisaoPae): void {
    if (decisao === 'APROVAR' && !this.podeAprovar()) return
    if (decisao === 'DEVOLVER' && !this.podeDevolver()) return
    this.erro.set('')
    this.decisaoPendente.set(decisao)
  }

  cancelarConfirmacao(): void {
    if (!this.enviandoParecer()) this.decisaoPendente.set(null)
  }

  confirmarParecer(): void {
    const id = this.solicitacaoId()
    const decisao = this.decisaoPendente()
    if (!id || !decisao) return
    if (decisao === 'APROVAR' && !this.podeAprovar()) return
    if (decisao === 'DEVOLVER' && !this.podeDevolver()) return

    const checklist: ChecklistPae[] = this.checklist().map((criterio) => ({
      item: criterio.item,
      conforme: criterio.conforme === true,
      ...(criterio.observacao?.trim() ? { observacao: criterio.observacao.trim() } : {}),
    }))
    const dados = decisao === 'DEVOLVER'
      ? { decisao, checklist, justificativa: this.justificativa().trim() }
      : { decisao, checklist }

    this.erro.set('')
    this.sucesso.set('')
    this.enviandoParecer.set(true)
    this.api.post<{ status: string; parecer: ParecerPae }>(
      `/solicitacoes/${id}/parecer-pae`,
      dados,
    ).subscribe({
      next: (resultado) => {
        this.dossie.update((dossie) => dossie
          ? { ...dossie, status: resultado.status }
          : dossie)
        this.fila.update((fila) => fila.filter((item) => item.id !== id))
        this.sucesso.set(decisao === 'APROVAR'
          ? 'PAE aprovado e encaminhado para assinatura.'
          : 'Solicitação devolvida para adequação.')
        this.enviandoParecer.set(false)
        this.decisaoPendente.set(null)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível registrar o parecer.'))
        this.enviandoParecer.set(false)
      },
    })
  }

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }

  private reiniciarChecklist(): void {
    this.checklist.set(itensChecklist.map((item) => ({ item, conforme: null })))
    this.justificativa.set('')
  }
}
