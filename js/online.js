// ===== ONLINE (PeerJS) =====
let peer=null,conn=null,joinTO=null;
function send(o){if(conn&&conn.open){try{conn.send(o)}catch(e){}}}
function cleanNet(){clearTimeout(joinTO);if(conn){try{conn.close()}catch(e){}}if(peer){try{peer.destroy()}catch(e){}}conn=peer=null;remClimb=false}
const PCFG={debug:0,config:{iceServers:[
  {urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}};
const ERRS={'network':'Sem conexão com o servidor das salas. Confere a internet e tenta de novo','server-error':'Não consegui falar com o servidor das salas. Abre o jogo no Chrome (não no visualizador do WhatsApp) e tenta de novo','socket-error':'A conexão caiu. Tenta de novo','socket-closed':'A conexão caiu. Tenta de novo','peer-unavailable':'Sala não encontrada. Confere o código e se o azul tá com a sala aberta','browser-incompatible':'Esse navegador não aceita jogo online. Abre no Chrome','webrtc':'A internet de um de vocês bloqueou a conexão. Tenta trocar Wi-Fi por 4G'};
const errTxt=e=>ERRS[e.type]||('Erro: '+e.type);
function code4(){const s='ABCDEFGHJKLMNPQRSTUVWXYZ';let c='';for(let i=0;i<4;i++)c+=s[Math.random()*s.length|0];return c}
function hostRoom(){
  if(!window.Peer){$('lSt').textContent='O jogo não carregou a parte do online. Fecha e abre de novo';return}
  const code=code4();$('lCode').textContent='····';$('lSt').textContent='Criando sala';$('lSt').classList.add('dots');
  peer=new Peer(PFX+code,PCFG);
  peer.on('open',()=>{$('lCode').textContent=code;$('lSt').textContent='Manda o código pra quem vai jogar contigo e espera entrar'});
  peer.on('error',e=>{if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}hostRoom()}else{$('lSt').classList.remove('dots');$('lSt').textContent=errTxt(e)}});
  peer.on('connection',hostConn);
}
const PUB=PFX+'publica-1';
function hostConn(c){if(conn&&conn.open){c.close();return}conn=c;
  c.on('open',()=>{startGame('host');send({t:'hello',f:FISH.map(f=>f.got?1:0),cp})});
  c.on('data',onData);c.on('close',lost)}
// Sala do jogo: sem código. Quem chega primeiro abre a sala (azul), quem chega depois entra (rosa).
function publicRoom(){
  if(!window.Peer){$('lSt').textContent='O jogo não carregou a parte do online. Fecha e abre de novo';return}
  cleanNet();$('lCode').textContent='SALA';$('lCopy').style.display='none';$('lSt').classList.add('dots');$('lSt').textContent='Entrando na sala do jogo';
  peer=new Peer(PUB,PCFG);
  peer.on('open',()=>{$('lSt').textContent='Sala aberta! Agora o outro jogador toca em SALA DO JOGO'});
  peer.on('connection',hostConn);
  peer.on('error',e=>{if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}peer=null;$('lSt').textContent='Achei a sala! Entrando';joinId(PUB,'lSt')}else{$('lSt').classList.remove('dots');$('lSt').textContent=errTxt(e)}});
}
function joinRoom(){
  const code=$('jCode').value.trim().toUpperCase();
  if(code.length!==4){$('jSt').textContent='O código tem 4 letras';return}
  if(!window.Peer){$('jSt').textContent='O jogo não carregou a parte do online. Fecha e abre de novo';return}
  cleanNet();$('jSt').textContent='Procurando a sala...';joinId(PFX+code,'jSt')}
function joinId(id,st){
  peer=new Peer(PFX+'g-'+code4()+code4(),PCFG); // id próprio: não depende de pedir id pro servidor (falhava em alguns navegadores)
  peer.on('open',()=>{$(st).textContent='Achando o azul...';conn=peer.connect(id,{reliable:true});
    conn.on('open',()=>{clearTimeout(joinTO);startGame('guest')});
    conn.on('data',onData);conn.on('close',lost)});
  peer.on('error',e=>{if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}joinId(id,st);return}if(id===PUB&&e.type==='peer-unavailable'){publicRoom();return}$(st).textContent=errTxt(e)});
  clearTimeout(joinTO);joinTO=setTimeout(()=>{if(mode!=='guest')$(st).textContent='Não conectou. A internet de um de vocês pode estar bloqueando: tenta um no Wi-Fi e o outro no 4G, ou os dois no mesmo Wi-Fi'},20000);
}
function onData(d){
  if(!d||!d.t)return;
  if(d.t==='s'){const o=mode==='guest'?A:B,a=d.p;o.tx=a[0];o.ty=a[1];o.rvx=a[2];o.rvy=a[3];o.face=a[4]&1?1:-1;o.rg=!!(a[4]&2);o.anch=!!(a[4]&4);o.rt=performance.now();if(!o.has){o.x=o.tx;o.y=o.ty}o.has=true;remClimb=!!d.c;if(mode==='guest'&&d.tm!=null)timer=d.tm/10}
  else if(d.t==='cos'){gotCos(d.c);if(d.n!=null){NICKS[1-myIdx()]=limpaNome(d.n);if(scene==='hub')hubStatus()}}
  else if(d.t==='h')gotHub(d.p);
  else if(d.t==='go'){if(d.sd)MSEED=d.sd;startScene(d.s)}
  else if(d.t==='g'){if(scene===d.c&&MINI[d.c]&&MINI[d.c].net)MINI[d.c].net(d)}
  else if(d.t==='fs')gotFs(d);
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
