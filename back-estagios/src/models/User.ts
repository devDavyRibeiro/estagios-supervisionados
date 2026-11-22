import 'reflect-metadata'

import {
  AllowNull,
  AutoIncrement,
  Column,
  DataType,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript'
import type { ICreateUser, IUser } from '../interfaces/usuario.interface.js'

@Table({
  tableName: 'users',
  timestamps: false,
})
export class UserModel extends Model<IUser, ICreateUser> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(false)
  @Column(DataType.STRING(150))
  declare nome: string

  @AllowNull(false)
  @Column(DataType.STRING(150))
  declare email: string

  @AllowNull(false)
  @Column(DataType.STRING(255))
  declare senha_hash: string

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare perfil: string

  @AllowNull(false)
  @Column(DataType.BOOLEAN)
  declare ativo: boolean

}
