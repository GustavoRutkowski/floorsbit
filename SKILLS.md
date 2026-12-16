# Skills do projeto

Este arquivo é um índice humano das skills disponíveis. As skills efetivamente descobertas por agentes compatíveis ficam em `.github/skills/{skill-name}/SKILL.md`.

## Skills disponíveis

### `api-route`

Use ao criar ou alterar uma rota da API. Segue `Model -> Repository -> (Service + Schemas) -> Controller`, preserva contratos existentes, reutiliza implementações, mantém controllers finos e executa verificações finais.

### `quality-check`

Use ao finalizar uma alteração. Orienta a execução dos scripts existentes de format, lint, typecheck e testes, sem modificar configurações protegidas ou esconder problemas de código alterando a configuração.

## Regras gerais

Skills são procedimentos especializados; regras arquiteturais e restrições globais continuam em `AGENTS.md` e `RULES.md`.

Antes de usar uma skill, o agente deve verificar se existe uma implementação semelhante no repositório e reutilizá-la quando aplicável.
