# AMARRADOS

Vila dos bichos com minigames, tudo em **pixel art 2D**. Começou como AMARRADOS (jogo co-op: dois bichos presos por uma corda subindo uma montanha) e virou uma vila de neve com minigames e lojinha. Privado, feito pro Juvent jogar com uma amiga. O celular dela é fraco, então **leveza vem primeiro**. Não tem mais 3D (foi tirado em dez/2026: pesava e travava).

## Como o projeto é organizado
- `index.html`: telas (menu, sala, entrar, escolher bicho, lojinha, mensagem) e botões. Carrega os scripts na ordem abaixo.
- `css/estilo.css`: visual. Botões são blocos de pixel art (classe `.px` + cores `.pBlue`, `.pPink`, `.pYel`, `.pDark`). **Nada de emoji**: ícones são pixel art em `js/icones.js`.
- `js/config.js`: constantes da montanha (tile 10px, 18 colunas, gravidade, corda, seed), canvas e `rng()`. `dims()`/`fit()`: **pixels inteiros** — a tela do jogo tem uns 180px de altura (deitado) e a largura que couber; cada pixel vira um quadradinho certinho no celular (nada borrado). `W`, `H` e `PXS` mudam com a tela.
- `js/pixel.js`: ferramentas de pixel art: grade de letras → imagem (`gGrid`, `gStamp`, `gOutline`, `gCanvas`, `pxSprite`), cores (`cMix`, `tons`), fonte de pixel 5px com acentos (`pxText`, `pxTextC`, zoom opcional), formas sem borrar (`pRect`, `pPix`, `pOval`, `pLine`), degradê pontilhado (`pDither`, `pGradV`).
- `js/icones.js`: ícones em pixel (strings de pixels → SVG).
- `js/fase.js`: gera a montanha com seed fixa (`gen()`) e desenha os blocos uma vez (`prerender()`): `#` pedra com neve e pingentes, `=` tábua com neve, `I` gelo, `B` mola, `^` cristais de gelo. `fundoMontanha()` faz as serras do fundo e `ceuMontanha()` o céu que vai do dia (embaixo) até a noite com aurora (no cume).
- `js/fisica.js`: colisão, andar/pular/segurar, corda (`solveRope`), checkpoints, `sim()`. `SPRITES[jogador][quadro][0=direita,1=esquerda]` é preenchido pela loja.
- `js/som.js`: sons por WebAudio.
- `js/controles.js`: toque e teclado da montanha. O pulo usa contador `jc` pra não perder toque rápido.
- `vendor/`: só o PeerJS (guardado dentro do projeto, não depende de CDN).
- `js/online.js`: PeerJS (SALA DO JOGO sem código, com id fixo: quem chega primeiro abre e é o lado azul; ou sala com código de 4 letras). Cada jogador simula o **próprio** bicho e manda posição; o outro é interpolado. Mensagens: `s` (montanha), `h` (vila: x, y, lado, pulo, andando), `go`, `cos`, `fs`, `hello`, `e`, `reset`, `bye`.
- `js/telas.js`: menu, vitória, botões. Controla a cena (`scene`: menu, hub, climb, fish). `goScene(s)` troca de cena e avisa o outro celular.
- `js/bichos.js`: os **4 bichos** em pixel art: pinguim (azul, com topete), pinguina (rosa, com laço), gato (laranja, listrado, rabo enrolado) e coelho. Quadro de 22x26 (`FW`, `FH`), pé na última linha. Corpo feito de ovais + luz/sombra automática + contorno, detalhes à mão. 9 quadros (`PET_FR`): parado, 4 de andar, pulando, caindo, segurando, piscando. Chapéus (`HATPX`) e acessórios (`ACCPX`) numa camada com cores próprias; cachecol recolorido. `petSprites(cos)` devolve tudo. Tela `sBicho` (`abrirBichos`) aparece na primeira vez.
- `js/loja.js`: lojinha (tudo grátis): cachecol, chapéu, acessório, cor da corda, efeito/rastro. `myCos` salvo no celular, `COSP[0/1]` = visual de cada jogador, sincroniza com a dupla (msg `cos`). Sozinho, a dupla do computador é o outro pinguim. Prévia animada em 2D (`lojaPreview`).
- `js/fx.js`: partículas da montanha (poeira, brilho do peixe, confete, rastro da lojinha).
- `js/cenario.js`: kit de desenho do cenário. Paleta `CP`. Formas orgânicas numa grade de materiais (`MAT`) "assadas" com luz, sombra, contorno e neve em cima (`shp`, `sOval`, `sPoly`, `sBake`): `pinheiro`, `montanha` (crista recortada, rachaduras, saliências com neve), `pedra`, `monteNeve`, `telhado` (com neve e pingentes). Arquitetura desenhada direto: `paredeTroncos`, `paredeTabuas`, `paredeLisa`, `janela` (acende à noite), `porta`, `chamine`, `placa` (texto em pixel, com etiqueta EM BREVE), `poste`, `cerca`, `boneco`. `luz()` guarda as luzes pra brilhar à noite.
- `js/render.js`: desenho da montanha (céu por altura, serras, blocos, molas, peixinhos, bandeiras, corda, bichos, neve caindo) e `zoneTick()` (banner das zonas).
- `js/mundo.js`: o MUNDO, uma **vila de neve vista de lado** (1520px de largura) com camadas que andam em velocidades diferentes (céu, serras longe, morros com pinheiros, vila, neve da frente). Anda pros lados e pra frente/trás numa faixa de chão (joystick), pula. Cada lugar em `STATIONS` tem a casinha desenhada em `des*()`: AMARRADOS (montanha com trilha e portal), LOJINHA (casa com toldo e vitrine), praça com pinheirão de Natal, PESCA (lago e cabana), e os "em breve": GUERRA DE NEVE (forte), CORRIDA NO GELO (pista), PISTA DE DANÇA (iglu disco), CORRIDA DE CARRO (garagem). Clima automático pela hora (`CLIMAS`: auto, dia, tarde, noite; à noite tem aurora, estrelas, janelas acesas e brilho nos postes). Em pé, a vila sobe e os botões ficam no chão.
- `js/pesca.js`: minigame PESCA NO GELO (60s, sozinho contra o computador ou online, placar pela msg `fs`), desenhado em pixel art (`fundoPesca`, `drawFish`).
- `manifest.webmanifest`, `sw.js`, `icones/`: deixam o jogo instalável como app (pelo link do GitHub Pages). Ícone = os dois pinguins em pixel.
- `js/main.js`: inicia e roda o loop (passo fixo 1/60 na montanha).

Os scripts são clássicos (não módulos) e compartilham variáveis globais, então a **ordem no index.html importa**.

## Próximos minigames pedidos
Guerra de bola de neve, corrida no gelo, pista de dança (ritmo) e corrida de carro. Cada um vira uma estação ativa (`ok:true`) e uma cena nova, em pixel art.

## Regras
- Mantém leve: só canvas 2D e PeerJS, sem bibliotecas novas. Desenho pesado (cenário, blocos) é feito uma vez e guardado em canvas; por quadro só se copia imagem.
- Visual: **pixel art caprichada**, sem cara de forma geométrica: contorno da própria cor, luz de cima-esquerda, sombra, neve nas partes de cima, pontilhado no degradê. Tudo com a paleta `CP` (cenário) e `PET_PAL` (bichos). Pixels sempre inteiros (`pRect`, `pPix`, nada de `arc`/`ellipse`/linha borrada).
- Botões em pixel art, sem emoji e sem cara de template.
- Fala com o Juvent em português, direto e curto. Ele não programa: explica o que mudou, não o código.
