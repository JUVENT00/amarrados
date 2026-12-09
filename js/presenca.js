// ===== QUEM TÁ ONLINE: lista de quem tá com o jogo aberto e convite pra jogar junto (sem chat) =====
// Sem servidor nosso: o primeiro celular que abre o jogo vira a "praça" (um id fixo no servidor de salas) e os outros ligam nele.
// A praça guarda a lista (nome, bicho e onde cada um tá) e repassa os convites. Se quem é a praça sai, outro celular assume sozinho.
// Convite aceito: quem chamou abre uma sala com código e quem aceitou entra nela (o mesmo caminho da sala com código).
const PRACA=PFX+'praca-1',PR_MAX=40;
const PR_EST={procura:'QUER JOGAR!',vila:'NA VILA',menu:'NO MENU',jogo:'JOGANDO SOZINHO',sala:'NUMA SALA',dupla:'JOGANDO EM DUPLA'};
const PR_ORD=['procura','vila','menu','jogo','sala','dupla'];
let MEUID='';try{MEUID=localStorage.getItem('amarrados-id')||''}catch(e){}
if(!/^[a-z0-9]{10}$/.test(MEUID)){MEUID=rid(10);try{localStorage.setItem('amarrados-id',MEUID)}catch(e){}}
const PR={peer:null,c:null,cT:0,hub:null,m:new Map(),lista:[],est:'',ouvi:0,tent:0,htent:0,conv:null,cham:null,ligado:false,cheio:false,pi:0,lb:0,lt:0,suf:'',vol:0,desenhou:'',ultLiga:0,proxConecta:0};

// o que os outros veem de mim
function prInfo(){const c=getMyCos();return{id:MEUID,n:meuNome(),a:c.animal,s:c.scarf,h:c.hat,e:PR.est||prCalcEstado(),v:2}}
function prCalcEstado(){
  if(mode==='host'||mode==='guest')return NET.jogando?'dupla':'sala';
  if(NET.papel&&!PR.cham&&!PR.conv)return'sala';
  if($('sOnline').classList.contains('show'))return'procura';
  if(scene==='menu')return'menu';if(scene==='hub')return'vila';return'jogo'}
function prEstado(){if(!PR.peer)return;const e=prCalcEstado(),k=e+'|'+meuNome()+'|'+JSON.stringify(getMyCos());if(k!==PR.k){PR.k=k;PR.est=e;prManda({t:'oi',i:prInfo()})}}

// ---------- liga: cria o "telefone" de presença deste celular ----------
function prLiga(){
  if(!window.Peer||!NOME||(PR.peer&&!PR.peer.destroyed))return;PR.ultLiga=performance.now();
  const p=new Peer(PFX+'p-'+MEUID+PR.suf,PCFG);PR.peer=p;
  p.on('open',()=>{if(PR.peer!==p)return;PR.tent=0;prConecta()});
  p.on('disconnected',()=>{if(PR.peer!==p||p.destroyed)return;
    setTimeout(()=>{if(PR.peer===p&&p.disconnected&&!p.destroyed)try{p.reconnect()}catch(e){}},Math.min(15000,1500*Math.pow(1.6,PR.tent++)))});
  p.on('error',e=>{if(PR.peer!==p)return;
    if(e.type==='peer-unavailable'){if(PR.c){try{PR.c.close()}catch(_){}PR.c=null}prViraPraca();return} // ninguém é a praça: eu viro
    if(e.type==='unavailable-id'){PR.suf='-'+rid(3);try{p.destroy()}catch(_){}PR.peer=null;setTimeout(prLiga,400);return} // outra aba com o mesmo id
    if(p.destroyed){PR.peer=null;PR.ligado=false;prDesenha()}});
  p.on('connection',c=>{try{c.close()}catch(e){}})}
function prDesliga(){[PR.c].forEach(c=>{if(c)try{c.close()}catch(e){}});prLargaPraca();if(PR.peer)try{PR.peer.destroy()}catch(e){}PR.peer=PR.c=null;PR.ligado=false;PR.lista=[];prDesenha()}
// liga na praça (ou, se eu sou a praça, me coloco na lista)
function prConecta(){PR.proxConecta=0;
  if(!PR.peer||PR.peer.destroyed||PR.peer.disconnected||!PR.peer.open)return;
  if(PR.hub&&!PR.hub.destroyed){if(PR.hub.open)prHubEu();return}
  if(PR.c&&(PR.c.open||performance.now()-PR.cT<12000))return;
  if(PR.c){try{PR.c.close()}catch(e){}}
  const c=PR.peer.connect(PRACA,{reliable:true,metadata:{id:MEUID}});PR.c=c;PR.cT=performance.now();
  c.on('open',()=>{if(PR.c!==c)return;PR.ouvi=performance.now();PR.ligado=true;PR.k='';prEstado();prManda({t:'oi',i:prInfo()})});
  c.on('data',d=>{if(PR.c===c){PR.ouvi=performance.now();prRecebe(d)}});
  const fim=()=>{if(PR.c===c){PR.c=null;PR.ligado=false;prDesenha();prDepois()}};
  c.on('close',fim);c.on('error',fim)}
function prDepois(ms){PR.proxConecta=performance.now()+(ms||(500+Math.random()*1500))}
function prManda(msg){if(PR.hub&&!PR.hub.destroyed&&PR.hub.open){prHubMsg(null,msg);return}if(PR.c&&PR.c.open){try{PR.c.send(msg)}catch(e){}}}

// ---------- a praça (só um celular por vez) ----------
function prViraPraca(){if(PR.hub&&!PR.hub.destroyed)return;
  const h=new Peer(PRACA,PCFG);PR.hub=h;PR.m=new Map();
  h.on('open',()=>{if(PR.hub!==h)return;PR.htent=0;prHubEu()});
  h.on('connection',c=>{if(PR.hub===h)prHubConn(c);else try{c.close()}catch(e){}});
  h.on('disconnected',()=>{if(PR.hub!==h||h.destroyed)return;setTimeout(()=>{if(PR.hub===h&&h.disconnected&&!h.destroyed)try{h.reconnect()}catch(e){}},Math.min(15000,1500*Math.pow(1.6,PR.htent++)))});
  h.on('error',e=>{if(PR.hub!==h)return;
    // outro celular já é a praça (ou pegou o lugar enquanto eu tava fora): passo a ser membro
    if(e.type==='unavailable-id'||h.destroyed){prLargaPraca();prDepois(300+Math.random()*900)}})}
function prLargaPraca(){const h=PR.hub;if(!h)return;PR.hub=null;
  PR.m.forEach(m=>{if(m.c){try{m.c.send({t:'muda'})}catch(e){}const c=m.c;setTimeout(()=>{try{c.close()}catch(e){}},400)}});
  PR.m=new Map();setTimeout(()=>{try{h.destroy()}catch(e){}},600);PR.ligado=false}
function prHubEu(){const i=prInfo();PR.m.set(MEUID,{...i,c:null,v:performance.now()});PR.ligado=true;PR.ouvi=performance.now();PR.k='';prHubLista()}
function prHubConn(c){const fim=()=>{const m=c.mid&&PR.m.get(c.mid);if(m&&m.c===c){PR.m.delete(c.mid);prHubLista()}};
  c.on('data',d=>prHubMsg(c,d));c.on('close',fim);c.on('error',fim)}
function prHubMsg(c,d){if(!d||!d.t||!PR.hub)return;const de=c?c.mid:MEUID,ag=performance.now();
  if(d.t==='oi'){const i=d.i||{};if(typeof i.id!=='string'||!/^[a-z0-9]{10}$/.test(i.id))return;
    if(c){if(!PR.m.has(i.id)&&PR.m.size>=PR_MAX){try{c.send({t:'cheio'})}catch(e){}return}
      const ant=PR.m.get(i.id);if(ant&&ant.c&&ant.c!==c){const v=ant.c;setTimeout(()=>{try{v.close()}catch(e){}},50)}c.mid=i.id}
    else if(i.id!==MEUID)return;
    PR.m.set(i.id,{id:i.id,n:limpaNome(i.n)||'BICHO',a:BICHOS[i.a]?i.a:'pinguim',s:/^#[0-9a-f]{6}$/i.test(i.s||'')?i.s:'#ffd23f',h:typeof i.h==='string'&&(HATPX[i.h]||i.h==='nada')?i.h:'nada',e:PR_EST[i.e]?i.e:'menu',c,v:ag});
    prHubLista();return}
  const eu=PR.m.get(de);if(!eu)return;eu.v=ag;
  if(d.t==='pi'){if(c)try{c.send({t:'po'})}catch(e){}return}
  const alvo=PR.m.get(d.para);
  if(d.t==='chama'){const sala=String(d.sala||'');
    if(!alvo||alvo.id===de||alvo.e==='dupla'||alvo.e==='sala'||!/^[A-Z]{4}$/.test(sala)){prPara(de,{t:'resposta',de:d.para,ok:0,m:'ocupado'});return}
    prPara(d.para,{t:'chamado',de,n:eu.n,a:eu.a,s:eu.s,h:eu.h,sala})}
  else if(d.t==='resp'){if(alvo)prPara(d.para,{t:'resposta',de,ok:d.ok?1:0,m:d.m==='ocupado'?'ocupado':''})}
  else if(d.t==='larga'){if(alvo)prPara(d.para,{t:'largou',de})}}
function prPara(id,msg){const m=PR.m.get(id);if(!m)return;if(!m.c){setTimeout(()=>prRecebe(msg),0);return}try{m.c.send(msg)}catch(e){}}
// manda a lista pra todo mundo (junta várias mudanças numa mensagem só)
function prHubLista(){if(PR.lt)return;PR.lt=setTimeout(()=>{PR.lt=0;if(!PR.hub)return;
  const msg={t:'lista',l:[...PR.m.values()].map(({id,n,a,s,h,e})=>({id,n,a,s,h,e}))};PR.lb=performance.now();
  PR.m.forEach(m=>{if(m.c){try{m.c.send(msg)}catch(e){}}});prRecebe(msg)},200)}

// ---------- mensagens que chegam da praça ----------
function prRecebe(d){if(!d||!d.t)return;
  if(d.t==='lista'){PR.lista=Array.isArray(d.l)?d.l:[];PR.cheio=false;PR.ligado=true;prDesenha();return}
  if(d.t==='po')return;
  if(d.t==='cheio'){PR.cheio=true;PR.lista=[];prDesenha();return}
  if(d.t==='muda'){if(PR.c){const c=PR.c;PR.c=null;try{c.close()}catch(e){}}PR.ligado=false;prDepois(300+Math.random()*1200);return}
  if(d.t==='chamado'){prChamado(d);return}
  if(d.t==='resposta'){prResposta(d);return}
  if(d.t==='largou'){if(PR.conv&&PR.conv.de===d.de&&!NET.jogando){PR.conv=null;if(NET.papel)cleanNet();convFecha(PR_NOME(d.de)+' DESISTIU DE CHAMAR')}}}
const PR_NOME=id=>{const m=PR.lista.find(x=>x.id===id);return m?m.n:'A PESSOA'};

// ---------- convites ----------
// chegou um convite: aparece por cima de qualquer tela
function prChamado(d){
  if(PR.conv||PR.cham||mode==='host'||mode==='guest'||NET.papel||!/^[A-Z]{4}$/.test(d.sala||'')){prManda({t:'resp',para:d.de,ok:0,m:'ocupado'});return}
  PR.conv={de:d.de,n:limpaNome(d.n)||'ALGUÉM',a:BICHOS[d.a]?d.a:'pinguim',s:d.s,h:d.h,sala:d.sala,t:performance.now()};
  convAbre('in');SFX.cp();vibra(60)}
function convResponde(ok){const c=PR.conv;if(!c||NET.papel)return;prManda({t:'resp',para:c.de,ok:ok?1:0});
  if(!ok){PR.conv=null;convFecha();SFX.volta();return}
  $('cvSim').style.display='none';$('cvNao').textContent='CANCELAR';$('cvS').textContent='ENTRANDO NA SALA';PR.conv.t=performance.now();
  entrarSala(c.sala,'cvSt');NET.convite=c.de;unlock()}
// eu chamei alguém: abro uma sala nova e mando o código pela praça
function prChama(id){const m=PR.lista.find(x=>x.id===id);if(!m||PR.cham||PR.conv||NET.jogando)return;
  if(m.e==='dupla'||m.e==='sala'||!PR.ligado){SFX.erro();return}
  PR.cham={para:id,n:m.n,a:m.a,s:m.s,h:m.h,t:performance.now(),mandou:false};convAbre('out');
  criarSala('cvSt',code4());NET.convite=id;unlock()}
function prSalaPronta(){const c=PR.cham;if(!c||c.mandou)return;c.mandou=true;c.t=performance.now();prManda({t:'chama',para:c.para,sala:NET.sala});$('cvS').textContent='ESPERANDO RESPONDER'}
function prResposta(d){const c=PR.cham;if(!c||d.de!==c.para||NET.jogando)return;
  if(d.ok){$('cvS').textContent='ACEITOU! ENTRANDO';c.t=performance.now();c.aceitou=true;SFX.moeda();return}
  PR.cham=null;cleanNet();convFecha(d.m==='ocupado'?c.n+' TÁ OCUPADO AGORA':c.n+' NÃO PODE AGORA')}
function prCancela(){
  if(PR.cham){prManda({t:'larga',para:PR.cham.para});PR.cham=null;cleanNet();convFecha();SFX.volta();return}
  if(PR.conv){if(NET.papel){cleanNet();PR.conv=null;convFecha();SFX.volta()}else convResponde(false)}}
// conectou com a dupla (pelo convite ou por código): some com o convite
function prConectou(){PR.conv=null;PR.cham=null;hide('sConv');PR.k=''}
// janela do convite (a mesma pros dois lados)
function convAbre(dir){const x=dir==='in'?PR.conv:PR.cham;if(!x)return;
  const ic=$('cvIco'),g=ic.getContext('2d');g.clearRect(0,0,ic.width,ic.height);g.drawImage(prIcone(x.a,x.s,x.h),0,0);
  $('cvT').textContent=dir==='in'?x.n:'CHAMANDO '+x.n;$('cvS').textContent=dir==='in'?'QUER JOGAR CONTIGO!':'ABRINDO A SALA';$('cvSt').textContent='';
  $('cvSim').style.display=dir==='in'?'':'none';$('cvNao').textContent=dir==='in'?'AGORA NÃO':'CANCELAR';$('cvNao').style.display='';
  $('sConv').dataset.dir=dir;$('sConv').classList.remove('fim');show('sConv')}
function convFecha(msg){if(!msg){hide('sConv');return}
  $('cvS').textContent=msg;$('cvSt').textContent='';$('cvSim').style.display='none';$('cvNao').style.display='none';$('sConv').classList.add('fim');
  clearTimeout(PR.fto);PR.fto=setTimeout(()=>{if(!PR.conv&&!PR.cham)hide('sConv')},2200)}
$('cvSim').onclick=()=>convResponde(true);
$('cvNao').onclick=()=>prCancela();

// ---------- tela ONLINE ----------
const PR_ICO={};
function prIcone(a,s,h){const k=a+s+h;if(PR_ICO[k])return PR_ICO[k];return PR_ICO[k]=petFrame(BICHOS[a]?a:'pinguim',0,{scarf:/^#[0-9a-f]{6}$/i.test(s||'')?s:'#ffd23f',hat:HATPX[h]?h:'nada'},0)}
let onVolta=null;
function abrirOnline(volta){if(!NOME){hide('sMulti');abrirNome(()=>abrirOnline(volta));return}
  onVolta=volta||null;prLiga();SFX.abre();PR.desenhou='';show('sOnline');PR.k='';prEstado();prDesenha()}
$('onBack').onclick=()=>{hide('sOnline');SFX.volta();PR.k='';prEstado();if(onVolta)onVolta()};
$('onList').addEventListener('click',e=>{const b=e.target.closest('.prRow');if(!b||b.disabled)return;prChama(b.dataset.id)});
function prDesenha(){
  const outros=PR.lista.filter(m=>m.id!==MEUID).sort((a,b)=>PR_ORD.indexOf(a.e)-PR_ORD.indexOf(b.e)||a.n.localeCompare(b.n)),n=outros.length;
  // contador na vila e na tela inicial
  $('hOnN').textContent=n?String(n):'';$('hOn').classList.toggle('tem',n>0);$('hOn').style.display=PR.peer?'':'none';
  const om=$('onMenu');om.innerHTML=PR.ligado&&n?'<i></i>'+n+' ONLINE AGORA':'';om.style.visibility=PR.ligado&&n?'visible':'hidden';
  if(!$('sOnline').classList.contains('show'))return;
  $('onSub').textContent='tu aparece como '+meuNome().toLowerCase()+' · toca em alguém pra chamar pra jogar';
  const st=!window.Peer?'O jogo não carregou a parte do online. Fecha e abre de novo':PR.cheio?'A lista tá cheia agora. Tenta daqui a pouquinho':!PR.ligado?'Conectando':n?'':'Ninguém online agora. Deixa essa tela aberta: quando alguém entrar no jogo, aparece aqui';
  $('onSt').textContent=st;$('onSt').classList.toggle('dots',!PR.ligado&&!!window.Peer&&!PR.cheio);
  const k=JSON.stringify(outros);if(k===PR.desenhou)return;PR.desenhou=k;
  const L=$('onList');L.innerHTML=outros.map(m=>{const pode=m.e!=='dupla'&&m.e!=='sala';
    return `<button class="prRow px ${m.e==='procura'?'pBlue':'pDark'}" data-id="${m.id}" ${pode?'':'disabled'}><canvas width="${FW}" height="${FH}"></canvas><span class="prN">${m.n}<small class="e_${m.e}">${PR_EST[m.e]||''}</small></span><b>${pode?'CHAMAR':''}</b></button>`}).join('');
  [...L.children].forEach((b,i)=>{const m=outros[i],g=b.querySelector('canvas').getContext('2d');g.drawImage(prIcone(m.a,m.s,m.h),0,0)})}

// ---------- de tempos em tempos: estado, praça, convites esquecidos ----------
setInterval(()=>{
  if(document.hidden)return;const ag=performance.now();
  if(!PR.peer||PR.peer.destroyed){if(NOME&&window.Peer&&ag-PR.ultLiga>9000)prLiga();return}
  prEstado();
  if(PR.hub&&!PR.hub.destroyed){
    // sou a praça: tira quem sumiu e lembra todo mundo da lista
    let mud=false;PR.m.forEach((m,id)=>{if(m.c&&ag-m.v>30000){PR.m.delete(id);try{m.c.close()}catch(e){}mud=true}});
    const eu=PR.m.get(MEUID);if(eu)eu.v=ag;else if(PR.hub.open)prHubEu();
    if(mud||ag-PR.lb>10000)prHubLista()}
  else if(PR.c&&PR.c.open){
    if(ag-PR.pi>8000){PR.pi=ag;prManda({t:'pi'})}
    if(ag-PR.ouvi>30000){const c=PR.c;PR.c=null;PR.ligado=false;try{c.close()}catch(e){}prDepois(400)}}
  else if(PR.peer.open&&!PR.peer.disconnected&&(!PR.proxConecta||ag>=PR.proxConecta))prConecta();
  // convites que ficaram sem resposta
  if(PR.conv&&!NET.papel&&ag-PR.conv.t>20000)convResponde(false);
  if(PR.conv&&NET.papel&&!NET.jogando&&ag-PR.conv.t>30000){cleanNet();PR.conv=null;convFecha('NÃO DEU PRA ENTRAR. TENTA DE NOVO')}
  if(PR.cham&&!NET.jogando&&ag-PR.cham.t>(PR.cham.aceitou?30000:25000)){prManda({t:'larga',para:PR.cham.para});const nm=PR.cham.n;PR.cham=null;cleanNet();convFecha(nm+' NÃO RESPONDEU')}
  // barrinha do tempo do convite
  const x=PR.conv||PR.cham;if(x&&$('sConv').classList.contains('show')){const lim=PR.conv?20000:25000;$('cvBar').style.width=Math.max(0,100-(ag-x.t)/lim*100)+'%'}
},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;
  [PR.peer,PR.hub].forEach(p=>{if(p&&!p.destroyed&&p.disconnected){try{p.reconnect()}catch(e){}}});PR.ouvi=Math.max(PR.ouvi,performance.now()-8000)});
$('hOn').onclick=()=>abrirOnline();
$('onMenu').onclick=()=>{hide('sMenu');abrirOnline(()=>show('sMenu'))};
// começa a aparecer online um pouquinho depois de abrir o jogo (não atrasa o carregamento)
setTimeout(()=>{if(NOME)prLiga()},1500);
