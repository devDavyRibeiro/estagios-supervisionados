import { Routes } from '@angular/router'
import { alunoGuard, authGuard, gestorGuard, loginGuard } from './core/auth.guard'
import { CrudPageComponent } from './pages/crud-page.component'
import { DashboardComponent } from './pages/dashboard.component'
import { LoginComponent } from './pages/login.component'
import { PerfilAlunoComponent } from './pages/perfil-aluno.component'
import { SolicitacoesComponent } from './pages/solicitacoes.component'

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [loginGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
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
    path: 'solicitacoes',
    component: SolicitacoesComponent,
    canActivate: [authGuard, alunoGuard],
  },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: '**', redirectTo: 'dashboard' },
]
