import 'reflect-metadata'

import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript'
import { AlunoModel } from './Aluno.js'
import { ConcedenteModel } from './Concedente.js'
import { CursoModel } from './Curso.js'
import { DocumentoModel } from './Documento.js'
import { HistoricoStatusModel } from './HistoricoStatus.js'
import { ParecerModel } from './Parecer.js'

@Table({ tableName: 'solicitacoes', timestamps: false })
export class SolicitacaoModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(false)
  @ForeignKey(() => AlunoModel)
  @Column(DataType.INTEGER)
  declare aluno_id: number

  @BelongsTo(() => AlunoModel, 'aluno_id')
  declare aluno?: AlunoModel

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare modalidade: string

  @AllowNull(false)
  @ForeignKey(() => CursoModel)
  @Column(DataType.INTEGER)
  declare curso_id: number

  @BelongsTo(() => CursoModel, 'curso_id')
  declare curso?: CursoModel

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare status: string

  @AllowNull(true)
  @ForeignKey(() => ConcedenteModel)
  @Column(DataType.INTEGER)
  declare concedente_id: number | null

  @BelongsTo(() => ConcedenteModel, 'concedente_id')
  declare concedente?: ConcedenteModel

  @AllowNull(true)
  @Column(DataType.STRING(50))
  declare responsavel_seguro: string | null

  @AllowNull(true)
  @Column(DataType.TEXT)
  declare descricao_atividade: string | null

  @AllowNull(true)
  @Column(DataType.INTEGER)
  declare carga_horaria_solicitada: number | null

  @AllowNull(false)
  @Column(DataType.DATE)
  declare criada_em: Date

  @AllowNull(true)
  @Column(DataType.DATE)
  declare enviada_em: Date | null

  @HasMany(() => DocumentoModel, 'solicitacao_id')
  declare documentos?: DocumentoModel[]

  @HasMany(() => HistoricoStatusModel, 'solicitacao_id')
  declare historico_status?: HistoricoStatusModel[]

  @HasMany(() => ParecerModel, 'solicitacao_id')
  declare pareceres?: ParecerModel[]
}
