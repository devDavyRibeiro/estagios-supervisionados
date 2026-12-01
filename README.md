# Sistema de Gestão de Estágios Supervisionados

> **Aviso de escopo demonstrativo (RN-16):** Este projeto é um protótipo acadêmico. Não substitui o SEI nem sistemas acadêmicos corporativos, não integra com esses serviços e não emite assinaturas eletrônicas com validade jurídica oficial. As etapas de formalização registradas no sistema têm caráter exclusivamente demonstrativo.

> ⚠️ **Nota de Transparência e Desenvolvimento Assistido por IA:**
> Os **cards do Product Backlog**, **critérios de aceite**, **diagrama de arquitetura (DER)** e códigos a presentes nesta documentação foram gerados por **Inteligência Artificial (IA)**, sob estrita **supervisão, revisão e validação técnica do desenvolvedor responsável**.

## 1. Visão geral

Aplicação web para cadastrar cursos, alunos e concedentes e acompanhar solicitações de estágio supervisionado. O fluxo cobre estágio regular, equivalência profissional e equiparação acadêmica, com documentos PDF, análise por perfil, pareceres motivados e histórico de transições.

O modelo relacional implementado possui oito tabelas: `users`, `cursos`, `concedentes`, `alunos`, `solicitacoes`, `documentos`, `historico_status` e `pareceres`. Não há tabelas separadas para Plano de Atividades, Registro de Horas ou Relatório: essas informações são representadas pelas solicitações, documentos e pareceres.

## 2. Arquitetura e tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | Angular 22, TypeScript, HTML e CSS responsivo |
| Backend | Node.js, Express 5 e TypeScript |
| Persistência e ORM | SQLite, Sequelize 6 e `sequelize-typescript` |
| Validação | Zod |
| Autenticação e autorização | JWT, `bcryptjs` e autorização por perfil (RBAC) |
| Upload de arquivos | Multer; arquivos PDF privados com limite de 5 MB |
| Documentação da API | OpenAPI/Swagger UI |

O backend atende por padrão em `http://localhost:3000`; o frontend usa `http://localhost:3000/api` e é servido pelo Angular em `http://localhost:4200`.

## 3. Modelo de dados relacional

![Diagrama entidade-relacionamento](./img/der-estagios.png)


## 4. Instalação e execução local

### Pré-requisitos

- Git.
- Node.js 22.12 ou superior e npm.

### Preparar o backend

No terminal, a partir da raiz do repositório:

```bash
cd back-estagios
npm install
```

Crie `back-estagios/.env` para o ambiente local:

```env
PORT=3000
JWT_SECRET=troque-por-um-segredo-local
HASH=10
DB_STORAGE=database.sqlite
UPLOAD_DIR=private-uploads
```

`JWT_SECRET` é necessário para autenticação; `HASH` define o custo do bcrypt para contas criadas pela API. Use valores próprios para qualquer ambiente que não seja local. Os padrões do backend para banco e uploads são `database.sqlite` e `private-uploads`.

Crie o banco e carregue os dados demonstrativos:

```bash
npm run migrate
npm run seed
```

Inicie o backend:

```bash
npm run dev
```

### Preparar o frontend

Em outro terminal, a partir da raiz do repositório:

```bash
cd front-estagios
npm install
npm start
```

Acesse `http://localhost:4200`. O backend deve estar ativo na porta 3000. A interface Swagger da API fica em `http://localhost:3000/api-docs`.

Para validar as instalações:

```bash
# Em back-estagios
npm run build
npm test

# Em front-estagios
npm run build
npm test
```

> **Banco de dados existente:** as migrations e o seed não apagam dados já presentes. Para reproduzir as quantidades e cenários demonstrativos sem registros antigos, use um banco local vazio. Faça backup antes de qualquer limpeza manual.

## 5. Credenciais fictícias de teste

Todas as contas criadas pelo seed usam a senha `123456`, armazenada com hash bcrypt. Os endereços abaixo usam o domínio reservado `.test`.

| Perfil | Nome | E-mail | Uso principal |
|---|---|---|---|
| `ADM` | Administrador Técnico | `adm@estagios.test` | Gestão técnica e cadastros |
| `SEC` | Maria Secretaria | `maria.secretaria@estagios.test` | Conferência documental |
| `SEC` | Carlos Triagem | `carlos.triagem@estagios.test` | Triagem e devolução de pendências |
| `PROF` | Prof. Alan Turing | `alan.turing@estagios.test` | Análise do PAE e relatório final |
| `PROF` | Prof. Paulo Freire | `paulo.freire@estagios.test` | Avaliação técnico-pedagógica |
| `COORD` | Coord. Ada Lovelace | `ada.lovelace@estagios.test` | Avaliação de equivalência |
| `COORD` | Coord. Oscar Niemeyer | `oscar.niemeyer@estagios.test` | Avaliação acadêmica |
| `DIR` | Diretor Roberto Santos | `roberto.diretor@estagios.test` | Formalização demonstrativa |
| `ALU` | Beatriz Almeida | `aluno.cd.regular@estagios.test` | Estágio regular concluído |
| `ALU` | Lucas Ferreira | `aluno.obras.pendencia@estagios.test` | Correção documental |
| `ALU` | Camila Souza | `aluno.cd.pae@estagios.test` | Devolução de PAE |
| `ALU` | Rafael Oliveira | `aluno.obras.equivalencia@estagios.test` | Equivalência profissional |
| `ALU` | Mariana Costa | `aluno.obras.equiparacao@estagios.test` | Demonstração do bloqueio por PPC |
| `ALU` | João Martins | `aluno.irregular@estagios.test` | Teste do bloqueio por matrícula irregular |

## 6. Funcionalidades, cards, regras e reduções de escopo

### Perfis e responsabilidades

| Perfil | Responsabilidades principais |
|---|---|
| `ADM` | Administração e gestão dos cadastros. |
| `SEC` | Gestão de cadastros, conferência documental e triagem de solicitações. |
| `ALU` | Criar e acompanhar as próprias solicitações, anexar documentos e responder a pendências. |
| `PROF` | Avaliar PAE, equivalência/equiparação e relatório final. |
| `COORD` | Avaliar PAE e solicitações de equivalência/equiparação e relatório final. |
| `DIR` | Formalizar solicitações aprovadas e registrar a assinatura simulada. |

### Fluxo implementado

1. O aluno elegível cria uma solicitação em `Rascunho`.
2. No estágio regular, anexa TCE e PAE; o envio encaminha a solicitação para `Em conferência`.
3. A Secretaria confere os documentos e encaminha para análise acadêmica ou devolve com justificativa.
4. Professor/Coordenação registra parecer do PAE ou analisa a solicitação de equivalência/equiparação.
5. Após aprovação acadêmica, a Direção pode formalizar a solicitação; o sistema registra `Formalizado` e `Em execução`.
6. O aluno envia o relatório final; Professor/Coordenação avalia e conclui ou devolve para correção.
7. As transições são registradas em `historico_status`, com autor, motivo e data/hora.

### Matriz de requisitos RN, RF e RNF

Os identificadores RF/RNF organizam os requisitos funcionais e não funcionais do projeto. A situação indica o atendimento observado na implementação atual; itens parciais ou fora do MVP estão identificados como tais.

| ID | Tipo | Requisito | Situação / evidência |
|---|---|---|---|
| RN-01 | RN | Impedir solicitações para aluno com matrícula irregular ou sem curso vinculado. | **Implementado:** a API bloqueia a criação antes de persistir a solicitação. |
| RN-02 | RN | Associar a solicitação à modalidade e ao curso do aluno; respeitar as regras do curso. | **Implementado:** o curso vem do cadastro do aluno e a modalidade é validada. |
| RN-03 | RN | Exigir TCE e PAE para enviar estágio regular à Secretaria. | **Implementado:** o envio é recusado se faltar qualquer um dos documentos. |
| RN-04 | RN | Permitir que a Secretaria encaminhe ou devolva a solicitação após conferência documental. | **Implementado:** a devolução exige motivo e registra a transição. |
| RN-05 | RN | Avaliar a compatibilidade técnico-pedagógica do PAE. | **Implementado:** avaliação humana com checklist; o sistema não julga o mérito automaticamente. |
| RN-06 | RN | Devolver PAE incompatível com justificativa antes da formalização. | **Implementado:** parecer e histórico registram a justificativa e a pendência. |
| RN-07 | RN | Reservar a formalização final à Direção após as aprovações anteriores. | **Implementado:** o backend verifica a conferência da Secretaria e o parecer favorável do PAE. |
| RN-08 | RN | Registrar o responsável pelo seguro sem permitir contratação própria pelo aluno. | **Implementado:** os valores aceitos são `Concedente` ou `Instituição`. |
| RN-09 | RN | Acompanhar relatórios periódicos e o encerramento do estágio. | **Parcial:** envio e avaliação do relatório final estão implementados; relatórios semestrais não fazem parte do MVP. |
| RN-10 | RN | Impedir novo estágio regular enquanto houver outro em andamento. | **Implementado:** solicitações regulares em estados ativos bloqueiam nova abertura. |
| RN-11 | RN | Exigir dados e documentos para análise de equivalência/equiparação. | **Parcial:** são exigidos descrição, carga horária e ao menos um documento comprobatório; os tipos específicos de comprovante não são todos obrigatórios. |
| RN-12 | RN | Permitir equiparação acadêmica somente quando prevista no PPC do curso. | **Implementado:** a API bloqueia a criação se o curso não permitir equiparação. |
| RN-13 | RN | Registrar decisão motivada e horas reconhecidas em equivalência. | **Implementado:** parecer exige justificativa; deferimento parcial exige horas reconhecidas. |
| RN-14 | RN | Restringir operações por perfil e registrar as mudanças de estado. | **Implementado:** rotas autorizadas por perfil e eventos registrados em `historico_status`. |
| RN-15 | RN | Validar e armazenar uploads de forma controlada. | **Implementado:** PDF, extensão, cabeçalho, titularidade e limite de 5 MB são verificados; correções preservam versões anteriores. |
| RN-16 | RN | Informar que o sistema é demonstrativo e não substitui assinatura oficial ou SEI. | **Implementado:** aviso exibido na formalização; sem integração institucional ou validade jurídica. |
| RF-01 | RF | Autenticar usuários e restringir o acesso conforme o perfil. | **Implementado:** login com JWT, senhas bcrypt e autorização por perfil. |
| RF-02 | RF | Cadastrar e manter usuários, alunos, cursos e concedentes. | **Implementado:** endpoints e telas de cadastro disponíveis para os perfis autorizados. |
| RF-03 | RF | Criar e acompanhar solicitações de estágio regular, equivalência e equiparação. | **Implementado:** abertura, consulta própria e transições de workflow. |
| RF-04 | RF | Anexar documentos PDF às solicitações. | **Implementado:** upload privado com validações; versões anteriores são mantidas nas correções. |
| RF-05 | RF | Disponibilizar fila de conferência e ações para a Secretaria. | **Implementado:** consulta da fila, visualização de arquivos, encaminhamento, devolução e indeferimento administrativo. |
| RF-06 | RF | Permitir avaliação acadêmica do PAE e de equivalência/equiparação. | **Implementado:** checklist, parecer motivado, decisão e horas reconhecidas quando aplicável. |
| RF-07 | RF | Formalizar solicitações aprovadas pela Direção. | **Implementado:** transições para `Formalizado` e `Em execução`, com assinatura demonstrativa. |
| RF-08 | RF | Enviar e avaliar relatórios de estágio. | **Parcial:** cobre o relatório final; não há submissão de relatórios parciais periódicos. |
| RF-10 | RF | Consultar histórico de status e pareceres da solicitação. | **Implementado:** linha do tempo disponível nos detalhes e fluxos operacionais. |
| RF-11 | RF | Exportar comprovante consolidado da solicitação em PDF. | **Não implementado no MVP:** o sistema exibe/serve PDFs anexados, mas não gera comprovante. |
| RF-12 | RF | Exibir indicadores operacionais por perfil. | **Implementado:** dashboard apresenta filas e contagens conforme o perfil autenticado. |
| RNF-01 | RNF | Proteger autenticação, autorização e arquivos enviados. | **Implementado na aplicação:** JWT, bcrypt, RBAC, uploads privados e validação de PDF. |
| RNF-02 | RNF | Limitar o sistema a uso acadêmico demonstrativo, sem validade oficial ou integração ao SEI. | **Implementado como limite de escopo:** aviso apresentado ao usuário; integrações externas não existem. |
| RNF-03 | RNF | Oferecer interface responsiva. | **Implementado:** layout adaptável para diferentes larguras de tela. |
| RNF-04 | RNF | Manter usabilidade e acessibilidade da interface. | **Parcial:** formulários apresentam rótulos e mensagens de validação; não foi realizada auditoria formal de acessibilidade. |
| RNF-05 | RNF | Preservar integridade referencial dos dados relacionais. | **Implementado:** chaves estrangeiras e restrições definidas nas migrations. |
| RNF-06 | RNF | Manter trilha de auditoria rastreável e sem edição pela API. | **Implementado na aplicação:** transições são inseridas com autor, motivo e data/hora; não há rota para editar ou excluir eventos. |

### Cards

#### **Card 01 — US-01: Autenticação e Controle de Acesso por Perfil**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Todos os Perfis `[ALU, SEC, PROF, COORD, DIR, ADM]`
* **Ação (A):** Realizar login com credenciais seguras e acessar uma interface com permissões restritas ao perfil atribuído.
* **Razão (R):** Para garantir a segurança dos dados e proibir que um usuário execute ações fora da sua competência funcional.
* **Objetivo (O):** Impedir acessos não autorizados e garantir a checagem rigorosa de perfil e titularidade no backend.
* **Responsabilidade do Sistema:** Autenticar com hash seguro, validar o perfil do token nas rotas e bloquear o acesso de alunos a processos de terceiros.
* **Critérios de Aceite:**
  1. O sistema deve autenticar usuários utilizando hashes de senha seguros e controlar sessões protegidas (RNF-01).
  2. As rotas do backend devem validar se o usuário logado possui a permissão do seu perfil antes de executar qualquer ação (RN-14).
  3. Caso o perfil `Aluno` tente acessar dados ou URLs de outro aluno, o sistema deve barrar a requisição com HTTP 403 (CA-09).

---

#### **Card 02 — US-02: Gestão de Cadastros de Alunos, Cursos e Concedentes**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Administrador Técnico `[ADM]` / Secretaria `[SEC]`
* **Ação (A):** Cadastrar e manter dados de alunos (com estado de matrícula), cursos (com permissão de equiparação no PPC) e empresas concedentes.
* **Razão (R):** Fornecer a base de dados necessária para que o sistema e os avaliadores validem os requisitos de elegibilidade.
* **Objetivo (O):** Registrar se a matrícula do estudante está *Regular* ou *Irregular* e se o PPC do curso prevê equiparação acadêmica.
* **Responsabilidade do Sistema:** Garantir a persistência relacional com chaves estrangeiras e fornecer a consulta do status da matrícula para bloqueios automáticos.
* **Critérios de Aceite:**
  1. O cadastro do aluno deve registrar a situação da sua matrícula (`Regular` ou `Irregular`) (RN-01).
  2. O cadastro de cursos deve conter a indicação booleana se a *Equiparação Acadêmica* é prevista no PPC (RN-12).
  3. Todas as tabelas devem manter integridade referencial por chaves estrangeiras (RNF-05).

---

#### **Card 03 — US-03: Abertura e Anexação de Documentos de Estágio Regular (TCE e PAE)**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Aluno `[ALU]`
* **Ação (A):** Preencher os dados do estágio regular, declarar o responsável pelo seguro e realizar o upload dos arquivos do TCE e do PAE.
* **Razão (R):** Dar início formal ao processo de liberação documental do estágio supervisionado.
* **Objetivo (O):** Permitir a submissão da solicitação com a presença obrigatória dos arquivos exigidos.
* **Responsabilidade do Sistema (Automação Técnica):** Bloquear a criação se a matrícula estiver *Irregular* (RN-01); proibir a seleção de seguro por contratação própria do aluno (RN-08); validar extensão (`.pdf`), tamanho máximo, salvamento em diretório seguro e titularidade (RN-15); e **bloquear o envio à Secretaria caso os arquivos do TCE e PAE não estejam anexados** (RN-03). **O sistema NÃO faz leitura de texto por OCR, validação automática de conteúdo ou checagem de autenticidade dos documentos**.
* **Responsabilidade Humana:** Nenhuma nesta etapa (ação exclusiva do aluno).
* **Critérios de Aceite:**
  1. Bloquear o envio caso a matrícula do aluno esteja registrada como *Irregular* (RN-01, CA-01).
  2. Impedir a transição de estado para "Em conferência" se os arquivos de TCE e PAE não estiverem salvos no sistema (RN-03, CA-02).
  3. Proibir que o aluno selecione "Contratação própria" no formulário de seguro (RN-08).
  4. Validar formato, tamanho e titularidade no upload sem expor o caminho público com o nome original do arquivo (RN-15, RNF-01).

---

#### **Card 04 — US-04: Abertura de Solicitação de Equivalência ou Equiparação**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Aluno `[ALU]`
* **Ação (A):** Criar solicitação de "Equivalência Profissional" ou "Equiparação Acadêmica" anexando comprovantes de vínculo, descrição técnica e relatórios.
* **Razão (R):** Requerer o aproveitamento de experiência profissional ou projetos acadêmicos para dispensa de carga horária.
* **Objetivo (O):** Registrar o pedido e disponibilizar os arquivos para a análise da Coordenação de Curso.
* **Responsabilidade do Sistema (Automação Técnica):** Validar formato, tamanho e salvar o upload na entidade `Documento`; verificar no cadastro de curso se a equiparação tem previsão no PPC e, caso não tenha, bloquear o deferimento automático (RN-12, CA-07). **O sistema NÃO lê nem valida a veracidade das comprovações anexadas**.
* **Critérios de Aceite:**
  1. Exigir o upload de arquivos comprobatórios de vínculo/atividade e carga horária para solicitações de equivalência (RN-11).
  2. Se o curso não possuir previsão no PPC para equiparação, o sistema deve impedir o deferimento automático e encaminhar à regra institucional de exceção (RN-12, CA-07).

---

#### **Card 05 — US-05: Triagem e Conferência Documental Inicial**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Secretaria / Setor de Estágios `[SEC]`
* **Ação (A):** Visualizar a fila de solicitações em "Em conferência", conferir visualmente a integridade dos anexos e encaminhar para a análise acadêmica ou devolver ao aluno com justificativa.
* **Razão (R):** Evitar que processos com vias faltantes, documentos incompletos ou falta de assinaturas avancem indevidamente para os professores.
* **Objetivo (O):** Garantir a conferência formal e registrar o motivo de eventuais pendências no banco de dados.
* **Responsabilidade do Sistema (Automação Técnica):** Restringir o acesso da etapa ao perfil `Secretaria` (RN-14); fornecer a interface de visualização dos arquivos PDF; persistir a mudança de status e gravar imutavelmente o motivo da devolução na tabela `HistoricoStatus` (RN-14, RNF-06).
* **Responsabilidade Humana (Secretaria):** **Analisar visualmente se os arquivos do TCE e PAE contêm todas as vias necessárias e se as assinaturas das partes foram efetuadas** (RN-03, RN-04). Se houver pendências, selecionar "Aguardando correção" e preencher a justificativa obrigatória.
* **Critérios de Aceite:**
  1. Apenas o perfil `Secretaria` pode operar a solicitação no estado "Em conferência" (RN-14).
  2. A Secretaria fica impedida de encaminhar para a fase acadêmica se identificar visualmente documentos incompletos ou sem assinatura (RN-04).
  3. Ao devolver para "Aguardando correção", é obrigatório o preenchimento do motivo detalhado da devolução na tabela `HistoricoStatus` (CA-03, RN-14).

---

#### **Card 06 — US-06: Reenvio e Correção de Pendências pelo Aluno**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Aluno `[ALU]`
* **Ação (A):** Consultar as justificativas de devolução registradas, substituir/anexar novos documentos e reenviar o processo para conferência.
* **Razão (R):** Sanar as pendências apontadas pela Secretaria ou Professores e dar continuidade ao workflow.
* **Objetivo (O):** Atualizar a documentação sem perder o histórico das versões anteriores.
* **Responsabilidade do Sistema (Automação Técnica):** Permitir a alteração de anexos apenas quando a solicitação estiver no estado "Aguardando correção"; **armazenar o novo arquivo mantendo a rastreabilidade do histórico anterior sem sobrescrevê-lo** (CA-04); transicionar o status para "Em conferência" e registrar a ação em `HistoricoStatus` (RN-14).
* **Critérios de Aceite:**
  1. Permitir inclusão/substituição de anexos apenas quando o status for "Aguardando correção".
  2. Preservar o histórico dos arquivos anteriores sem apagar as versões enviadas previamente (CA-04).
  3. Atualizar o status para "Em conferência" e gravar a transição na trilha de auditoria (RN-14).

---

#### **Card 07 — US-07: Avaliação Técnico-Pedagógica do PAE**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Professor Responsável `[PROF]`
* **Ação (A):** Analisar o Plano de Atividades de Estágio (PAE) e emitir parecer motivado de aprovação ou devolução no sistema.
* **Razão (R):** Garantir que o conteúdo das atividades, técnicas e cronograma sejam compatíveis com o curso do aluno.
* **Objetivo (O):** Registrar o parecer técnico pedagógico e orientar o avanço do processo ou ajustes necessários.
* **Responsabilidade do Sistema (Automação Técnica):** Disponibilizar a visualização dos dados e anexos do PAE; registrar o resultado na tabela `Parecer` (com justificativa, data e ID do professor) e atualizar o status em `HistoricoStatus` (RN-14). **O sistema NÃO valida autonomamente a coerência pedagógica do PAE**.
* **Responsabilidade Humana (Professor):** **Avaliar o mérito do PAE quanto às atividades descritas, técnicas empregadas, duração e compatibilidade curricular** (RN-05). Caso considere incompatível, transicionar a solicitação para "Aguardando correção" informando a justificativa técnica antes da etapa de assinatura (RN-06, CA-05).
* **Critérios de Aceite:**
  1. O professor deve julgar a compatibilidade das atividades e técnicas do PAE com o curso (RN-05).
  2. Se o PAE for incompatível, o sistema obriga o preenchimento da justificativa na tabela `Parecer` e `HistoricoStatus`, retornando para "Aguardando correção" (RN-06, CA-05).
  3. Se aprovado, transicionar para "Aguardando assinatura" e registrar parecer favorável.

---

#### **Card 08 — US-08: Análise Acadêmica de Equivalência e Equiparação**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Coordenação do Curso `[COORD]` / Professor Responsável `[PROF]`
* **Ação (A):** Avaliar a documentação comprobatória de equivalência/equiparação e registrar a decisão acadêmica no sistema.
* **Razão (R):** Formalizar o aproveitamento de carga horária por experiência profissional ou projetos acadêmicos previstos no PPC.
* **Objetivo (O):** Computar as horas reconhecidas e motivar o resultado aprovado ou indeferido.
* **Responsabilidade do Sistema (Automação Técnica):** Disponibilizar os campos para o registro do resultado e computar as horas aceitas no banco de dados.
* **Responsabilidade Humana (Coordenação/Professor):** **Analisar as comprovações anexadas e deliberar sobre o reconhecimento de horas**. A decisão deve aceitar obrigatoriamente os resultados *Deferido Integralmente*, *Deferido Parcialmente* ou *Indeferido*, sendo indispensável a redação de justificativa motivada na tabela `Parecer` (RN-13).
* **Critérios de Aceite:**
  1. A interface e o backend devem aceitar apenas os resultados *Deferido Integralmente*, *Deferido Parcialmente* ou *Indeferido*, exigindo justificativa textual (RN-13).
  2. Quando a decisão for *Deferido Parcialmente*, a quantidade de horas aproveitadas deve ser registrada obrigatoriamente no sistema (CA-08).
  3. Salvar o ID do avaliador e o carimbo de data/hora na tabela `Parecer` (RN-14).

---

#### **Card 09 — US-09: Formalização e Assinatura Simulada Final**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Direção `[DIR]`
* **Ação (A):** Visualizar o dossiê aprovado e registrar a assinatura/ciência simulada do processo.
* **Razão (R):** Concluir a última etapa de formalização do fluxo de liberação do estágio regular.
* **Objetivo (O):** Registrar o aceite final no sistema garantindo a precedência estrita das análises anteriores.
* **Responsabilidade do Sistema (Automação Técnica):** Exibir o compilado dos pareceres e documentos; **recusar qualquer tentativa de assinatura se as fases da Secretaria e dos Professores não estiverem concluídas** (RN-07, CA-06); gravar a transição para "Formalizado" / "Em execução" informando que o registro possui fim demonstrativo e **não substitui assinatura oficial homologada** (RN-16).
* **Responsabilidade Humana (Direção):** **Assinar/registrar a ciência como última instância formalizadora após confirmar as validações prévias** (RN-07).
* **Critérios de Aceite:**
  1. A Direção deve ser a última instância a assinar (RN-07).
  2. O backend deve recusar a transição caso o processo não possua as aprovações prévias da Secretaria e do Professor (CA-06).
  3. Exibir o aviso explícito de que a assinatura é simulada para fins acadêmicos e não possui valor de assinatura eletrônica oficial (RN-16).

---

#### **Card 10 — US-10: Submissão e Avaliação de Relatórios de Acompanhamento e Encerramento**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Aluno `[ALU]` / Professor Responsável `[PROF]`
* **Ação (A):** Submeter relatórios periódicos e finais de estágio para que o professor avalie o cumprimento da carga horária e homologue o encerramento.
* **Razão (R):** Cumprir a exigência legal de acompanhamento da execução do estágio.
* **Objetivo (O):** Controlar o envio dos relatórios dentro dos prazos e registrar a conclusão ou devolução por pendências.
* **Responsabilidade do Sistema (Automação Técnica):** Controlar os prazos de envio (intervalos \\(\le\\) 6 meses ou relatórios parciais/finais em 240h) (RN-09); **bloquear a liberação de um novo estágio regular se o anterior não estiver concluído** (RN-10); e persistir a transição de estado final em `HistoricoStatus` (RN-14).
* **Responsabilidade Humana (Professor):** **Analisar o conteúdo dos relatórios de acompanhamento e o cumprimento das horas declaradas pelo aluno** (RN-09). Se o relatório for considerado inadequado, solicitar correção na tabela `Parecer`, mantendo a conclusão do estágio bloqueada (CA-10).
* **Critérios de Aceite:**
  1. Exigir envio de relatórios em intervalos não superiores a 6 meses ou metade/término para 240h (RN-09).
  2. Se o relatório final for devolvido pelo professor, a conclusão do estágio deve permanecer bloqueada no sistema (CA-10).
  3. Impedir o início de um novo estágio regular enquanto o anterior não estiver finalizado e com documentação entregue (RN-10).

---

#### **Card 11 — US-11: Trilha de Auditoria e Histórico de Mudança de Status**
* **Prioridade:** Alta (Essencial)
* **Perfil / Ator:** Todos os Perfis `[ALU, SEC, PROF, COORD, DIR, ADM]`
* **Ação (A):** Visualizar a linha do tempo com o histórico imutável das alterações e pareceres do processo.
* **Razão (R):** Fornecer total transparência, rastreabilidade e auditabilidade sobre quem executou cada transição administrativa.
* **Objetivo (O):** Gravar automaticamente a ação de cada ator com motivo, carimbo de data/hora e transição de estado.
* **Responsabilidade do Sistema (Automação Técnica):** **A cada mudança de estado no workflow, gravar imutavelmente na tabela `HistoricoStatus` os campos `id`, `solicitacao_id`, `status_anterior`, `status_novo`, `autor_id`, `motivo` e `data_hora`** (RN-14, RNF-06). Bloquear qualquer rota de edição ou exclusão dessa tabela.
* **Critérios de Aceite:**
  1. Qualquer alteração de status deve inserir um registro imutável na tabela `HistoricoStatus` (RN-14, RNF-06).
  2. Exibir visualmente a linha do tempo com a data/hora, o responsável, o motivo e a transição realizada ao consultar o detalhe da solicitação (CA-11).

---
#### **Card 12 — US-12: Pesquisa e Filtros de Solicitações**
* **Prioridade:** Média
* **Perfil / Ator:** Secretaria `[SEC]` / Coordenação `[COORD]`
* **Ação (A):** Filtrar e pesquisar solicitações por status, curso, modalidade e nome do aluno.
* **Razão (R):** Otimizar a localização de processos na fila operacional.
* **Objetivo (O):** Disponibilizar consulta eficiente com interface responsiva para desktop e celular.
* **Responsabilidade do Sistema:** Executar a busca filtrada no banco de dados e apresentar o leiaute adaptável sem quebra visual em telas menores.
* **Critérios de Aceite:**
  1. Permitir combinar filtros de status, curso, modalidade e busca por nome de aluno (RF-09).
  2. Garantir navegação e exibição acessíveis e responsivas em dispositivos móveis sem rolagem horizontal indevida (RNF-03, RNF-04, CA-12).

---

#### **Card 13 — US-13: Dashboard Operacional de Solicitações**
* **Prioridade:** Média
* **Perfil / Ator:** Secretaria `[SEC]` / Coordenação `[COORD]`
* **Ação (A):** Visualizar cartões e contadores resumidos com a quantidade de solicitações em cada estado.
* **Razão (R):** Identificar gargalos operacionais e acompanhar o volume de trabalho pendente por etapa.
* **Objetivo (O):** Apresentar painel com indicadores consolidados em tempo real a partir da base relacional.
* **Responsabilidade do Sistema:** Calcular dinamicamente as contagens por estado conforme os registros persistidos no banco de dados.
* **Critérios de Aceite:**
  1. Exibir contadores com os totais de solicitações nos estados *Em conferência*, *Em análise acadêmica*, *Aguardando correção*, etc. (RF-12).

---

#### **Card 14 — US-14: Exportação de Comprovante em PDF**
* **Prioridade:** Média
* **Perfil / Ator:** Aluno `[ALU]` / Secretaria `[SEC]`
* **Ação (A):** Exportar o resumo da solicitação e o histórico de pareceres em formato PDF.
* **Razão (R):** Dispor de um comprovante compilado sobre as aprovações registradas no ambiente de demonstração.
* **Objetivo (O):** Gerar o documento em PDF contendo os dados do processo e o aviso de escopo institucional.
* **Responsabilidade do Sistema:** Compilar os metadados da solicitação, documentos e pareceres em um arquivo PDF para download, incluindo a nota de isenção institucional.
* **Critérios de Aceite:**
  1. Gerar o PDF contendo dados do aluno, curso, modalidade, pareceres e histórico de auditoria (RF-11).
  2. Incluir a declaração explícita informando que o documento foi gerado em ambiente acadêmico demonstrativo e **não possui valor de assinatura oficial ou integração com o SEI** (RN-16).

---

### Simplificações do MVP

- **RN-09:** o escopo foi reduzido a um `RELATORIO_FINAL`; não há emissão ou controle de relatórios parciais semestrais.
- **Cards 11 e 13:** a trilha de auditoria aparece junto aos detalhes e fluxos das solicitações; o dashboard existe em `/dashboard` e apresenta indicadores de acordo com o perfil autenticado.
- **Card 12:** existem buscas textuais nas telas de cadastro, mas não há filtros avançados combináveis para filas de solicitações.
- **Card 14:** não existe exportação de comprovante PDF. Os PDFs aceitos são documentos enviados pelos usuários e servidos de forma autenticada.
- O sistema não executa OCR, não valida a autenticidade ou o mérito do conteúdo dos documentos e não realiza assinatura eletrônica oficial.
- O backend rejeita a equiparação de um curso sem previsão no PPC antes de persistir a solicitação. Da mesma forma, a matrícula irregular é bloqueada antes da criação; o esquema não possui uma tabela para armazenar tentativas recusadas.

## 7. Evidências de validação e fluxo ponta a ponta

As capturas abaixo documentam as principais etapas exercitadas na interface. Elas estão organizadas na ordem do fluxo: autenticação, abertura e envio, triagem, correção, avaliação acadêmica, formalização e encerramento. Os arquivos de img/imagem são referenciados a partir da raiz do repositório.

### 7.1 Autenticação e acesso conforme o perfil

O usuário informa suas credenciais e acessa o painel correspondente ao perfil autenticado.

![Tela de login](img/login.png)
![Painel inicial do aluno](img/dash-board-aluno.png)

### 7.2 Abertura da solicitação e validação da matrícula

As imagens registram a tentativa bloqueada para matrícula irregular, o ajuste do cadastro do aluno e a abertura bem-sucedida da solicitação após a regularização.

![Tentativa de abertura bloqueada para matrícula irregular](img/image.png)
![Vinculação do aluno a um curso para regularização da matrícula](img/image-1.png)
![Abertura da solicitação após regularização](img/image-2.png)

### 7.3 Anexação de TCE e PAE

O aluno anexa os documentos obrigatórios e envia a solicitação para a fila de conferência da Secretaria.

![Anexação de TCE e PAE em PDF](img/image-3.png)
![Solicitação enviada à Secretaria para conferência](img/image-4.png)

### 7.4 Fila da Secretaria e conferência documental

As capturas mostram a fila de triagem, a consulta dos documentos e as ações disponíveis para encaminhar, devolver ou indeferir a solicitação.

![Fila da Secretaria com solicitação selecionada para conferência](img/image-5.png)
![Conferência dos documentos e ações da Secretaria](img/image-6.png)

### 7.5 Devolução por pendência

Após a devolução, o aluno visualiza o motivo da pendência e pode iniciar a correção.

![Aviso de solicitação devolvida para correção](img/image-7.png)
![Detalhe da solicitação com motivo da pendência e ação para corrigir](img/image-8.png)

### 7.6 Avaliação técnico-pedagógica do PAE

O avaliador consulta o dossiê e os arquivos anexados, preenche o checklist e justifica os itens pendentes antes de devolver o PAE.

![Dossiê do estágio regular e documentos para análise](img/image-10.png)
![Checklist do PAE com justificativas para pendências](img/image-11.png)

### 7.7 Correção e reenvio pelo aluno

O aluno consulta as justificativas, confere as versões dos documentos já enviados e anexa a correção sem sobrescrever o histórico anterior.

![Tela de correção com pendências e histórico de arquivos preservado](img/image-12.png)

### 7.8 Formalização demonstrativa pela Direção

A Direção revisa a fila, consulta as conferências e pareceres anteriores e registra a formalização demonstrativa. A tela informa que a ação não substitui assinatura oficial.

![Fila de solicitações aguardando assinatura da Direção](img/image-13.png)
![Dossiê aprovado e ação de formalização demonstrativa](img/image-14.png)

### 7.9 Relatório final e encerramento

O aluno envia o relatório final; o avaliador pode homologar o encerramento ou devolver o documento para adequação. A última captura mostra o processo concluído.

![Envio do relatório final pelo aluno](img/image-15.png)
![Avaliação do relatório final pelo responsável acadêmico](img/image-16.png)
![Solicitação com status Concluído](img/image-17.png)

### 7.10 Trilha de auditoria

A linha do tempo apresenta as transições de status e os motivos registrados durante o ciclo da solicitação.

![Histórico de status da solicitação na área do aluno](img/image-9.png)

## 8. Documentação da API

Com o backend em execução, consulte a interface interativa em [`http://localhost:3000/api-docs`](http://localhost:3000/api-docs). O login é feito em `POST /api/usuarios/login`; os endpoints de cadastros e solicitações são descritos no OpenAPI.

## 9. Tabela de Responsabilidades
A tabela a seguir apresenta a divisão clara de atribuições entre a **automação técnica executada pelo Sistema** e as **validações formais e pedagógicas sob responsabilidade humana** (Secretaria, Professores e Coordenação), conforme estabelecido na documentação do projeto:

| Etapa / Aspecto da Análise | Responsabilidade do Sistema (Automação Técnica) | Responsabilidade Humana (Secretaria / Professores / Coordenação) |
| :--- | :--- | :--- |
| **Upload e Integridade Técnica dos Arquivos** | **Valida extensão (`.pdf`), tamanho máximo (5MB), titularidade do aluno** e armazena os metadados em diretório privado seguro. | **Nenhuma nesta etapa.** A submissão dos arquivos é feita diretamente pelo aluno. |
| **Presença de Documentos Obrigatórios** | **Bloqueia o envio ao workflow** caso faltem arquivos obrigatórios exigidos (como o TCE e o PAE para estágio regular ou comprovantes de vínculo). | **Conferência de integridade:** A Secretaria visualiza os PDFs para confirmar se **todas as vias e páginas necessárias estão presentes**. |
| **Conferência de Assinaturas e Vias** | **NÃO realiza leitura por OCR, checagem automática de assinaturas nem validação de veracidade dos PDFs**. | **Análise formal (Secretaria):** Analisa visualmente os arquivos para conferir se as **assinaturas do aluno e da empresa concedente foram efetuadas**. |
| **Elegibilidade de Matrícula e PPC** | **Bloqueia solicitações de alunos com matrícula *Irregular*** e verifica se o curso possui permissão de equiparação no PPC (`permite_equiparacao`). | **Validação de exceções:** A Coordenação atua no julgamento de casos institucionais específicos e na adequação de diretrizes curriculares. |
| **Avaliação Pedagógica do PAE** | **Disponibiliza os anexos para consulta** e restringe a rota às permissões dos perfis autorizados (`PROF`/`COORD`). | **Julgamento de mérito (Professor):** Avalia se as **atividades, técnicas descritas, cronograma e carga horária são compatíveis** com a matriz do curso. |
| **Equivalência e Equiparação de Horas** | **Controla os formatos de resposta aceitos** (Integral, Parcial ou Indeferido) e persiste o número de horas reconhecidas. | **Deliberação acadêmica (Coordenação/Professor):** Examina a documentação comprobatória de experiência ou projetos para **definir o aproveitamento de carga horária**. |
| **Avaliação do Relatório Final** | **Registra a entrega do relatório de encerramento** e transiciona a solicitação para o estado de avaliação. | **Homologação acadêmica (Professor):** Analisa a consistência do relatório final e o cumprimento efetivo das atividades e horas declaradas. |
| **Registro de Devoluções e Pareceres** | **Exige o preenchimento de justificativa motivada** e grava o evento imutavelmente nas tabelas `Parecer` e `HistoricoStatus`. | **Redação do parecer justificatório:** A Secretaria ou o Professor escrevem o **motivo detalhado das pendências ou decisões** para orientar o aluno. |

---
