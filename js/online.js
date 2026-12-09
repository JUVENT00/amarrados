// ===== ONLINE (PeerJS): sala com código, convite por link e reconexão =====
// Cada celular tem um "peer" no servidor de salas. Quem cria a sala usa o id PFX+código; quem entra liga nesse id.
// Os dois mandam a própria posição e o outro é desenhado onde chegou a mensagem.
// Se a internet cair ou o app for pro fundo (ex.: sair pra mandar o código no WhatsApp), os dois se procuram de novo
// sozinhos por até 2 minutos. A sala também sobrevive se o navegador recarregar a página (fica guardada na aba).
let peer=null,conn=null;
const NET={papel:null,sala:null,alvo:null,tk:'',dtk:'',jogando:false,caiu:0,ultimo:0,desde:0,st:null,tent:0,goN:0,goVi:0,pend:null,pendT:0,ult:0,pi:0,restaura:false,convite:null};
const rid=n=>{const s='abcdefghijkmnpqrstuvwxyz23456789';let o='';for(let i=0;i<(n||8);i++)o+=s[Math.random()*s.length|0];return o};
function send(o){if(conn&&conn.open){try{conn.send(o)}catch(e){}}}
const PCFG={debug:0,config:{iceServers:[
  {urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}};
// testes: um servidor de salas local pode ser passado em window.PEER_CFG (no jogo de verdade não existe)
if(window.PEER_CFG)Object.assign(PCFG,window.PEER_CFG);
const ERRS={'network':'Sem conexão com o servidor das salas. Confere a internet','server-error':'Não consegui falar com o servidor das salas. Abre o jogo no Chrome (não no visualizador do WhatsApp)','socket-error':'A conexão com o servidor caiu','socket-closed':'A conexão com o servidor caiu','browser-incompatible':'Esse navegador não aceita jogo online. Abre no Chrome','webrtc':'A internet de um de vocês bloqueou a conexão. Tenta trocar Wi-Fi por 4G','disconnected':'Sem conexão com o servidor das salas'};
const errTxt=e=>ERRS[e.type]||('Erro: '+e.type);
function code4(){const s='ABCDEFGHJKLMNPQRSTUVWXYZ';let c='';for(let i=0;i<4;i++)c+=s[Math.random()*s.length|0];return c}
const linkSala=c=>location.origin+location.pathname+'?sala='+c;
// texto de status da tela que tá aberta (sala, entrar ou convite)
function netSt(t,pontos){const e=NET.st&&$(NET.st);if(!e)return;e.textContent=t;e.classList.toggle('dots',!!pontos)}
// guarda a sala na aba: se a página recarregar, volta sozinha
function netGuarda(){try{if(NET.papel&&NET.sala)sessionStorage.setItem('amarrados-net',JSON.stringify({p:NET.papel,s:NET.sala,tk:NET.tk,dtk:NET.dtk,j:NET.jogando?1:0,t:Date.now()}));else sessionStorage.removeItem('amarrados-net')}catch(e){}}

// ---------- peer (o "telefone" deste celular no servidor de salas) ----------
function novoPeer(id,aoAbrir){
  if(peer){try{peer.destroy()}catch(e){}}
  const p=new Peer(id,PCFG);peer=p;
  p.on('open',()=>{if(peer!==p)return;NET.tent=0;if(aoAbrir)aoAbrir()});
  p.on('connection',c=>{if(peer===p&&NET.papel==='host')hostConn(c);else try{c.close()}catch(e){}});
  // perdeu o servidor (app no fundo, internet piscou): volta com o mesmo id
  p.on('disconnected',()=>{if(peer!==p||p.destroyed)return;const d=Math.min(12000,1200*Math.pow(1.6,NET.tent++));
    setTimeout(()=>{if(peer===p&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch(e){}},d)});
  p.on('error',e=>{if(peer===p)netErro(e,p)});
  return p}
function netErro(e,p){
  if(e.type==='peer-unavailable'){if(NET.papel==='guest')naoAchou();return}
  if(e.type==='unavailable-id'){
    if(NET.papel==='host'){NET.tent++;
      // pode ser a sala antiga deste mesmo celular que o servidor ainda não soltou: espera e tenta o mesmo código
      if(NET.restaura||NET.jogando||NET.tent<4){netSt('Abrindo a sala de novo',1);setTimeout(()=>{if(peer===p)hostAbre()},2200)}
      else{NET.sala=code4();hostAbre()}}
    else setTimeout(()=>{if(peer===p)guestPeer()},300);
    return}
  if(e.type==='browser-incompatible'){netSt(errTxt(e));return}
  if(!NET.jogando)netSt(errTxt(e)+' · tentando de novo',1);
  // o peer morreu de vez: faz outro (o vigia também tenta de tempos em tempos)
  if(p.destroyed)setTimeout(()=>{if(peer===p)refazPeer()},2500)}
function refazPeer(){if(NET.papel==='host')hostAbre();else if(NET.papel==='guest')guestPeer()}

// ---------- quem cria a sala (azul) ----------
function criarSala(st,codigo){
  if(!window.Peer){NET.st=st||'lSt';netSt('O jogo não carregou a parte do online. Fecha e abre de novo');return}
  cleanNet();NET.papel='host';NET.st=st||'lSt';NET.tk=rid(10);NET.dtk='';NET.jogando=false;NET.tent=0;
  // usa o mesmo código da última sala (até 30 min): quem já recebeu o código consegue entrar
  let c=codigo||null;if(!c)try{const s=JSON.parse(localStorage.getItem('amarrados-sala')||'null');if(s&&Date.now()-s.t<30*60e3&&/^[A-Z]{4}$/.test(s.c))c=s.c}catch(e){}
  NET.sala=c||code4();hostAbre()}
function hostAbre(){
  if(!NET.sala)NET.sala=code4();
  if(!NET.jogando&&NET.st==='lSt'){$('lCode').textContent='····';$('lShare').style.visibility='hidden'}
  netSt(NET.jogando?'Reconectando':'Abrindo a sala',1);
  novoPeer(PFX+NET.sala,()=>{
    try{localStorage.setItem('amarrados-sala',JSON.stringify({c:NET.sala,t:Date.now()}))}catch(e){}
    if(!NET.jogando){if(NET.st==='lSt'){$('lCode').textContent=NET.sala;$('lShare').style.visibility=''}
      netSt(NET.convite?'':'Manda o convite pra quem vai jogar contigo. Pode sair do jogo pra mandar: a sala fica te esperando')}
    netGuarda();if(NET.convite&&window.prSalaPronta)prSalaPronta()})}
function hostConn(c){
  const tk=c.metadata&&c.metadata.tk||'';
  // sala já tem dupla: só deixa voltar quem já tava jogando
  if(NET.jogando&&NET.dtk&&tk!==NET.dtk){c.on('open',()=>{try{c.send({t:'cheia'})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},400)});return}
  c.on('open',()=>{if(NET.jogando&&NET.dtk&&tk!==NET.dtk){try{c.close()}catch(e){}return}NET.dtk=tk;ligou(c)});
  c.on('data',d=>{if(c===conn)onData(d)});
  c.on('close',()=>{if(c===conn)caiu()});
  c.on('error',()=>{if(c===conn)caiu()})}

// ---------- quem entra (rosa) ----------
function entrarSala(codigo,st){
  if(!window.Peer){NET.st=st||'jSt';netSt('O jogo não carregou a parte do online. Fecha e abre de novo');return}
  cleanNet();NET.papel='guest';NET.sala=codigo;NET.alvo=PFX+codigo;NET.st=st||'jSt';NET.tk=rid(10);NET.jogando=false;NET.desde=performance.now();NET.tent=0;
  netSt('Procurando a sala',1);guestPeer();netGuarda()}
function guestPeer(){novoPeer(PFX+'g-'+rid(8),()=>{if(!NET.jogando)netSt('Achando a sala',1);ligaHost()})}
function ligaHost(){
  if(NET.papel!=='guest'||!peer||peer.destroyed||peer.disconnected||!peer.open)return;
  if(NET.pend){try{NET.pend.close()}catch(e){}}
  const c=peer.connect(NET.alvo,{reliable:true,metadata:{tk:NET.tk,n:meuNome()}});NET.pend=c;NET.pendT=performance.now();
  c.on('open',()=>{if(NET.pend===c)NET.pend=null;ligou(c)});
  c.on('data',d=>{if(c===conn)onData(d)});
  c.on('close',()=>{if(NET.pend===c)NET.pend=null;if(c===conn)caiu()});
  c.on('error',()=>{if(NET.pend===c)NET.pend=null;if(c===conn)caiu()})}
// a sala não respondeu: quem criou pode ter saído pra mandar o código. Continua procurando por 2 minutos.
function naoAchou(){if(NET.pend){try{NET.pend.close()}catch(e){}NET.pend=null}
  if(NET.jogando)return; // jogando: o vigia cuida de tentar de novo
  const t=(performance.now()-NET.desde)/1000;
  if(t<150){netSt(t<5?'Procurando a sala':'A sala '+NET.sala+' ainda não respondeu. Se quem criou saiu do jogo pra te mandar o código, espera voltar: continuo procurando',1);
    setTimeout(()=>{if(NET.papel==='guest'&&!NET.jogando)ligaHost()},2500)}
  else{netSt('Não achei a sala '+NET.sala+'. Confere o código com quem criou');NET.papel=null;netGuarda()}}

// ---------- conectou ----------
function ligou(c){const antes=conn;conn=c;NET.ultimo=performance.now();
  if(antes&&antes!==c){try{antes.close()}catch(e){}}
  if(NET.caiu){NET.caiu=0;netAviso(0)}
  if(!NET.jogando){const volta=NET.restaura;NET.jogando=true;NET.restaura=false;netGuarda();if(window.prConectou)prConectou();startGame(NET.papel);
    if(NET.papel==='host'){send({t:'hello',f:FISH.map(f=>f.got?1:0),cp});if(volta)send({t:'sync',s:'hub',sd:MSEED,n:NET.goN})}}
  else{netGuarda();retomou()}}
// voltou depois de cair: troca as roupinhas de novo e quem criou a sala diz em que lugar tá
function retomou(){send({t:'cos',c:getMyCos(),n:meuNome()});if(NET.papel==='host')send({t:'sync',s:scene==='menu'?'hub':scene,sd:MSEED,n:NET.goN,f:FISH.map(f=>f.got?1:0),cp})}
function caiu(){if(!(mode==='host'||mode==='guest'))return;conn=null;if(!NET.caiu){NET.caiu=performance.now();netAviso(1)}}

// ---------- vigia: percebe quando a dupla some e tenta reconectar ----------
setInterval(()=>{
  if(!(mode==='host'||mode==='guest')||document.hidden)return;
  const ag=performance.now(),vivo=conn&&conn.open,mudo=ag-NET.ultimo;
  if(vivo&&ag-NET.pi>1500){NET.pi=ag;send({t:'pi'})}
  if(vivo&&mudo<6500){if(NET.caiu){NET.caiu=0;netAviso(0)}return}
  if(!NET.caiu){NET.caiu=ag;netAviso(1)}
  const s=(ag-NET.caiu)/1000;netAviso(1,s);
  // a conexão fechou (ou tá muda há tempo): procura de novo
  if((!vivo||mudo>20000)&&ag-NET.ult>3500){NET.ult=ag;
    if(!peer||peer.destroyed)refazPeer();
    else if(peer.disconnected){try{peer.reconnect()}catch(e){}}
    else if(NET.papel==='guest'&&(!NET.pend||ag-NET.pendT>9000))ligaHost()}
  if(s>120)desisteNet()},700);
// voltou pro jogo (tava no WhatsApp etc.): dá um tempinho pras mensagens chegarem e reconecta o que precisar
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;NET.ultimo=Math.max(NET.ultimo,performance.now()-3000);
  if(peer&&!peer.destroyed&&peer.disconnected){NET.tent=0;try{peer.reconnect()}catch(e){}}
  else if((!peer||peer.destroyed)&&NET.papel&&(NET.jogando||NET.st))refazPeer()});
// aviso em cima da tela enquanto procura a dupla
function netAviso(on,s){const e=$('netAv');if(!on){e.classList.remove('show');return}
  e.classList.add('show');const nm=nomeDupla();$('naT').textContent=(nm?'ESPERANDO '+nm+' VOLTAR':'RECONECTANDO');
  $('naS').textContent=s>=1?Math.floor(s)+'s':'';$('naB').style.display=s>8?'flex':'none'}
// desistiu (ou a dupla saiu): dá pra continuar sozinho
function desisteNet(saiu){const nm=nomeDupla()||'A DUPLA';cleanNet();netAviso(0);
  $('mT').innerHTML=saiu?nm+'<br>SAIU DO JOGO':'A CONEXÃO CAIU';$('mS').innerHTML=saiu?'Dá pra continuar sozinho na vila':nm+' não voltou. Dá pra continuar sozinho na vila';
  $('mA').style.display='none';$('mB').style.display='none';$('mC').style.display='block';$('mD').style.display='block';show('sMsg')}
function sozinhoAgora(){mode='solo';NICKS[0]=NICKS[1]='';applyCosAll();hide('sMsg');if(window.prEstado)prEstado();startScene('hub')}

// ---------- mensagens da dupla ----------
function onData(d){
  if(!d||!d.t)return;NET.ultimo=performance.now();
  if(d.t==='pi')return;
  if(d.t==='s'){const o=mode==='guest'?A:B,a=d.p;o.tx=a[0];o.ty=a[1];o.rvx=a[2];o.rvy=a[3];o.face=a[4]&1?1:-1;o.rg=!!(a[4]&2);o.anch=!!(a[4]&4);o.rt=performance.now();if(!o.has){o.x=o.tx;o.y=o.ty}o.has=true;remClimb=!!d.c;if(mode==='guest'&&d.tm!=null)timer=d.tm/10}
  else if(d.t==='cos'){gotCos(d.c);if(d.n!=null){NICKS[1-myIdx()]=limpaNome(d.n);if(scene==='hub')hubStatus();if(NET.caiu)netAviso(1)}}
  else if(d.t==='h')gotHub(d.p);
  else if(d.t==='go'){
    // os dois entraram em lugares diferentes ao mesmo tempo: vale o de quem criou a sala
    if(mode==='host'&&(d.vi||0)<NET.goN)return;
    if(mode==='guest'&&d.n!=null)NET.goVi=d.n;
    if(d.sd)MSEED=d.sd;startScene(d.s)}
  else if(d.t==='sync'){if(d.n!=null)NET.goVi=d.n;if(d.f)d.f.forEach((v,i)=>{if(FISH[i])FISH[i].got=!!v});if(d.cp!=null)cp=d.cp;
    if(d.s&&d.s!==scene&&(d.s==='hub'||d.s==='fish'||d.s==='climb'||MINI[d.s])){if(d.sd)MSEED=d.sd;startScene(d.s)}}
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
  else if(d.t==='bye'){desisteNet(true)}
  else if(d.t==='cheia'){const st=NET.st;cleanNet();NET.st=st;netSt('Essa sala já tem dupla jogando. Pede um código novo')}
}
function sendState(){const p=ME();send({t:'s',p:[Math.round(p.x*10)/10,Math.round(p.y*10)/10,Math.round(p.vx),Math.round(p.vy),(p.face>0?1:0)|(p.ground?2:0)|(p.anch?4:0)],c:myClimb?1:0,tm:mode==='host'?Math.floor(timer*10):null})}
// saiu de propósito: avisa a dupla e fecha um tiquinho depois (pra mensagem chegar)
function netSai(){if((mode==='host'||mode==='guest')&&conn&&conn.open){send({t:'bye'});const c=conn,p=peer;conn=peer=null;setTimeout(()=>{try{c.close()}catch(e){}try{if(p)p.destroy()}catch(e){}},500)}cleanNet()}
// fecha tudo (sair pro menu, desistir)
function cleanNet(){if(NET.pend){try{NET.pend.close()}catch(e){}}if(conn){try{conn.close()}catch(e){}}if(peer){try{peer.destroy()}catch(e){}}
  conn=peer=null;remClimb=false;Object.assign(NET,{papel:null,sala:null,alvo:null,dtk:'',jogando:false,caiu:0,pend:null,restaura:false,convite:null,goN:0,goVi:0});netGuarda()}

// ---------- mandar o convite (link com o código) ----------
function compartilhaSala(){const c=NET.sala;if(!c)return;const url=linkSala(c),txt='Bora jogar PENGU comigo? Toca no link pra entrar na minha sala ('+c+')';
  if(navigator.share){navigator.share({title:'PENGU',text:txt,url}).catch(()=>{})}
  else{try{navigator.clipboard.writeText(txt+'\n'+url);netSt('Convite copiado! Cola no WhatsApp pra quem vai jogar contigo')}catch(e){}}}

// ---------- ao abrir o jogo: volta pra sala guardada na aba ou entra pelo link do convite ----------
function netInicio(){
  let s=null;try{s=JSON.parse(sessionStorage.getItem('amarrados-net')||'null')}catch(e){}
  if(s&&s.s&&/^[A-Z]{4}$/.test(s.s)&&Date.now()-s.t<10*60e3&&(s.p==='host'||s.p==='guest')){
    hide('sMenu');
    if(s.p==='host'){show('sLobby');criarSala('lSt',s.s);NET.tk=s.tk||NET.tk;NET.dtk=s.dtk||'';NET.restaura=true;netGuarda();if(s.j)netSt('Voltando pra sala. Esperando a dupla',1)}
    else{show('sJoin');$('jCode').value=s.s;entrarSala(s.s,'jSt');NET.tk=s.tk||NET.tk;NET.restaura=true;netGuarda()}
    return}
  const q=(new URLSearchParams(location.search).get('sala')||'').toUpperCase();
  if(/^[A-Z]{4}$/.test(q)){try{history.replaceState(null,'',location.pathname)}catch(e){}
    const vai=()=>{hide('sMenu');show('sJoin');$('jCode').value=q;entrarSala(q,'jSt')};
    if(!NOME){hide('sMenu');abrirNome(vai)}else vai()}}
