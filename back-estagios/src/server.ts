import 'dotenv/config'

import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { usuarioRouter } from './routes/usuario.route.js'
import { sequelize } from './database.js'
import { openApiSpec } from './docs/openapi.js'

const app = express();
app.get('/api-docs.json', (_req, res) => res.json(openApiSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))
app.use(express.json())
app.use('/api/usuarios', usuarioRouter)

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
