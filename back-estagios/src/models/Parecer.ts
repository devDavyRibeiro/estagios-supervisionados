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

@Table({ tableName: 'pareceres', timestamps: false })
export class ParecerModel extends Model {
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

  @AllowNull(false)
  @ForeignKey(() => UserModel)
  @Column(DataType.INTEGER)
  declare avaliador_id: number

  @BelongsTo(() => UserModel, 'avaliador_id')
  declare avaliador?: UserModel

  @AllowNull(false)
  @Column(DataType.STRING(50))
  declare resultado: string

  @AllowNull(false)
  @Column(DataType.TEXT)
  declare justificativa: string

  @AllowNull(false)
  @Column(DataType.JSON)
  declare checklist: Array<{
    item: string
    conforme: boolean
    observacao?: string
  }> | { justificativa: string }

  @AllowNull(true)
  @Column(DataType.INTEGER)
  declare horas_reconhecidas: number | null

  @AllowNull(false)
  @Column(DataType.DATE)
  declare data: Date
}
