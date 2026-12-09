# Instruções gerais do Copilot

Este repositório possui regras e arquitetura próprias.

Antes de modificar código:

- Respeite `RULES.md` e trate suas regras como obrigatórias.
- Use `AGENTS.md` como orientação geral de comportamento.
- Faça mudanças mínimas e focadas.
- Reutilize componentes, hooks, services, repositories, schemas, tipos, utilitários, variáveis e mixins existentes antes de criar novos.
- Não faça refatorações, renomeações ou reorganizações fora do escopo.
- Não altere contratos existentes sem necessidade.
- Não adicione dependências quando uma solução razoável já existir.
- Não use `any` para contornar problemas de tipagem.
- Não altere configurações protegidas para esconder erros.
- Nunca coloque secrets ou credenciais no código ou em arquivos versionados.

Arquitetura obrigatória:

```text
API:      Model -> Repository -> (Service + Schemas) -> Controller
Frontend: Service -> Hook -> Component
```

Consulte as instruções específicas em `.github/instructions/` e use as skills de `.github/skills/` quando a tarefa corresponder ao procedimento descrito.
