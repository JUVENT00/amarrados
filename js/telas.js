// ===== TELAS =====
// show/hide das telas por cima do jogo. As telas com .px dentro entram com um "pulinho" (css).
const show=id=>$(id).classList.add('show'),hide=id=>$(id).classList.remove('show');
let scene='menu';
const MINI={}; // minigames novos se registram aqui: MINI.snow={start,tick}
const ALLSCR=['sMenu','sModo','sMulti','sOpc','sLobby','sJoin','sMsg','sLoja','sFimP','sJogos'];
// troca de uma tela de menu pra outra (sem a transição grandona)
function vaiPara(de,para){hide(de);show(para)}
// esconde os controles de todas as cenas
function semControles(){['ctl','hctl','fctl','gctl'].forEach(id=>{const e=$(id);if(e)e.style.display='none'});$('hud').style.display='none'}
// conectou (ou escolheu sozinho): todo mundo vai pro MUNDO
function startGame(m){mode=m;applyCosAll();if(m!=='solo')send({t:'cos',c:getMyCos()});trocaTela(enterHub)}
function startScene(s){trocaTela(()=>abreCena(s))}
function abreCena(s){
  ALLSCR.forEach(hide);
  if(s==='hub'){enterHub();return}
  if(s==='fish'){startFish();tocar('pesca');return}
  if(MINI[s]){MINI[s].start();tocar(musicaDaCena());return}
  if(s==='climb'){scene='climb';semControles();
    $('ctl').style.display='block';$('hud').style.display='flex';$('bSw').style.display=mode==='solo'?'flex':'none';resetGame();tocar('montanha');
    setTimeout(()=>{if(scene==='climb')banner('SEGURA O AZUL PRA AGARRAR','juntos até o topo')},700)}
}
function goScene(s){MSEED=1+Math.floor(Math.random()*1e6);if(mode==='host'||mode==='guest')send({t:'go',s,sd:MSEED});startScene(s)}
const online=()=>(mode==='host'||mode==='guest')&&conn&&conn.open;
function toHub(){if(mode==='solo'||online())goScene('hub');else toMenu()}
function toMenu(){trocaTela(()=>{scene='menu';$('lCopy').style.display='';semControles();ALLSCR.forEach(hide);
  if(mode==='host')send({t:'bye'});cleanNet();mode='none';resetGame();applyCosAll();show('sMenu');tocar('menu')})}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function showWin(s){ganhou('climb');const g=FISH.filter(f=>f.got).length;PL.forEach(p=>p.feliz=99);showMsg('VOCÊS CHEGARAM<br>NO TOPO!','Tempo: '+fmt(s)+'<br>Peixes: '+g+'/'+FISH.length,mode!=='guest')}
function showMsg(t,s,again){$('mT').innerHTML=t;$('mS').innerHTML=s+(mode==='guest'&&!again&&won?'<br><br>Esperando o azul reiniciar':'');$('mA').style.display=again?'block':'none';show('sMsg')}
function deitar(){try{const d=document.documentElement;if(document.fullscreenElement)return;const p=d.requestFullscreen?d.requestFullscreen():null;if(p)p.then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>{})}catch(e){}}
// tela inicial
$('mJogar').onclick=()=>{deitar();SFX.abre();vaiPara('sMenu','sModo')};
$('mOpc').onclick=()=>{SFX.abre();hide('sMenu');abrirOpc(()=>show('sMenu'))};
$('mBicho').onclick=()=>abrirBichos();
$('mSolo').onclick=()=>{deitar();hide('sModo');startGame('solo')};
$('mMulti').onclick=()=>{SFX.abre();vaiPara('sModo','sMulti')};
$('moBack').onclick=()=>{SFX.volta();vaiPara('sModo','sMenu')};
$('muBack').onclick=()=>{SFX.volta();vaiPara('sMulti','sModo')};
$('mHost').onclick=()=>{deitar();vaiPara('sMulti','sLobby');hostRoom()};
$('mJoin').onclick=()=>{deitar();vaiPara('sMulti','sJoin');$('jSt').textContent='';setTimeout(()=>$('jCode').focus(),50)};
$('mPub').onclick=()=>{deitar();vaiPara('sMulti','sLobby');publicRoom()};
$('lBack').onclick=toMenu;$('jBack').onclick=toMenu;$('mB').onclick=toHub;$('bMenu').onclick=toHub;
$('hMenu').onclick=toMenu;$('hOpc').onclick=()=>abrirOpc();$('hLoja').onclick=()=>abrirLoja();$('ljBack').onclick=()=>{hide('sLoja');SFX.volta()};$('ljBicho').onclick=()=>abrirBichos(()=>renderLoja());
$('fSair').onclick=toHub;$('fpB').onclick=toHub;$('fpA').onclick=()=>{hide('sFimP');goScene(FIMP.cena||'fish')};
$('lCopy').onclick=()=>{try{navigator.clipboard.writeText($('lCode').textContent)}catch(e){}};
$('jGo').onclick=()=>{unlock();joinRoom()};
$('jCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom()});
$('mA').onclick=()=>{resetGame();hide('sMsg');if(mode==='host')send({t:'reset'})};
// fim de minigame (placar): mesma tela pra todos os minigames
const FIMP={cena:null};
function fimMini(cena,titulo,texto,venceu){FIMP.cena=cena;if(venceu)ganhou(cena);$('fpT').textContent=titulo;$('fpS').innerHTML=texto;$('fpA').style.display=mode==='guest'?'none':'block';show('sFimP');if(venceu)SFX.win();else SFX.volta()}
