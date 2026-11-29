import 'dotenv/config'

import { app, sequelize } from './app.js'

const port = Number(process.env.PORT ?? 3000)

async function startServer(): Promise<void> {
  try {
    await sequelize.authenticate()
    app.listen(port, () => {
      console.log(`Servidor rodando na porta ${port}`)
    })
  } catch (error) {
    console.error('Não foi possível conectar ao banco de dados:', error)
    process.exitCode = 1
  }
}

void startServer()
