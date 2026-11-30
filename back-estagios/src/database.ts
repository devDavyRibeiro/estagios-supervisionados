import { resolve } from 'node:path'
import { Sequelize } from 'sequelize-typescript'
import { AlunoModel } from './models/Aluno.js'
import { ConcedenteModel } from './models/Concedente.js'
import { CursoModel } from './models/Curso.js'
import { UserModel } from './models/User.js'
import { SolicitacaoModel } from './models/Solicitacao.js'
import { DocumentoModel } from './models/Documento.js'
import { HistoricoStatusModel } from './models/HistoricoStatus.js'
import { ParecerModel } from './models/Parecer.js'

const configuredStorage = process.env.DB_STORAGE ?? 'database.sqlite'
const storage = configuredStorage === ':memory:'
  ? configuredStorage
  : resolve(process.cwd(), configuredStorage)

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
  models: [
    UserModel,
    CursoModel,
    AlunoModel,
    ConcedenteModel,
    SolicitacaoModel,
    DocumentoModel,
    HistoricoStatusModel,
    ParecerModel,
  ],
})
