export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API de Estágios Supervisionados',
    version: '1.0.0',
    description: 'Documentação da API de usuários.',
  },
  servers: [{ url: '/' }],
  tags: [{ name: 'Usuários' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', maxLength: 150, example: 'Ana Silva' },
          email: { type: 'string', format: 'email', maxLength: 150, example: 'ana@example.com' },
          perfil: { type: 'string', maxLength: 50, example: 'admin' },
          ativo: { type: 'boolean', example: true },
        },
        required: ['id', 'nome', 'email', 'perfil', 'ativo'],
      },
      CriarUsuario: {
        type: 'object',
        properties: {
          nome: { type: 'string', maxLength: 150 },
          email: { type: 'string', format: 'email', maxLength: 150 },
          senha_hash: { type: 'string', format: 'password', description: 'Senha em texto puro; o servidor armazena somente o hash.' },
          perfil: { type: 'string', maxLength: 50 },
          ativo: { type: 'boolean' },
        },
        required: ['nome', 'email', 'senha_hash', 'perfil', 'ativo'],
      },
      Login: {
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email' },
          senha_hash: { type: 'string', format: 'password', description: 'Senha em texto puro.' },
        },
        required: ['email', 'senha_hash'],
      },
      Token: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'JWT para usar como Bearer token.' },
          usuario: { $ref: '#/components/schemas/Usuario' },
        },
        required: ['token', 'usuario'],
      },
      Erro: {
        type: 'object',
        properties: { erro: { type: 'string', example: 'Usuário não encontrado.' } },
      },
    },
    parameters: {
      id: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'ID numérico do usuário.',
        schema: { type: 'integer', minimum: 1 },
      },
    },
  },
  paths: {
    '/api/usuarios/login': {
      post: {
        tags: ['Usuários'],
        summary: 'Autenticar usuário',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Login' } } },
        },
        responses: {
          '200': { description: 'Login realizado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Token' } } } },
          '400': { description: 'Email ou senha não informados.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '401': { description: 'Credenciais inválidas.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '500': { description: 'Erro interno ou autenticação não configurada.' },
        },
      },
    },
    '/api/usuarios': {
      post: {
        tags: ['Usuários'],
        summary: 'Cadastrar usuário',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CriarUsuario' } } },
        },
        responses: {
          '201': { description: 'Usuário cadastrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          '400': { description: 'Email já cadastrado ou dados inválidos.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '500': { description: 'Erro ao cadastrar usuário.' },
        },
      },
      get: {
        tags: ['Usuários'],
        summary: 'Listar usuários',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Lista de usuários.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Usuario' } } } } },
          '401': { description: 'Token ausente, inválido ou expirado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/api/usuarios/{id}': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Usuários'],
        summary: 'Buscar usuário por ID',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Usuário encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          '400': { description: 'ID inválido.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '401': { description: 'Token ausente, inválido ou expirado.' },
          '404': { description: 'Usuário não encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
      put: {
        tags: ['Usuários'],
        summary: 'Atualizar dados do usuário',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  nome: { type: 'string', maxLength: 150 },
                  email: { type: 'string', format: 'email', maxLength: 150 },
                  perfil: { type: 'string', maxLength: 50 },
                  ativo: { type: 'boolean' },
                },
                minProperties: 1,
              },
            },
          },
        },
        responses: {
          '200': { description: 'Usuário atualizado.' },
          '400': { description: 'ID ou dados inválidos.' },
          '401': { description: 'Token ausente, inválido ou expirado.' },
          '404': { description: 'Usuário não encontrado.' },
        },
      },
      patch: {
        tags: ['Usuários'],
        summary: 'Atualizar senha do usuário',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { senha_hash: { type: 'string', format: 'password', description: 'Nova senha em texto puro.' } },
                required: ['senha_hash'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Senha atualizada.' },
          '400': { description: 'ID ou senha inválidos.' },
          '401': { description: 'Token ausente, inválido ou expirado.' },
          '404': { description: 'Usuário não encontrado.' },
        },
      },
      delete: {
        tags: ['Usuários'],
        summary: 'Excluir usuário',
        security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Usuário excluído.' },
          '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente, inválido ou expirado.' },
          '404': { description: 'Usuário não encontrado.' },
        },
      },
    },
  },
} as const
