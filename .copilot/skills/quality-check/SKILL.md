---
name: quality-check
description: Validar uma alteração antes de finalizá-la usando os scripts de formatação, lint, typecheck e testes já configurados no repositório, sem modificar configurações para esconder erros. Use após implementar uma tarefa ou corrigir um bug.
---

# Quality Check

## Procedimento

1. Verifique os `scripts` do `package.json` e os comandos já usados pelo projeto.
2. Rode a formatação aplicável aos arquivos alterados.
3. Rode lint nos projetos afetados.
4. Rode typecheck quando disponível.
5. Rode os testes pertinentes à área modificada; amplie a execução quando for prática.
6. Separe falhas introduzidas pela alteração de falhas preexistentes ou fora do escopo.
7. Corrija problemas relevantes da implementação, não mascarando-os por mudanças de configuração.
8. Não altere nenhum arquivo de configuração protegido para silenciar erros.
9. Confirme que o diff final continua focado na tarefa solicitada.

## Resultado esperado

A tarefa só deve ser considerada concluída quando os checks pertinentes passarem ou quando qualquer falha restante estiver claramente registrada como preexistente ou fora do escopo.
