import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AlunoCreate, AlunoUpdate } from '../src/schemas/aluno.schema.js'

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findByPk: vi.fn(),
  findOne: vi.fn(),
  update: vi.fn(),
}))

vi.mock('../src/models/Aluno.js', () => ({
  AlunoModel: {
    create: mocks.create,
    findByPk: mocks.findByPk,
    findOne: mocks.findOne,
  },
}))
vi.mock('../src/models/Concedente.js', () => ({ ConcedenteModel: class ConcedenteModel {} }))
vi.mock('../src/models/Curso.js', () => ({ CursoModel: class CursoModel {} }))
vi.mock('../src/models/User.js', () => ({ UserModel: class UserModel {} }))

import { alunoService } from '../src/services/cadastro.service.js'

afterEach(() => vi.clearAllMocks())

describe('alunoService course rule', () => {
  it('finds a student by the authenticated user id', async () => {
    mocks.findOne.mockResolvedValue({ id: 21, usuario_id: 7 })

    await alunoService.buscarPorUsuarioId(7)

    expect(mocks.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { usuario_id: 7 },
    }))
  })

  it('creates a course-less student as irregular', async () => {
    mocks.create.mockResolvedValue({ id: 4 })
    const dados: AlunoCreate = {
      usuario_id: 7,
      matricula: '20260003',
      curso_id: null,
      situacao_matricula: 'Regular',
    }

    await alunoService.criar(dados)

    expect(mocks.create).toHaveBeenCalledWith({
      ...dados,
      situacao_matricula: 'Irregular',
    })
  })

  it('generates a random matricula when the client omits it', async () => {
    mocks.create.mockResolvedValue({ id: 5 })

    await alunoService.criar({
      usuario_id: 8,
      curso_id: 3,
      situacao_matricula: 'Regular',
    })

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      usuario_id: 8,
      curso_id: 3,
      situacao_matricula: 'Regular',
      matricula: expect.stringMatching(/^EST-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i),
    }))
  })

  it('keeps a course-less student irregular when status alone is updated', async () => {
    const aluno = { curso_id: null, update: mocks.update }
    mocks.findByPk.mockResolvedValue(aluno)

    await alunoService.atualizar(4, { situacao_matricula: 'Regular' } satisfies AlunoUpdate)

    expect(mocks.update).toHaveBeenCalledWith({ situacao_matricula: 'Irregular' })
  })

  it('sets the status to irregular when the course is cleared', async () => {
    const aluno = { curso_id: 2, update: mocks.update }
    mocks.findByPk.mockResolvedValue(aluno)

    await alunoService.atualizar(4, {
      curso_id: null,
      situacao_matricula: 'Regular',
    } satisfies AlunoUpdate)

    expect(mocks.update).toHaveBeenCalledWith({
      curso_id: null,
      situacao_matricula: 'Irregular',
    })
  })
})
