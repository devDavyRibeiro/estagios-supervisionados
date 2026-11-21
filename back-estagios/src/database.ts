import { resolve } from 'node:path'
import { Sequelize } from 'sequelize-typescript'
import { User } from './models/User.js'

const storage = resolve(process.cwd(), process.env.DB_STORAGE ?? 'database.sqlite')

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
  models: [User],
})
