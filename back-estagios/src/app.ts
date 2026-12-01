import express from 'express'
import cors from 'cors'
import swaggerUi from 'swagger-ui-express'
import { alunoRouter } from './routes/aluno.route.js'
import { concedenteRouter } from './routes/concedente.route.js'
import { cursoRouter } from './routes/curso.route.js'
import { solicitacaoRouter } from './routes/solicitacao.route.js'
import { usuarioRouter } from './routes/usuario.route.js'
import { openApiSpec } from './docs/openapi.js'
import { sequelize } from './database.js'

export const app = express()
app.use(cors({ origin: 'http://localhost:4200' }))
app.get('/api-docs.json', (_req, res) => res.json(openApiSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec))
app.use(express.json())
app.use('/api/usuarios', usuarioRouter)
app.use('/api/cursos', cursoRouter)
app.use('/api/alunos', alunoRouter)
app.use('/api/concedentes', concedenteRouter)
app.use('/api/solicitacoes', solicitacaoRouter)
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Erro não tratado na API.', error)
  res.status(500).json({ erro: 'Ocorreu um erro interno no servidor.' })
})

export { sequelize }
