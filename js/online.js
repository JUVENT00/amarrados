// ===== ONLINE (PeerJS) =====
let peer=null,conn=null,joinTO=null;
function send(o){if(conn&&conn.open){try{conn.send(o)}catch(e){}}}
function cleanNet(){clearTimeout(joinTO);if(conn){try{conn.close()}catch(e){}}if(peer){try{peer.destroy()}catch(e){}}conn=peer=null;remClimb=false}
function code4(){const s='ABCDEFGHJKLMNPQRSTUVWXYZ';let c='';for(let i=0;i<4;i++)c+=s[Math.random()*s.length|0];return c}
function hostRoom(){
  if(!window.Peer){$('lSt').textContent='Sem internet pra criar sala';return}
  const code=code4();$('lCode').textContent='····';$('lSt').textContent='Criando sala';$('lSt').classList.add('dots');
  peer=new Peer(PFX+code,{debug:0});
  peer.on('open',()=>{$('lCode').textContent=code;$('lSt').textContent='Manda o código pra ela e espera ela entrar'});
  peer.on('error',e=>{if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}hostRoom()}else{$('lSt').classList.remove('dots');$('lSt').textContent='Erro: '+e.type}});
  peer.on('connection',c=>{if(conn&&conn.open){c.close();return}conn=c;
    c.on('open',()=>{startGame('host');send({t:'hello',f:FISH.map(f=>f.got?1:0),cp})});
    c.on('data',onData);c.on('close',lost)});
}
function joinRoom(){
  const code=$('jCode').value.trim().toUpperCase();
  if(code.length!==4){$('jSt').textContent='O código tem 4 letras';return}
  if(!window.Peer){$('jSt').textContent='Sem internet pra entrar';return}
  cleanNet();$('jSt').textContent='Procurando a sala...';
  peer=new Peer({debug:0});
  peer.on('open',()=>{conn=peer.connect(PFX+code);
    conn.on('open',()=>{clearTimeout(joinTO);startGame('guest')});
    conn.on('data',onData);conn.on('close',lost)});
  peer.on('error',e=>{$('jSt').textContent=e.type==='peer-unavailable'?'Sala não encontrada':'Erro: '+e.type});
  joinTO=setTimeout(()=>{if(mode!=='guest')$('jSt').textContent='Demorou demais. Confere o código'},14000);
}
function onData(d){
  if(!d||!d.t)return;
  if(d.t==='s'){const o=mode==='guest'?A:B,a=d.p;o.tx=a[0];o.ty=a[1];o.rvx=a[2];o.rvy=a[3];o.face=a[4]&1?1:-1;o.rg=!!(a[4]&2);o.anch=!!(a[4]&4);o.rt=performance.now();if(!o.has){o.x=o.tx;o.y=o.ty}o.has=true;remClimb=!!d.c;if(mode==='guest'&&d.tm!=null)timer=d.tm/10}
  else if(d.t==='hello'){d.f.forEach((v,i)=>{if(FISH[i])FISH[i].got=!!v});cp=d.cp}
  else if(d.t==='e'){if(SFX[d.k])SFX[d.k]();
    if(d.k==='fish'&&FISH[d.x])FISH[d.x].got=true;
    if(d.k==='cp')cp=Math.max(cp,d.x);
    if(d.k==='hit'){cp=d.x;respawn();flash=1}
    if(d.k==='spring'&&SPR[d.x])SPR[d.x].t=.25;
    if(d.k==='win'){won=true;showWin(d.x)}}
  else if(d.t==='reset'){resetGame();hide('sMsg')}
}
function sendState(){const p=ME();send({t:'s',p:[Math.round(p.x*10)/10,Math.round(p.y*10)/10,Math.round(p.vx),Math.round(p.vy),(p.face>0?1:0)|(p.ground?2:0)|(p.anch?4:0)],c:myClimb?1:0,tm:mode==='host'?Math.floor(timer*10):null})}
function lost(){if(mode==='host'||mode==='guest'){showMsg('A CONEXÃO CAIU','Volta pro menu e cria a sala de novo',false)}}
