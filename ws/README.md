# Floorsbit WS

Servidor WebSocket em TypeScript. O estado das salas e partidas é mantido em memória; usuários, sets e questões continuam sob responsabilidade da API. O WS valida sessões consultando `GET /auth/me` e carrega as questões no início da partida por `GET /sets/:code/questions`, usando o token do proprietário. O WS não acessa Prisma nem repositories da API.

## Executar

Pré-requisitos: Node.js com suporte a `fetch` e `AbortSignal.timeout`, dependências do projeto instaladas e API disponível.

```powershell
npm run db:init
npm run api:dev
```

Em outro terminal:

```powershell
npm run ws:start
```

`ws:start` compila e inicia o serviço. O build TypeScript escreve em `ws/dist`, ignorado pelo Git.

Variáveis opcionais:

| Variável       | Padrão                  | Uso                 |
| -------------- | ----------------------- | ------------------- |
| `WS_HOST`      | `0.0.0.0`               | Interface de escuta |
| `WS_PORT`      | `3001`                  | Porta do servidor   |
| `API_BASE_URL` | `http://localhost:4444` | URL base da API     |

Reiniciar o WS remove as salas, presença e partidas ativas. O servidor aceita mensagens JSON de até 64 KiB, limita cada conexão a 40 mensagens por segundo e desativa compressão WebSocket.

## Protocolo

Cada mensagem usa o envelope abaixo. `request_id` é opcional e, quando enviado, é devolvido na resposta correspondente.

```json
{
    "type": "room:list",
    "payload": {},
    "request_id": "req-123"
}
```

Erros usam `type: "error"` e payload `{ "code", "message", "retryable" }`. O servidor não envia stack traces.

### Sessão e personagens

Antes de qualquer comando, envie `session.hello` com o JWT obtido no login da API. `user_id` e `username` são resolvidos pela API, nunca aceitos do cliente. O `character_id` precisa existir em [common/characters.json](../common/characters.json).

```json
{
    "type": "session.hello",
    "payload": {
        "protocol_version": 1,
        "token": "<JWT da API>",
        "character_id": "bobabao"
    },
    "request_id": "req-123"
}
```

Resposta: `session.ready` com `protocol_version`, `user_id` e `username`. Uma nova conexão do mesmo usuário substitui a anterior e restaura a presença na sala, se houver.

### Salas

Todos os comandos exigem sessão. O proprietário é o criador; somente ele pode configurar, excluir, expulsar, banir ou iniciar a partida. A propriedade é transferida para o próximo participante quando o proprietário sai.

| Evento                   | Payload                                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `room:list`              | `{}`; retorna `room:list:result` com salas aguardando jogadores                                                 |
| `room:create`            | `{ name, questions_set_code?, password?, max_players, notebooks_per_floor, floors, time_limit_seconds?, mode }` |
| `room:configure`         | Subconjunto não vazio dos campos de criação                                                                     |
| `room:join`              | `{ room_id, password? }`                                                                                        |
| `room:quit`              | `{}`                                                                                                            |
| `room:delete`            | `{}`; exclui a sala atual                                                                                       |
| `room:kick` / `room:ban` | `{ user_id }`; somente proprietário                                                                             |

`questions_set_code`, `password` e `time_limit_seconds` usam `null` quando não configurados. Senhas têm de 4 a 64 caracteres e são armazenadas como hash. Salas aceitam de 2 a 64 jogadores, de 1 a 100 andares e de 1 a 6 cadernos por andar. `mode` é `race` ou `deathmatch`; deathmatch exige um caderno por andar. Códigos de set seguem o formato de oito caracteres aceito pela API.

Criação e entrada retornam `room:snapshot`. Os membros recebem `room:player:joined`, `room:player:left` e snapshots atualizados. Clientes inscritos por `room:list` recebem `room:created`, `room:updated` e `room:deleted`; entrar numa sala remove a inscrição e sair reinscreve o jogador.

### Partidas e jogadores

`match:start` aceita `{}` e somente o proprietário pode dispará-lo. São necessários pelo menos dois participantes e um set acessível ao proprietário, com questões distintas suficientes para todos os cadernos. Questões e respostas corretas são armazenadas como snapshot da partida; o índice correto só é enviado ao jogador que respondeu.

| Evento               | Payload / comportamento                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `question.presented` | Servidor envia `question_id`, `floor`, `prompt` e `options` ao jogador                    |
| `player:answer`      | `{ question_id, option_index }`; retorna `answer.result` somente ao autor                 |
| `player:move`        | `{ sequence, direction }`; sequência deve crescer e direção é cardinal/diagonal ou `stop` |
| `player:moved`       | Estado autoritativo de posição, andar e jogador, transmitido à sala                       |
| `match:started`      | Emitido quando o proprietário inicia a partida                                            |
| `match:ended`        | Evento somente do servidor, inclui motivo e classificação                                 |

O movimento ocorre em coordenadas de 0 a 100. A saída fica no limite sul; o jogador só avança de andar depois de responder todos os cadernos daquele andar e alcançar a saída. Em `deathmatch`, uma resposta errada elimina o jogador. Um limite de tempo configurado encerra a partida automaticamente. O servidor envia `ranking:updated` durante a partida.

## Build e testes

```powershell
npm run ws:build
npm run ws:test
```
