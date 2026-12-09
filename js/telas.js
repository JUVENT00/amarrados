// ===== TELAS =====
const show=id=>$(id).classList.add('show'),hide=id=>$(id).classList.remove('show');
function startGame(m){mode=m;['sMenu','sLobby','sJoin','sMsg'].forEach(hide);$('ctl').style.display='block';$('hud').style.display='flex';$('bSw').style.display=m==='solo'?'flex':'none';resetGame()}
function toMenu(){$('lCopy').style.display='';if(mode==='host')send({t:'bye'});cleanNet();mode='none';$('ctl').style.display='none';$('hud').style.display='none';['sLobby','sJoin','sMsg'].forEach(hide);resetGame();show('sMenu')}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function showWin(s){const g=FISH.filter(f=>f.got).length;showMsg('VOCÊS CHEGARAM<br>NO TOPO!','Tempo: '+fmt(s)+'<br>Peixes: '+g+'/'+FISH.length,mode!=='guest')}
function showMsg(t,s,again){$('mT').innerHTML=t;$('mS').innerHTML=s+(mode==='guest'&&!again&&won?'<br><br>Esperando o azul reiniciar':'');$('mA').style.display=again?'block':'none';show('sMsg')}
function deitar(){try{const d=document.documentElement,p=d.requestFullscreen?d.requestFullscreen():null;if(p)p.then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>{})}catch(e){}}
$('mHost').onclick=()=>{unlock();deitar();hide('sMenu');show('sLobby');hostRoom()};
$('mJoin').onclick=()=>{unlock();deitar();hide('sMenu');show('sJoin');$('jSt').textContent='';setTimeout(()=>$('jCode').focus(),50)};
$('mSolo').onclick=()=>{unlock();deitar();startGame('solo')};
$('mLite').onclick=()=>{vis=(vis+1)%3;try{localStorage.setItem('amarrados-vis',String(vis))}catch(e){}setVisual()};
$('mPub').onclick=()=>{unlock();deitar();hide('sMenu');show('sLobby');publicRoom()};
$('lBack').onclick=toMenu;$('jBack').onclick=toMenu;$('mB').onclick=toMenu;$('bMenu').onclick=toMenu;
$('lCopy').onclick=()=>{try{navigator.clipboard.writeText($('lCode').textContent)}catch(e){}};
$('jGo').onclick=()=>{unlock();joinRoom()};
$('jCode').addEventListener('keydown',e=>{if(e.key==='Enter')joinRoom()});
$('mA').onclick=()=>{resetGame();hide('sMsg');if(mode==='host')send({t:'reset'})};
