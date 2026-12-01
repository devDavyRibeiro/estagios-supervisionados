import { Component, OnInit, inject, signal } from '@angular/core'
import { DatePipe } from '@angular/common'
import { RouterLink } from '@angular/router'
import { forkJoin } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import { AuthService } from '../core/auth.service'
import type { UsuarioSessao } from '../core/auth.service'
import type {
  Aluno,
  Concedente,
  Curso,
  Solicitacao,
  SolicitacaoFilaAnaliseAcademica,
  SolicitacaoFilaAvaliacaoRelatorio,
  SolicitacaoFilaAssinatura,
  SolicitacaoFilaConferencia,
} from '../core/api.types'

interface Indicador {
  rotulo: string
  valor: number
  detalhe: string
  rota: string
  icone: string
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService)
  readonly auth = inject(AuthService)
  readonly carregando = signal(true)
  readonly erro = signal('')
  readonly indicadores = signal<Indicador[]>([])
  readonly solicitacoes = signal<Solicitacao[]>([])
  readonly filaConferencia = signal<SolicitacaoFilaConferencia[]>([])
  readonly filaAnaliseAcademica = signal<SolicitacaoFilaAnaliseAcademica[]>([])
  readonly filaRelatorios = signal<SolicitacaoFilaAvaliacaoRelatorio[]>([])
  readonly filaAssinatura = signal<SolicitacaoFilaAssinatura[]>([])

  ngOnInit(): void {
    if (this.auth.isDirecao()) {
      this.carregarPainelDirecao()
      return
    }
    if (this.auth.isSecretaria()) {
      this.carregarPainelSecretaria()
      return
    }
    if (this.auth.isAvaliadorAcademico()) {
      this.carregarPainelAcademico()
      return
    }
    if (this.auth.isGestor()) {
      this.carregarPainelGestor()
      return
    }
    if (this.auth.isAluno()) {
      this.carregarPainelAluno()
      return
    }

    this.carregando.set(false)
  }

  private carregarPainelDirecao(): void {
    this.api.get<SolicitacaoFilaAssinatura[]>('/solicitacoes/fila-assinatura').subscribe({
      next: (fila) => {
        this.filaAssinatura.set(fila)
        this.indicadores.set([{
          rotulo: 'Aguardando assinatura',
          valor: fila.length,
          detalhe: 'Processos na fila da Direção',
          rota: '/formalizacao-direcao',
          icone: 'AS',
        }])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila da Direção.'))
        this.carregando.set(false)
      },
    })
  }

  private carregarPainelSecretaria(): void {
    this.api.get<SolicitacaoFilaConferencia[]>('/solicitacoes/fila-conferencia').subscribe({
      next: (fila) => {
        this.filaConferencia.set(fila)
        this.indicadores.set([{
          rotulo: 'Aguardando conferência',
          valor: fila.length,
          detalhe: 'Solicitações na fila documental',
          rota: '/triagem',
          icone: 'EC',
        }])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila da Secretaria.'))
        this.carregando.set(false)
      },
    })
  }

  private carregarPainelAcademico(): void {
    forkJoin({
      paes: this.api.get<SolicitacaoFilaAnaliseAcademica[]>('/solicitacoes/fila-analise-academica'),
      relatorios: this.api.get<SolicitacaoFilaAvaliacaoRelatorio[]>('/solicitacoes/fila-avaliacao-final'),
    }).subscribe({
      next: ({ paes, relatorios }) => {
        this.filaAnaliseAcademica.set(paes)
        this.filaRelatorios.set(relatorios)
        this.indicadores.set([{
          rotulo: 'Aguardando avaliação',
          valor: paes.length,
          detalhe: 'PAEs na fila acadêmica',
          rota: '/avaliacao-pae',
          icone: 'PA',
        }, {
          rotulo: 'Relatórios finais',
          valor: relatorios.length,
          detalhe: 'Aguardando homologação ou correção',
          rota: '/avaliacao-relatorios',
          icone: 'RF',
        }])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar a fila de análise acadêmica.'))
        this.carregando.set(false)
      },
    })
  }

  private carregarPainelGestor(): void {
    forkJoin({
      usuarios: this.api.get<UsuarioSessao[]>('/usuarios'),
      alunos: this.api.get<Aluno[]>('/alunos'),
      cursos: this.api.get<Curso[]>('/cursos'),
      concedentes: this.api.get<Concedente[]>('/concedentes'),
    }).subscribe({
      next: (dados) => {
        this.indicadores.set([
          { rotulo: 'Usuários', valor: dados.usuarios.length, detalhe: 'Contas cadastradas', rota: '/cadastros/usuarios', icone: 'US' },
          { rotulo: 'Alunos', valor: dados.alunos.length, detalhe: 'Matrículas registradas', rota: '/cadastros/alunos', icone: 'AL' },
          { rotulo: 'Cursos', valor: dados.cursos.length, detalhe: 'Cursos ativos no catálogo', rota: '/cadastros/cursos', icone: 'CU' },
          { rotulo: 'Concedentes', valor: dados.concedentes.length, detalhe: 'Organizações cadastradas', rota: '/cadastros/concedentes', icone: 'CO' },
        ])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os indicadores do painel.'))
        this.carregando.set(false)
      },
    })
  }

  private carregarPainelAluno(): void {
    this.api.get<Solicitacao[]>('/solicitacoes/minhas').subscribe({
      next: (solicitacoes) => {
        this.solicitacoes.set(solicitacoes)
        this.indicadores.set([
          {
            rotulo: 'Minhas solicitações',
            valor: solicitacoes.length,
            detalhe: 'Processos registrados',
            rota: '/solicitacoes',
            icone: 'SO',
          },
          {
            rotulo: 'Em conferência',
            valor: solicitacoes.filter((item) => item.status === 'Em conferência').length,
            detalhe: 'Aguardando análise da Secretaria',
            rota: '/solicitacoes',
            icone: 'EC',
          },
          {
            rotulo: 'Rascunhos',
            valor: solicitacoes.filter((item) => item.status === 'Rascunho').length,
            detalhe: 'Prontos para completar documentos',
            rota: '/solicitacoes',
            icone: 'RA',
          },
        ])
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar suas solicitações.'))
        this.carregando.set(false)
      },
    })
  }
}
