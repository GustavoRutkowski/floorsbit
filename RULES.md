# Regras do Projeto

Estas regras são normativas. Devem ser seguidas tanto por agentes quanto por contribuidores humanos. Quando uma nova solução entrar em conflito com uma convenção existente, preserve a arquitetura do projeto, salvo quando a tarefa solicitar explicitamente sua alteração.

## 1. Arquivos protegidos

Sob nenhuma hipótese altere o conteúdo dos seguintes arquivos/diretórios:

```text
.env
.gitignore
eslint.config.js
prettier.config.js
tsconfig.json
api/tsconfig.json
web/tsconfig.json
web/vite.config.json
.husky/*
.vscode/*
```

Eles podem ser lidos e considerados durante a implementação, mas não devem ser escritos ou modificados.

Caso uma tarefa realmente dependa de uma alteração nesses caminhos, trate isso como bloqueio de configuração e registre a necessidade ao usuário em vez de modificar silenciosamente.

## 2. Componentes React

- Componentes existentes podem ser usados para compor novos componentes.
- É permitido criar componentes menores para compor um componente maior quando isso melhorar legibilidade, reutilização ou manutenção.
- Evite componentes monolíticos e arquivos excessivamente longos.
- Não extraia componentes apenas para reduzir o número de linhas; extraia quando existir uma responsabilidade ou unidade lógica/reutilizável clara.
- Procure componentes existentes semelhantes antes de criar um novo.
- Componentes React não devem conter chamadas HTTP diretas.

## 3. Arquitetura da API

Ao implementar uma nova rota, siga obrigatoriamente:

```text
Model -> Repository -> (Service + Schemas) -> Controller
```

Responsabilidades:

- **Model:** representa a entidade/dados conforme o padrão já usado pelo projeto.
- **Repository:** acesso e persistência de dados.
- **Service:** regras de negócio e orquestração.
- **Schemas:** validação e definição das entradas/saídas nas fronteiras apropriadas.
- **Controller:** camada HTTP; deve permanecer fina e delegar o trabalho para as camadas inferiores.

Não acesse o banco diretamente no controller e não coloque regras de negócio relevantes nele.

## 4. Reutilize antes de abstrair

Antes de criar um novo componente, hook, service, repository, utilitário ou outra abstração, procure uma implementação existente que possa ser reutilizada ou generalizada.

Não crie uma segunda solução para um problema já resolvido pelo projeto.

## 5. Evite refatorações fora do escopo

Não aproveite uma tarefa para refatorar arquivos, renomear símbolos, reorganizar diretórios ou reestruturar módulos que não sejam necessários para solucionar o problema solicitado.

Faça a menor alteração capaz de atender à tarefa.

## 6. Preserve contratos existentes

Não altere endpoints, payloads, formatos de resposta, nomes públicos, interfaces, hooks, tipos compartilhados ou APIs internas utilizadas por outras partes do projeto sem que isso seja necessário para a tarefa.

Quando uma alteração de contrato for realmente necessária, mantenha a mudança restrita ao escopo e atualize os consumidores afetados.

## 7. Não altere configuração para esconder problemas

Não modifique ESLint, Prettier, TypeScript, Vite, Husky, VS Code ou outras configurações protegidas para silenciar erros ou fazer uma implementação incompatível parecer válida.

Corrija o código, não a ferramenta, salvo quando a tarefa solicitar explicitamente uma mudança de configuração — e, nesse caso, respeite os arquivos protegidos.

## 8. Dependências

Não adicione uma dependência para resolver algo que já possa ser feito razoavelmente com as ferramentas existentes no projeto.

Antes de adicionar uma dependência:

1. procure uma solução existente no projeto;
2. verifique se uma dependência já instalada atende ao caso;
3. considere a complexidade e a manutenção adicionadas;
4. prefira a menor mudança de dependências possível.

## 9. Tipagem e fonte de verdade

- Evite `any` para contornar problemas de tipagem.
- Prefira tipos existentes ou inferidos pelo código atual.
- Evite casts desnecessários quando uma modelagem tipada razoável for possível.
- Não crie múltiplos tipos para representar o mesmo contrato sem necessidade.
- Quando já houver um tipo, schema ou modelo que seja a fonte de verdade para um contrato, reutilize-o.

## 10. Validação

Valide entradas externas nas fronteiras apropriadas da aplicação.

Não espalhe validações idênticas por controllers, services, hooks e componentes quando uma única camada apropriada puder ser a fonte de verdade.

## 11. Código temporário

Não deixe no resultado final:

- `console.log` de investigação;
- código comentado sem finalidade permanente;
- TODOs de investigação usados apenas durante o desenvolvimento;
- hacks temporários;
- arquivos auxiliares criados apenas para depuração.

Código temporário só deve permanecer quando fizer parte intencional da solução e tiver propósito claro.

## 12. Segurança

Nunca coloque secrets, tokens, chaves, credenciais ou dados sensíveis de configuração no código, logs, exemplos, testes ou arquivos versionados.

Respeite os mecanismos de configuração e secrets já existentes no projeto.

## 13. Formatação e lint

Sempre que modificar arquivos `JS`, `TS`, `JSX`, `TSX`, `SCSS`, `JSON` ou `HTML`, aplique a formatação e o lint configurados pelo projeto.

Use os scripts e comandos já existentes no repositório. Não substitua as configurações de ESLint, Prettier ou TypeScript por preferências individuais.

## 14. Verificação final

Após implementar uma alteração, execute as verificações pertinentes disponíveis no projeto, como format, lint, typecheck e testes.

Corrija os problemas introduzidos pela própria alteração e diferencie falhas preexistentes das causadas pela tarefa.

## 15. Consistência com o projeto

Quando houver uma implementação semelhante, use-a como referência para nomes, organização, tratamento de erros, loading, cache/refetch, tipos, respostas HTTP e convenções de estilo.

Não introduza uma convenção nova somente porque outra abordagem parece mais elegante isoladamente.

## 16. Mudanças de dependências e arquitetura

Não mude a arquitetura, stack ou fluxo de dados existentes apenas para simplificar uma implementação pontual.

Uma mudança estrutural deve ser solicitada pela tarefa ou ser indispensável para manter a solução correta.

## 17. Foco do diff

O resultado deve ter um diff focado no problema solicitado.

Remova alterações incidentais e não relacionadas antes de considerar a tarefa concluída.

## 18. Organização e linguagem dos testes

- Todo arquivo de teste deve acompanhar um arquivo existente que esteja sendo testado, no mesmo diretório e com o mesmo nome-base. Por exemplo, `players.service.test.ts` deve ficar ao lado de `players.service.ts`; testes da aplicação seguem a mesma regra, como `app.test.ts` ao lado de `app.ts`.
- Todos os testes automatizados devem ser escritos em TypeScript e usar a extensão `.test.ts`. Não crie testes automatizados em JavaScript.
