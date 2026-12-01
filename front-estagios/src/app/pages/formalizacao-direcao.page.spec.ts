import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { of } from 'rxjs'
import { vi } from 'vitest'
import { ApiService } from '../core/api.service'
import type { DossieFormalizacao, RespostaFormalizacao } from '../core/api.types'
import { FormalizacaoDirecaoPage } from './formalizacao-direcao.page'

describe('FormalizacaoDirecaoPage', () => {
  it('renders the consolidated dossier and submits only after confirmation', async () => {
    const dossie: DossieFormalizacao = {
      id: 41,
      modalidade: 'Estágio Regular',
      status: 'Aguardando assinatura',
      concedente_id: 8,
      responsavel_seguro: 'Concedente',
      descricao_atividade: null,
      carga_horaria_solicitada: null,
      criada_em: '2026-11-29T12:00:00.000Z',
      enviada_em: '2026-11-29T12:00:00.000Z',
      aluno: {
        id: 12,
        usuario_id: 18,
        matricula: '20260041',
        curso_id: 3,
        situacao_matricula: 'Regular',
        usuario: { id: 18, nome: 'Ana Aluna', email: 'ana@example.test' },
      },
      curso: {
        id: 3,
        nome: 'Engenharia',
        carga_horaria_estagio: 240,
        permite_equiparacao: false,
      },
      concedente: {
        id: 8,
        razao_social: 'Empresa Exemplo Ltda.',
        identificador: '00.000.000/0001-00',
        contato: 'empresa@example.test',
        situacao_convenio_declarada: 'Ativo',
      },
      documentos: [],
      historico_status: [{
        id: 1,
        status_anterior: 'Em conferência',
        status_novo: 'Em análise acadêmica',
        motivo: 'Documentação conferida e aprovada pela Secretaria.',
        data_hora: '2026-11-29T12:00:00.000Z',
        autor: { id: 20, nome: 'Secretaria', perfil: 'SEC' },
      }],
      pareceres: [{
        id: 2,
        solicitacao_id: 41,
        avaliador_id: 21,
        resultado: 'Deferido',
        justificativa: 'PAE aprovado para formalização.',
        checklist: [],
        data: '2026-11-29T13:00:00.000Z',
        avaliador: { id: 21, nome: 'Professor Responsável', perfil: 'PROF' },
      }],
    }
    const resposta: RespostaFormalizacao = {
      id: 41,
      status: 'Em execução',
      simulacao: {
        academicaDemonstrativa: true,
        possuiValorJuridico: false,
        integraComSei: false,
        aviso: 'A assinatura realizada nesta etapa é demonstrativa e não integra com o SEI.',
      },
    }
    const api = {
      get: vi.fn((path: string) => path === '/solicitacoes/41/dossie-consolidado'
        ? of(dossie)
        : of([])),
      post: vi.fn(() => of(resposta)),
      getBlob: vi.fn(() => of(new Blob())),
    }
    await TestBed.configureTestingModule({
      imports: [FormalizacaoDirecaoPage],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(FormalizacaoDirecaoPage)
    const router = TestBed.inject(Router)
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.carregarDossie(41)
    fixture.detectChanges()

    expect(fixture.nativeElement.textContent).toContain('Atenção:')
    expect(fixture.nativeElement.textContent).toContain('Ana Aluna')
    expect(fixture.nativeElement.textContent).toContain('Empresa Exemplo Ltda.')
    expect(component.aprovacoesSecretaria()).toHaveLength(1)
    expect(component.pareceresFavoraveis()).toHaveLength(1)

    component.abrirConfirmacao()
    fixture.detectChanges()
    expect(fixture.nativeElement.textContent).toContain('Confirmar assinatura simulada?')
    expect(api.post).not.toHaveBeenCalled()

    component.confirmarFormalizacao()
    expect(api.post).toHaveBeenCalledWith('/solicitacoes/41/formalizar', {
      observacoes: 'Ciência e assinatura simulada registradas pela Direção.',
    })
    expect(navigate).toHaveBeenCalledWith(['/formalizacao-direcao'])
    expect(component.sucesso()).toContain(resposta.simulacao.aviso)
    fixture.destroy()
  })
})
