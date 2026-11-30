import { HttpEventType } from '@angular/common/http'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type {
  DocumentoSolicitacao,
  Solicitacao,
  SolicitacaoCorrecao,
} from '../core/api.types'

type TipoDocumentoCorrecao =
  | 'TCE'
  | 'PAE'
  | 'COMPROVANTE_VINCULO'
  | 'DESCRICAO_TECNICA'
  | 'RELATORIO_ORIENTADOR'
  | 'OUTRO'

interface RespostaReenvio {
  status: 'Em conferência' | 'Em análise acadêmica'
  enviada_em: string
}

const tiposComprobatorios = new Set<TipoDocumentoCorrecao>([
  'COMPROVANTE_VINCULO',
  'DESCRICAO_TECNICA',
  'RELATORIO_ORIENTADOR',
  'OUTRO',
])

@Component({
  selector: 'app-correcao-solicitacao',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './correcao-solicitacao.component.html',
})
export class CorrecaoSolicitacaoComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private redirectTimer: ReturnType<typeof setTimeout> | null = null

  readonly solicitacaoId = signal<number | null>(null)
  readonly solicitacao = signal<SolicitacaoCorrecao | null>(null)
  readonly tipoDocumento = signal<TipoDocumentoCorrecao>('TCE')
  readonly arquivoSelecionado = signal<File | null>(null)
  readonly carregando = signal(true)
  readonly enviandoArquivo = signal(false)
  readonly enviandoReenvio = signal(false)
  readonly progressoUpload = signal(0)
  readonly mostrarConfirmacao = signal(false)
  readonly erro = signal('')
  readonly sucesso = signal('')

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'))
    if (!Number.isInteger(id) || id < 1) {
      this.erro.set('O identificador da solicitação é inválido.')
      this.carregando.set(false)
      return
    }

    this.solicitacaoId.set(id)
    this.carregar()
  }

  ngOnDestroy(): void {
    if (this.redirectTimer) clearTimeout(this.redirectTimer)
  }

  carregar(): void {
    const id = this.solicitacaoId()
    if (!id) return

    this.carregando.set(true)
    this.erro.set('')
    this.api.get<SolicitacaoCorrecao>(`/solicitacoes/${id}/pendencias`).subscribe({
      next: (solicitacao) => {
        this.solicitacao.set(solicitacao)
        const tipos = this.tiposDisponiveis(solicitacao)
        if (!tipos.includes(this.tipoDocumento())) this.tipoDocumento.set(tipos[0])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar as pendências da solicitação.'))
        this.carregando.set(false)
      },
    })
  }

  tiposDisponiveis(solicitacao = this.solicitacao()): readonly TipoDocumentoCorrecao[] {
    if (solicitacao?.modalidade === 'Estágio Regular') return ['TCE', 'PAE']
    return ['COMPROVANTE_VINCULO', 'DESCRICAO_TECNICA', 'RELATORIO_ORIENTADOR', 'OUTRO']
  }

  alterarTipo(event: Event): void {
    const tipo = (event.target as HTMLSelectElement).value
    if (this.tiposDisponiveis().includes(tipo as TipoDocumentoCorrecao)) {
      this.tipoDocumento.set(tipo as TipoDocumentoCorrecao)
    }
  }

  nomeTipo(tipo: string): string {
    const nomes: Record<string, string> = {
      TCE: 'TCE',
      PAE: 'PAE',
      COMPROVANTE_VINCULO: 'Comprovante de vínculo/atividade',
      DESCRICAO_TECNICA: 'Descrição técnica',
      RELATORIO_ORIENTADOR: 'Relatório do orientador',
      OUTRO: 'Outro documento comprobatório',
    }
    return nomes[tipo] ?? tipo
  }

  selecionarArquivo(event: Event): void {
    const input = event.target as HTMLInputElement
    const arquivo = input.files?.[0] ?? null
    this.erro.set('')

    if (arquivo && !arquivo.name.toLowerCase().endsWith('.pdf')) {
      this.arquivoSelecionado.set(null)
      this.erro.set('Selecione um arquivo com extensão PDF.')
      input.value = ''
      return
    }
    if (arquivo && arquivo.type && arquivo.type !== 'application/pdf') {
      this.arquivoSelecionado.set(null)
      this.erro.set('O arquivo selecionado não está no formato PDF.')
      input.value = ''
      return
    }
    if (arquivo && arquivo.size > 5 * 1024 * 1024) {
      this.arquivoSelecionado.set(null)
      this.erro.set('O arquivo excede o limite de 5 MB.')
      input.value = ''
      return
    }

    this.arquivoSelecionado.set(arquivo)
  }

  anexar(input: HTMLInputElement): void {
    const solicitacao = this.solicitacao()
    const id = this.solicitacaoId()
    const arquivo = this.arquivoSelecionado()
    if (!solicitacao || !id || solicitacao.status !== 'Aguardando correção' || !arquivo) return

    const formData = new FormData()
    formData.append('tipo', this.tipoDocumento())
    formData.append('arquivo', arquivo)
    this.erro.set('')
    this.sucesso.set('')
    this.enviandoArquivo.set(true)
    this.progressoUpload.set(0)

    this.api.postWithProgress<DocumentoSolicitacao>(
      `/solicitacoes/${id}/documentos-correcao`,
      formData,
    ).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          if (event.total) {
            this.progressoUpload.set(Math.round((event.loaded / event.total) * 100))
          }
          return
        }
        if (event.type !== HttpEventType.Response || !event.body) return

        input.value = ''
        this.arquivoSelecionado.set(null)
        this.enviandoArquivo.set(false)
        this.progressoUpload.set(100)
        this.sucesso.set(`${this.nomeTipo(this.tipoDocumento())} anexado como nova versão.`)
        this.carregar()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível anexar o documento corrigido.'))
        this.enviandoArquivo.set(false)
      },
    })
  }

  possuiDocumentacaoNecessaria(): boolean {
    const solicitacao = this.solicitacao()
    if (!solicitacao) return false
    const tipos = new Set(solicitacao.documentos.map((documento) => documento.tipo))
    if (solicitacao.modalidade === 'Estágio Regular') return tipos.has('TCE') && tipos.has('PAE')
    return Array.from(tiposComprobatorios).some((tipo) => tipos.has(tipo))
  }

  versaoDocumento(documento: DocumentoSolicitacao, indice: number): number {
    const documentos = this.solicitacao()?.documentos ?? []
    return documentos.slice(0, indice + 1).filter((item) => item.tipo === documento.tipo).length
  }

  formatarData(valor: string | null): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR')
  }

  isRetornoAcademico(): boolean {
    return this.solicitacao()?.destino_apos_correcao === 'Em análise acadêmica'
  }

  origemPendencia(): string {
    return this.solicitacao()?.origem_pendencia ?? 'equipe responsável'
  }

  abrirConfirmacao(): void {
    if (!this.podeReenviar()) return
    this.erro.set('')
    this.mostrarConfirmacao.set(true)
  }

  cancelarConfirmacao(): void {
    if (!this.enviandoReenvio()) this.mostrarConfirmacao.set(false)
  }

  podeReenviar(): boolean {
    return this.solicitacao()?.status === 'Aguardando correção'
      && this.possuiDocumentacaoNecessaria()
      && !this.enviandoArquivo()
      && !this.enviandoReenvio()
  }

  confirmarReenvio(): void {
    const id = this.solicitacaoId()
    if (!id || !this.podeReenviar()) return

    this.erro.set('')
    this.enviandoReenvio.set(true)
    this.api.post<RespostaReenvio>(`/solicitacoes/${id}/reenviar`, {}).subscribe({
      next: (resposta) => {
        this.solicitacao.update((atual) => atual ? {
          ...atual,
          status: resposta.status,
          enviada_em: resposta.enviada_em,
        } : atual)
        this.enviandoReenvio.set(false)
        this.mostrarConfirmacao.set(false)
        this.sucesso.set(resposta.status === 'Em análise acadêmica'
          ? 'Solicitação reenviada para avaliação pedagógica.'
          : 'Solicitação reenviada para conferência documental.')
        this.redirectTimer = setTimeout(() => {
          void this.router.navigate(['/dashboard'])
        }, 1200)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível reenviar a solicitação.'))
        this.enviandoReenvio.set(false)
      },
    })
  }
}
