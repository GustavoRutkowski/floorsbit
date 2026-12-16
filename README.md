# Floorsbit

<p align="center">
  <strong>Crie as perguntas, convide seus amigos e comece a corrida até o topo da torre!</strong>
</p>

<p align="center">
  <a href="https://www.typescriptlang.org/"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white"></a>
  <a href="https://react.dev/"><img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black"></a>
  <a href="https://expressjs.com/"><img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white"></a>
  <a href="https://www.prisma.io/"><img alt="Prisma" src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white"></a>
  <a href="https://www.sqlite.org/"><img alt="SQLite" src="https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white"></a>
  <img alt="Licença MIT" src="https://img.shields.io/badge/license-MIT-green.svg">
</p>

> **Status:** em desenvolvimento.

## Índice

- [Tecnologias](#-tecnologias)
- [Começando](#-começando)
- [Banco de dados](#-banco-de-dados)
- [Como executar](#-como-executar)
- [API e documentação](#-api-e-documentação)
- [Arquitetura e convenções](#-arquitetura-e-convenções)
- [Qualidade de código](#-qualidade-de-código)
- [Instruções para agentes](#-instruções-para-agentes)

## 🧰 Tecnologias

| Área                  | Tecnologias                                                 |
| --------------------- | ----------------------------------------------------------- |
| Linguagem e tipagem   | TypeScript 5.9                                              |
| API                   | Node.js, Express 5, CORS                                    |
| Banco de dados e ORM  | SQLite, Prisma 7, Prisma Client, adaptador `better-sqlite3` |
| Validação e contratos | Zod 4, `@asteasolutions/zod-to-openapi`                     |
| Autenticação          | JSON Web Token e bcrypt                                     |
| Documentação da API   | OpenAPI 3, swagger-jsdoc, swagger-ui-express                |
| Interface planejada   | React 19, React DOM, React Router 7, Vite 7                 |
| Desenvolvimento       | concurrently, nodemon                                       |
| Qualidade e automação | Jest, ESLint, Prettier, Husky                               |

## 🚀 Começando

### Pré-requisitos

- [Node.js](https://nodejs.org/) em uma versão LTS compatível com as dependências.
- npm, incluído na instalação do Node.js.

### Instalação e configuração

Clone o repositório, instale as dependências e crie seu arquivo local de ambiente:

```bash
git clone https://github.com/GustavoRutkowski/floorsbit.git
cd floorsbit
npm install
cp .env.example .env
```

O arquivo `.env` é local e não deve ser versionado. Defina `JWT_SECRET` com uma chave aleatória antes de iniciar a API. Por exemplo, em sistemas com OpenSSL:

```bash
openssl rand -base64 32
```

Copie o valor gerado para `JWT_SECRET` no `.env`. As demais configurações do `.env.example` atendem ao uso local padrão; ajuste-as se suas portas ou endereços forem diferentes.

Prepare o banco antes de iniciar a aplicação:

```bash
npm run db:init
```

Esse comando gera o Prisma Client e sincroniza o schema com o SQLite local. **Não são necessários seeds**: o banco é inicializado sem dados de exemplo.

## 🗄️ Banco de dados

O SQLite é usado como banco local. O schema e a configuração do Prisma ficam em [`api/src/prisma/`](./api/src/prisma/), e o banco padrão é criado em `api/src/prisma/dev.db`.

| Comando                   | O que faz                                                   |
| ------------------------- | ----------------------------------------------------------- |
| `npm run prisma:generate` | Gera o Prisma Client a partir do schema.                    |
| `npm run db:create`       | Sincroniza o schema com o banco usando `prisma db push`.    |
| `npm run db:init`         | Executa a geração do client e a sincronização, nessa ordem. |

O banco não depende de scripts de seed. O cadastro de usuários é feito pela API.

### Variáveis de ambiente

| Variável       | Uso                                                | Padrão no exemplo       |
| -------------- | -------------------------------------------------- | ----------------------- |
| `NODE_ENV`     | Indica o ambiente da aplicação.                    | `development`           |
| `DATABASE_URL` | URL do arquivo SQLite usada pelo Prisma.           | `file:./dev.db`         |
| `API_PORT`     | Porta em que a API escuta.                         | `4444`                  |
| `API_HOST`     | Endereço de rede em que a API escuta.              | `localhost`             |
| `CORS_ORIGINS` | Origens CORS permitidas, separadas por vírgula.    | `http://localhost:5173` |
| `JWT_SECRET`   | Chave secreta usada para assinar e validar tokens. | Sem valor; obrigatório  |

## ▶️ Como executar

Depois de instalar as dependências, configurar o `.env` e executar `npm run db:init`, inicie a API:

```bash
npm run api:dev
```

O comando compila a API em modo de observação e reinicia o processo quando o JavaScript compilado em `api/dist` muda. Por padrão, a API fica disponível em <http://localhost:4444> e a documentação Swagger em <http://localhost:4444/docs>.

O cliente web e as demais funcionalidades do jogo ainda não fazem parte desta base inicial.

## 📖 API e documentação

A interface Swagger está disponível em `/docs`. A API oferece autenticação, gerenciamento de sets e questões:

| Método   | Rota                        | Acesso                  | Descrição                                               |
| -------- | --------------------------- | ----------------------- | ------------------------------------------------------- |
| `POST`   | `/auth/register`            | Público                 | Cria uma conta com nome de usuário, e-mail e senha.     |
| `POST`   | `/auth/login`               | Público                 | Autentica por nome de usuário ou e-mail.                |
| `GET`    | `/auth/me`                  | Token JWT               | Retorna os dados públicos da conta autenticada.         |
| `POST`   | `/sets`                     | Token JWT               | Cria um set vazio.                                      |
| `POST`   | `/sets/import`              | Token JWT               | Importa set e questões em uma operação.                 |
| `GET`    | `/sets`                     | Público                 | Lista somente sets públicos; aceita `?search=`.         |
| `GET`    | `/sets/me`                  | Token JWT               | Lista os sets do proprietário; aceita `?search=`.       |
| `GET`    | `/sets/:code`               | Público ou proprietário | Consulta set público/oculto ou privado do proprietário. |
| `PUT`    | `/sets/:code`               | Proprietário            | Atualiza nome e visibilidade.                           |
| `DELETE` | `/sets/:code`               | Proprietário            | Exclui o set e suas questões em cascata.                |
| `GET`    | `/sets/:code/export`        | Público ou proprietário | Exporta set como JSON; privado exige o proprietário.    |
| `GET`    | `/sets/:code/questions`     | Público ou proprietário | Lista questões de um set acessível.                     |
| `POST`   | `/sets/:code/questions`     | Proprietário            | Adiciona questão ao set.                                |
| `PUT`    | `/sets/:code/questions/:id` | Proprietário            | Atualiza questão do set.                                |
| `DELETE` | `/sets/:code/questions/:id` | Proprietário            | Remove questão do set.                                  |

Sets aceitam visibilidade `public`, `private` ou `hidden`. Os privados não são revelados a outros usuários; os ocultos não aparecem nas listagens públicas, mas podem ser consultados por código. Criação, edição e exclusão exigem autenticação e propriedade verificada no service.

Os payloads de set usam `name` (1 a 80 caracteres) e `visibility`. Cada questão usa `statement` (1 a 2000 caracteres), `answer_options` (2 a 6 opções, até 500 caracteres cada) e `correct_answer_index` (índice inteiro começando em zero e dentro das opções). Uma importação aceita de 1 a 100 questões. Schemas rejeitam propriedades extras.

Erros usam `{ "success": false, "errors": { "global": ["..."] } }`, com campos individuais para erros de validação. Os status usados incluem `400` (entrada inválida), `401` (não autenticado), `403` (sem propriedade), `404` (inexistente ou privado sem acesso), `409` (conflito) e `500` (erro interno sem stack trace). Configure `CORS_ORIGINS` com origens separadas por vírgula; sem a variável, nenhuma origem cross-origin é liberada.

Exemplo de cadastro:

```bash
curl -X POST http://localhost:4444/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"joao_silva","email":"joao@example.com","password":"SenhaForte123!"}'
```

No login, envie **um** dos campos `username` ou `email`, junto com `password`. A resposta inclui o token JWT. Para consultar a conta autenticada, envie esse token no cabeçalho `Authorization`:

```bash
curl http://localhost:4444/auth/me \
  -H 'Authorization: Bearer <token>'
```

As respostas das rotas retornam somente `id`, `username` e `email`; o hash da senha nunca é exposto. Use o botão **Authorize** na interface Swagger para testar a rota protegida.

## 🧭 Arquitetura e convenções

A API separa responsabilidades para manter os fluxos explícitos e facilitar a evolução.

### API

As rotas seguem o fluxo:

```text
Model -> Repository -> (Service + Schemas) -> Controller
```

- **Model:** representa os dados e entidades compartilhados.
- **Repository:** concentra consultas e operações de persistência.
- **Service:** contém regras de negócio e orquestra operações.
- **Schemas:** definem e validam os contratos de entrada e saída.
- **Controller:** adapta HTTP para a aplicação e delega o trabalho às camadas inferiores; deve permanecer enxuto.

Controllers não devem acessar o banco diretamente nem concentrar regras de negócio.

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
| `npm run build`        | Compila a API com TypeScript.                       |
| `npm test`             | Compila e executa os testes Jest em ESM.            |

Os testes ficam ao lado dos módulos testados e usam Jest com TypeScript/ESM e `jest-mock-extended` para mocks profundos do Prisma. O hook de pre-commit usa Husky e lint-staged para aplicar ESLint e Prettier aos arquivos TypeScript preparados para commit. Mantenha as configurações existentes e consulte `RULES.md` antes de alterar convenções ou ferramentas.

## 🤖 Instruções para agentes

O repositório inclui documentação para manter contribuições humanas e assistidas por agentes alinhadas:

- [`AGENTS.md`](./AGENTS.md) descreve orientações gerais de trabalho no repositório.
- [`RULES.md`](./RULES.md) contém regras normativas de arquitetura e qualidade.
- [`SKILLS.md`](./SKILLS.md) é o índice humano das skills do projeto.
- `.copilot/` organiza instruções e procedimentos especializados para o Copilot.

Esses documentos complementam a documentação técnica; leia as regras relevantes antes de introduzir padrões novos.
