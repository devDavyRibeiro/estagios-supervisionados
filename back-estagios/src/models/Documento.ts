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

@Table({ tableName: 'documentos', timestamps: false })
export class DocumentoModel extends Model {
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
  @Column(DataType.STRING(50))
  declare tipo: string

  @AllowNull(false)
  @Column(DataType.STRING(255))
  declare nome_arquivo: string

  @AllowNull(false)
  @Column(DataType.STRING(255))
  declare caminho_seguro: string

  @AllowNull(false)
  @ForeignKey(() => UserModel)
  @Column(DataType.INTEGER)
  declare enviado_por: number

  @BelongsTo(() => UserModel, 'enviado_por')
  declare usuario?: UserModel

  @AllowNull(false)
  @Column(DataType.DATE)
  declare data_envio: Date
}
