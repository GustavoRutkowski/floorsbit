# AGENTS.md

## Propósito

Este repositório é um template full-stack em TypeScript, dividido em `api/` e `web/`.
O agente deve preservar a arquitetura, os padrões e as configurações existentes em vez de introduzir novas convenções sem necessidade.

## Ordem de decisão

Ao realizar uma tarefa, siga esta prioridade:

1. Respeite as restrições obrigatórias de `RULES.md`.
2. Preserve a arquitetura e os padrões já existentes no repositório.
3. Reutilize implementações existentes antes de criar novas abstrações.
4. Faça a menor mudança necessária para atender à tarefa.
5. Use as instruções específicas de `.github/instructions/` e as skills de `.github/skills/` quando forem aplicáveis.

## Antes de alterar código

1. Inspecione a implementação existente relacionada à tarefa.
2. Procure componentes, services, hooks, repositories, schemas, mixins, variáveis, utilitários e contratos existentes que já resolvam parte do problema.
3. Verifique se uma dependência já instalada atende ao caso antes de considerar adicionar outra.
4. Consulte as configurações existentes, inclusive as protegidas, quando elas forem relevantes para a implementação.
5. Não altere arquivos protegidos apenas para facilitar a implementação.

## Regras de comportamento

- Não faça refatorações, renomeações ou reorganizações não relacionadas à tarefa.
- Não altere contratos públicos existentes sem necessidade explícita.
- Não introduza uma segunda solução para um problema que já possui uma implementação reutilizável.
- Não use `any` para contornar problemas de tipagem quando uma solução tipada razoável for possível.
- Não duplique contratos ou tipos que já possuam uma fonte de verdade no projeto.
- Não adicione dependências sem necessidade real.
- Não deixe código temporário, `console.log`, código comentado, TODOs de investigação ou hacks usados apenas durante o desenvolvimento.
- Nunca coloque secrets, tokens, chaves ou credenciais no código ou em arquivos versionados.
- Valide entradas externas nas fronteiras apropriadas e evite repetir a mesma validação em várias camadas.

## Arquitetura

### API

Novas rotas devem seguir:

```text
Model -> Repository -> (Service + Schemas) -> Controller
```

Controllers devem permanecer finos e cuidar da camada HTTP. Regras de negócio pertencem aos services; persistência pertence aos repositories; schemas cuidam dos contratos e validações apropriadas.

### Frontend

Chamadas de recursos da API devem seguir:

```text
Service -> Hook -> Component
```

Cada Service do frontend deve ser exposto ao React por meio de um Hook. Componentes React não devem realizar chamadas HTTP diretamente.

### SCSS

Antes de escrever estilos, consulte `web/src/styles/`, incluindo reset, setup, `_variables.scss` e `mixins/`. Reutilize tokens e mixins existentes antes de criar novos.

## Verificação final

Sempre que modificar código, aplique a formatação e o lint configurados pelo projeto e execute os checks pertinentes disponíveis, como typecheck e testes.

Não altere configurações de ESLint, Prettier, TypeScript, Vite, Husky ou VS Code para silenciar erros.

## Quando houver dúvida

Prefira a convenção já usada no repositório. Se duas soluções forem plausíveis, escolha a que exige menos novos conceitos, menos código e menos mudanças estruturais, sem violar as regras existentes.
