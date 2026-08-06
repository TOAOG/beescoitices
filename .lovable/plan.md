# Ajustes na intro e na abelha do Hero

## Intro cinemática
- **Listras sem "boing"**: trocar a curva elástica da entrada das listras por uma curva suave (ease-out), sem overshoot. Elas entram e param, sem quicar.
- **Sem abelha na intro**: remover totalmente o mascote voador da sequência de abertura. A intro fica só: loader amarelo -> "BEE!" -> expansão para "BEESCOITICES!" -> listras -> fade.
- **Alinhamento BEE / SCOITICES**: unificar o texto num único bloco com mesma fonte, mesmo tamanho e mesma linha de base, e animar a largura do trecho "SCOITICES" sem deslocar a linha, eliminando o desalinhamento vertical.
- **Transição só com fade**: remover as partículas de pólen na saída; a intro simplesmente desaparece com um fade suave para o Hero.

## Abelha do Hero
- **Saída orgânica**: ao rolar para fora do Hero, a abelha some com fade + leve subida/afastamento suave, em vez de sumir de uma vez.
- **Retorno orgânico**: ao voltar ao topo, ela reaparece com fade suave e retoma o voo, sem pop.

## Detalhes técnicos
- `src/styles.css`: ajustar `introStripeIn` (cubic-bezier sem overshoot), remover regras `.intro-bee*` e `.intro-pollen*`, revisar `.intro-word` / `.hidden-tail` para alinhamento baseline consistente.
- `src/components/CinematicIntro.tsx`: remover fase `pollen` e a `<img>` da abelha, remover o array `POLLEN` e o preload dedicado; encurtar a linha do tempo para loader -> bee -> expand -> stripes -> fadeOut.
- `src/routes/index.tsx` (`FlyingBee`): substituir o corte binário por `inHero` por uma transição CSS de `opacity`/`transform` (~500ms) e manter o voo pausado enquanto invisível.
