import { randomUUID } from 'node:crypto'
import { AlunoModel } from '../models/Aluno.js'
import { ConcedenteModel } from '../models/Concedente.js'
import { CursoModel } from '../models/Curso.js'
import { UserModel } from '../models/User.js'
import type { AlunoCreate, AlunoUpdate } from '../schemas/aluno.schema.js'
import type { ConcedenteCreate, ConcedenteUpdate } from '../schemas/concedente.schema.js'
import type { CursoCreate, CursoUpdate } from '../schemas/curso.schema.js'

export const cursoService = {
  listar: () => CursoModel.findAll({ order: [['id', 'ASC']] }),
  buscar: (id: number) => CursoModel.findByPk(id),
  criar: (dados: CursoCreate) => CursoModel.create(dados),
  atualizar: async (id: number, dados: CursoUpdate) => {
    const curso = await CursoModel.findByPk(id)
    if (!curso) return null
    await curso.update(dados)
    return curso
  },
  excluir: async (id: number) => {
    const curso = await CursoModel.findByPk(id)
    if (!curso) return false
    await curso.destroy()
    return true
  },
}

export const alunoService = {
  listar: (where: { curso_id?: number; situacao_matricula?: 'Regular' | 'Irregular' }) =>
    AlunoModel.findAll({
      where,
      include: [
        { model: UserModel, attributes: { exclude: ['senha_hash'] } },
        CursoModel,
      ],
      order: [['id', 'ASC']],
    }),
  buscar: (id: number) => AlunoModel.findByPk(id, {
    include: [
      { model: UserModel, attributes: { exclude: ['senha_hash'] } },
      CursoModel,
    ],
  }),
  buscarPorUsuarioId: (usuarioId: number) => AlunoModel.findOne({
    where: { usuario_id: usuarioId },
    include: [
      { model: UserModel, attributes: { exclude: ['senha_hash'] } },
      CursoModel,
    ],
  }),
  criar: (dados: AlunoCreate) => AlunoModel.create({
    ...dados,
    matricula: dados.matricula ?? `EST-${randomUUID()}`,
    situacao_matricula: dados.curso_id === null ? 'Irregular' : dados.situacao_matricula,
  }),
  atualizar: async (id: number, dados: AlunoUpdate) => {
    const aluno = await AlunoModel.findByPk(id)
    if (!aluno) return null
    const cursoId = dados.curso_id === undefined ? aluno.curso_id : dados.curso_id
    const dadosAtualizados = cursoId === null
      ? { ...dados, situacao_matricula: 'Irregular' as const }
      : {...dados, situacao_matricula:'Regular' as const}
    await aluno.update(dadosAtualizados)
    return aluno
  },
  excluir: async (id: number) => {
    const aluno = await AlunoModel.findByPk(id)
    if (!aluno) return false
    await aluno.destroy()
    return true
  },
}

export const concedenteService = {
  listar: () => ConcedenteModel.findAll({ order: [['id', 'ASC']] }),
  listarMinhas: (usuarioId: number) => ConcedenteModel.findAll({
    where: { criado_por: usuarioId },
    order: [['id', 'ASC']],
  }),
  buscar: (id: number) => ConcedenteModel.findByPk(id),
  criar: (dados: ConcedenteCreate, usuarioId: number) =>
    ConcedenteModel.create({ ...dados, criado_por: usuarioId }),
  atualizar: async (id: number, dados: ConcedenteUpdate) => {
    const concedente = await ConcedenteModel.findByPk(id)
    if (!concedente) return null
    await concedente.update(dados)
    return concedente
  },
  excluir: async (id: number) => {
    const concedente = await ConcedenteModel.findByPk(id)
    if (!concedente) return false
    await concedente.destroy()
    return true
  },
}
