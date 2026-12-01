import { Component, OnInit, inject, signal } from '@angular/core'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { RouterLink } from '@angular/router'
import { forkJoin } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type { Aluno, Concedente, Curso, DocumentoSolicitacao, HistoricoSolicitacao, Solicitacao } from '../core/api.types'

interface SolicitacaoDetalhe extends Solicitacao {
  documentos: DocumentoSolicitacao[]
  historico_status: HistoricoSolicitacao[]
}

interface AlunoCurso extends Aluno{
  curso?:Curso
}

interface CriarResposta {
  id: number
}

type ModalidadeSolicitacao = 'Estágio Regular' | 'Equivalência Profissional' | 'Equiparação Acadêmica'
type TipoDocumentoSolicitacao =
  | 'TCE'
  | 'PAE'
  | 'COMPROVANTE_VINCULO'
  | 'DESCRICAO_TECNICA'
  | 'RELATORIO_ORIENTADOR'
  | 'OUTRO'

const tiposComprobatorios = new Set<TipoDocumentoSolicitacao>([
  'COMPROVANTE_VINCULO',
  'DESCRICAO_TECNICA',
  'RELATORIO_ORIENTADOR',
  'OUTRO',
])

@Component({
  selector: 'app-solicitacoes',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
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
  readonly equivalencia = signal(false);
  readonly modalidadeNova = signal<ModalidadeSolicitacao>('Estágio Regular')
  readonly tipoDocumento = signal<TipoDocumentoSolicitacao>('TCE')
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
  readonly formularioEquivalencia = this.formBuilder.nonNullable.group({
    descricao_atividade: ['', [Validators.required, Validators.maxLength(5000)]],
    carga_horaria_solicitada: [120, [Validators.required, Validators.min(1)]],
  })

  ngOnInit(): void {
    this.carregar()
    this.buscarPermitirEquivalencia()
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

  definirModalidade(modalidade: ModalidadeSolicitacao): void {
    this.modalidadeNova.set(modalidade)
    this.erro.set('')
    this.tipoDocumento.set(modalidade === 'Estágio Regular'
      ? 'TCE'
      : modalidade === 'Equivalência Profissional' ? 'COMPROVANTE_VINCULO' : 'RELATORIO_ORIENTADOR')
  }

  alterarModalidade(event: Event): void {
    const valor = (event.target as HTMLSelectElement).value
    if (
      valor === 'Estágio Regular'
      || valor === 'Equivalência Profissional'
      || valor === 'Equiparação Acadêmica'
    ) {
      this.definirModalidade(valor)
    }
  }

  criar(): void {
    this.erro.set('')
    this.sucesso.set('')
    if (this.modalidadeNova() !== 'Estágio Regular') {
      this.criarEquivalenciaEquiparacao()
      return
    }

    this.criarEstagioRegular()
  }

  private criarEstagioRegular(): void {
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

  private criarEquivalenciaEquiparacao(): void {
    if (this.formularioEquivalencia.invalid) {
      this.formularioEquivalencia.markAllAsTouched()
      return
    }

    this.enviando.set(true)
    this.api.post<CriarResposta>('/solicitacoes/equivalencia-equiparacao', {
      modalidade: this.modalidadeNova(),
      ...this.formularioEquivalencia.getRawValue(),
    }).subscribe({
      next: (resposta) => this.concluirCriacao(
        resposta,
        'Rascunho criado. Anexe os documentos comprobatórios para enviar à Secretaria.',
      ),
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível criar a solicitação.'))
        this.enviando.set(false)
      },
    })
  }

  private registrarSolicitacao(concedenteId: number, concedenteCriada: boolean): void {
    const responsavelSeguro = this.formulario.getRawValue().responsavel_seguro
    const dados = { concedente_id: concedenteId, responsavel_seguro: responsavelSeguro }
    this.enviando.set(true)
    this.api.post<CriarResposta>('/solicitacoes', dados).subscribe({
      next: (resposta) => {
        this.concluirCriacao(resposta, 'Rascunho criado. Agora anexe o TCE e o PAE.')
      },
      error: (error: unknown) => {
        this.erro.set(concedenteCriada
          ? `A concedente foi cadastrada, mas a solicitação não foi criada. ${mensagemErro(error, 'Tente novamente selecionando a concedente cadastrada.')}`
          : mensagemErro(error, 'Não foi possível criar a solicitação.'))
        this.enviando.set(false)
      },
    })
  }

  private concluirCriacao(resposta: CriarResposta, mensagem: string): void {
    this.enviando.set(false)
    this.mostrarCriacao.set(false)
    this.formulario.reset({ concedente_id: null, responsavel_seguro: 'Concedente' })
    this.formularioConcedente.reset()
    this.formularioEquivalencia.reset({ descricao_atividade: '', carga_horaria_solicitada: 120 })
    this.modoConcedente.set('nova')
    this.definirModalidade('Estágio Regular')
    this.sucesso.set(mensagem)
    this.carregar(resposta.id)
  }

  selecionar(id: number): void {
    this.erro.set('')
    this.sucesso.set('')
    this.carregarDetalhe(id)
  }

  alterarTipo(event: Event, solicitacao: SolicitacaoDetalhe): void {
    const valor = (event.target as HTMLSelectElement).value
    if (this.tiposDocumentoDisponiveis(solicitacao).includes(valor as TipoDocumentoSolicitacao)) {
      this.tipoDocumento.set(valor as TipoDocumentoSolicitacao)
    }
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

  enviarRelatorioFinal(input: HTMLInputElement): void {
    const solicitacao = this.selecionada()
    const arquivo = this.arquivoSelecionado()
    if (!solicitacao || !arquivo || !this.podeEnviarRelatorio(solicitacao)) {
      this.erro.set('Escolha o PDF do relatório final e confirme que o estágio está disponível para envio.')
      return
    }

    const formData = new FormData()
    formData.append('tipo', 'RELATORIO_FINAL')
    formData.append('arquivo', arquivo)
    this.erro.set('')
    this.sucesso.set('')
    this.enviando.set(true)
    this.api.post<{ status: string }>(
      `/solicitacoes/${solicitacao.id}/relatorios`,
      formData,
    ).subscribe({
      next: () => {
        input.value = ''
        this.arquivoSelecionado.set(null)
        this.enviando.set(false)
        this.sucesso.set('Relatório final enviado para avaliação do professor.')
        this.carregarDetalhe(solicitacao.id)
        this.carregarLista()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível enviar o relatório final.'))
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
    if (solicitacao.status === 'Rascunho') return true
    return solicitacao.status === 'Aguardando correção' && !this.correcaoRelatorio(solicitacao)
  }

  podeEnviarRelatorio(solicitacao: SolicitacaoDetalhe): boolean {
    return solicitacao.modalidade === 'Estágio Regular'
      && (solicitacao.status === 'Em execução' || this.correcaoRelatorio(solicitacao))
  }

  exibirRelatorios(solicitacao: SolicitacaoDetalhe): boolean {
    return solicitacao.modalidade === 'Estágio Regular'
      && (solicitacao.status === 'Em execução'
        || solicitacao.status === 'Em avaliação final'
        || solicitacao.status === 'Concluído'
        || this.correcaoRelatorio(solicitacao))
  }

  relatorios(solicitacao: SolicitacaoDetalhe): DocumentoSolicitacao[] {
    return solicitacao.documentos.filter((documento) => documento.tipo === 'RELATORIO_FINAL')
  }

  correcaoRelatorio(solicitacao: SolicitacaoDetalhe): boolean {
    if (solicitacao.status !== 'Aguardando correção') return false
    return [...solicitacao.historico_status].reverse().find(
      (registro) => registro.status_novo === 'Aguardando correção',
    )?.status_anterior === 'Em avaliação final'
  }

  possuiDocumentosObrigatorios(solicitacao: SolicitacaoDetalhe): boolean {
    const tipos = new Set(solicitacao.documentos.map((documento) => documento.tipo))
    if (solicitacao.modalidade === 'Estágio Regular') return tipos.has('TCE') && tipos.has('PAE')
    return Array.from(tiposComprobatorios).some((tipo) => tipos.has(tipo))
  }

  tiposDocumentoDisponiveis(solicitacao: Solicitacao): readonly TipoDocumentoSolicitacao[] {
    return solicitacao.modalidade === 'Estágio Regular'
      ? ['TCE', 'PAE']
      : ['COMPROVANTE_VINCULO', 'DESCRICAO_TECNICA', 'RELATORIO_ORIENTADOR', 'OUTRO']
  }

  nomeTipoDocumento(tipo: TipoDocumentoSolicitacao): string {
    const nomes: Record<TipoDocumentoSolicitacao, string> = {
      TCE: 'TCE',
      PAE: 'PAE',
      COMPROVANTE_VINCULO: 'Comprovante de vínculo/atividade',
      DESCRICAO_TECNICA: 'Descrição técnica',
      RELATORIO_ORIENTADOR: 'Relatório do orientador',
      OUTRO: 'Outro documento comprobatório',
    }
    return nomes[tipo]
  }

  mensagemDocumentosObrigatorios(solicitacao: Solicitacao): string {
    return solicitacao.modalidade === 'Estágio Regular'
      ? 'Para enviar, anexe pelo menos um TCE e um PAE.'
      : 'Para enviar, anexe ao menos um documento comprobatório.'
  }

  nomeConcedente(id: number | null): string {
    if (id === null) return 'Não se aplica'
    return this.concedentes().find((concedente) => concedente.id === id)?.razao_social ?? `Concedente #${id}`
  }

  formatarData(valor: string | null | undefined): string {
    if (!valor) return '—'
    const data = new Date(valor)
    return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR')
  }

  motivoPendencia(solicitacao: SolicitacaoDetalhe): string | null {
    return [...solicitacao.historico_status]
      .reverse()
      .find((registro) => registro.status_novo === 'Aguardando correção')
      ?.motivo ?? null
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
        const tipos = this.tiposDocumentoDisponiveis(solicitacao)
        if (!tipos.includes(this.tipoDocumento())) this.tipoDocumento.set(tipos[0])
        this.carregandoDetalhe.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os detalhes da solicitação.'))
        this.carregandoDetalhe.set(false)
      },
    })
  }

  private buscarPermitirEquivalencia(){
    this.api.get<AlunoCurso>('/alunos/me').subscribe({
      next:(aluno)=>{
        if(!aluno.curso){
          this.equivalencia.set(false)
          return
        }
        this.equivalencia.set(aluno.curso.permite_equiparacao)
        return
      },
      error:(error:unknown)=>{
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os detalhes de curso.'));
        this.equivalencia.set(false)
        return
      }
    })
  }
}
