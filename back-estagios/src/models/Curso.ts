import 'reflect-metadata'

import {
  AllowNull,
  AutoIncrement,
  Column,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript'

@Table({ tableName: 'cursos', timestamps: false })
export class CursoModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(false)
  @Column(DataType.STRING(150))
  declare nome: string

  @AllowNull(false)
  @Column(DataType.INTEGER)
  declare carga_horaria_estagio: number

  @AllowNull(false)
  @Default(false)
  @Column(DataType.BOOLEAN)
  declare permite_equiparacao: boolean
}
