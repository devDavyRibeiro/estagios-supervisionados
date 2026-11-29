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
} from 'sequelize-typescript'
import { SolicitacaoModel } from './Solicitacao.js'
import { UserModel } from './User.js'

@Table({ tableName: 'historico_status', timestamps: false })
export class HistoricoStatusModel extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @AllowNull(false)
  @ForeignKey(() => SolicitacaoModel)
  @Column(DataType.INTEGER)
  declare solicitacao_id: number

  @BelongsTo(() => SolicitacaoModel, 'solicitacao_id')
  declare solicitacao?: SolicitacaoModel

  @AllowNull(true)
  @Column(DataType.STRING(50))
  declare status_anterior: string | null

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare status_novo: string

  @AllowNull(false)
  @ForeignKey(() => UserModel)
  @Column(DataType.INTEGER)
  declare autor_id: number

  @BelongsTo(() => UserModel, 'autor_id')
  declare autor?: UserModel

  @AllowNull(false)
  @Column(DataType.TEXT)
  declare motivo: string

  @AllowNull(false)
  @Column(DataType.DATE)
  declare data_hora: Date
}
