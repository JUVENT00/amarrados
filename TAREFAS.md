# Tarefas pro Claude Code do tablet

Recado do Juvent (08/12/2026). Faz na ordem e avisa ele em português, curto, o que fez.

## 1. Apagar o JUVENT LAUNCHER do tablet (POCO Pad)

O Juvent quer o JUVENT LAUNCHER **fora** do tablet: ele tá atrapalhando muita coisa. Não é pra consertar, é pra tirar.

1. Acha o app: `pm list packages | grep -i -E "juvent|launcher|bispo"`. Se tiver mais de um candidato, mostra a lista pro Juvent e pergunta qual é.
2. Abre a tela de desinstalar desse app: `am start -a android.intent.action.DELETE -d package:NOME.DO.PACOTE`. O Juvent confirma na tela.
3. Se o launcher padrão não voltar sozinho, fala pra ele ir em Configurações → Apps → Apps padrão → Tela inicial e escolher o launcher da Xiaomi.
4. Procura o que fazia o launcher abrir ou se reinstalar sozinho (scripts do Termux:Boot em `~/.termux/boot/`, serviços, cron, auto-cura) e **mostra pro Juvent antes de apagar**. Não mexe no FIBOT, na Matriarca dos Dragões nem no B.I.S.P.O, só no que é do launcher.
5. A pasta do código do launcher: mostra onde tá e pergunta se pode apagar.

## 2. Clonar o jogo AMARRADOS

Clona este repositório numa pasta que o Acode consiga abrir (tipo `~/storage/shared/amarrados`). Quando o Juvent falar "puxa do GitHub", roda `git pull` nessa pasta.
