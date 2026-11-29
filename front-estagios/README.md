# FrontEstagios

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.5.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Integração com a API

O frontend usa `http://localhost:3000/api` por padrão, configurado em `src/environments/environment.ts`. Inicie o backend na porta 3000 e aplique as migrations antes de entrar. O backend aceita a origem `http://localhost:4200` por padrão; ajuste `FRONTEND_ORIGIN` no ambiente do backend se o frontend for servido em outra origem.

Entre com uma conta cadastrada na API. Administradores e Secretaria têm acesso aos cadastros de usuários, alunos, cursos e concedentes; alunos acessam o fluxo de solicitações próprias. Ao cadastrar um usuário com perfil Aluno, o formulário não solicita matrícula ou situação: o backend gera a matrícula e define a situação como irregular quando não há curso. O curso é opcional. O frontend cria a conta e, em seguida, cadastra o aluno vinculado. Se a segunda operação falhar, a tela informa que a conta já foi criada para permitir concluir o vínculo na área Alunos.

Na abertura de uma solicitação, o aluno pode cadastrar uma nova concedente no próprio formulário ou selecionar uma concedente existente. A API atual de solicitações oferece criação, anexação de TCE/PAE, envio e consulta — não edição ou exclusão. Falhas nas requisições HTTP são registradas no console do navegador e também apresentadas na interface.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
