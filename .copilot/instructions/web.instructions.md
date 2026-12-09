---
applyTo: 'web/src/**/*.{ts,tsx,scss,css}'
---

# Regras do frontend

Ao alterar o frontend:

- Para consumo de API, siga `Service -> Hook -> Component`.
- Cada Service deve ser exposto ao React por meio de um Hook.
- Não faça chamadas HTTP diretamente em componentes React.
- Reutilize componentes, hooks, services, tipos e utilitários existentes antes de criar novos.
- Preserve contratos e padrões existentes de loading, erros, cache/refetch e tipos.
- Evite `any` e duplicação de contratos.
- Antes de escrever SCSS, consulte `web/src/styles`, especialmente reset, setup, `_variables.scss` e `mixins/`.
- Use variáveis da paleta e mixins existentes; não espalhe cores, paddings ou outros valores do design system como literais sem necessidade.
- Novos mixins devem ficar em `web/src/styles/mixins/`.
- Extraia subcomponentes quando existir uma unidade lógica/reutilizável clara, sem fragmentar componentes artificialmente.
- Não adicione bibliotecas de fetching ou estilização quando a solução existente for suficiente.
