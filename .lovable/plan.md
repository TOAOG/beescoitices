# Corrigir a colmeia da galeria

## O que está errado (verificado no navegador)

Medi as posições reais dos hexágonos no mobile (390px) e no desktop (1280px):

```text
mobile  linha 1: hex 176x203, hex 176x203
mobile  linha 2: hex 131x151  <-- menor que os de cima e mal posicionado
desktop linha 1: 3 hexágonos + 1 vazio à direita (bloco desalinhado do centro)
```

A linha deslocada usa `padding-left` para o desvio de meio hexágono. Esse padding
reduz a largura útil da linha, e como o tamanho da célula é calculado em
porcentagem dessa largura, os hexágonos da linha de baixo ficam **menores** que os
de cima — por isso nunca encaixam no vão da colmeia.

## Correção

1. Calcular o tamanho do hexágono uma única vez no contêiner (`--hex`), não por
   linha, para que todas as células tenham exatamente a mesma largura e altura.
2. Trocar o `padding-left` da linha deslocada por um deslocamento que não altera a
   largura da linha, garantindo o encaixe de meio hexágono no vão.
3. Manter a sobreposição vertical em 25% da altura do hexágono (o valor correto
   para hexágonos de topo pontiagudo), agora baseado no tamanho fixo.
4. Centralizar as linhas horizontalmente, para que linhas incompletas (ex.: 3
   imagens em 4 colunas) fiquem equilibradas em vez de coladas à esquerda.
5. Ajustar a geração de linhas para dispensar as células invisíveis de
   preenchimento, já que a centralização resolve o alinhamento.
6. Revalidar com capturas em mobile, tablet e desktop após a mudança.

## Detalhes técnicos
- `src/styles.css`: em `.hive`, definir `--hex: calc((100% - (var(--cols) - 1) * var(--gap)) / var(--cols))`; `.hive-cell { width: var(--hex) }`; `.hive-row + .hive-row { margin-top: calc(var(--hex) * -0.2887) }`; `.hive-row:nth-child(even) { margin-left: calc(var(--hex) / 2 + var(--gap) / 2) }` com `justify-content: center`.
- `src/routes/index.tsx` (`HiveGallery`): remover as células `.placeholder` e manter a alternância de capacidade `cols` / `cols - 1`.
