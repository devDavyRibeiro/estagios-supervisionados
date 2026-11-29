import 'reflect-metadata'

import {
  AllowNull,
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript'
import { CursoModel } from './Curso.js'
import { UserModel } from './User.js'

@Table({ tableName: 'alunos', timestamps: false })
export class AlunoModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(false)
  @Unique
  @ForeignKey(() => UserModel)
  @Column(DataType.INTEGER)
  declare usuario_id: number

  @BelongsTo(() => UserModel, 'usuario_id')
  declare usuario?: UserModel

  @AllowNull(false)
  @Unique
  @Column(DataType.STRING(50))
  declare matricula: string

  @AllowNull(true)
  @ForeignKey(() => CursoModel)
  @Column(DataType.INTEGER)
  declare curso_id: number | null

  @BelongsTo(() => CursoModel, 'curso_id')
  declare curso?: CursoModel | null

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare situacao_matricula: string
}
