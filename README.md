# Sistema de Gestão de Estágios Supervisionados# README — Sistema Web de Gestão de Estágios Supervisionados
---

> ⚠️ **Nota de Transparência e Desenvolvimento Assistido por IA:**
> Os **cards do Product Backlog**, **critérios de aceite**, **diagramas de arquitetura (DER e Sequência)** e a **matriz de rastreabilidade** presentes nesta documentação foram gerados por **Inteligência Artificial (IA)**, sob estrita **supervisão, revisão e validação técnica do desenvolvedor responsável**, garantindo total aderência às regras institucionais da CESU/Centro Paula Souza.

---

## 1. Sobre o Projeto

O **Sistema Web de Gestão de Estágios Supervisionados** é uma aplicação web responsiva projetada para digitalizar, organizar e acompanhar o ciclo de vida dos processos de **Estágio Regular**, **Equivalência Profissional** e **Equiparação Acadêmica**. O sistema centraliza a submissão de documentos, validações de requisitos, fluxo de análise acadêmica, histórico de pareceres e registros de horas.

### 1.1 Objetivo Geral
Construir um protótipo funcional para gerenciamento de estágios com controle de acesso por perfis, workflow de aprovação motivada, trilha de auditoria imutável e emissão de comprovantes.

### 1.2 Limites e Isenções do Projeto (MVP)
* **Ambiente Demonstrativo:** Este é um sistema acadêmico de demonstração e **não substitui** o sistema SEI, sistemas acadêmicos oficiais, assinatura eletrônica homologada ou convênios institucionais reais.
* **Sem Emissão de Assinatura Oficial:** As etapas de assinatura e deferimento registram a ciência administrativa e pedagógica no banco de dados para fins de simulação de workflow.

---

## 2. Instruções de Instalação e Execução Local

### 2.1 Requisitos Mínimos
* **Node.js** (v18+) ou **.NET SDK** (8.0+) conforme a *stack* backend adotada.
* **SQLite** (banco de dados relacional embarcado) ou **PostgreSQL**.
* Gerenciador de pacotes (`npm`, `yarn` ou `dotnet CLI`).

### 2.2 Passos para Execução
1. **Clonar o Repositório:**
   ```bash
   git clone https://github.com/seu-usuario/gestao-estagios-fatec.git
   cd gestao-estagios-fatec
   ```
2. **Configurar Variáveis de Ambiente:**
   Crie um arquivo `.env` na raiz do backend baseado no `.env.example`:
   ```env
   PORT=5000
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="chave_secreta_para_testes_ficticios"
   ```
3. **Executar as Migrações e Povoar Banco (Seed):**
   ```bash
   cd back-estagios
   npm install
   npm run migrate
   npm run seed
   ```
4. **Iniciar a Aplicação:**
   ```bash
   cd back-estagios
   # Executar Backend e Frontend
   npm run dev
   ```

### 2.3 Credenciais Fictícias para Teste
O seed de demonstração cria as contas abaixo e demais perfis auxiliares. A senha padrão é `123456` (armazenada com hash bcrypt).

| Perfil | E-mail de Teste | Acesso |
| :--- | :--- | :--- |
| **Administrador** | `adm@estagios.test` | Administração técnica |
| **Secretaria** | `maria.secretaria@estagios.test` | Triagem e conferência documental |
| **Professor** | `alan.turing@estagios.test` | Análise de PAE e relatório final |
| **Coordenação** | `ada.lovelace@estagios.test` | Análise de equivalência |
| **Direção** | `roberto.diretor@estagios.test` | Formalização simulada |
| **Aluno** | `aluno.cd.regular@estagios.test` | Solicitação regular concluída |
| **Aluno** | `aluno.irregular@estagios.test` | Teste do bloqueio RN-01 |

O seeder inclui cenários de estágio concluído, correção documental, devolução de PAE e deferimento parcial. A API não persiste tentativas bloqueadas por matrícula irregular ou por ausência de previsão de equiparação no PPC; por isso, o aluno irregular é cadastrado sem solicitação, enquanto o estado terminal do cenário do PPC é apenas demonstrativo.

### 2.4 API de cadastros (Card 02)

No backend (`back-estagios`), execute `npm run migrate` para criar as tabelas de cursos, alunos e concedentes. Inicie o servidor e consulte `/api-docs` para os schemas completos e exemplos. Todas as rotas abaixo exigem JWT Bearer de perfil `ADM`/`SEC` (também aceitos os nomes legados `admin`/`secretaria`); perfis de aluno recebem HTTP 403.

| Recurso | Rotas |
| :--- | :--- |
| Cursos | `GET/POST /api/cursos`, `GET/PUT/DELETE /api/cursos/:id` |
| Alunos | `GET/POST /api/alunos`, `GET/PUT/DELETE /api/alunos/:id` |
| Concedentes | `GET/POST /api/concedentes`, `GET/PUT/DELETE /api/concedentes/:id` |

O cadastro de aluno exige `usuario_id`, `matricula`, `curso_id` e `situacao_matricula` (`Regular` ou `Irregular`). Ao cadastrar uma conta com perfil `ALU`/`ALUNO`, envie também `matricula`, `curso_id` e `situacao_matricula` no corpo de `POST /api/usuarios`; a conta e o registro de aluno são gravados atomicamente. A consulta de alunos aceita os filtros `curso_id` e `situacao_matricula`. Exclusões são físicas e respeitam as FKs; por isso, um curso vinculado a alunos não pode ser removido.

### 2.5 Solicitação de estágio regular (Card 03)

As rotas abaixo exigem JWT Bearer de perfil `ALU`/`ALUNO`. Crie a solicitação sem arquivos (`POST /api/solicitacoes`) informando `concedente_id` e `responsavel_seguro` (`Concedente` ou `Instituição`); o curso é obtido do cadastro do aluno e matrícula irregular é bloqueada. Anexe TCE e PAE separadamente em `POST /api/solicitacoes/:id/documentos` usando multipart/form-data (`tipo` e `arquivo`): somente PDFs de até 5 MB são aceitos e armazenados no diretório privado configurado por `UPLOAD_DIR` (padrão `private-uploads`). Depois, `POST /api/solicitacoes/:id/enviar` exige ambos os documentos e registra as transições auditáveis para `Em conferência`. `GET /api/solicitacoes/minhas` lista as solicitações do aluno e `GET /api/solicitacoes/:id` retorna detalhes apenas ao titular. Execute `npm run migrate` no backend para criar as tabelas deste fluxo.

---

## 3. Product Backlog e Cards de Histórias de Usuário (Método ARO)

Os cards abaixo estão organizados por **prioridade decrescente** e utilizam a estrutura **ARO (Ação, Razão e Objetivo)**. Cada card acompanha seu **checklist de critérios de aceite** para validação durante os testes e revisões de sprint.

---

### 🟢 ALTA PRIORIDADE — MVP ESSENCIAL

#### **Card 01 — US-01: Autenticação e Controle de Acesso por Perfil**
* **Prioridade:** Alta
* **Perfil / Ator:** Todos os Perfis (`ALU`, `SEC`, `PROF`, `COORD`, `DIR`, `ADM`)
* **Ação (A):** Realizar login com credenciais seguras e acessar uma interface restrita ao meu perfil.
* **Razão (R):** Para garantir a segurança das informações e proibir que um usuário execute ações fora da sua competência.
* **Objetivo (O):** Impedir acessos não autorizados e assegurar a validação de permissões no backend.

**Checklist / Critérios de Aceite:**
Com base na nota **"Escopo e validação"** e nas diretrizes da documentação oficial do projeto, o **Product Backlog** foi reescrito para explicitar a separação entre as **automações técnicas de responsabilidade do sistema** (validação de formato, tamanho, titularidade do arquivo, bloqueio por falta de anexo e registro imutável de auditoria) e a **validação humana formal e pedagógica** realizada pela Secretaria, Professores, Coordenação e Direção (conferência visual de vias/assinaturas e pareceres motivados nas tabelas `Parecer` e `HistoricoStatus`).

---

### **Personas do Projeto Mapeadas**
* **`[ALU]` Aluno:** Solicitante do estágio/equivalência, responsável pelo preenchimento dos dados, anexação de documentos e envio de relatórios.
* **`[SEC]` Secretaria / Setor de Estágios:** Validador administrativo responsável pela conferência visual de documentos e gestão do fluxo.
* **`[PROF]` Professor Responsável:** Avaliador técnico-pedagógico do PAE e dos relatórios de acompanhamento.
* **`[COORD]` Coordenação de Curso:** Avaliador da pertinência ao PPC e das solicitações de equivalência/equiparação.
* **`[DIR]` Direção:** Instância final responsável pela assinatura/ciência simulada do dossiê.
* **`[ADM]` Administrador Técnico:** Gerenciador de contas, perfis e parâmetros operacionais.

---

## **PRODUCT BACKLOG REESCRITO E PRIORIZADO**

---

### 🟢 **ALTA PRIORIDADE — MVP ESSENCIAL**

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

### 🟡 **MÉDIA PRIORIDADE — UTILITÁRIOS E PAINÉIS COMPLEMENTARES**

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

### **Resumo da Dinâmica de Responsabilidades (Sistema vs. Humano)**

| Etapa / Card | Função do Sistema (Automação Técnica) | Função Humana (Secretaria / Professores / Direção) |
| :--- | :--- | :--- |
| **Upload de TCE e PAE (Card 03)** | Valida formato (`.pdf`), tamanho (5MB), titularidade e **bloqueia o envio se faltar arquivo**. | **Nenhuma.** O aluno realiza a anexação direta. |
| **Triagem Documental (Card 05)** | Restringe acesso ao perfil Secretaria, salva justificativa e atualiza status para `Aguardando correção`. | **Conferência visual de assinaturas e vias.** Registra a justificativa obrigatoriamente se devolver. |
| **Análise do PAE (Card 07)** | Exibe os dados/anexos, salva a decisão na tabela `Parecer` e registra a auditoria. | **Avaliação técnico-pedagógica de mérito.** Avalia compatibilidade do PAE e registra parecer motivado. |
| **Equivalência / Equiparação (Card 08)** | Checa previsão no PPC (bloqueia equiparação sem PPC) e salva carga horária reconhecida. | **Julgamento de mérito.** Analisa comprovações e define se defere (integral/parcial) ou indefere com justificativa. |
| **Formalização Final (Card 09)** | **Recusa assinatura se faltarem pareceres anteriores**; grava a ciência simulada. | **Assinatura/ciência da Direção.** Valida visualmente o dossiê consolidado e registra o aceite final. |

---

## 4. Diagramas do Sistema

### 4.1 Diagrama de Entidade-Relacionamento (DER Conceitual)

<img width="1431" height="982" alt="der_gestao_estagio" src="img/der_gestao_estagio.png" />

---

### 4.2 Diagrama de Sequência (Workflow do Processo)

<img width="1390" height="3102" alt="sequencia_gestao_estagio" src="img/sequencia_gestao_estagio.png" />

---

## 5. Matriz de Rastreabilidade de Regras de Negócio (RNs)

| ID | Regra de Negócio | Card no Backlog | Requisito / Critério Atendido |
| :--- | :--- | :---: | :--- |
| **RN-01** | Bloquear envio de estágio regular se matrícula estiver irregular. | **US-02, US-03** | RF-02, CA-01 |
| **RN-02** | Exigir identificação da modalidade e curso antes de abrir solicitação. | **US-02, US-03, US-04** | RF-03 |
| **RN-03** | Exigir TCE e PAE para formalização do estágio regular. | **US-03, US-05** | RF-04, CA-02 |
| **RN-04** | Não encaminhar para análise acadêmica se a documentação estiver incompleta. | **US-05** | RF-05, CA-03 |
| **RN-05** | O PAE deve descrever atividades, técnicas, duração e compatibilidade. | **US-07** | RF-06 |
| **RN-06** | PAE incompatível deve ser devolvido com justificativa antes da assinatura. | **US-07** | RF-06, CA-05 |
| **RN-07** | Direção assina por último, após conferência prévia. | **US-09** | RF-07, CA-06 |
| **RN-08** | Registrar responsável pelo seguro de acidentes sem permitir declaração pelo aluno. | **US-03** | RF-03 |
| **RN-09** | Exigir relatórios periódicos em intervalos de no máximo 6 meses. | **US-10** | RF-08 |
| **RN-10** | Novo estágio regular só é liberado após conclusão do anterior. | **US-10** | RF-08, CA-10 |
| **RN-11** | Equivalência exige comprovação de vínculo, descrição técnica e horas. | **US-04, US-08** | RF-03, RF-06 |
| **RN-12** | Equiparação acadêmica exige previsão explícita no PPC do curso. | **US-02, US-04, US-08** | RF-02, CA-07 |
| **RN-13** | Decisão de horas deve aceitar *integral*, *parcial* ou *indeferido* com justificativa. | **US-08** | RF-06, CA-08 |
| **RN-14** | Somente perfis autorizados alteram estados; mudanças geram auditoria. | **US-01 a US-11** | RF-01, RF-10, CA-11 |
| **RN-15** | Uploads devem ser validados quanto a tipo, tamanho e titularidade. | **US-03, US-04, US-06** | RF-04, RNF-01 |
| **RN-16** | O sistema não emite assinatura oficial, não integra SEI nem valida convênio auto. | **US-01, US-03, US-09, US-14** | RNF-02, Limite do Projeto |
