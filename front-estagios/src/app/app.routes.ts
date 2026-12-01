import { Routes } from '@angular/router'
import {
  alunoGuard,
  authGuard,
  avaliadorAcademicoGuard,
  direcaoGuard,
  gestorGuard,
  loginGuard,
  secretariaGuard,
} from './core/auth.guard'
import { CrudPageComponent } from './pages/crud-page.component'
import { AvaliacaoPaeComponent } from './pages/avaliacao-pae.component'
import { CorrecaoSolicitacaoComponent } from './pages/correcao-solicitacao.component'
import { DashboardComponent } from './pages/dashboard.component'
import { LoginComponent } from './pages/login.component'
import { PerfilAlunoComponent } from './pages/perfil-aluno.component'
import { TriagemComponent } from './pages/triagem.component'

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [loginGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'triagem', component: TriagemComponent, canActivate: [authGuard, secretariaGuard] },
  {
    path: 'formalizacao-direcao/:id',
    loadComponent: () => import('./pages/formalizacao-direcao.page')
      .then((module) => module.FormalizacaoDirecaoPage),
    canActivate: [authGuard, direcaoGuard],
  },
  {
    path: 'formalizacao-direcao',
    loadComponent: () => import('./pages/formalizacao-direcao.page')
      .then((module) => module.FormalizacaoDirecaoPage),
    canActivate: [authGuard, direcaoGuard],
  },
  {
    path: 'avaliacao-relatorios/:id',
    loadComponent: () => import('./pages/avaliacao-relatorio.component')
      .then((module) => module.AvaliacaoRelatorioComponent),
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'avaliacao-relatorios',
    loadComponent: () => import('./pages/avaliacao-relatorio.component')
      .then((module) => module.AvaliacaoRelatorioComponent),
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'avaliacao-pae/:id',
    component: AvaliacaoPaeComponent,
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'avaliacao-pae',
    component: AvaliacaoPaeComponent,
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'avaliacao-equivalencia/:id',
    loadComponent: () => import('./pages/avaliacao-equivalencia.component')
      .then((module) => module.AvaliacaoEquivalenciaComponent),
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'avaliacao-equivalencia',
    loadComponent: () => import('./pages/avaliacao-equivalencia.component')
      .then((module) => module.AvaliacaoEquivalenciaComponent),
    canActivate: [authGuard, avaliadorAcademicoGuard],
  },
  {
    path: 'cadastros/:resource',
    component: CrudPageComponent,
    canActivate: [authGuard, gestorGuard],
  },
  {
    path: 'perfil',
    component: PerfilAlunoComponent,
    canActivate: [authGuard, alunoGuard],
  },
  {
    path: 'solicitacoes/:id/correcao',
    component: CorrecaoSolicitacaoComponent,
    canActivate: [authGuard, alunoGuard],
  },
  {
    path: 'solicitacoes',
    loadComponent: () => import('./pages/solicitacoes.component')
      .then((module) => module.SolicitacoesComponent),
    canActivate: [authGuard, alunoGuard],
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
]
