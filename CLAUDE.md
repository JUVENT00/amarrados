# AMARRADOS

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
- `vendor/`: Three.js e PeerJS guardados dentro do projeto (não depende de CDN).
- `js/online.js`: PeerJS (SALA DO JOGO sem código, com id fixo: quem chega primeiro abre e é o azul; ou sala com código de 4 letras). Cada jogador simula o **próprio** pinguim e manda posição a 30Hz; o outro é interpolado.
- `js/telas.js`: menu, vitória, botões das telas.
- `js/fx.js`: partículas e animações (poeira ao cair, brilho do peixe, confete na bandeira, amassadinho ao pousar). Usado pelos dois visuais.
- `js/render.js`: visual **2D leve** (pixel art em canvas). Também tem `zoneTick()` (banner das zonas, flash).
- `js/render3d.js`: visual **3D (2.5D)** com Three.js r149: modelos 3D, câmera de lado seguindo os pinguins, resolução baixa pixelada (`Q3`). A física continua 2D; o 3D só desenha. Mapa aberto: sem paredes desenhadas (o limite dos lados é invisível), chão de neve com pinheiros, nuvens e montanhas. Botão VISUAL alterna `vis`: 0 = 3D ALTO, 1 = 3D LEVE, 2 = 2D LEVE.
- `manifest.webmanifest`, `sw.js`, `icones/`: deixam o jogo instalável como app (pelo link do GitHub Pages).
- `js/main.js`: inicia e roda o loop (passo fixo 1/60).

Os scripts são clássicos (não módulos) e compartilham variáveis globais, então a **ordem no index.html importa**.

## Regras
- Mantém leve: além de Three.js e PeerJS, sem bibliotecas novas. O 3D roda em resolução baixa e o 2D leve tem que continuar funcionando pro celular fraco.
- Visual em pixel art, sem emoji e sem cara de template.
- Texturas novas vão em `texturas/`.
- Fala com o Juvent em português, direto e curto. Ele não programa: explica o que mudou, não o código.
