---
name: scss-component
description: Criar ou alterar SCSS de componentes respeitando reset, setup, variáveis, mixins e o sistema de estilos existente em web/src/styles. Use ao trabalhar em arquivos SCSS do frontend.
---

# SCSS Component

## Procedimento

1. Inspecione `web/src/styles/`, principalmente reset, setup, `_variables.scss` e `mixins/`.
2. Procure estilos semelhantes em componentes existentes.
3. Reutilize variáveis para cores, espaçamentos e demais tokens disponíveis.
4. Reutilize mixins existentes sempre que possível.
5. Caso falte um token global, adicione-o em `_variables.scss` em vez de espalhar literais.
6. Caso exista repetição de estilo reutilizável, crie um mixin em `web/src/styles/mixins/`.
7. Não crie mixins locais dentro de componentes quando o padrão for reutilizável.
8. Evite duplicar regras já fornecidas por reset ou estilos globais.
9. Mantenha a convenção visual existente em vez de introduzir novos padrões de design isolados.
10. Formate e rode lint após a alteração.

## Princípio

O SCSS do componente deve descrever o comportamento específico do componente; o sistema de estilos global deve concentrar tokens e padrões reutilizáveis.
