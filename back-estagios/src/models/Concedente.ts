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
import { UserModel } from './User.js'

@Table({ tableName: 'concedentes', timestamps: false })
export class ConcedenteModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(true)
  @ForeignKey(() => UserModel)
  @Column(DataType.INTEGER)
  declare criado_por: number | null

  @BelongsTo(() => UserModel, 'criado_por')
  declare criador?: UserModel | null

  @AllowNull(false)
  @Column(DataType.STRING(150))
  declare razao_social: string

  @AllowNull(false)
  @Unique
  @Column(DataType.STRING(50))
  declare identificador: string

  @AllowNull(false)
  @Column(DataType.STRING(100))
  declare contato: string

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare situacao_convenio_declarada: string
}
