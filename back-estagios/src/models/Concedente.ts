import 'reflect-metadata'

import {
  AllowNull,
  AutoIncrement,
  Column,
  DataType,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript'

@Table({ tableName: 'concedentes', timestamps: false })
export class ConcedenteModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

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
