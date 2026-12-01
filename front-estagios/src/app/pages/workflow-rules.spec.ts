import { HttpClient, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router'
import { of } from 'rxjs'
import { vi } from 'vitest'
import { ApiService } from '../core/api.service'
import { AuthService } from '../core/auth.service'
import { authInterceptor } from '../core/auth.interceptor'
import { AvaliacaoEquivalenciaComponent } from './avaliacao-equivalencia.component'
import { AvaliacaoPaeComponent } from './avaliacao-pae.component'
import { CrudPageComponent } from './crud-page.component'
import { CorrecaoSolicitacaoComponent } from './correcao-solicitacao.component'
import { DashboardComponent } from './dashboard.component'
import { TriagemComponent } from './triagem.component'
import { PerfilAlunoComponent } from './perfil-aluno.component'
import { SolicitacoesComponent } from './solicitacoes.component'

describe('workflow rules', () => {
  it('creates an aluno record after creating a user with the ALU profile', async () => {
    const api = criarApiMock()
    await TestBed.configureTestingModule({
      imports: [CrudPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ resource: 'usuarios' })) },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(CrudPageComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.iniciarCadastro()
    component.formulario.patchValue({
      nome: 'Ana Aluna',
      email: 'ana@example.com',
      senha_hash: 'senha-segura',
      perfil: 'ALU',
      curso_id: 3,
    })
    component.salvar()

    expect(api.post).toHaveBeenNthCalledWith(1, '/usuarios', expect.objectContaining({ perfil: 'ALU' }))
    expect(api.post).toHaveBeenNthCalledWith(2, '/alunos', {
      usuario_id: 21,
      curso_id: 3,
    })
    fixture.destroy()
  })

  it('creates a course-less aluno with irregular enrollment', async () => {
    const api = criarApiMock()
    await TestBed.configureTestingModule({
      imports: [CrudPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ resource: 'usuarios' })) },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(CrudPageComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.iniciarCadastro()
    component.formulario.patchValue({
      nome: 'Ana sem curso',
      email: 'ana@example.com',
      senha_hash: 'senha-segura',
      perfil: 'ALU',
      curso_id: null,
    })
    component.salvar()

    expect(api.post).toHaveBeenNthCalledWith(2, '/alunos', {
      usuario_id: 21,
      curso_id: null,
    })
    fixture.destroy()
  })

  it('allows clearing a student course while editing', async () => {
    const api = criarApiMock()
    await TestBed.configureTestingModule({
      imports: [CrudPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ resource: 'alunos' })) },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(CrudPageComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.editar({
      id: 4,
      matricula: 'A-102',
      curso_id: 3,
      situacao_matricula: 'Regular',
    })
    component.formulario.patchValue({
      curso_id: null,
    })
    component.salvar()

    expect(api.put).toHaveBeenCalledWith('/alunos/4', {
      curso_id: null,
    })
    fixture.destroy()
  })

  it.each(['alunos', 'concedentes'] as const)(
    'allows only editing existing %s records in direct management pages',
    async (resource) => {
      const registro = resource === 'alunos'
        ? {
          id: 4,
          matricula: 'A-102',
          curso_id: null,
          situacao_matricula: 'Irregular',
          usuario: { nome: 'Ana Aluna' },
        }
        : {
          id: 8,
          razao_social: 'Empresa Exemplo',
          identificador: '00.000.000/0001-00',
          contato: 'contato@example.com',
          situacao_convenio_declarada: 'Ativo',
        }
      const api = criarApiMock({ [`/${resource}`]: [registro] })
      await TestBed.configureTestingModule({
        imports: [CrudPageComponent],
        providers: [
          provideRouter([]),
          {
            provide: ActivatedRoute,
            useValue: { paramMap: of(convertToParamMap({ resource })) },
          },
          { provide: ApiService, useValue: api },
        ],
      }).compileComponents()

      const fixture = TestBed.createComponent(CrudPageComponent)
      fixture.detectChanges()
      const component = fixture.componentInstance

      expect(component.podeCadastrar()).toBe(false)
      expect(component.podeExcluir()).toBe(false)
      expect(fixture.nativeElement.querySelector('.page-heading .button-primary')).toBeNull()
      const botoesAcao = fixture.nativeElement.querySelectorAll('.row-actions button') as NodeListOf<HTMLButtonElement>
      expect(Array.from(botoesAcao).map(button => button.textContent?.trim()))
        .toEqual(['Editar'])

      component.iniciarCadastro()
      component.confirmarExclusao(registro)
      component.salvar()
      component.excluir()

      expect(component.mostrarFormulario()).toBe(false)
      expect(component.registroParaExcluir()).toBeNull()
      expect(api.post).not.toHaveBeenCalled()
      expect(api.delete).not.toHaveBeenCalled()
      fixture.destroy()
    },
  )

  it('creates a concedente before opening a student request', async () => {
    const api = criarApiMock()
    await TestBed.configureTestingModule({
      imports: [SolicitacoesComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(SolicitacoesComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.alternarCriacao()
    fixture.detectChanges()
    component.formularioConcedente.patchValue({
      razao_social: 'Empresa Exemplo',
      identificador: '00.000.000/0001-00',
      contato: 'contato@example.com',
      situacao_convenio_declarada: 'Ativo',
    })
    const form = fixture.nativeElement.querySelector('.request-create-form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    expect(api.post).toHaveBeenNthCalledWith(1, '/concedentes', {
      razao_social: 'Empresa Exemplo',
      identificador: '00.000.000/0001-00',
      contato: 'contato@example.com',
      situacao_convenio_declarada: 'Ativo',
    })
    expect(api.post).toHaveBeenNthCalledWith(2, '/solicitacoes', {
      concedente_id: 12,
      responsavel_seguro: 'Concedente',
    })
    fixture.destroy()
  })

  it('submits the selected solicitation from its action button', async () => {
    const detalhe = {
      id: 13,
      modalidade: 'Estágio Regular',
      status: 'Rascunho',
      concedente_id: 12,
      responsavel_seguro: 'Concedente',
      descricao_atividade: null,
      carga_horaria_solicitada: null,
      criada_em: '2026-11-29T00:00:00.000Z',
      enviada_em: null,
      documentos: [
        { id: 1, tipo: 'TCE', nome_arquivo: 'tce.pdf', data_envio: '2026-11-29T00:00:00.000Z' },
        { id: 2, tipo: 'PAE', nome_arquivo: 'pae.pdf', data_envio: '2026-11-29T00:00:00.000Z' },
      ],
      historico_status: [],
    }
    const api = criarApiMock({ '/solicitacoes/13': detalhe })
    await TestBed.configureTestingModule({
      imports: [SolicitacoesComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(SolicitacoesComponent)
    fixture.detectChanges()
    fixture.componentInstance.selecionar(13)
    fixture.detectChanges()
    const botoes = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]
    const botaoEnviar = botoes.find((botao) => botao.textContent?.includes('Enviar à Secretaria'))

    expect(botaoEnviar?.disabled).toBe(false)
    botaoEnviar?.click()

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/13/enviar', {})
    fixture.destroy()
  })

  it('creates an equivalence draft without asking for a concedente', async () => {
    const api = criarApiMock()
    await TestBed.configureTestingModule({
      imports: [SolicitacoesComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(SolicitacoesComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.definirModalidade('Equivalência Profissional')
    component.formularioEquivalencia.patchValue({
      descricao_atividade: 'Desenvolvimento de sistemas.',
      carga_horaria_solicitada: 120,
    })
    component.criar()

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/equivalencia-equiparacao', {
      modalidade: 'Equivalência Profissional',
      descricao_atividade: 'Desenvolvimento de sistemas.',
      carga_horaria_solicitada: 120,
    })
    fixture.destroy()
  })

  it('lets an aluno edit a concedente from the profile page', async () => {
    const concedente = {
      id: 12,
      razao_social: 'Empresa do aluno',
      identificador: '00.000.000/0001-12',
      contato: 'contato@example.com',
      situacao_convenio_declarada: 'Ativo',
    }
    const api = criarApiMock({ '/concedentes/minhas': [concedente] })
    await TestBed.configureTestingModule({
      imports: [PerfilAlunoComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(PerfilAlunoComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.editar(concedente)
    component.formulario.patchValue({ contato: 'novo-contato@example.com' })
    component.salvar()

    expect(api.get).toHaveBeenCalledWith('/concedentes/minhas')
    expect(api.put).toHaveBeenCalledWith('/concedentes/12', expect.objectContaining({
      contato: 'novo-contato@example.com',
    }))
    fixture.destroy()
  })

  it('loads SEC conference documents and requires a meaningful reason for return', async () => {
    const fila = [{
      id: 13,
      modalidade: 'Estágio Regular',
      status: 'Em conferência',
      criada_em: '2026-11-29T00:00:00.000Z',
      enviada_em: '2026-11-30T00:00:00.000Z',
      aluno: {
        id: 7,
        matricula: '20260007',
        usuario: { id: 21, nome: 'Ana Aluna' },
        curso: { id: 3, nome: 'Sistemas' },
      },
    }]
    const documentos = [{
      id: 8,
      tipo: 'TCE',
      nome_arquivo: 'tce.pdf',
      data_envio: '2026-11-30T00:00:00.000Z',
      url_acesso: '/api/solicitacoes/13/documentos/8/arquivo',
    }]
    const api = criarApiMock({
      '/solicitacoes/fila-conferencia': fila,
      '/solicitacoes/13/documentos-conferencia': documentos,
    })
    await TestBed.configureTestingModule({
      imports: [TriagemComponent],
      providers: [provideRouter([]), { provide: ApiService, useValue: api }],
    }).compileComponents()

    const fixture = TestBed.createComponent(TriagemComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    component.selecionar(fila[0])
    component.formulario.controls.motivo.setValue('     ')
    component.devolver()

    expect(api.get).toHaveBeenCalledWith('/solicitacoes/13/documentos-conferencia')
    expect(api.post).not.toHaveBeenCalled()

    component.formulario.controls.motivo.setValue('Falta assinatura no TCE.')
    component.devolver()
    expect(api.post).toHaveBeenCalledWith('/solicitacoes/13/devolver', {
      motivo: 'Falta assinatura no TCE.',
    })
    fixture.destroy()
  })

  it('shows the return reason, preserves correction versions, and resends only after confirmation', async () => {
    const documentos = [
      { id: 8, tipo: 'TCE', nome_arquivo: 'tce.pdf', data_envio: '2026-11-28T10:00:00.000Z' },
      { id: 9, tipo: 'PAE', nome_arquivo: 'pae.pdf', data_envio: '2026-11-28T10:01:00.000Z' },
    ]
    const pendencia = {
      id: 13,
      modalidade: 'Estágio Regular',
      status: 'Aguardando correção',
      concedente_id: 12,
      responsavel_seguro: 'Concedente',
      descricao_atividade: null,
      carga_horaria_solicitada: null,
      criada_em: '2026-11-27T00:00:00.000Z',
      enviada_em: '2026-11-28T10:00:00.000Z',
      documentos,
      motivo_pendencia: 'Falta assinatura na página 3 do TCE.',
      origem_pendencia: 'Secretaria',
      destino_apos_correcao: 'Em conferência',
    }
    const documentoCorrigido = {
      id: 10,
      tipo: 'TCE',
      nome_arquivo: 'tce-corrigido.pdf',
      data_envio: '2026-11-29T10:00:00.000Z',
    }
    const api = {
      get: vi.fn(() => of({ ...pendencia, documentos: [...documentos] })),
      post: vi.fn(() => of({ status: 'Em conferência', enviada_em: '2026-11-29T10:01:00.000Z' })),
      postWithProgress: vi.fn(() => {
        documentos.push(documentoCorrigido)
        return of(new HttpResponse({ body: documentoCorrigido }))
      }),
    }
    await TestBed.configureTestingModule({
      imports: [CorrecaoSolicitacaoComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '13' }) } },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(CorrecaoSolicitacaoComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    expect(fixture.nativeElement.textContent).toContain('Falta assinatura na página 3 do TCE.')

    const input = fixture.nativeElement.querySelector('#correction-file') as HTMLInputElement
    const arquivo = new File(['%PDF-1.7'], 'tce-corrigido.pdf', { type: 'application/pdf' })
    Object.defineProperty(input, 'files', { configurable: true, value: [arquivo] })
    input.dispatchEvent(new Event('change', { bubbles: true }))
    fixture.detectChanges()
    component.anexar(input)
    fixture.detectChanges()

    expect(api.postWithProgress).toHaveBeenCalledWith(
      '/solicitacoes/13/documentos-correcao',
      expect.any(FormData),
    )
    expect(fixture.nativeElement.textContent).toContain('Versão 2')
    expect(fixture.nativeElement.textContent).toContain('tce.pdf')

    component.abrirConfirmacao()
    expect(component.mostrarConfirmacao()).toBe(true)
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
    vi.useFakeTimers()
    component.confirmarReenvio()
    expect(api.post).toHaveBeenCalledWith('/solicitacoes/13/reenviar', {})
    expect(component.solicitacao()?.status).toBe('Em conferência')
    expect(component.isRetornoAcademico()).toBe(false)
    await vi.advanceTimersByTimeAsync(1200)
    expect(navigate).toHaveBeenCalledWith(['/dashboard'])
    fixture.destroy()
    vi.useRealTimers()
  })

  it('resends a professor correction directly to academic evaluation', async () => {
    const api = {
      get: vi.fn(() => of({
        id: 21,
        modalidade: 'Estágio Regular',
        status: 'Aguardando correção',
        concedente_id: 12,
        responsavel_seguro: 'Concedente',
        descricao_atividade: null,
        carga_horaria_solicitada: null,
        criada_em: '2026-11-27T00:00:00.000Z',
        enviada_em: '2026-11-28T10:00:00.000Z',
        documentos: [
          { id: 31, tipo: 'TCE', nome_arquivo: 'tce-corrigido.pdf', data_envio: '2026-11-29T10:00:00.000Z' },
          { id: 32, tipo: 'PAE', nome_arquivo: 'pae-corrigido.pdf', data_envio: '2026-11-29T10:01:00.000Z' },
        ],
        motivo_pendencia: 'Alinhar o plano de atividades ao PPC.',
        origem_pendencia: 'Professor responsável',
        destino_apos_correcao: 'Em análise acadêmica',
      })),
      post: vi.fn(() => of({
        status: 'Em análise acadêmica',
        enviada_em: '2026-11-29T10:02:00.000Z',
      })),
    }
    await TestBed.configureTestingModule({
      imports: [CorrecaoSolicitacaoComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '21' }) } },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(CorrecaoSolicitacaoComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance

    expect(component.isRetornoAcademico()).toBe(true)
    expect(fixture.nativeElement.textContent).toContain('PENDÊNCIA INFORMADA POR Professor responsável')
    expect(fixture.nativeElement.textContent).toContain('Reenviar Solicitação para Avaliação Pedagógica')
    component.confirmarReenvio()

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/21/reenviar', {})
    expect(component.solicitacao()?.status).toBe('Em análise acadêmica')
    expect(component.sucesso()).toBe('Solicitação reenviada para avaliação pedagógica.')
    fixture.destroy()
  })

  it('shows return reasons for pending requests on the student dashboard', async () => {
    const api = {
      get: vi.fn(() => of([{
        id: 13,
        modalidade: 'Estágio Regular',
        status: 'Aguardando correção',
        concedente_id: 12,
        responsavel_seguro: 'Concedente',
        descricao_atividade: null,
        carga_horaria_solicitada: null,
        criada_em: '2026-11-27T00:00:00.000Z',
        enviada_em: '2026-11-28T10:00:00.000Z',
        motivo_pendencia: 'Falta assinatura na página 3 do TCE.',
      }])),
    }
    const auth = {
      isDirecao: () => false,
      isSecretaria: () => false,
      isAvaliadorAcademico: () => false,
      isGestor: () => false,
      isAluno: () => true,
      usuario: () => ({ nome: 'Ana Aluna' }),
      nomePerfil: () => 'Aluno',
    }
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(DashboardComponent)
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('.dashboard-pending-reason')?.textContent)
      .toContain('Falta assinatura na página 3 do TCE.')
    fixture.destroy()
  })

  it('requires a separate reason for each pending criterion before returning an academic review', async () => {
    const filaItem = {
      id: 17,
      modalidade: 'Estágio Regular',
      status: 'Em análise acadêmica',
      criada_em: '2026-11-27T00:00:00.000Z',
      enviada_em: '2026-11-28T10:00:00.000Z',
      concedente_id: 12,
      aluno: { id: 7, matricula: '20260007', usuario: { id: 21, nome: 'Ana Aluna' } },
      curso: { id: 3, nome: 'Sistemas' },
    }
    const dossie = {
      id: 17,
      modalidade: 'Estágio Regular',
      status: 'Em análise acadêmica',
      concedente_id: 12,
      responsavel_seguro: 'Concedente',
      descricao_atividade: null,
      carga_horaria_solicitada: null,
      criada_em: '2026-11-27T00:00:00.000Z',
      enviada_em: '2026-11-28T10:00:00.000Z',
      aluno: {
        id: 7,
        usuario_id: 21,
        matricula: '20260007',
        curso_id: 3,
        situacao_matricula: 'Regular',
        usuario: { id: 21, nome: 'Ana Aluna', email: 'ana@example.test' },
      },
      curso: { id: 3, nome: 'Sistemas', carga_horaria_estagio: 300, permite_equiparacao: false },
      concedente: null,
      documentos: [],
      historico_status: [],
      pareceres: [],
    }
    const api = {
      get: vi.fn((path: string) => of(
        path === '/solicitacoes/fila-analise-academica' ? [filaItem] : dossie,
      )),
      post: vi.fn(() => of({
        status: 'Aguardando correção',
        parecer: { id: 9 },
      })),
    }
    await TestBed.configureTestingModule({
      imports: [AvaliacaoPaeComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '17' }) } },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(AvaliacaoPaeComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    expect(api.get).toHaveBeenCalledWith('/solicitacoes/17/dossie-pae')

    component.atualizarChecklist(component.checklist().map((criterio) => ({
      ...criterio,
      conforme: true,
    })))
    expect(component.podeAprovar()).toBe(true)

    component.atualizarChecklist(component.checklist().map((criterio) => ({
      ...criterio,
      conforme: criterio.item === 'compatibilidade_ppc' ? false : criterio.conforme,
    })))
    expect(component.podeAprovar()).toBe(false)
    expect(component.podeDevolver()).toBe(false)

    component.atualizarChecklist(component.checklist().map((criterio) => criterio.item === 'compatibilidade_ppc'
      ? {
          ...criterio,
          observacao: 'Atividades sem aderência ao PPC do curso.',
        }
      : criterio))
    expect(component.podeDevolver()).toBe(true)
    component.abrirConfirmacao('DEVOLVER')
    component.confirmarParecer()

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/17/parecer-pae', {
      decisao: 'DEVOLVER',
      checklist: expect.arrayContaining([
        {
          item: 'compatibilidade_ppc',
          conforme: false,
          observacao: 'Atividades sem aderência ao PPC do curso.',
        },
      ]),
    })
    expect(component.dossie()?.status).toBe('Aguardando correção')
    fixture.destroy()
  })

  it('requires valid hours and a motivated reason for a partial equivalence decision', async () => {
    const filaItem = {
      id: 45,
      modalidade: 'Equivalência Profissional',
      status: 'Em análise acadêmica',
      criada_em: '2026-11-27T00:00:00.000Z',
      enviada_em: '2026-11-28T10:00:00.000Z',
      descricao_atividade: 'Atuação com suporte técnico e desenvolvimento.',
      carga_horaria_solicitada: 120,
      aluno: { id: 7, matricula: '20260007', usuario: { id: 21, nome: 'Ana Aluna' } },
      curso: { id: 3, nome: 'Sistemas' },
    }
    const dossie = {
      ...filaItem,
      aluno: {
        id: 7,
        usuario_id: 21,
        matricula: '20260007',
        curso_id: 3,
        situacao_matricula: 'Regular',
        usuario: { id: 21, nome: 'Ana Aluna', email: 'ana@example.test' },
      },
      curso: { id: 3, nome: 'Sistemas', carga_horaria_estagio: 300, permite_equiparacao: false },
      documentos: [{
        id: 53,
        solicitacao_id: 45,
        tipo: 'COMPROVANTE_VINCULO',
        nome_arquivo: 'comprovante.pdf',
        data_envio: '2026-11-28T10:00:00.000Z',
        url_acesso: '/api/solicitacoes/45/documentos/53/arquivo-equivalencia',
      }],
      historico_status: [],
      pareceres: [],
    }
    const api = {
      get: vi.fn((path: string) => of(
        path === '/solicitacoes/fila-equivalencia-equiparacao' ? [filaItem] : dossie,
      )),
      post: vi.fn(() => of({
        status: 'Parcial',
        parecer: { id: 54 },
      })),
    }
    await TestBed.configureTestingModule({
      imports: [AvaliacaoEquivalenciaComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '45' }) } },
        },
        { provide: ApiService, useValue: api },
      ],
    }).compileComponents()

    const fixture = TestBed.createComponent(AvaliacaoEquivalenciaComponent)
    fixture.detectChanges()
    const component = fixture.componentInstance
    expect(fixture.nativeElement.textContent).toContain('Atuação com suporte técnico e desenvolvimento.')
    expect(fixture.nativeElement.textContent).toContain('COMPROVANTE_VINCULO')

    const parcial = fixture.nativeElement.querySelector(
      'input[value="Deferido Parcialmente"]',
    ) as HTMLInputElement
    parcial.checked = true
    parcial.dispatchEvent(new Event('change', { bubbles: true }))
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelector('#horas-reconhecidas')).not.toBeNull()
    expect(component.podeSubmeter()).toBe(false)

    const horas = fixture.nativeElement.querySelector('#horas-reconhecidas') as HTMLInputElement
    horas.value = '121'
    horas.dispatchEvent(new Event('input', { bubbles: true }))
    const justificativa = fixture.nativeElement.querySelector('#justificativa-equivalencia') as HTMLTextAreaElement
    justificativa.value = 'Reconhecer parte das atividades.'
    justificativa.dispatchEvent(new Event('input', { bubbles: true }))
    expect(component.podeSubmeter()).toBe(false)

    horas.value = '80'
    horas.dispatchEvent(new Event('input', { bubbles: true }))
    expect(component.podeSubmeter()).toBe(true)
    component.abrirConfirmacao()
    expect(component.mostrarConfirmacao()).toBe(true)
    component.confirmarParecer()

    expect(api.post).toHaveBeenCalledWith('/solicitacoes/45/parecer-equivalencia', {
      resultado: 'Deferido Parcialmente',
      horas_reconhecidas: 80,
      justificativa: 'Reconhecer parte das atividades.',
    })
    expect(component.dossie()?.status).toBe('Parcial')
    fixture.destroy()
  })

  it('logs failed HTTP operations and preserves the error for the caller', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    })
    const http = TestBed.inject(HttpClient)
    const httpTesting = TestBed.inject(HttpTestingController)
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const onError = vi.fn()

    http.get('/api/failure').subscribe({ error: onError })
    httpTesting.expectOne('/api/failure').flush(
      { erro: 'Falha de teste.' },
      { status: 500, statusText: 'Server Error' },
    )

    expect(consoleError).toHaveBeenCalledWith('[API] GET /api/failure falhou (status 500).')
    expect(onError).toHaveBeenCalled()
    httpTesting.verify()
    consoleError.mockRestore()
  })
})

function criarApiMock(registros: Record<string, unknown> = {}) {
  return {
    get: vi.fn((path: string) => {
      if (path === '/cursos') {
        return of([{ id: 3, nome: 'Sistemas', carga_horaria_estagio: 300, permite_equiparacao: false }])
      }
      return of(registros[path] ?? [])
    }),
    post: vi.fn((path: string) => {
      if (path === '/usuarios') return of({ id: 21 })
      if (path === '/concedentes') {
        return of({
          id: 12,
          razao_social: 'Empresa Exemplo',
          identificador: '00.000.000/0001-00',
          contato: 'contato@example.com',
          situacao_convenio_declarada: 'Ativo',
        })
      }
      return of({ id: 30 })
    }),
    put: vi.fn(() => of({})),
    patch: vi.fn(() => of({})),
    delete: vi.fn(() => of(undefined)),
  }
}
