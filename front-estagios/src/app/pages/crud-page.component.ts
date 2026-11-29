import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core'
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { concatMap } from 'rxjs'
import type { Observable } from 'rxjs'
import { ApiService } from '../core/api.service'
import { mensagemErro } from '../core/api-error'
import type { Curso, OpcaoSelect, Registro } from '../core/api.types'

type ResourceKey = 'usuarios' | 'alunos' | 'cursos' | 'concedentes'
type FieldValue = string | number | boolean | null
type DynamicForm = FormGroup<Record<string, FormControl<FieldValue>>>
type FieldType = 'text' | 'email' | 'password' | 'number' | 'select' | 'checkbox'

interface FieldDefinition {
  key: string
  label: string
  type: FieldType
  required?: boolean
  studentOnly?: boolean
  defaultValue?: FieldValue
  options?: OpcaoSelect[]
  maxLength?: number
  hint?: string
}

interface ColumnDefinition {
  key: string
  label: string
}

interface ResourceDefinition {
  title: string
  singular: string
  endpoint: string
  allowCreate?: boolean
  allowDelete?: boolean
  createFields: FieldDefinition[]
  editFields: FieldDefinition[]
  columns: ColumnDefinition[]
}

const perfis: OpcaoSelect[] = [
  { label: 'Administrador', value: 'ADM' },
  { label: 'Secretaria', value: 'SEC' },
  { label: 'Aluno', value: 'ALU' },
  { label: 'Professor', value: 'PROF' },
  { label: 'Coordenação', value: 'COORD' },
  { label: 'Direção', value: 'DIR' },
]

const resources: Record<ResourceKey, ResourceDefinition> = {
  usuarios: {
    title: 'Usuários',
    singular: 'usuário',
    endpoint: '/usuarios',
    createFields: [
      { key: 'nome', label: 'Nome completo', type: 'text', required: true, maxLength: 150 },
      { key: 'email', label: 'E-mail', type: 'email', required: true, maxLength: 150 },
      { key: 'senha_hash', label: 'Senha inicial', type: 'password', required: true, hint: 'A senha é enviada à API, que armazena somente o hash.' },
      { key: 'perfil', label: 'Perfil de acesso', type: 'select', required: true, options: perfis },
      { key: 'curso_id', label: 'Curso', type: 'select', studentOnly: true, defaultValue: null, hint: 'Sem curso, a matrícula será considerada irregular.' },
      { key: 'ativo', label: 'Conta ativa', type: 'checkbox', defaultValue: true },
    ],
    editFields: [
      { key: 'nome', label: 'Nome completo', type: 'text', required: true, maxLength: 150 },
      { key: 'email', label: 'E-mail', type: 'email', required: true, maxLength: 150 },
      { key: 'perfil', label: 'Perfil de acesso', type: 'select', required: true, options: perfis },
      { key: 'ativo', label: 'Conta ativa', type: 'checkbox' },
      { key: 'nova_senha', label: 'Nova senha (opcional)', type: 'password', hint: 'Preencha somente se também quiser alterar a senha.' },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'nome', label: 'Nome' },
      { key: 'email', label: 'E-mail' },
      { key: 'perfil', label: 'Perfil' },
      { key: 'ativo', label: 'Situação' },
    ],
  },
  alunos: {
    title: 'Alunos',
    singular: 'aluno',
    endpoint: '/alunos',
    allowCreate: false,
    allowDelete: false,
    createFields: [],
    editFields: [
      { key: 'curso_id', label: 'Curso', type: 'select', defaultValue: null, hint: 'Sem curso, a matrícula será considerada irregular.' },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'usuario.nome', label: 'Aluno' },
      { key: 'matricula', label: 'Matrícula' },
      { key: 'curso.nome', label: 'Curso' },
      { key: 'situacao_matricula', label: 'Situação' },
    ],
  },
  cursos: {
    title: 'Cursos',
    singular: 'curso',
    endpoint: '/cursos',
    createFields: [
      { key: 'nome', label: 'Nome do curso', type: 'text', required: true, maxLength: 150 },
      { key: 'carga_horaria_estagio', label: 'Carga horária de estágio', type: 'number', required: true },
      { key: 'permite_equiparacao', label: 'Permite equiparação acadêmica', type: 'checkbox', defaultValue: false },
    ],
    editFields: [
      { key: 'nome', label: 'Nome do curso', type: 'text', required: true, maxLength: 150 },
      { key: 'carga_horaria_estagio', label: 'Carga horária de estágio', type: 'number', required: true },
      { key: 'permite_equiparacao', label: 'Permite equiparação acadêmica', type: 'checkbox' },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'nome', label: 'Curso' },
      { key: 'carga_horaria_estagio', label: 'Carga horária' },
      { key: 'permite_equiparacao', label: 'Equiparação' },
    ],
  },
  concedentes: {
    title: 'Concedentes',
    singular: 'concedente',
    endpoint: '/concedentes',
    allowCreate: false,
    allowDelete: false,
    createFields: [],
    editFields: [
      { key: 'razao_social', label: 'Razão social', type: 'text', required: true, maxLength: 150 },
      { key: 'identificador', label: 'CNPJ / identificador', type: 'text', required: true, maxLength: 50 },
      { key: 'contato', label: 'Contato', type: 'text', required: true, maxLength: 100 },
      { key: 'situacao_convenio_declarada', label: 'Situação declarada do convênio', type: 'text', required: true, maxLength: 50 },
    ],
    columns: [
      { key: 'id', label: 'ID' },
      { key: 'razao_social', label: 'Razão social' },
      { key: 'identificador', label: 'Identificador' },
      { key: 'contato', label: 'Contato' },
      { key: 'situacao_convenio_declarada', label: 'Convênio' },
    ],
  },
}

function isResourceKey(value: string | null): value is ResourceKey {
  return value !== null && Object.hasOwn(resources, value)
}

function getPath(value: unknown, path: string): unknown {
  let current = value
  for (const part of path.split('.')) {
    if (typeof current !== 'object' || current === null || !(part in current)) return null
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

function fieldValue(value: unknown): FieldValue {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === null) {
    return value
  }
  return ''
}

@Component({
  selector: 'app-crud-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './crud-page.component.html',
})
export class CrudPageComponent implements OnInit {
  private readonly api = inject(ApiService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly chave = signal<ResourceKey>('usuarios')
  readonly definicao = computed(() => resources[this.chave()])
  readonly registros = signal<Registro[]>([])
  readonly opcoesCursos = signal<OpcaoSelect[]>([])
  readonly carregando = signal(true)
  readonly salvando = signal(false)
  readonly erro = signal('')
  readonly sucesso = signal('')
  readonly pesquisa = signal('')
  readonly mostrarFormulario = signal(false)
  readonly registroEditando = signal<Registro | null>(null)
  readonly registroParaExcluir = signal<Registro | null>(null)
  readonly formularioEnviado = signal(false)
  readonly podeCadastrar = computed(() => this.definicao().allowCreate !== false)
  readonly podeExcluir = computed(() => this.definicao().allowDelete !== false)
  readonly campos = computed(() => this.registroEditando()
    ? this.definicao().editFields
    : this.definicao().createFields)
  readonly registrosFiltrados = computed(() => {
    const termo = this.pesquisa().trim().toLowerCase()
    if (!termo) return this.registros()
    return this.registros().filter((registro) =>
      JSON.stringify(registro).toLowerCase().includes(termo))
  })

  formulario: DynamicForm = new FormGroup<Record<string, FormControl<FieldValue>>>({})

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const recurso = params.get('resource')
      if (!isResourceKey(recurso)) {
        void this.router.navigateByUrl('/dashboard')
        return
      }

      this.chave.set(recurso)
      this.cancelarEdicao()
      this.carregar()
      if (recurso === 'alunos' || recurso === 'usuarios') this.carregarOpcoesCursos()
    })
  }

  iniciarCadastro(): void {
    if (!this.podeCadastrar()) return
    this.erro.set('')
    this.sucesso.set('')
    this.registroEditando.set(null)
    this.mostrarFormulario.set(true)
    this.criarFormulario()
  }

  editar(registro: Registro): void {
    this.erro.set('')
    this.sucesso.set('')
    this.registroEditando.set(registro)
    this.mostrarFormulario.set(true)
    this.criarFormulario(registro)
  }

  cancelarEdicao(): void {
    this.mostrarFormulario.set(false)
    this.registroEditando.set(null)
    this.formularioEnviado.set(false)
  }

  salvar(): void {
    if (!this.registroEditando() && !this.podeCadastrar()) return
    this.erro.set('')
    this.sucesso.set('')
    this.formularioEnviado.set(true)
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched()
      return
    }

    const definicao = this.definicao()
    const valores = this.formulario.getRawValue()
    const editando = this.registroEditando()
    const camposPayload = editando ? definicao.editFields : definicao.createFields
    const payload: Record<string, unknown> = {}
    for (const campo of camposPayload) {
      if (campo.key === 'nova_senha' || campo.studentOnly) continue
      const valorOriginal = valores[campo.key]
      const valor = campo.key === 'curso_id' && valorOriginal === '' ? null : valorOriginal
      if (valor === null && campo.key !== 'curso_id') continue
      if (valor === '' && !campo.required) continue
      payload[campo.key] = valor
    }

    let alunoCadastroIniciado = false
    let usuarioCriadoId: number | null = null
    const criandoAluno = !editando && this.chave() === 'usuarios' && valores['perfil'] === 'ALU'
    let requisicao: Observable<unknown>
    if (criandoAluno) {
      requisicao = this.api.post<{ id: number }>(definicao.endpoint, payload).pipe(concatMap((usuario) => {
        alunoCadastroIniciado = true
        usuarioCriadoId = usuario.id
        const cursoId = this.semCurso(valores['curso_id']) ? null : valores['curso_id']
        return this.api.post<unknown>('/alunos', {
          usuario_id: usuario.id,
          curso_id: cursoId,
        })
      }))
    } else if (editando) {
      requisicao = this.api.put<unknown>(`${definicao.endpoint}/${String(editando['id'])}`, payload)
    } else {
      requisicao = this.api.post<unknown>(definicao.endpoint, payload)
    }

    const novaSenha = valores['nova_senha']
    if (editando && this.chave() === 'usuarios' && typeof novaSenha === 'string' && novaSenha.length > 0) {
      requisicao = requisicao.pipe(concatMap(() =>
        this.api.patch<unknown>(`${definicao.endpoint}/${String(editando['id'])}`, { senha_hash: novaSenha })))
    }

    this.salvando.set(true)
    requisicao.subscribe({
      next: () => {
        this.salvando.set(false)
        this.sucesso.set(criandoAluno
          ? 'Usuário e cadastro de aluno criados com sucesso.'
          : `${definicao.singular} ${editando ? 'atualizado' : 'cadastrado'} com sucesso.`)
        this.cancelarEdicao()
        this.carregar()
        if (this.chave() === 'alunos') this.carregarOpcoesCursos()
      },
      error: (error: unknown) => {
        const mensagem = alunoCadastroIniciado
          ? `O usuário #${usuarioCriadoId} foi cadastrado, mas o cadastro de aluno falhou. Você pode concluir o vínculo na área Alunos. ${mensagemErro(error, 'Verifique os dados acadêmicos.')}`
          : mensagemErro(error, `Não foi possível salvar ${definicao.singular}.`)
        this.salvando.set(false)
        if (alunoCadastroIniciado) {
          this.cancelarEdicao()
          this.carregar()
        }
        this.erro.set(mensagem)
      },
    })
  }

  confirmarExclusao(registro: Registro): void {
    if (!this.podeExcluir()) return
    this.erro.set('')
    this.registroParaExcluir.set(registro)
  }

  excluir(): void {
    if (!this.podeExcluir()) return
    const registro = this.registroParaExcluir()
    if (!registro) return
    this.salvando.set(true)
    this.erro.set('')

    this.api.delete<void>(`${this.definicao().endpoint}/${String(registro['id'])}`).subscribe({
      next: () => {
        this.registroParaExcluir.set(null)
        this.salvando.set(false)
        this.sucesso.set(`${this.definicao().singular} excluído com sucesso.`)
        this.carregar()
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, `Não foi possível excluir ${this.definicao().singular}.`))
        this.salvando.set(false)
        this.registroParaExcluir.set(null)
      },
    })
  }

  opcoesDoCampo(campo: FieldDefinition): OpcaoSelect[] {
    if (campo.key === 'curso_id') return this.opcoesCursos()
    return campo.options ?? []
  }

  descricaoPagina(): string {
    if (this.chave() === 'alunos' || this.chave() === 'concedentes') {
      return 'Consulte e altere os registros existentes.'
    }
    return 'Cadastre, consulte e mantenha os registros do sistema.'
  }

  mensagemListaVazia(): string {
    if (this.pesquisa()) return 'Nenhum resultado encontrado.'
    if (this.chave() === 'alunos') return 'Os alunos são cadastrados automaticamente com usuários do perfil Aluno.'
    if (this.chave() === 'concedentes') return 'Os alunos cadastram concedentes durante a abertura de uma solicitação.'
    return 'Ainda não há registros.'
  }

  descricaoListaVazia(): string {
    if (this.pesquisa()) return 'Tente outra palavra-chave.'
    if (this.podeCadastrar()) return 'Use o botão acima para cadastrar o primeiro registro.'
    return 'Somente os registros existentes podem ser alterados nesta tela.'
  }

  campoVisivel(campo: FieldDefinition): boolean {
    return !campo.studentOnly || (
      !this.registroEditando() && this.formulario.controls['perfil']?.value === 'ALU'
    )
  }

  atualizarValidacoesPerfil(): void {
    const perfilAluno = !this.registroEditando()
      && this.formulario.controls['perfil']?.value === 'ALU'

    for (const campo of this.definicao().createFields.filter((item) => item.studentOnly)) {
      const controle = this.formulario.controls[campo.key]
      if (!controle) continue
      controle.setValidators(this.validadoresCampo(campo, Boolean(perfilAluno)))
      controle.updateValueAndValidity({ emitEvent: false })
    }
  }

  campoAlterado(campo: FieldDefinition): void {
    if (campo.key === 'perfil') this.atualizarValidacoesPerfil()
  }

  formatarCelula(registro: Registro, chave: string): string {
    const valor = getPath(registro, chave)
    if (valor === null || valor === undefined || valor === '') return '—'
    if (chave === 'ativo') return valor ? 'Ativo' : 'Inativo'
    if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não'
    if (typeof valor === 'string' && /(_em|data_hora)$/.test(chave)) {
      const data = new Date(valor)
      return Number.isNaN(data.getTime()) ? valor : data.toLocaleDateString('pt-BR')
    }
    return String(valor)
  }

  atualizarPesquisa(event: Event): void {
    this.pesquisa.set((event.target as HTMLInputElement).value)
  }

  private criarFormulario(registro?: Registro): void {
    const controles: Record<string, FormControl<FieldValue>> = {}
    for (const campo of this.campos()) {
      const valorInicial = registro
        ? fieldValue(registro[campo.key])
        : campo.defaultValue !== undefined
          ? campo.defaultValue
          : campo.type === 'checkbox' ? false : ''
      controles[campo.key] = new FormControl<FieldValue>(
        valorInicial,
        this.validadoresCampo(campo, false),
      )
    }
    this.formulario = new FormGroup(controles)
    this.atualizarValidacoesPerfil()
    this.formularioEnviado.set(false)
  }

  private semCurso(value: FieldValue | undefined): boolean {
    return value === null || value === undefined || value === ''
  }

  private validadoresCampo(campo: FieldDefinition, perfilAluno: boolean) {
    const validadores = []
    if (campo.required && (!campo.studentOnly || perfilAluno)) validadores.push(Validators.required)
    if (campo.type === 'email') validadores.push(Validators.email)
    if (campo.maxLength) validadores.push(Validators.maxLength(campo.maxLength))
    if (campo.type === 'number') validadores.push(Validators.min(1))
    return validadores
  }

  private carregar(): void {
    this.carregando.set(true)
    this.erro.set('')
    this.api.get<Registro[]>(this.definicao().endpoint).subscribe({
      next: (registros) => {
        this.registros.set(registros)
        this.carregando.set(false)
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, `Não foi possível carregar ${this.definicao().title.toLowerCase()}.`))
        this.carregando.set(false)
      },
    })
  }

  private carregarOpcoesCursos(): void {
    this.api.get<Curso[]>('/cursos').subscribe({
      next: (cursos) => {
        this.opcoesCursos.set(cursos.map((curso) => ({ label: curso.nome, value: curso.id })))
      },
      error: (error: unknown) => {
        this.erro.set(mensagemErro(error, 'Não foi possível carregar os cursos.'))
      },
    })
  }
}
