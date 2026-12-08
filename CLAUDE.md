# AMARRADOS

> **Antes de tudo: lê o `TAREFAS.md`.** Tem recado do Juvent pra fazer primeiro (apagar o JUVENT LAUNCHER do tablet).

Jogo 2D co-op em pixel art: dois pinguins (azul e rosa) presos por uma corda subindo uma montanha. Privado, feito pro Juvent jogar com uma amiga. O celular dela é fraco, então **leveza vem primeiro**.

## Como o projeto é organizado
- `index.html`: telas (menu, sala, entrar, mensagem) e botões. Carrega os scripts na ordem abaixo.
- `css/estilo.css`: visual. Botões são blocos de pixel art (classe `.px` + cores `.pBlue`, `.pPink`, `.pYel`, `.pDark`). **Nada de emoji**: ícones são pixel art em `js/icones.js`.
- `js/config.js`: constantes (tamanho 180x320, gravidade, corda, seed da fase), canvas, `rng()`.
- `js/icones.js`: ícones em pixel (strings de pixels → SVG).
- `js/fase.js`: gera a montanha com seed fixa (`gen()`) e pré-renderiza tiles e montanhas (`prerender()`). Tiles: `#` rocha, `=` madeira, `I` gelo, `B` mola, `^` espinho.
- `js/fisica.js`: sprites dos pinguins, colisão, andar/pular/segurar, corda (`solveRope`), checkpoints, `sim()`.
- `js/som.js`: sons por WebAudio.
- `js/controles.js`: toque e teclado. O pulo usa contador `jc` pra não perder toque rápido.
- `js/online.js`: PeerJS (sala com código de 4 letras). Cada jogador simula o **próprio** pinguim e manda posição a 30Hz; o outro é interpolado.
- `js/telas.js`: menu, vitória, botões das telas.
- `js/render.js`: desenho por frame (céu, montanha, fase, corda, pinguins, neve).
- `js/main.js`: inicia e roda o loop (passo fixo 1/60).

Os scripts são clássicos (não módulos) e compartilham variáveis globais, então a **ordem no index.html importa**.

## Regras
- Mantém leve: sem bibliotecas novas, sem 3D, resolução interna 180x320.
- Visual em pixel art, sem emoji e sem cara de template.
- Texturas novas vão em `texturas/`.
- Fala com o Juvent em português, direto e curto. Ele não programa: explica o que mudou, não o código.
