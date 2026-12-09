---
name: frontend-api-resource
description: Implementar o consumo de um recurso da API no frontend seguindo Service -> Hook -> Component, reutilizando contratos existentes e sem chamadas HTTP diretamente em componentes React. Use ao criar operações GET, POST, PUT, PATCH ou DELETE para recursos da API em web/.
---

# Frontend API Resource

## Procedimento

1. Procure um service de recurso semelhante já existente.
2. Procure tipos, schemas e hooks existentes para o recurso antes de criar novos.
3. Implemente a chamada HTTP no service, respeitando o cliente/configuração HTTP já existente.
4. Exponha a operação por meio de um hook React.
5. Use o hook no componente em vez de chamar o service diretamente no JSX/TSX.
6. Preserve os padrões existentes para loading, erros, cache/refetch, tipos e respostas.
7. Preserve contratos existentes da API e de consumidores afetados.
8. Não adicione uma biblioteca de fetching quando a solução atual for suficiente.
9. Execute format, lint, typecheck e testes pertinentes.

## Não fazer

Não criar chamadas HTTP diretamente em componentes React, não duplicar contratos existentes e não adicionar uma nova abstração ou dependência sem necessidade real.
