// ===== MINIGAMES: base comum (contagem, tempo, placar, botões e online) =====
// Cada minigame registra MINI.<cena>={start,tick,net}. A arena tem 320x180 e fica no meio (embaixo) da tela.
// Online: cada celular simula o próprio bicho e manda o estado ({t:'g',c:cena,...}); quem leva a bolada/erra conta pro outro.
const AW=320,AH=180;
let MSEED=1;
const MJ={c:null,t:60,dur:60,cd:0,over:false,me:0,ot:0,ox:0,oy:0,fim:false,last:0};
// o chão da arena (y=112) fica a 62% da altura da tela: sobra espaço embaixo pros botões
const AGY=112;
function arena(){MJ.ox=Math.floor((W-AW)/2);MJ.oy=Math.round(H*.62)-AGY}
const souAzul=()=>myIdx()===0;
function mgSend(o){if(mode==='host'||mode==='guest')send({t:'g',c:MJ.c,...o})}
const noOnline=()=>mode==='host'||mode==='guest';

// ---------- botões dos minigames ----------
const GIN={l:0,r:0,u:0,d:0,a:0,b:0,lc:0,rc:0,uc:0,dc:0,ac:0,bc:0,s:[0,0,0,0],sc:[0,0,0,0],st:[0,0,0,0]};
function ginReset(){'lruadb'.split('').forEach(k=>{GIN[k]=0});GIN.s=[0,0,0,0]}
function liga(id,k){const el=$(id);if(!el)return;
  el.addEventListener('pointerdown',e=>{e.preventDefault();unlock();try{el.setPointerCapture(e.pointerId)}catch(_){}GIN[k]=1;GIN[k+'c']++;el.classList.add('on');vibra(6)});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>{GIN[k]=0;el.classList.remove('on')}))}
liga('gL','l');liga('gR','r');liga('gU','u');liga('gD','d');liga('gA','a');liga('gB','b');
document.querySelectorAll('#gSetas .gs').forEach(el=>{const n=+el.dataset.n;
  el.addEventListener('pointerdown',e=>{e.preventDefault();unlock();GIN.s[n]=1;GIN.sc[n]++;GIN.st[n]=performance.now();el.classList.add('on');vibra(5)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>{GIN.s[n]=0;el.classList.remove('on')}))});
const TECLA={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',Space:'a',KeyZ:'a',KeyX:'b',ShiftLeft:'b',KeyS:'d',KeyW:'u',KeyA:'l',KeyD:'r'};
const TECLA_S={ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3,KeyD:0,KeyF:1,KeyJ:2,KeyK:3};
addEventListener('keydown',e=>{if(!MINI[scene]||e.repeat)return;
  if(scene==='dance'&&TECLA_S[e.code]!=null){const n=TECLA_S[e.code];GIN.s[n]=1;GIN.sc[n]++;GIN.st[n]=performance.now();return}
  const k=TECLA[e.code];if(k){GIN[k]=1;GIN[k+'c']++;e.preventDefault()}});
addEventListener('keyup',e=>{if(!MINI[scene])return;if(scene==='dance'&&TECLA_S[e.code]!=null){GIN.s[TECLA_S[e.code]]=0;return}const k=TECLA[e.code];if(k)GIN[k]=0});
// mostra só os botões que o jogo usa. cfg: {cls:'neve', a:['BOLA','segura e solta'], b:[...]}
function mgBotoes(cfg){const g=$('gctl');g.className=cfg.cls;g.style.display='block';
  [['gA','a'],['gB','b']].forEach(([id,k])=>{const el=$(id);if(cfg[k]){el.style.display='flex';el.querySelector('b').textContent=cfg[k][0];el.querySelector('small').textContent=cfg[k][1]||''}else el.style.display='none'})}
$('gSair').onclick=()=>toHub();

// ---------- começo, contagem e tempo ----------
function mgStart(cena,dur,botoes){
  scene=cena;MJ.c=cena;MJ.dur=dur;MJ.t=dur;MJ.cd=3.4;MJ.over=false;MJ.fim=false;MJ.me=0;MJ.ot=0;MJ.last=0;arena();
  semControles();ALLSCR.forEach(hide);mgBotoes(botoes);ginReset()}
// devolve 'cd' (contando), 'jogo' ou 'fim' (acabou o tempo agora)
function mgTempo(dt){arena();if(W<=H)return'vira'; // em pé: pausa até deitar o celular
 
  if(MJ.cd>0){const a=Math.ceil(MJ.cd-.4);MJ.cd-=dt;const b=Math.ceil(MJ.cd-.4);if(b!==a){if(b>0)SFX.tick();else if(b===0)SFX.vai()}return MJ.cd>.4?'cd':'jogo'}
  if(MJ.over)return'parado';
  MJ.t-=dt;if(MJ.t<=0){MJ.t=0;MJ.over=true;return'fim'}return'jogo'}
function mgAcabou(titulo,texto,venceu){if(MJ.fim)return;MJ.fim=true;setTimeout(()=>{if(scene===MJ.c)fimMini(MJ.c,titulo,texto,venceu)},900)}
function mgResultado(nome,unid){const a=MJ.me,b=MJ.ot;mgAcabou(a>b?'VOCÊ GANHOU!':a<b?'A DUPLA GANHOU!':'EMPATOU!','Você: '+a+' '+unid+'<br>Dupla: '+b+' '+unid,a>=b)}

// ---------- desenho comum ----------
// placar: tua caixa (tua cor) à esquerda, tempo no meio, a dupla à direita
function mgPlacar(g,a,b,tempo){const ca=souAzul()?[CP.blu2,CP.blu0]:[CP.pk3,CP.pk1],cb=souAzul()?[CP.pk3,CP.pk1]:[CP.blu2,CP.blu0],cx=W/2;
  const caixa=(x,txt,c)=>{const bw=Math.max(26,pxTextW(String(txt))*2+10);pRect(g,x-bw/2-1,4,bw+2,20,'#1d1634');pRect(g,x-bw/2,5,bw,18,c[0]);pRect(g,x-bw/2,5,bw,1,c[1]);pxTextC(g,txt,x,9,'#ffffff',null,2)};
  caixa(cx-62,a,ca);caixa(cx+62,b,cb);pxTextC(g,'VOCÊ',cx-62,27,'#ffffff','#1d1634');pxTextC(g,rotDupla(),cx+62,27,'#ffffff','#1d1634');
  if(tempo!=null){const tt=String(Math.ceil(tempo)).padStart(2,'0'),urg=tempo<=10&&Math.floor(tempo*4)%2;pRect(g,cx-20,5,40,19,'#1d1634');pRect(g,cx-19,6,38,17,urg?CP.red2:'#3a2f6a');pxTextC(g,tt,cx,9,'#ffffff',null,2)}}
function mgContagem(g,dica){if(MJ.cd<=0)return;const n=Math.ceil(MJ.cd-.4);pRect(g,0,H/2-18,W,34,'#1d1634cc');
  const t=n>0?String(n):'VAI!',z=n>0?4:3;pxTextC(g,t,W/2,H/2-11,n>0?'#ffffff':'#ffd84a','#1d1634',z);
  if(dica){const dw=pxTextW(dica.toUpperCase());pRect(g,W/2-dw/2-4,H/2+22,dw+8,11,'#1d1634cc');pxTextC(g,dica,W/2,H/2+25,'#ffffff')}}
// tela em pé: pede pra deitar o celular (os minigames são de lado)
function mgVira(g){pRect(g,0,0,W,H,'#1d1634');const cx=W/2,cy=H/2-20;
  pRect(g,cx-9,cy-15,18,30,'#ffffff');pRect(g,cx-7,cy-13,14,24,'#3a86ec');pRect(g,cx-2,cy+12,4,1,'#1d1634');
  const a=Math.floor(tNow*2)%2;if(a){pRect(g,cx+14,cy-4,10,8,'#ffffff');pRect(g,cx+15,cy-3,8,6,'#3a86ec')}
  pxTextC(g,'VIRA O CELULAR',cx,cy+28,'#ffd84a',null,1);pxTextC(g,'DE LADO PRA JOGAR',cx,cy+38,'#ffffff',null,1)}
// bicho com sombra (x = meio, y = chão). estado: idle, walk, jump, fall, grab, happy
function mgBicho(g,idx,x,y,dir,estado,t,alt,sq){const fr=petAnimFr(estado,t,idx),spr=SPRITES[idx][fr][dir>0?0:1];sq=sq||0;
  g.globalAlpha=.28;pOval(g,x,y,7-Math.min(3,(alt||0)/10),2,'#1d1634');g.globalAlpha=1;
  const w=Math.round(FW*(1+sq*.3)),h=Math.round(FH*(1-sq*.3));g.drawImage(spr,Math.round(x-w/2),Math.round(y-h+1-(alt||0)),w,h)}
// desenha uma forma com contorno escuro em volta (destaca neve branca em cima de neve branca)
function comContorno(g,img,x,y,cor){const[s2,g2]=mkC(img.width,img.height);g2.drawImage(img,0,0);g2.globalCompositeOperation='source-in';pRect(g2,0,0,img.width,img.height,cor||CP.s4);
  [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dx,dy])=>g.drawImage(s2,x+dx,y+dy));g.drawImage(img,x,y)}
// partículas simples dos minigames
const MPART=[];
function mPuff(x,y,n,cor,vel,cima,vida){for(let i=0;i<n&&MPART.length<160;i++){const a=Math.random()*Math.PI*2,s=vel*(.3+Math.random()*.7);MPART.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.6-cima*Math.random(),l:vida*(.6+Math.random()*.4),c:cor,g:180})}}
function mPartes(g,dt){for(let i=MPART.length-1;i>=0;i--){const q=MPART[i];q.l-=dt;if(q.l<=0){MPART.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=Math.min(1,q.l*3);pPix(g,q.x,q.y,q.c)}g.globalAlpha=1}
// estrelinhas girando em cima de quem levou uma (tonto)
function mgTonto(g,x,y){for(let i=0;i<3;i++){const a=tNow*6+i*2.1,sx=Math.round(x+Math.cos(a)*7),sy=Math.round(y+Math.sin(a)*2);pPix(g,sx,sy,CP.y1);pPix(g,sx-1,sy,CP.y0);pPix(g,sx+1,sy,CP.y0);pPix(g,sx,sy-1,CP.y0);pPix(g,sx,sy+1,CP.y0)}}
// texto que sobe e some (+1, PERFEITO...)
const MTXT=[];
function mTexto(x,y,t,cor){MTXT.push({x,y,t,c:cor||'#ffffff',l:1})}
function mTextos(g,dt){for(let i=MTXT.length-1;i>=0;i--){const q=MTXT[i];q.l-=dt;q.y-=14*dt;if(q.l<=0){MTXT.splice(i,1);continue}g.globalAlpha=Math.min(1,q.l*2.5);pxTextC(g,q.t,q.x,q.y,q.c,'#1d1634');g.globalAlpha=1}}
