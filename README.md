# ⚡ Ride the Lightning

<p align="center">
  <strong>Um template full-stack TypeScript para construir aplicações web com uma API própria, tipagem de ponta a ponta e uma base pronta para evoluir.</strong>
</p>

<p align="center">
  <a href="https://www.typescriptlang.org/"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white"></a>
  <a href="https://react.dev/"><img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black"></a>
  <a href="https://expressjs.com/"><img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white"></a>
  <a href="https://www.prisma.io/"><img alt="Prisma" src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white"></a>
  <a href="https://www.sqlite.org/"><img alt="SQLite" src="https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white"></a>
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-green.svg">
</p>

Frontend React com Vite e SCSS, API REST com Express, persistência SQLite via Prisma e documentação interativa OpenAPI/Swagger. O projeto não depende de Docker para desenvolvimento local.

> **Status:** template inicial. Adapte entidades, regras de negócio, variáveis de ambiente e deploy às necessidades da sua aplicação.

## Índice

- [Stack](#-stack)
- [Começando](#-começando)
- [Banco de dados e seeds](#-banco-de-dados-e-seeds)
- [Como executar](#-como-executar)
- [API e documentação](#-api-e-documentação)
- [Arquitetura e convenções](#-arquitetura-e-convenções)
- [Qualidade de código](#-qualidade-de-código)
- [Estrutura do projeto](#-estrutura-do-projeto)
- [Instruções para agentes](#-instruções-para-agentes)
- [Licença](#-licença)

## 🧰 Stack

| Área                  | Tecnologias                                                       |
| --------------------- | ----------------------------------------------------------------- |
| Linguagem e tipagem   | TypeScript 5.9                                                    |
| Frontend              | React 19, React DOM, React Router 7, Vite 7, plugin React do Vite |
| Interface e estilos   | SCSS/Sass, styled-components, Font Awesome                        |
| API                   | Node.js, Express 5, CORS                                          |
| Dados                 | SQLite, Prisma 7, Prisma Client, adapter `better-sqlite3`         |
| Validação e contratos | Zod 4, `@asteasolutions/zod-to-openapi`                           |
| Autenticação          | JSON Web Token e bcrypt                                           |
| Documentação da API   | OpenAPI 3, swagger-jsdoc, swagger-ui-express                      |
| Desenvolvimento       | concurrently, nodemon, ts-node                                    |
| Qualidade e automação | ESLint, Prettier, Husky                                           |

## 🚀 Começando

### Pré-requisitos

- [Node.js](https://nodejs.org/) em uma versão LTS compatível com as dependências do projeto.
- npm, incluído na instalação do Node.js.

### Instalação

Clone o repositório, instale as dependências e crie seu arquivo local de ambiente:

```bash
git clone https://github.com/GustavoRutkowski/ride-the-lightning.ts.git
cd ride-the-lightning.ts
npm install
cp .env.example .env
```

O arquivo `.env` é local e não deve ser versionado. Os valores do `.env.example` atendem à configuração padrão de desenvolvimento. Ajuste-os quando suas portas ou endereços locais forem diferentes.

Inicialize o banco e crie os dados-base obrigatórios antes de iniciar a aplicação:

```bash
npm run db:init
npm run db:seed
```

> **Obrigatório:** execute `npm run db:seed` pelo menos uma vez em cada banco de dados novo. Esse seed cria o papel `USER`, usado como papel padrão pelo sistema. Sem ele, fluxos de criação de usuário que dependem desse papel podem falhar. O comando usa `upsert`, portanto pode ser executado novamente sem duplicar esse registro.

## 🗄️ Banco de dados e seeds

O SQLite é usado como banco local e o schema está em [`api/src/prisma/schema.prisma`](./api/src/prisma/schema.prisma). A configuração inicial aponta para `api/src/prisma/dev.db`.

| Comando                   | O que faz                                                               |
| ------------------------- | ----------------------------------------------------------------------- |
| `npm run prisma:generate` | Gera o Prisma Client a partir do schema.                                |
| `npm run db:create`       | Sincroniza o schema com o banco local usando `prisma db push`.          |
| `npm run db:init`         | Executa `prisma:generate` e `db:create`, nessa ordem.                   |
| `npm run db:seed`         | Executa o seed principal e garante a existência do papel padrão `USER`. |
| `npm run db:mock`         | Executa o seed separado para dados de demonstração/teste.               |

`db:seed` e `db:mock` são scripts independentes. Para preparar um banco novo, rode primeiro `db:init` e depois `db:seed`. O arquivo de mock seed é atualmente um ponto de extensão vazio: executá-lo não insere registros até que mocks sejam implementados em [`api/src/prisma/seeds/mock-seed.ts`](./api/src/prisma/seeds/mock-seed.ts). Ele não substitui o seed principal nem cria o papel `USER`.

### Variáveis de ambiente

| Variável       | Uso                                                       | Padrão no exemplo      |
| -------------- | --------------------------------------------------------- | ---------------------- |
| `NODE_ENV`     | Indica o ambiente da aplicação.                           | `development`          |
| `DATABASE_URL` | URL do arquivo SQLite usada pelo Prisma.                  | `file:./prisma/dev.db` |
| `API_PORT`     | Porta da API e destino da proxy do Vite.                  | `4444`                 |
| `API_HOST`     | Host de destino da proxy da API configurada no Vite.      | `localhost`            |
| `SITE_PORT`    | Porta do servidor de desenvolvimento do Vite.             | `3333`                 |
| `SITE_HOST`    | Host em que o servidor de desenvolvimento do Vite escuta. | `localhost`            |

A API usa `localhost` como host de escuta por padrão; para personalizá-lo diretamente, o servidor também lê a variável `API`. Se alterar o endereço da API, mantenha a configuração do host da API e `API_HOST` da proxy alinhadas.

## ▶️ Como executar

### Aplicação completa em desenvolvimento

Com dependências, banco e papel `USER` preparados:

```bash
npm run dev
```

Esse comando inicia a API e o frontend em paralelo. Por padrão, acesse:

- Frontend: <http://localhost:3333>
- Documentação da API: <http://localhost:4444/docs>

O servidor Vite encaminha as requisições `/api` para a API usando o host e a porta configurados no ambiente.

### Somente a API em desenvolvimento

Em um terminal:

```bash
npm run api:dev
```

O comando compila a API em modo watch e usa nodemon para reiniciar o processo quando o JavaScript compilado em `api/dist` mudar. A API fica disponível por padrão em <http://localhost:4444>; sua interface Swagger fica em <http://localhost:4444/docs>.

### Somente o frontend em desenvolvimento

Em outro terminal:

```bash
npm run web:dev
```

Esse comando inicia o servidor Vite e atualiza o build de desenvolvimento em modo watch. O frontend fica disponível por padrão em <http://localhost:3333>. Para usar a proxy `/api`, mantenha a API em execução.

### Build e execução de produção

Para gerar os artefatos sem iniciar os servidores:

```bash
npm run build
```

O script compila a API TypeScript para `api/dist` e gera o frontend em `web/dist`. Em seguida, abra dois terminais na raiz do projeto. Inicie a API no primeiro:

```bash
node ./api/dist/app.js
```

No segundo terminal, sirva o build do frontend:

```bash
npx vite preview --config ./web/vite.config.ts
```

O frontend ficará disponível por padrão em <http://localhost:4173>, e a API em <http://localhost:4444>. A documentação Swagger fica em <http://localhost:4444/docs>.

> **Deploy público:** `vite preview` é um servidor de preview do build, conveniente para validação e execução local; não substitui um servidor de arquivos estáticos ou uma plataforma de hospedagem de produção. Para publicar, sirva `web/dist` por uma hospedagem estática/reverse proxy e execute a API Node em um ambiente apropriado, configurando rede, variáveis, banco e segurança conforme o deploy. Este template não inclui uma infraestrutura de deploy.

> **Integração frontend/API fora do modo de desenvolvimento:** a proxy `/api` está configurada no servidor de desenvolvimento do Vite, não no preview. Para usar a aplicação frontend com a API em produção, configure um reverse proxy para encaminhar `/api` à API e remover o prefixo `/api`, como faz a configuração de desenvolvimento.

## 📖 API e documentação

A API Express disponibiliza a interface Swagger em `/docs`. Os contratos OpenAPI são montados a partir dos schemas Zod e das anotações Swagger nas rotas.

| Método  | Rota              | Acesso  | Descrição                        |
| ------- | ----------------- | ------- | -------------------------------- |
| `POST`  | `/users`          | Público | Criar usuário                    |
| `POST`  | `/users/login`    | Público | Autenticar e obter token JWT     |
| `GET`   | `/users`          | JWT     | Consultar o usuário autenticado  |
| `PATCH` | `/users`          | JWT     | Atualizar informações do usuário |
| `PATCH` | `/users/password` | JWT     | Alterar a senha                  |

Use o botão **Authorize** na interface Swagger para testar operações protegidas com o token retornado pelo login.

## 🧭 Arquitetura e convenções

O template separa responsabilidades para manter os fluxos explícitos e facilitar a evolução.

### API

Novas rotas seguem o fluxo:

```text
Model -> Repository -> (Service + Schemas) -> Controller
```

- **Model:** representa os dados e entidades persistidos.
- **Repository:** concentra consultas e operações de persistência.
- **Service:** contém regras de negócio e orquestra operações.
- **Schemas:** definem e validam os contratos de entrada e saída.
- **Controller:** adapta HTTP para a aplicação e delega o trabalho às camadas inferiores; deve permanecer enxuto.

Controllers não devem acessar o banco diretamente nem concentrar regras de negócio.

### Frontend

O consumo de recursos segue:

```text
Service -> Hook -> Component
```

Services encapsulam as chamadas HTTP, Hooks expõem essas operações ao React e componentes consomem os Hooks. Componentes não devem realizar chamadas HTTP diretamente.

### Estilos

Os estilos usam SCSS modular. Antes de criar valores de design ou mixins, consulte as variáveis, o setup e os mixins existentes em `web/src/styles/`. Reutilize tokens e mixins para manter consistência entre componentes.

As regras completas para arquitetura, tipagem, validação, segurança, estilos e qualidade estão em [`RULES.md`](./RULES.md).

## ✅ Qualidade de código

Este repositório usa **ESLint e Prettier** como ferramentas padrão de análise e formatação. Para integração no VS Code, instale as extensões:

- [ESLint — extensão oficial de Microsoft/dbaeumer para VS Code](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [Prettier - Code formatter — extensão oficial de Prettier para VS Code](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

As extensões também estão recomendadas em `.vscode/extensions.json`. Instale ambas para receber o lint e a formatação do projeto no editor. As dependências npm correspondentes já estão declaradas no projeto; não é necessário instalar ESLint ou Prettier globalmente.

Scripts disponíveis:

| Comando                | O que faz                                           |
| ---------------------- | --------------------------------------------------- |
| `npm run lint`         | Verifica o código com ESLint.                       |
| `npm run lint:fix`     | Aplica correções automáticas disponíveis do ESLint. |
| `npm run format`       | Formata os arquivos com Prettier.                   |
| `npm run format:check` | Verifica se os arquivos estão formatados.           |

O hook de pre-commit usa Husky e lint-staged para aplicar ESLint e Prettier aos arquivos TypeScript staged. Mantenha as configurações existentes e consulte `RULES.md` antes de alterar convenções ou ferramentas.

## 🗂️ Estrutura do projeto

```text
.
├── api/
│   └── src/
│       ├── controllers/
│       ├── lib/
│       ├── middlewares/
│       ├── models/
│       ├── prisma/
│       │   └── seeds/
│       ├── repositories/
│       ├── routers/
│       ├── schemas/
│       ├── services/
│       ├── types/
│       └── utils/
├── web/
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       ├── styles/
│       ├── types/
│       └── utils/
├── .copilot/
│   ├── instructions/
│   └── skills/
├── AGENTS.md
├── RULES.md
└── SKILLS.md
```

## 🤖 Instruções para agentes

O repositório inclui documentação para manter contribuições humanas e assistidas por agentes alinhadas:

- [`AGENTS.md`](./AGENTS.md) descreve orientações gerais de trabalho no repositório.
- [`RULES.md`](./RULES.md) contém regras normativas de arquitetura e qualidade.
- [`SKILLS.md`](./SKILLS.md) é o índice humano das skills do projeto.
- `.copilot/` organiza instruções e procedimentos especializados para o Copilot.

Esses documentos complementam a documentação técnica; leia as regras relevantes antes de introduzir padrões novos.

## 📄 Licença

Os metadados do pacote declaram a licença MIT. Consulte [`package.json`](./package.json).
