# Skills do projeto

Este arquivo é um índice humano das skills disponíveis. As skills efetivamente descobertas por agentes compatíveis ficam em `.github/skills/{skill-name}/SKILL.md`.

## Skills disponíveis

### `api-route`

Use ao criar ou alterar uma rota da API. Segue `Model -> Repository -> (Service + Schemas) -> Controller`, preserva contratos existentes, reutiliza implementações, mantém controllers finos e executa verificações finais.

### `frontend-api-resource`

Use ao criar ou alterar o consumo de um recurso da API no frontend. Segue `Service -> Hook -> Component`, preserva contratos, reutiliza tipos e evita chamadas HTTP diretamente em componentes.

### `scss-component`

Use ao criar ou alterar estilos de componentes. Orienta a inspeção do reset, setup, variáveis e mixins antes de escrever SCSS e evita valores de design soltos.

### `quality-check`

Use ao finalizar uma alteração. Orienta a execução dos scripts existentes de format, lint, typecheck e testes, sem modificar configurações protegidas ou esconder problemas de código alterando a configuração.

## Regras gerais

Skills são procedimentos especializados; regras arquiteturais e restrições globais continuam em `AGENTS.md` e `RULES.md`.

Antes de usar uma skill, o agente deve verificar se existe uma implementação semelhante no repositório e reutilizá-la quando aplicável.
