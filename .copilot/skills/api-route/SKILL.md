---
name: api-route
description: Implementar ou alterar rotas da API seguindo Model -> Repository -> (Service + Schemas) -> Controller, preservando contratos existentes e reutilizando as abstrações disponíveis. Use ao criar endpoints, operações CRUD ou fluxos HTTP novos na pasta api/.
---

# API Route

## Procedimento

1. Localize uma rota semelhante já existente e use-a como referência.
2. Identifique o model/entidade e os tipos ou schemas existentes.
3. Procure um repository existente que possa ser reutilizado ou generalizado.
4. Reutilize o tratamento de erros e os padrões de resposta já usados pelo projeto.
5. Coloque regras de negócio e orquestração no service.
6. Crie ou ajuste schemas para entradas e saídas quando necessário.
7. Mantenha o controller fino: traduza HTTP para a chamada do service e a resposta do service para HTTP.
8. Preserve o contrato do endpoint existente quando estiver alterando uma rota já publicada.
9. Evite `any`, tipos duplicados e novas dependências sem necessidade.
10. Execute format, lint, typecheck e testes pertinentes.

## Não fazer

Não acessar o banco diretamente do controller, não duplicar acesso à persistência entre camadas, não criar uma abstração nova quando uma existente puder ser reutilizada e não alterar configuração para esconder problemas da implementação.
