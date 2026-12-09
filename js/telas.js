// ===== TELAS =====
const show=id=>$(id).classList.add('show'),hide=id=>$(id).classList.remove('show');
let scene='menu';
const ALLSCR=['sMenu','sLobby','sJoin','sMsg','sHub','sLoja','sFimP'];
// conectou (ou escolheu sozinho): todo mundo vai pro MUNDO
function startGame(m){mode=m;applyCosAll();if(m!=='solo')send({t:'cos',c:getMyCos()});enterHub()}
function startScene(s){
  if(s==='hub'){enterHub();return}
  if(s==='fish'){startFish();return}
  if(s==='climb'){scene='climb';ALLSCR.forEach(hide);$('hctl').style.display='none';$('fctl').style.display='none';
    $('ctl').style.display='block';$('hud').style.display='flex';$('bSw').style.display=mode==='solo'?'flex':'none';setVisual();resetGame()}
}
function goScene(s){if(mode==='host'||mode==='guest')send({t:'go',s});startScene(s)}
const online=()=>(mode==='host'||mode==='guest')&&conn&&conn.open;
function toHub(){if(mode==='solo'||online())goScene('hub');else toMenu()}
function toMenu(){scene='menu';$('lCopy').style.display='';$('hctl').style.display='none';$('fctl').style.display='none';['sHub','sLoja','sFimP'].forEach(hide);setTimeout(setVisual,0);if(mode==='host')send({t:'bye'});cleanNet();mode='none';$('ctl').style.display='none';$('hud').style.display='none';['sLobby','sJoin','sMsg'].forEach(hide);resetGame();show('sMenu')}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function showWin(s){const g=FISH.filter(f=>f.got).length;showMsg('VOCÊS CHEGARAM<br>NO TOPO!','Tempo: '+fmt(s)+'<br>Peixes: '+g+'/'+FISH.length,mode!=='guest')}
function showMsg(t,s,again){$('mT').innerHTML=t;$('mS').innerHTML=s+(mode==='guest'&&!again&&won?'<br><br>Esperando o azul reiniciar':'');$('mA').style.display=again?'block':'none';show('sMsg')}
function deitar(){try{const d=document.documentElement,p=d.requestFullscreen?d.requestFullscreen():null;if(p)p.then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>{})}catch(e){}}
$('mHost').onclick=()=>{unlock();deitar();hide('sMenu');show('sLobby');hostRoom()};
$('mJoin').onclick=()=>{unlock();deitar();hide('sMenu');show('sJoin');$('jSt').textContent='';setTimeout(()=>$('jCode').focus(),50)};
$('mSolo').onclick=()=>{unlock();deitar();startGame('solo')};
$('mLite').onclick=()=>{vis=(vis+1)%3;try{localStorage.setItem('amarrados-vis',String(vis))}catch(e){}setVisual()};
$('mPub').onclick=()=>{unlock();deitar();hide('sMenu');show('sLobby');publicRoom()};
$('lBack').onclick=toMenu;$('jBack').onclick=toMenu;$('mB').onclick=toHub;$('bMenu').onclick=toHub;
$('hMenu').onclick=toMenu;$('mBicho').onclick=()=>abrirBichos();$('hClima').onclick=()=>trocarClima();$('hbSair').onclick=toMenu;$('hLoja').onclick=()=>abrirLoja();$('ljBack').onclick=()=>hide('sLoja');$('ljBicho').onclick=()=>abrirBichos(()=>renderLoja());
$('fSair').onclick=toHub;$('fpB').onclick=toHub;$('fpA').onclick=()=>goScene('fish');
$('lCopy').onclick=()=>{try{navigator.clipboard.writeText($('lCode').textContent)}catch(e){}};
$('jGo').onclick=()=>{unlock();joinRoom()};
$('jCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom()});
$('mA').onclick=()=>{resetGame();hide('sMsg');if(mode==='host')send({t:'reset'})};
