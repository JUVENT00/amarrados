# SOPRO

Você é o vento: o primeiro sopro do mundo, antes de existir gente.
Está inteiro: abertura, os sete dias da criação e o final com Adão. Dura uns seis minutos, jogando sem pressa.

| Dia | O que o vento faz |
|---|---|
| 1. Luz e água | acorda o espelho d'água e as três primeiras luzes |
| 2. Céu e nuvens | junta nuvens até chover e a terra aparecer |
| 3. Plantas | leva sementes de dente-de-leão; onde caem nasce capim, flor e mata |
| 4. O fogo | apaga soprando de leve; forte demais, espalha |
| 5. Animais | acompanha o filhote no primeiro voo, entre os bambus e por dentro da pedra furada |
| 6. Descanso | balança o capim até os cervos dormirem |
| 7. Final | entra em Adão, e o resto se vê pelos olhos dele |

## Onde joga

https://juvent00.github.io/amarrados/sopro/

Mora numa pasta do repositório do PENGU só pra aproveitar o mesmo GitHub Pages. Um jogo não usa nada do outro.
Pra mudar de casa: copiar esta pasta pra raiz de outro repositório e ligar o Pages lá. Não tem pasta dentro de pasta e todos os caminhos são relativos.
Abrir o `index.html` direto do aparelho não funciona; precisa estar num site.

## Como joga

| | Celular | Computador |
|---|---|---|
| Guiar | arrastar o dedo | arrastar o mouse, setas ou WASD |
| Soprar forte | segurar o dedo parado | segurar o botão, espaço ou shift |
| Planar | soltar | soltar |

Qualidade, som, tela cheia e pular pra um dia: toque no canto de cima, à direita, e depois no ícone.
Depois de ver a abertura uma vez, dois toques rápidos pulam ela.

## Pra quem for mexer no código

| Arquivo | O que é |
|---|---|
| `index.html` | página, tela preta do começo, gestos e botão de qualidade |
| `sopro.js` | liga tudo; a lista `DIAS` diz a ordem dos dias |
| `abertura.js` | cutscene do fôlego |
| `dia1.js` | regras, frases e horas do Dia 1 |
| `dia2.js` | regras, frases e cenas do Dia 2 |
| `dia3.js` a `dia7.js` | os outros dias; cada um com suas regras, frases e horas do céu |
| `dia.js` | o que os dias no vale têm em comum: corrente que leva, brisas que guiam, hora do mundo |
| `vale.js` | o lugar dos dias 3 a 7: junta terra, capim e árvores |
| `jardim.js` | capim que se curva, flores, mapa do que já brotou |
| `arvore.js` | árvores que crescem galho por galho; longe viram retratos |
| `bambu.js` | o corredor de bambus: verga quando o vento passa e devolve uma nota de flauta |
| `gruta.js` + `gruta.txt` | a pedra furada na praia; dentro dela o ar ronca grave |
| `sementes.js` | dentes-de-leão e o voo de cada semente |
| `fogo.js` | incêndio em grade, chamas, fagulhas, fumaça e o raio |
| `passaro.js` | o filhote, o ninho e o bando |
| `cervo.js` + `cervo.txt` | os cervos (corpo, ossos, sono) e os vaga-lumes |
| `adao.js` + `adao.txt` | o homem de barro e as duas mãos |
| `vento.js` | movimento do vento, fios visíveis e câmera |
| `agua.js` | espelho d'água, ondas e reflexo |
| `ceu.js` | céu, véus e sol |
| `nevoa.js` | neblina de volume e nuvens de fôlego |
| `nuvem.js` | nuvens de volume, moles, que se juntam e se rasgam |
| `chuva.js` | chuva, pingos no mar e arco-íris |
| `terra.js` | relevo, pedra, água escorrendo; também a relva e a cinza no chão |
| `poeira.js` | grãos no ar, gotas d'água e gotas de luz |
| `frases.js` | frases que se formam e somem no ar |
| `som.js` | música feita na hora de carregar e misturada pelo movimento |
| `controle.js` | toque, mouse e teclado |
| `motor.js` | desenho, acabamento de cinema e qualidade automática |
| `comum.js` | valores e pedaços de shader que todos usam |

Som: nada é música pronta. O movimento mistura as cordas de vento, o bambu vira flauta, a pedra furada dá o tom grave e os galhos batem de leve quando o vento roça a copa.

Endereços de teste: `?q=baixo`, `?q=medio`, `?q=alto` escolhem a qualidade; `?pular=1` começa no Dia 1; `?dia=4` vai direto pro Dia 4 (vale de 2 a 7).

Cada dia é baixado enquanto se joga o anterior e jogado fora quando acaba. O vale fica montado do Dia 3 até o fim e sai da memória se a pessoa volta pro mar.
Mexer no ritmo: os tempos e as frases ficam no `passo` de cada `diaN.js`; a luz de cada momento, na tabela `HORAS`.

Créditos e licenças: `LICENCAS.txt`.
