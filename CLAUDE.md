# AMARRADOS

Mundo dos pinguins com minigames. Começou como AMARRADOS (jogo co-op: dois pinguins, azul e rosa, presos por uma corda subindo uma montanha) e virou um hub 3D aberto com minigames e lojinha. Privado, feito pro Juvent jogar com uma amiga. O celular dela é fraco, então **leveza vem primeiro**.

## Como o projeto é organizado
- `index.html`: telas (menu, sala, entrar, mensagem) e botões. Carrega os scripts na ordem abaixo.
- `css/estilo.css`: visual. Botões são blocos de pixel art (classe `.px` + cores `.pBlue`, `.pPink`, `.pYel`, `.pDark`). **Nada de emoji**: ícones são pixel art em `js/icones.js`.
- `js/config.js`: constantes (tamanho 180x320, gravidade, corda, seed da fase), canvas, `rng()`.
- `js/icones.js`: ícones em pixel (strings de pixels → SVG).
- `js/fase.js`: gera a montanha com seed fixa (`gen()`) e pré-renderiza tiles e montanhas (`prerender()`). Tiles: `#` rocha, `=` madeira, `I` gelo, `B` mola, `^` espinho.
- `js/fisica.js`: sprites dos pinguins, colisão, andar/pular/segurar, corda (`solveRope`), checkpoints, `sim()`.
- `js/som.js`: sons por WebAudio.
- `js/controles.js`: toque e teclado. O pulo usa contador `jc` pra não perder toque rápido.
- `vendor/`: Three.js, PeerJS, GLTFLoader + DRACOLoader (r149, viraram script clássico) e o decodificador Draco em `vendor/draco/`. Tudo dentro do projeto (não depende de CDN).
- `models/`: modelos 3D prontos (.glb com compressão Draco).
- `js/online.js`: PeerJS (SALA DO JOGO sem código, com id fixo: quem chega primeiro abre e é o azul; ou sala com código de 4 letras). Cada jogador simula o **próprio** pinguim e manda posição a 30Hz; o outro é interpolado.
- `js/telas.js`: menu, vitória, botões. Controla a cena atual (`scene`: menu, hub, climb, fish). `goScene(s)` troca de cena e avisa o outro celular (msg `go`).
- `js/loja.js`: lojinha (tudo grátis): cor, cachecol, chapéu, acessório, cor da corda, efeito/rastro. `myCos` salvo no celular, `COSP[0/1]` = visual de cada pinguim, sincroniza com a dupla (msg `cos`). Aplica no 2D (`rebuildSprites`, sprites 12x17 com espaço pro chapéu) e no 3D (`applyCos3d`).
- `js/hub.js`: o MUNDO, hub 3D com joystick em cima da **ilha 3D pronta** (`models/ilha.glb` no 3D ALTO, `models/ilha-leve.glb` no 3D LEVE; feita no Triverse, deixada mais leve). Cada estação (`STATIONS`) fica na porta de uma casinha da ilha (posições em `ILHA_ENT`). Colisão e altura do chão vêm de `js/ilha_mapa.js` (mapa 256x256 gerado da ilha; `ilhaAnda`, `ilhaAltura`), e a câmera sobe sozinha quando uma casa tapa o bicho (`ILHA_ALT`, `camLivre`). Clima automático pela hora (`CLIMAS`: auto, dia, tarde, noite; botão CLIMA fixa um). No 2D LEVE vira lista de botões (`sHub`).
- `js/bichos.js`: bichos. No 3D usa os **modelos prontos** de `models/bichos.glb` (7 bichos recortados de um pack do Triverse, textura corrigida, sem brilho de metal): `makeAnimalPronto()` põe cachecol, chapéu e acessório medindo cabeça/olhos/pescoço (`medBicho`). Sem o arquivo (ou no 2D LEVE) usa os bichos feitos no código (`makeAnimal`). Tela `sBicho` escolhe o bicho.
- `js/pesca.js`: minigame PESCA NO GELO (2D, 60s, sozinho contra o computador ou online, placar pela msg `fs`).
- `js/fx.js`: partículas e animações (poeira ao cair, brilho do peixe, confete na bandeira, amassadinho ao pousar). Usado pelos dois visuais.
- `js/fotos.js`: fotos de textura reais (CC0 do ambientCG: neve, pedra, madeira, gelo, casca), reduzidas pra 128px e embutidas em base64 (cópias em `texturas/`).
- `js/tex.js`: texturas pixel art geradas no código + `photo()` pras fotos, `organic()` que entorta formas (pedra, árvore, montanha não ficam lisas), `makeTree()` e `makeMountain()`.
- `js/toon.js`: visual de desenho animado: `toonMat()` (luz em faixas) e `outline()` (contorno escuro com espessura fixa na tela). Bichos, acessórios e casinhas usam isso; no 3D LEVE o contorno some.
- `js/render.js`: visual **2D leve** (pixel art em canvas). Também tem `zoneTick()` (banner das zonas, flash).
- `js/render3d.js`: visual **3D (2.5D)** com Three.js r149: modelos 3D, câmera de lado seguindo os pinguins, resolução baixa pixelada (`Q3`). A física continua 2D; o 3D só desenha. Mapa aberto: sem paredes desenhadas (o limite dos lados é invisível), chão de neve com pinheiros, nuvens e montanhas. Botão VISUAL alterna `vis`: 0 = 3D ALTO, 1 = 3D LEVE, 2 = 2D LEVE.
- `manifest.webmanifest`, `sw.js`, `icones/`: deixam o jogo instalável como app (pelo link do GitHub Pages).
- `js/main.js`: inicia e roda o loop (passo fixo 1/60).

Os scripts são clássicos (não módulos) e compartilham variáveis globais, então a **ordem no index.html importa**.

## Próximos minigames pedidos
Guerra de bola de neve, corrida no gelo, pista de dança (ritmo) e corrida de carro. Cada um vira uma estação ativa (`ok:true`) e uma cena nova.

## Regras
- Mantém leve: além de Three.js e PeerJS, sem bibliotecas novas. O 3D roda em resolução baixa e o 2D leve tem que continuar funcionando pro celular fraco.
- Visual: bichos e casinhas em estilo desenho animado (toon + contorno), botões em pixel art, sem emoji e sem cara de template. O Juvent odeia forma geométrica aparente: tudo arredondado, com detalhe, contorno e textura.
- Texturas novas vão em `texturas/` e embutidas no `js/fotos.js` (só CC0 ou liberadas). Nada de forma geométrica lisa: usa textura e `organic()`.
- Fala com o Juvent em português, direto e curto. Ele não programa: explica o que mudou, não o código.
