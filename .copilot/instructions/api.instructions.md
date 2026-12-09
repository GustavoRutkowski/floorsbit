---
applyTo: 'api/**/*.{ts,tsx}'
---

# Regras da API

Ao alterar a API:

- Preserve a separação `Model -> Repository -> (Service + Schemas) -> Controller`.
- Não acesse o banco diretamente no controller.
- Não coloque regras de negócio relevantes no controller.
- Valide entradas nas fronteiras apropriadas e evite duplicar validações.
- Reutilize models, repositories, services, schemas e tipos existentes antes de criar novos.
- Preserve contratos de endpoints existentes sempre que possível.
- Não introduza dependências ou abstrações novas quando uma solução já existente atender ao caso.
- Evite `any` e tipos duplicados para o mesmo contrato.
- Mantenha o diff focado no problema solicitado.
- Não altere configurações protegidas para silenciar erros.
