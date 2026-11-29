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
   npm run db:migrate
   npm run db:seed
   ```
4. **Iniciar a Aplicação:**
   ```bash
   # Executar Backend e Frontend
   npm run dev
   ```

### 2.3 Credenciais Fictícias para Teste
| Perfil | E-mail de Teste | Senha | Acesso |
| :--- | :--- | :--- | :--- |
| **Aluno** | `aluno@fatec.sp.gov.br` | `Senha123!` | Visualização própria, submissão e relatórios |
| **Secretaria** | `secretaria@fatec.sp.gov.br` | `Senha123!` | Triagem documental, protocolo e devoluções |
| **Professor** | `professor@fatec.sp.gov.br` | `Senha123!` | Análise de PAE, relatórios e parecer técnico |
| **Coordenação** | `coordenacao@fatec.sp.gov.br` | `Senha123!` | Equivalência, equiparação e PPC |
| **Direção** | `direcao@fatec.sp.gov.br` | `Senha123!` | Formalização final e assinatura simulada |
| **Administrador** | `admin@fatec.sp.gov.br` | `Senha123!` | Gestão de cadastros e perfis |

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
- [ ] **CA-01.1:** O sistema deve autenticar usuários utilizando hashes de senha seguros e controlar sessões via tokens JWT (RNF-01).
- [ ] **CA-01.2:** As rotas do backend devem validar o perfil do token antes de responder a qualquer requisição (RN-14).
- [ ] **CA-01.3:** Se um perfil `Aluno` tentar acessar dados ou URLs de outro aluno, o sistema deve negar o acesso (CA-09).
- [ ] **CA-01.4:** Utilizar estritamente dados fictícios para fins de demonstração (RNF-02, RN-16).

---

#### **Card 02 — US-02: Cadastros Base (Alunos, Cursos e Concedentes)**
* **Prioridade:** Alta
* **Perfil / Ator:** Administrador Técnico (`ADM`) / Secretaria (`SEC`)
* **Ação (A):** Cadastrar e manter alunos, cursos (com regras de equiparação) e empresas concedentes.
* **Razão (R):** Para fornecer a base de dados necessária para a validação automática das regras de elegibilidade.
* **Objetivo (O):** Garantir a consistência da situação da matrícula e as parametrizações do PPC.

**Checklist / Critérios de Aceite:**
- [ ] **CA-02.1:** Permitir registrar o estado da matrícula do aluno (*Regular* ou *Irregular*) (RN-01).
- [ ] **CA-02.2:** O cadastro de cursos deve permitir indicar se a modalidade de *Equiparação Acadêmica* é prevista no PPC (RN-12).
- [ ] **CA-02.3:** Cadastrar empresas concedentes armazenando Razão Social, CNPJ/Identificador e situação declarada de convênio.
- [ ] **CA-02.4:** Garantir integridade referencial com chaves estrangeiras no banco de dados relacional (RNF-05).

---

#### **Card 03 — US-03: Abertura de Solicitação de Estágio Regular (Upload TCE e PAE)**
* **Prioridade:** Alta
* **Perfil / Ator:** Aluno (`ALU`)
* **Ação (A):** Criar solicitação de "Estágio Regular", preencher o PAE, declarar o seguro e enviar arquivos (TCE e PAE).
* **Razão (R):** Para dar início formal ao processo de liberação documental do estágio supervisionado.
* **Objetivo (O):** Validar a elegibilidade do aluno e a integridade da documentação antes de avançar o workflow.

**Checklist / Critérios de Aceite:**
- [ ] **CA-03.1:** Se a matrícula do aluno estiver *Irregular*, bloquear o envio e exibir mensagem explicativa (RN-01, CA-01).
- [ ] **CA-03.2:** Bloquear o envio caso o TCE ou o PAE não estejam anexados (RN-02, RN-03, CA-02).
- [ ] **CA-03.3:** O formulário deve registrar a situação e o responsável pelo seguro de acidentes, sendo proibido permitir que o aluno declare contratação própria (RN-08).
- [ ] **CA-03.4:** Validar extensões, tamanho máximo dos arquivos e não expor o nome original do upload no caminho público (RN-15, RNF-01).

---

#### **Card 04 — US-04: Abertura de Solicitação de Equivalência ou Equiparação**
* **Prioridade:** Alta
* **Perfil / Ator:** Aluno (`ALU`)
* **Ação (A):** Abrir solicitação de "Equivalência Profissional" ou "Equiparação Acadêmica" anexando as comprovações.
* **Razão (R):** Para requerer o aproveitamento de carga horária por experiência profissional ou projetos acadêmicos.
* **Objetivo (O):** Garantir que apenas processos com documentação técnica e previsão no PPC sejam submetidos.

**Checklist / Critérios de Aceite:**
- [ ] **CA-04.1:** Exigir comprovação de vínculo, descrição técnica e carga horária para solicitações de equivalência (RN-11).
- [ ] **CA-04.2:** Se a equiparação não tiver previsão no PPC do curso, o sistema deve impedir o deferimento automático (RN-12, CA-07).
- [ ] **CA-04.3:** Armazenar anexos em diretório privado associado à solicitação (RN-15).

---

#### **Card 05 — US-05: Triagem e Conferência Documental Inicial**
* **Prioridade:** Alta
* **Perfil / Ator:** Secretaria / Setor de Estágios (`SEC`)
* **Ação (A):** Conferir a documentação na fila "Em conferência", aprovando o envio para a análise acadêmica ou devolvendo para ajustes.
* **Razão (R):** Para evitar que solicitações incompletas ou com assinaturas faltantes avancem indevidamente.
* **Objetivo (O):** Garantir a qualidade documental e registrar o motivo de eventuais pendências.

**Checklist / Critérios de Aceite:**
- [ ] **CA-05.1:** Apenas o perfil `Secretaria` pode operar solicitações no estado "Em conferência" (RN-14).
- [ ] **CA-05.2:** Bloquear o avanço para a fase acadêmica caso falte qualquer assinatura ou via (RN-04).
- [ ] **CA-05.3:** Ao devolver, alterar o status para "Aguardando correção" e exigir o preenchimento do motivo (CA-03).

---

#### **Card 06 — US-06: Reenvio e Correção de Pendências pelo Aluno**
* **Prioridade:** Alta
* **Perfil / Ator:** Aluno (`ALU`)
* **Ação (A):** Consultar os motivos da devolução, anexar novos arquivos e reenviar o processo para conferência.
* **Razão (R):** Para sanar os problemas apontados pela Secretaria ou Professores e dar sequência ao processo.
* **Objetivo (O):** Atualizar os documentos preservando o histórico completo de versões anteriores.

**Checklist / Critérios de Aceite:**
- [ ] **CA-06.1:** Permitir edição apenas quando o status for "Aguardando correção".
- [ ] **CA-06.2:** Manter o histórico de arquivos antigos sem sobrescrever fisicamente as versões anteriores (CA-04).
- [ ] **CA-06.3:** Atualizar o status para "Reenviado" / "Em conferência" e registrar a ação na auditoria (RN-14).

---

#### **Card 07 — US-07: Avaliação Técnica e Pedagógica do PAE**
* **Prioridade:** Alta
* **Perfil / Ator:** Professor Responsável (`PROF`)
* **Ação (A):** Avaliar o Plano de Atividades de Estágio (PAE) quanto à duração, técnicas e compatibilidade com o curso.
* **Razão (R):** Para assegurar o valor pedagógico e a coerência acadêmica do estágio.
* **Objetivo (O):** Emitir parecer técnico fundamentado ou devolver o plano para adequações.

**Checklist / Critérios de Aceite:**
- [ ] **CA-07.1:** O PAE deve conter descrição das atividades, técnicas e cronograma (RN-05).
- [ ] **CA-07.2:** Se for considerado incompatível, o professor deve obrigatoriamente registrar a justificativa e devolver a solicitação para "Aguardando correção" (RN-06, CA-05).
- [ ] **CA-07.3:** Se aprovado, transicionar para "Aguardando assinatura".

---

#### **Card 08 — US-08: Análise Acadêmica de Equivalência e Equiparação**
* **Prioridade:** Alta
* **Perfil / Ator:** Coordenação do Curso (`COORD`) / Professor Responsável (`PROF`)
* **Ação (A):** Avaliar pedidos de equivalência/equiparação registrando a decisão: *Deferido*, *Parcial* ou *Indeferido*.
* **Razão (R):** Para formalizar a dispensa de horas com base na documentação comprobatória e no PPC.
* **Objetivo (O):** Computar com precisão as horas reconhecidas e motivar o resultado final.

**Checklist / Critérios de Aceite:**
- [ ] **CA-08.1:** Permitir apenas as decisões *Deferido Integralmente*, *Deferido Parcialmente* ou *Indeferido*, exigindo justificativa obrigatória (RN-13).
- [ ] **CA-08.2:** Em caso de deferimento parcial, obrigatoriamente registrar a quantidade de horas aceitas no sistema (CA-08).
- [ ] **CA-08.3:** Salvar o ID do avaliador e carimbo de data/hora na tabela de pareceres (RN-14).

---

#### **Card 09 — US-09: Formalização e Assinatura Simulada Final**
* **Prioridade:** Alta
* **Perfil / Ator:** Direção (`DIR`)
* **Ação (A):** Visualizar o dossiê consolidado e registrar a assinatura/ciência simulada do processo.
* **Razão (R):** Concluir a última etapa formal de aprovação da solicitação de estágio regular.
* **Objetivo (O):** Impedir assinaturas precoces e garantir a precedência das validações anteriores.

**Checklist / Critérios de Aceite:**
- [ ] **CA-09.1:** A Direção deve ser a última instância a assinar (RN-07).
- [ ] **CA-09.2:** O backend deve recusar a assinatura se a solicitação não possuir as aprovações da Secretaria e do Professor (CA-06).
- [ ] **CA-09.3:** Registrar o status "Formalizado" exibindo mensagem de que a etapa é simulada sem valor jurídico externo (RN-16).

---

#### **Card 10 — US-10: Submissão e Avaliação de Relatórios de Acompanhamento**
* **Prioridade:** Alta
* **Perfil / Ator:** Aluno (`ALU`) / Professor Responsável (`PROF`)
* **Ação (A):** Submeter relatórios periódicos e finais de estágio para avaliação do orientador.
* **Razão (R):** Cumprir a obrigatoriedade legal de acompanhamento da execução do estágio.
* **Objetivo (O):** Controlar prazos, aprovar relatórios e encerrar o estágio.

**Checklist / Critérios de Aceite:**
- [ ] **CA-10.1:** Exigir relatórios periódicos em intervalos de no máximo 6 meses (RN-09).
- [ ] **CA-10.2:** Se um relatório for devolvido pelo professor, a conclusão do estágio deve permanecer bloqueada até o reenvio (CA-10).
- [ ] **CA-10.3:** Impedir a abertura de um novo estágio regular se o anterior não estiver totalmente concluído (RN-10).

---

#### **Card 11 — US-11: Trilha de Auditoria e Histórico de Mudança de Status**
* **Prioridade:** Alta
* **Perfil / Ator:** Todos os Perfis (`ALU`, `SEC`, `PROF`, `COORD`, `DIR`, `ADM`)
* **Ação (A):** Consultar a linha do tempo com a sequência imutável de alterações do processo.
* **Razão (R):** Fornecer auditabilidade e transparência completa sobre o fluxo administrativo.
* **Objetivo (O):** Gravar automaticamente o ator, data/hora, motivo e a transição efetuada.

**Checklist / Critérios de Aceite:**
- [ ] **CA-11.1:** A cada mudança de estado, a API deve inserir um registro na tabela `HistoricoStatus` (RN-14, RNF-06).
- [ ] **CA-11.2:** Exibir a linha do tempo visualmente na tela de detalhes da solicitação (CA-11).
- [ ] **CA-11.3:** Bloquear qualquer operação de edição ou exclusão dos registros de auditoria.

---

### 🟡 MÉDIA PRIORIDADE — PAINÉIS E UTILITÁRIOS

#### **Card 12 — US-12: Pesquisa e Filtros de Solicitações**
* **Prioridade:** Média
* **Perfil / Ator:** Secretaria (`SEC`) / Coordenação (`COORD`)
* **Ação (A):** Filtrar a listagem de processos por status, curso, modalidade e nome do aluno.
* **Razão (R):** Otimizar a localização de solicitações na rotina operacional.
* **Objetivo (O):** Fornecer busca rápida com suporte a telas de celular e desktop.

**Checklist / Critérios de Aceite:**
- [ ] **CA-12.1:** Permitir a combinação de múltiplos filtros na consulta (RF-09).
- [ ] **CA-12.2:** Garantir navegação responsiva em telas de dispositivos móveis sem quebra de leiaute (RNF-03, CA-12).
- [ ] **CA-12.3:** Implementar componentes com acessibilidade via teclado e contraste adequado (RNF-04).

---

#### **Card 13 — US-13: Dashboard Operacional de Solicitações**
* **Prioridade:** Média
* **Perfil / Ator:** Secretaria (`SEC`) / Coordenação (`COORD`)
* **Ação (A):** Visualizar cartões e contadores resumidos com os totais de solicitações em cada estado.
* **Razão (R):** Acompanhar o volume de trabalho pendente e identificar gargalos no atendimento.
* **Objetivo (O):** Exibir métricas consolidadas em tempo real a partir do banco relacional.

**Checklist / Critérios de Aceite:**
- [ ] **CA-13.1:** Apresentar contadores numéricos para as etapas *Em conferência*, *Em análise acadêmica*, *Aguardando correção*, etc. (RF-12).
- [ ] **CA-13.2:** Atualizar os valores dinamicamente de acordo com o perfil do usuário logado.

---

#### **Card 14 — US-14: Exportação de Comprovante em PDF**
* **Prioridade:** Média
* **Perfil / Ator:** Aluno (`ALU`) / Secretaria (`SEC`)
* **Ação (A):** Exportar o resumo da solicitação e os pareceres emitidos em formato PDF.
* **Razão (R):** Dispor de um comprovante físico/digital sobre o andamento e conclusão do processo.
* **Objetivo (O):** Compilar as informações com o aviso explicativo sobre o limite institucional.

**Checklist / Critérios de Aceite:**
- [ ] **CA-14.1:** Gerar documento compilado contendo dados do aluno, PAE, pareceres e histórico de status (RF-11).
- [ ] **CA-14.2:** O PDF deve trazer de forma visível o texto informando que se trata de uma simulação acadêmica (RN-16).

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
