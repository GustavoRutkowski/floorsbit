# Floorsbit — Roadmap inicial

> Roadmap de refatoração e desenvolvimento da nova versão do Floorsbit.  
> Escopo atual: preparação da base do projeto, organização do Git e implementação da API.

## Premissas técnicas atuais

- **Linguagem:** TypeScript.
- **Gerenciador de pacotes:** NPM.
- **Banco inicial:** SQLite local, acessado exclusivamente pelo Prisma.
- **Frontend:** React + TypeScript + Tailwind CSS.
- **API:** Express + TypeScript.
- **WS:** TypeScript + WebSocket; Express somente se houver necessidade concreta.
- **Game:** Phaser + TypeScript, com perspectiva top-view oblíqua.
- **Infraestrutura inicial:** não exigir Docker, containers ou serviços externos para desenvolver e executar a aplicação localmente.

---

# Issues

## [X] 1. Reformar a estrutura e a infraestrutura-base do projeto

**Objetivo:** transformar a estrutura inicial do template `ride-the-lightning` em uma base alinhada à arquitetura pretendida para o Floorsbit, sem começar ainda a implementar todas as funcionalidades do produto.

---

## [X] 2. Implementar a API REST

**Objetivo:** implementar a API inicial do Floorsbit utilizando Express, TypeScript, Prisma e SQLite, mantendo a organização em camadas definida na Issue 1.

### 2.1. Autenticação e usuários

Implementar inicialmente as seguintes rotas:

| Método | Rota             | Entrada                           |
| ------ | ---------------- | --------------------------------- |
| `POST` | `/auth/register` | `username`, `email`, `password`   |
| `POST` | `/auth/login`    | `username` ou `email`, `password` |
| `GET`  | `/auth/me`       | `Authorization: Bearer <token>`   |

### 2.2. Question sets

Implementar inicialmente as seguintes rotas:

| Método   | Rota           | Entrada                           |
| -------- | -------------- | --------------------------------- |
| `POST`   | `/sets/import` | `name`, `visibility`, `questions` |
| `POST`   | `/sets`        | `name`, `visibility`              |
| `GET`    | `/sets`        | Query: `search`                   |
| `GET`    | `/sets/me`     | Query: `search`                   |
| `GET`    | `/sets/:code`  | Parâmetro: `code`                 |
| `PUT`    | `/sets/:code`  | `name`, `visibility`              |
| `DELETE` | `/sets/:code`  | Parâmetro: `code`                 |

#### Regras de visibilidade

- `public`: pode ser listado, consultado e utilizado por qualquer usuário.
- `private`: somente o proprietário pode visualizar e utilizar.
- `hidden`: não aparece em listagens ou buscas públicas, mas pode ser acessado por referência direta (código/ID/link). Se também houver resolução pelo nome, definir busca exata e tratamento de nomes ambíguos, pois `name` não é único.

### 2.3. Questions

Implementar inicialmente as seguintes rotas:

| Método   | Rota                        | Entrada                                               |
| -------- | --------------------------- | ----------------------------------------------------- |
| `POST`   | `/sets/:code/questions`     | `statement`, `answer_options`, `correct_answer_index` |
| `GET`    | `/sets/:code/questions`     | Parâmetro: `code`                                     |
| `PUT`    | `/sets/:code/questions/:id` | `statement`, `answer_options`, `correct_answer_index` |
| `DELETE` | `/sets/:code/questions/:id` | Parâmetros: `code`, `id`                              |

### 2.4. Segurança, autorização e regras gerais

- [x] Exigir autenticação nas operações de criação, edição, exclusão, importação e exportação privada.
- [x] Verificar propriedade do set no service, nunca confiar somente em IDs enviados pelo cliente.
- [x] Garantir que o usuário não consiga acessar sets privados de outros usuários alterando o código na URL.
- [x] Garantir que um set `hidden` não apareça em listagens públicas, mesmo quando houver busca textual.
- [x] Não retornar `passwordHash`, dados internos do Prisma ou stack traces.
- [x] Implementar CORS com origens configuráveis por ambiente.
- [x] Implementar tratamento centralizado de erros de validação, autenticação, autorização, não encontrado e conflito.
- [x] Definir comportamento para exclusão de set e suas questões, mantendo integridade referencial.

### 2.5. Testes e documentação

- [x] Criar testes unitários para regras dos services.
- [x] Criar testes de integração para repositories utilizando o SQLite de teste/desenvolvimento.
- [x] Criar testes HTTP para os fluxos principais de autenticação, sets e questões.
- [x] Testar especificamente os três níveis de visibilidade (`public`, `private`, `hidden`).
- [x] Testar a autorização por propriedade do set.
- [x] Testar importação inválida, índice de resposta fora do intervalo e colisões de código.
- [x] Documentar rotas, payloads, respostas, erros e requisitos de autenticação no Swagger.
- [x] Documentar no README como executar a API localmente e como preparar o banco SQLite.

### Critérios de conclusão

- [x] Todas as rotas definidas nesta issue estão implementadas e documentadas.
- [x] Autenticação, autorização e regras de visibilidade possuem testes.
- [x] Controllers não contêm regras de negócio nem consultas Prisma diretas.
- [x] Toda persistência passa pelos repositories.
- [x] Services concentram as regras de negócio.
- [x] Schemas Zod validam entradas antes da execução dos casos de uso.
- [x] Importação e exportação JSON funcionam com validação e tratamento de erros.
- [x] Lint, typecheck, build e testes passam na CI.

---

## [x] 3. Implementar o servidor WebSocket

Implementar conexões, autenticação das conexões, canais/eventos, gerenciamento de rooms, presença de jogadores, ciclo de vida das partidas e sincronização em tempo real.

- [x] Validar sessão e perfil pela API, sem confiar em identidade enviada pelo cliente.
- [x] Manter salas, presença e snapshots de partida em memória, sem acesso direto ao Prisma.
- [x] Implementar criação, listagem, configuração, entrada, saída, exclusão, kick e ban de salas.
- [x] Implementar início/fim de partidas, envio de questões, respostas, movimento, progressão e classificação.
- [x] Adicionar compilação isolada para `ws/dist`, ignorada pelo Git.
- [x] Documentar ambiente, protocolo, eventos, payloads e limites.
- [x] Adicionar testes de regras de sala, senha, propriedade e progressão.

**Decisão de fronteira para orientar esta etapa:** a API é a dona dos dados persistentes de usuários, sets e questões. O WS não deve importar Prisma nem repositories internos da API. Ao iniciar uma partida, deve solicitar à API os dados necessários e manter um snapshot/cache imutável do set durante aquela partida. Se API e WS estiverem no mesmo processo, essa fronteira pode ser uma chamada de serviço; se forem processos separados, utilizar uma interface interna autenticada. Não criar uma rota pública para esse uso interno sem necessidade.

## [ ] 5. Implementar a aplicação Web e as páginas gerais

Construir a aplicação React com Tailwind e TypeScript: navegação, autenticação, experiência de usuário anônimo/cadastrado, criação e descoberta de rooms, gerenciamento de sets e questões, telas de lobby e integração com API/WS.

## [ ] 6. Implementar a camada do Game

Implementar a experiência de jogo com Phaser: inputs, regras e estado local, comunicação com o WS, mundo/mapas, entidades, colisões, movimentação, câmera, projeção top-view oblíqua, depth sorting, sprites, animações, áudio, HUD e feedback de gameplay.

## [ ] 7. Migrar a infraestrutura para PostgreSQL e Docker

Etapa futura, planejada para quando o ambiente de desenvolvimento permitir executar containers confortavelmente. Migrar o provider Prisma de SQLite para PostgreSQL, revisar/recriar migrations para o novo provider, preparar Docker/Compose, configurar variáveis e conexões e validar o comportamento antes do deploy.

## [ ] 8. Explorar bots e jogadores controlados por IA

Investigar bots para testes de gameplay e, posteriormente, uma IA capaz de controlar movimentação e tomar decisões. Separar habilidade de movimento e probabilidade de acertar questões como parâmetros independentes de dificuldade.

---

# Decisões e observações arquiteturais

## Responsabilidade dos componentes

- **API:** única responsável pelas operações de cadastro, autenticação e gerenciamento persistente de usuários, sets e questões.
- **DB:** fornece o Prisma Client e contém schema/migrations. Não deve concentrar regras de negócio.
- **Common:** contém contratos e tipos seguros que realmente precisam atravessar fronteiras entre componentes. Não deve receber automaticamente todos os models, repositories ou services.
- **WS:** gerencia comunicação e partidas. Recebe da API os dados necessários para montar o snapshot de uma partida; não acessa diretamente o Prisma.
- **Web:** consome API e WS, sem acesso direto ao banco.
- **Game:** executa a experiência gráfica e de interação no Phaser; não deve depender da implementação interna do banco ou da API.
