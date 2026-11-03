# Beescoitices — A Casa Ilustrada

Um redesign em etapas que transforma o site num passeio por uma casa de vó que também é uma colmeia. Cada etapa termina com uma entrega para você revisar antes de seguirmos.

## Auditoria (resumo do que existe hoje)

- Páginas: a página principal e o painel do admin (acessado só pela URL, com usuário e senha).
- Conteúdo editável salvo no servidor: marca, textos do topo, "Quem somos" + PNG, galeria (foto, nome e descrição), carrossel "Mais delícias", contato e WhatsApp, PNG da abelha e o intervalo de voo dela.
- Também existem a intro cinematográfica, o modo inglês com tradução automática, o PWA, a navbar com hamburguer e o rodapé com os créditos.
- **Limitação importante:** hoje os produtos **não têm preço nem categoria**. Não vou inventar nenhum dos dois. Na despensa, as prateleiras vão mostrar os produtos que já existem. Se você quiser categorias e preços de verdade, eu adiciono esses campos no admin numa etapa separada, mas só com a sua aprovação.
- Nada muda no banco de dados, no login ou no admin. O novo site lê exatamente o mesmo conteúdo.

## Etapa 1: Direção de arte

- Linguagem visual: ilustração de livro antigo, com traço de nanquim marrom, aquarela chapada e papel envelhecido.
- Paleta: mel, âmbar, creme, madeira, verde-sálvia e toques de vermelho queimado e rosa.
- A colmeia faz parte da arquitetura: janelas e azulejos hexagonais, prateleiras em favo e uma porta com vitral de colmeia.
- Entregas para você aprovar: 4 estudos ilustrados (varanda, cozinha, mesa vista de cima e despensa) e uma folha da personagem abelha com 3 poses: voando, apontando e pousada.
- A abelha será refeita como desenho próprio animável, com asas batendo e corpo inclinado na direção do voo. O PNG que você enviou pelo admin continua funcionando como opção.

## Etapa 2: Protótipo narrativo

- **A varanda:** a fachada da casa aparece em camadas de profundidade (céu, jardim, casa, plantas na frente). A marca aparece numa placa de madeira pendurada, não como um título gigante.
- **A entrada:** ao rolar, a "câmera" se aproxima da porta, a porta se abre, e o vitral hexagonal vira a máscara que revela a cozinha.
- **A cozinha:** o texto do "Quem somos" aparece num bilhete preso no armário e o PNG fica num porta-retrato. Uma interação real: tocar no caderno de receitas abre o texto completo.
- **Menu-colmeia:** um pequeno favo fixo no canto que se abre num mapa da casa. Ele mostra o cômodo atual e funciona com as setas do teclado e as teclas Page Up e Page Down.

## Etapa 3: Experiência completa

- **A mesa:** os produtos da galeria aparecem como pratos sobre uma toalha xadrez. Ao tocar num prato, abre uma ficha no estilo de catálogo artesanal, com a foto real, o nome e a descrição.
- **A despensa:** potes e caixas nas prateleiras. Ao tocar num pote, ele abre e mostra as fotos do "Mais delícias" em tamanho grande.
- **O caderno:** uma página dupla de caderno com o contato e um botão grande do WhatsApp sempre à vista. Ao final, a página vira e mostra a casa à noite, com o rodapé e os créditos.
- A abelha guia o visitante entre os cômodos: ela acelera, desacelera, pausa e aponta para o próximo lugar. Clicar nela ainda solta corações e mel.
- Um botão fixo "Encomendar" fica sempre à mão no canto da tela.

## Etapa 4: Celular e testes

- **No celular:** rolagem vertical normal, sem travar a tela. Cada cômodo vira uma cena em pé, com transições leves e botões grandes.
- **No computador:** cenas que ficam fixas enquanto você rola, com deslocamentos laterais e aproximações.
- **Movimento reduzido:** quem desativou as animações no aparelho vê tudo parado e legível.
- Todo o texto continua disponível para leitores de tela e para o Google.
- Vou verificar com capturas de tela no computador e no celular: navegação, WhatsApp, a tradução para o inglês e o admin.

## Detalhes técnicos

- As ilustrações serão geradas em estilo consistente e salvas como WebP em camadas separadas para o parallax. Fotos de produtos continuam vindo só do admin.
- Animações ligadas ao scroll usando o Lenis, que já está no projeto, e `transform`/`opacity`, que o navegador anima sem custo extra. Nenhuma biblioteca nova pesada.
- Novos componentes por cômodo: `Porch`, `Kitchen`, `Table`, `Pantry`, `Notebook`, além de `HiveMenu` e `BeeGuide`. O conteúdo vem do `useSiteContent` que já existe.
- Imagens carregam só quando necessárias (lazy loading), e versões menores são usadas no celular.

Não interprete as etapas como páginas ou seções independentes. Elas são partes de um único cenário contínuo.

A experiência deve dar a sensação de que o visitante está explorando uma casa ilustrada, e não navegando por um site convencional com fundos temáticos.

Antes de implementar o protótipo, apresente os quatro estudos de ambiente lado a lado, com uma identidade visual consistente. Aguarde aprovação. Depois, construa somente a transição varanda → entrada → cozinha para validar a experiência.

Não avance para a experiência completa sem aprovação dessa primeira transição.