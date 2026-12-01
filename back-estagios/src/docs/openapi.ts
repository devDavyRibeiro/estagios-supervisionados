export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'API de Estágios Supervisionados',
    version: '1.0.0',
    description: 'Documentação da API de gestão de estágios supervisionados.',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Usuários' },
    { name: 'Cursos' },
    { name: 'Alunos' },
    { name: 'Concedentes' },
    { name: 'Solicitações' },
  ],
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
          perfil: { type: 'string', maxLength: 50, example: 'ADM' },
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
          perfil: { type: 'string', maxLength: 50, example: 'SEC' },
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
      Curso: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', maxLength: 150, example: 'Análise e Desenvolvimento de Sistemas' },
          carga_horaria_estagio: { type: 'integer', minimum: 1, example: 240 },
          permite_equiparacao: { type: 'boolean', default: false, example: true },
        },
        required: ['id', 'nome', 'carga_horaria_estagio', 'permite_equiparacao'],
      },
      CriarCurso: {
        type: 'object',
        properties: {
          nome: { type: 'string', maxLength: 150 },
          carga_horaria_estagio: { type: 'integer', minimum: 1 },
          permite_equiparacao: { type: 'boolean', default: false },
        },
        required: ['nome', 'carga_horaria_estagio'],
      },
      AtualizarCurso: {
        type: 'object',
        properties: {
          nome: { type: 'string', maxLength: 150 },
          carga_horaria_estagio: { type: 'integer', minimum: 1 },
          permite_equiparacao: { type: 'boolean' },
        },
        minProperties: 1,
      },
      Aluno: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          usuario_id: { type: 'integer', example: 5 },
          matricula: { type: 'string', maxLength: 50, example: '2026000123' },
          curso_id: { type: 'integer', nullable: true, example: 1 },
          situacao_matricula: { type: 'string', enum: ['Regular', 'Irregular'] },
          usuario: { $ref: '#/components/schemas/Usuario' },
          curso: { allOf: [{ $ref: '#/components/schemas/Curso' }], nullable: true },
        },
        required: ['id', 'usuario_id', 'matricula', 'curso_id', 'situacao_matricula'],
      },
      CriarAluno: {
        type: 'object',
        properties: {
          usuario_id: { type: 'integer', minimum: 1 },
          matricula: { type: 'string', maxLength: 50, description: 'Opcional; se omitida, o backend gera uma matrícula aleatória.' },
          curso_id: { type: 'integer', minimum: 1, nullable: true, description: 'Opcional; sem curso, a matrícula será considerada irregular.' },
          situacao_matricula: { type: 'string', enum: ['Regular', 'Irregular'], description: 'Opcional; sem curso, será Irregular; com curso e omitida, será Regular.' },
        },
        required: ['usuario_id'],
      },
      Concedente: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          criado_por: { type: 'integer', nullable: true },
          razao_social: { type: 'string', maxLength: 150, example: 'Empresa Exemplo Ltda.' },
          identificador: { type: 'string', maxLength: 50, example: '00.000.000/0001-00' },
          contato: { type: 'string', maxLength: 100, example: 'contato@example.test' },
          situacao_convenio_declarada: { type: 'string', maxLength: 50, example: 'Ativo' },
        },
        required: ['id', 'razao_social', 'identificador', 'contato', 'situacao_convenio_declarada'],
      },
      CriarConcedente: {
        type: 'object',
        properties: {
          razao_social: { type: 'string', maxLength: 150 },
          identificador: { type: 'string', maxLength: 50 },
          contato: { type: 'string', maxLength: 100 },
          situacao_convenio_declarada: { type: 'string', maxLength: 50 },
        },
        required: ['razao_social', 'identificador', 'contato', 'situacao_convenio_declarada'],
      },
      AtualizarConcedente: {
        type: 'object',
        properties: {
          razao_social: { type: 'string', maxLength: 150 },
          identificador: { type: 'string', maxLength: 50 },
          contato: { type: 'string', maxLength: 100 },
          situacao_convenio_declarada: { type: 'string', maxLength: 50 },
        },
        minProperties: 1,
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
        description: 'ID numérico do registro.',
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
    '/api/cursos': {
      get: {
        tags: ['Cursos'],
        summary: 'Listar cursos',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Lista de cursos.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Curso' } } } } },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão.' },
        },
      },
      post: {
        tags: ['Cursos'],
        summary: 'Cadastrar curso',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CriarCurso' } } } },
        responses: {
          '201': { description: 'Curso cadastrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Curso' } } } },
          '400': { description: 'Dados inválidos ou conflitantes.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/cursos/{id}': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Cursos'], summary: 'Buscar curso por ID', security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Curso encontrado.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Curso' } } } },
          '400': { description: 'ID inválido.' }, '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão.' }, '404': { description: 'Curso não encontrado.' },
        },
      },
      put: {
        tags: ['Cursos'], summary: 'Atualizar curso', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtualizarCurso' } } } },
        responses: {
          '200': { description: 'Curso atualizado.' }, '400': { description: 'ID ou dados inválidos.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Curso não encontrado.' },
        },
      },
      delete: {
        tags: ['Cursos'], summary: 'Excluir curso', security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Curso excluído.' }, '400': { description: 'ID inválido ou curso vinculado a alunos.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Curso não encontrado.' },
        },
      },
    },
    '/api/alunos': {
      get: {
        tags: ['Alunos'],
        summary: 'Listar alunos',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'curso_id', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'situacao_matricula', in: 'query', schema: { type: 'string', enum: ['Regular', 'Irregular'] } },
        ],
        responses: {
          '200': { description: 'Lista de alunos com usuário e curso associados.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Aluno' } } } } },
          '400': { description: 'Filtros inválidos.' }, '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão.' },
        },
      },
      post: {
        tags: ['Alunos'], summary: 'Cadastrar aluno', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CriarAluno' } } } },
        responses: {
          '201': { description: 'Aluno cadastrado.' }, '400': { description: 'Dados inválidos ou conflitantes.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/alunos/{id}': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Alunos'], summary: 'Buscar aluno com usuário e curso (quando vinculado)', security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Aluno encontrado com relacionamentos.' }, '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Aluno não encontrado.' },
        },
      },
      put: {
        tags: ['Alunos'], summary: 'Atualizar dados acadêmicos do aluno', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: {
          type: 'object', properties: {
            matricula: { type: 'string', maxLength: 50 },
            curso_id: { type: 'integer', minimum: 1, nullable: true, description: 'Pode ser null; nesse caso, a matrícula será definida como irregular.' },
            situacao_matricula: { type: 'string', enum: ['Regular', 'Irregular'] },
          }, minProperties: 1,
        } } } },
        responses: {
          '200': { description: 'Aluno atualizado.' }, '400': { description: 'ID ou dados inválidos.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Aluno não encontrado.' },
        },
      },
      delete: {
        tags: ['Alunos'], summary: 'Excluir cadastro de aluno', security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Aluno excluído.' }, '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Aluno não encontrado.' },
        },
      },
    },
    '/api/concedentes': {
      get: {
        tags: ['Concedentes'], summary: 'Listar concedentes', security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Lista de concedentes.', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Concedente' } } } } },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
        },
      },
      post: {
        tags: ['Concedentes'], summary: 'Cadastrar concedente', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CriarConcedente' } } } },
        responses: {
          '201': { description: 'Concedente cadastrada.' }, '400': { description: 'Dados inválidos ou identificador duplicado.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
        },
      },
    },
    '/api/concedentes/minhas': {
      get: {
        tags: ['Concedentes'],
        summary: 'Listar concedentes criadas pelo aluno autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Lista de concedentes de autoria do usuário.' },
          '401': { description: 'Token ausente ou inválido.' },
        },
      },
    },
    '/api/concedentes/{id}': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Concedentes'], summary: 'Buscar concedente por ID', security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Concedente encontrada.' }, '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Concedente não encontrada.' },
        },
      },
      put: {
        tags: ['Concedentes'],
        summary: 'Atualizar concedente',
        description: 'Alunos podem atualizar somente concedentes criadas por eles; Secretaria e Administração podem atualizar qualquer registro.',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtualizarConcedente' } } } },
        responses: {
          '200': { description: 'Concedente atualizada.' }, '400': { description: 'ID ou dados inválidos.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Concedente não encontrada.' },
        },
      },
      delete: {
        tags: ['Concedentes'], summary: 'Excluir concedente', security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Concedente excluída.' }, '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' }, '403': { description: 'Perfil sem permissão.' },
          '404': { description: 'Concedente não encontrada.' },
        },
      },
    },
    '/api/solicitacoes/fila-analise-academica': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar estágios regulares na fila de análise do PAE',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Fila de solicitações Estágio Regular com dados resumidos do aluno e do curso.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar a fila.' },
        },
      },
    },
    '/api/solicitacoes/{id}/dossie-pae': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar dossiê de estágio regular para avaliação do PAE',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Dados do aluno, curso, concedente, documentos, auditoria e pareceres prévios.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar o dossiê.' },
          '404': { description: 'Solicitação de estágio regular não encontrada.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos/{documentoId}/arquivo-academico': {
      parameters: [
        { $ref: '#/components/parameters/id' },
        {
          name: 'documentoId',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      ],
      get: {
        tags: ['Solicitações'],
        summary: 'Visualizar PDF TCE ou PAE para avaliação acadêmica',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'PDF transmitido de forma autenticada.', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode visualizar os documentos.' },
          '404': { description: 'Documento ou arquivo não encontrado.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/{id}/parecer-pae': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Registrar parecer técnico-pedagógico do PAE',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  decisao: { type: 'string', enum: ['APROVAR', 'DEVOLVER'] },
                  checklist: {
                    type: 'array',
                    minItems: 7,
                    maxItems: 7,
                    items: {
                      type: 'object',
                      properties: {
                        item: {
                          type: 'string',
                          enum: [
                            'descricao_atividades',
                            'tecnicas_ferramentas',
                            'carga_horaria_vigencia',
                            'compatibilidade_ppc',
                            'alinhamento_datas_tce_pae',
                            'perfil_concedente',
                            'responsabilidade_seguro',
                          ],
                        },
                        conforme: { type: 'boolean' },
                        observacao: {
                          type: 'string',
                          minLength: 5,
                          maxLength: 1000,
                          description: 'Obrigatória para cada critério com conforme=false.',
                        },
                      },
                      required: ['item', 'conforme'],
                    },
                  },
                },
                required: ['decisao', 'checklist'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Parecer, transição de status e auditoria registrados atomicamente.' },
          '400': { description: 'Decisão inválida ou critério pendente sem justificativa válida.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode deliberar.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/{id}/relatorios': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Enviar relatório final do estágio',
        description: 'Recebe somente RELATORIO_FINAL em PDF, com limite de 5 MB. O envio altera o status de Em execução para Em avaliação final; após devolução, permite reenvio.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  tipo: { type: 'string', enum: ['RELATORIO_FINAL'] },
                  arquivo: { type: 'string', format: 'binary' },
                },
                required: ['tipo', 'arquivo'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Relatório armazenado e encaminhado para avaliação.' },
          '400': { description: 'Tipo ou arquivo PDF inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'A solicitação não pertence ao aluno autenticado.' },
          '409': { description: 'Solicitação não está em execução ou aguardando correção do relatório final.' },
          '413': { description: 'Arquivo excede 5 MB.' },
        },
      },
    },
    '/api/solicitacoes/fila-avaliacao-final': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar relatórios finais aguardando avaliação',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Fila de solicitações em avaliação final.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar a fila.' },
        },
      },
    },
    '/api/solicitacoes/{id}/dossie-relatorio-final': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar dossiê do relatório final',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Dados do aluno, curso, concedente, relatório, histórico e pareceres.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar o dossiê.' },
          '404': { description: 'Solicitação de estágio regular não encontrada.' },
          '409': { description: 'Solicitação não está em avaliação final.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos/{documentoId}/arquivo-relatorio': {
      parameters: [
        { $ref: '#/components/parameters/id' },
        {
          name: 'documentoId',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      ],
      get: {
        tags: ['Solicitações'],
        summary: 'Visualizar PDF do relatório final',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'PDF transmitido de forma autenticada.', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode visualizar o relatório.' },
          '404': { description: 'Relatório ou arquivo não encontrado.' },
          '409': { description: 'Solicitação não está em avaliação final.' },
        },
      },
    },
    '/api/solicitacoes/{id}/avaliar-relatorio': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Avaliar relatório final',
        description: 'APROVAR conclui a solicitação. DEVOLVER exige justificativa técnica e move para Aguardando correção. Parecer e histórico são registrados atomicamente.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  decisao: { type: 'string', enum: ['APROVAR', 'DEVOLVER'] },
                  justificativa: { type: 'string', minLength: 5, maxLength: 2000 },
                },
                required: ['decisao', 'justificativa'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Parecer, transição do status e auditoria registrados.' },
          '400': { description: 'Decisão ou justificativa inválida.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode avaliar o relatório.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'Solicitação não está em avaliação final.' },
        },
      },
    },
    '/api/solicitacoes/fila-assinatura': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar solicitações aguardando assinatura da Direção',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Fila de solicitações aguardando formalização.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Direção pode consultar a fila.' },
        },
      },
    },
    '/api/solicitacoes/{id}/dossie-consolidado': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar dossiê consolidado para formalização',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Dados do aluno, curso, concedente, documentos, histórico e pareceres favoráveis.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Direção pode consultar o dossiê.' },
          '404': { description: 'Solicitação não encontrada.' },
          '422': { description: 'A solicitação não está aguardando assinatura.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos/{documentoId}/arquivo-formalizacao': {
      parameters: [
        { $ref: '#/components/parameters/id' },
        {
          name: 'documentoId',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      ],
      get: {
        tags: ['Solicitações'],
        summary: 'Visualizar PDF anexado para formalização',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'PDF transmitido de forma autenticada.', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Direção pode visualizar os documentos.' },
          '404': { description: 'Documento ou arquivo não encontrado.' },
          '422': { description: 'A solicitação não está aguardando assinatura.' },
        },
      },
    },
    '/api/solicitacoes/{id}/formalizar': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Formalizar solicitação com assinatura simulada',
        description: 'Registra a trilha de auditoria e transita por Formalizado até Em execução. A assinatura é apenas demonstrativa e não possui validade jurídica ou integração com o SEI.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { observacoes: { type: 'string', minLength: 1, maxLength: 2000 } },
                required: ['observacoes'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Solicitação formalizada; o payload sinaliza a natureza demonstrativa da assinatura.' },
          '400': { description: 'Observações ausentes ou inválidas.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Direção pode formalizar solicitações.' },
          '404': { description: 'Solicitação não encontrada.' },
          '422': { description: 'Status inválido ou aprovações/documentos anteriores ausentes ou inválidos.' },
        },
      },
    },
    '/api/solicitacoes/fila-equivalencia-equiparacao': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar equivalências e equiparações em análise acadêmica',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Fila acadêmica com dados resumidos do aluno, curso e carga horária solicitada.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar a fila.' },
        },
      },
    },
    '/api/solicitacoes/{id}/dossie-equivalencia': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar dossiê de equivalência/equiparação',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Dossiê, comprovantes, histórico e pareceres da solicitação.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode consultar o dossiê.' },
          '404': { description: 'Solicitação de equivalência/equiparação não encontrada.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos/{documentoId}/arquivo-equivalencia': {
      parameters: [
        { $ref: '#/components/parameters/id' },
        {
          name: 'documentoId',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      ],
      get: {
        tags: ['Solicitações'],
        summary: 'Visualizar comprovante para avaliação de equivalência/equiparação',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'PDF transmitido de forma autenticada.', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode visualizar os comprovantes.' },
          '404': { description: 'Documento ou arquivo não encontrado.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/{id}/parecer-equivalencia': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Registrar parecer acadêmico de equivalência/equiparação',
        description: 'Deferimento parcial exige horas reconhecidas entre 1 e a carga horária solicitada.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  resultado: {
                    type: 'string',
                    enum: ['Deferido Integralmente', 'Deferido Parcialmente', 'Indeferido'],
                  },
                  horas_reconhecidas: { type: 'integer', minimum: 1 },
                  justificativa: { type: 'string', minLength: 10, maxLength: 2000 },
                },
                required: ['resultado', 'justificativa'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Parecer, status e auditoria registrados atomicamente.' },
          '400': { description: 'Resultado, horas reconhecidas ou justificativa inválidos.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas PROF ou COORD pode deliberar.' },
          '404': { description: 'Solicitação de equivalência/equiparação não encontrada.' },
          '409': { description: 'A solicitação não está em análise acadêmica.' },
          '422': { description: 'Horas reconhecidas excedem a carga horária solicitada.' },
        },
      },
    },
    '/api/solicitacoes/fila-conferencia': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar solicitações aguardando conferência documental',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Fila de solicitações em conferência com dados resumidos do aluno e curso.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode consultar a fila.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos-conferencia': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Listar documentos e links seguros para conferência',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Documentos da solicitação com URLs protegidas para visualização.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode visualizar documentos de conferência.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'A solicitação não está em conferência.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos/{documentoId}/arquivo': {
      parameters: [
        { $ref: '#/components/parameters/id' },
        {
          name: 'documentoId',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      ],
      get: {
        tags: ['Solicitações'],
        summary: 'Visualizar PDF anexado para conferência',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Arquivo PDF transmitido de forma autenticada.', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } },
          '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode visualizar documentos de conferência.' },
          '404': { description: 'Documento ou arquivo não encontrado.' },
        },
      },
    },
    '/api/solicitacoes/{id}/encaminhar-analise': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Encaminhar solicitação para análise acadêmica',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Solicitação encaminhada com registro de auditoria.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode triar solicitações.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'A solicitação não está em conferência.' },
        },
      },
    },
    '/api/solicitacoes/{id}/devolver': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Devolver solicitação para correção',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { motivo: { type: 'string', minLength: 5, maxLength: 2000 } },
                required: ['motivo'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Solicitação devolvida com justificativa registrada na auditoria.' },
          '400': { description: 'Motivo obrigatório ou inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode triar solicitações.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'A solicitação não está em conferência.' },
        },
      },
    },
    '/api/solicitacoes/{id}/indeferir-administrativo': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Indeferir solicitação administrativamente',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { motivo: { type: 'string', minLength: 5, maxLength: 2000 } },
                required: ['motivo'],
              },
            },
          },
        },
        responses: {
          '200': { description: 'Solicitação indeferida com justificativa registrada na auditoria.' },
          '400': { description: 'Motivo obrigatório ou inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Apenas a Secretaria pode triar solicitações.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'A solicitação não está em conferência.' },
        },
      },
    },
    '/api/solicitacoes': {
      post: {
        tags: ['Solicitações'],
        summary: 'Criar rascunho de estágio regular',
        description: 'Disponível para alunos com matrícula regular. O curso é obtido do cadastro do aluno.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  concedente_id: { type: 'integer', minimum: 1 },
                  responsavel_seguro: { type: 'string', enum: ['Concedente', 'Instituição'] },
                },
                required: ['concedente_id', 'responsavel_seguro'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Solicitação criada no estado Rascunho.' },
          '400': { description: 'Dados inválidos ou concedente inexistente.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão ou usuário sem cadastro de aluno.' },
          '422': { description: 'Matrícula irregular.' },
        },
      },
    },
    '/api/solicitacoes/equivalencia-equiparacao': {
      post: {
        tags: ['Solicitações'],
        summary: 'Criar rascunho de equivalência profissional ou equiparação acadêmica',
        description: 'Valida matrícula regular; para equiparação acadêmica, também verifica a permissão do PPC do curso.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  modalidade: { type: 'string', enum: ['Equivalência Profissional', 'Equiparação Acadêmica'] },
                  descricao_atividade: { type: 'string', minLength: 1, maxLength: 5000 },
                  carga_horaria_solicitada: { type: 'integer', minimum: 1 },
                },
                required: ['modalidade', 'descricao_atividade', 'carga_horaria_solicitada'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Solicitação criada no estado Rascunho.' },
          '400': { description: 'Dados inválidos.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão ou usuário sem cadastro de aluno.' },
          '422': { description: 'Matrícula irregular ou PPC sem permissão para equiparação acadêmica.' },
        },
      },
    },
    '/api/solicitacoes/minhas': {
      get: {
        tags: ['Solicitações'],
        summary: 'Listar solicitações do aluno autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Lista de solicitações do aluno, incluindo o motivo da última devolução quando houver pendência.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Perfil sem permissão ou usuário sem cadastro de aluno.' },
        },
      },
    },
    '/api/solicitacoes/{id}': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar solicitação, documentos e histórico',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Detalhes da solicitação sem expor o caminho privado dos arquivos.' },
          '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
        },
      },
    },
    '/api/solicitacoes/{id}/pendencias': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      get: {
        tags: ['Solicitações'],
        summary: 'Consultar pendências de uma solicitação do aluno',
        description: 'Retorna documentos anteriores e a justificativa mais recente de devolução sem expor caminhos privados.',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Dados da solicitação aguardando correção.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
          '422': { description: 'Solicitação não está aguardando correção.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos-correcao': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Anexar nova versão de um documento corrigido',
        description: 'Aceita PDF de até 5 MB somente quando a solicitação pertence ao aluno autenticado e está aguardando correção. Mantém versões anteriores.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  tipo: {
                    type: 'string',
                    enum: ['TCE', 'PAE', 'COMPROVANTE_VINCULO', 'DESCRICAO_TECNICA', 'RELATORIO_ORIENTADOR', 'OUTRO'],
                  },
                  arquivo: { type: 'string', format: 'binary' },
                },
                required: ['tipo', 'arquivo'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Nova versão registrada sem apagar as anteriores.' },
          '400': { description: 'Tipo de documento ou arquivo inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
          '413': { description: 'Arquivo excede 5 MB.' },
          '422': { description: 'Solicitação não está aguardando correção.' },
        },
      },
    },
    '/api/solicitacoes/{id}/reenviar': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Reenviar solicitação corrigida para a etapa responsável',
        description: 'Exige os documentos obrigatórios da modalidade. Correções de pendência da Secretaria retornam para Em conferência; correções de parecer acadêmico retornam para Em análise acadêmica, com auditoria atômica.',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Status atualizado para Em conferência ou Em análise acadêmica conforme a origem da pendência, com histórico de auditoria.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
          '422': { description: 'Status não permite reenvio ou faltam documentos obrigatórios.' },
        },
      },
    },
    '/api/solicitacoes/{id}/documentos': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Anexar documento PDF à solicitação',
        description: 'Aceita um arquivo PDF de até 5 MB por requisição, somente em Rascunho ou Aguardando correção.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  tipo: {
                    type: 'string',
                    enum: ['TCE', 'PAE', 'COMPROVANTE_VINCULO', 'DESCRICAO_TECNICA', 'RELATORIO_ORIENTADOR', 'OUTRO'],
                  },
                  arquivo: { type: 'string', format: 'binary' },
                },
                required: ['tipo', 'arquivo'],
              },
            },
          },
        },
        responses: {
          '201': { description: 'Documento armazenado de forma privada.' },
          '400': { description: 'Tipo de documento ou arquivo inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'Status não permite anexar documentos.' },
          '413': { description: 'Arquivo excede 5 MB.' },
        },
      },
    },
    '/api/solicitacoes/{id}/enviar': {
      parameters: [{ $ref: '#/components/parameters/id' }],
      post: {
        tags: ['Solicitações'],
        summary: 'Enviar solicitação para conferência da Secretaria',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Status atualizado para Em conferência com histórico de auditoria.' },
          '400': { description: 'ID inválido.' },
          '401': { description: 'Token ausente ou inválido.' },
          '403': { description: 'Solicitação pertence a outro aluno.' },
          '404': { description: 'Solicitação não encontrada.' },
          '409': { description: 'Status não permite o envio.' },
          '422': { description: 'Anexos obrigatórios ausentes para a modalidade da solicitação.' },
        },
      },
    },
  },
} as const
