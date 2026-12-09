// ===== PESCA NO GELO (minigame 2D, leve) =====
// Toca PESCAR pra jogar a linha. Quando aparecer o "!", toca rápido pra puxar.
// Sozinho: a dupla é um pinguim do computador. Online: cada um pesca no seu celular e o placar sincroniza.
const FISHES=[{n:'PEIXINHO',p:1,c:'#ffb347',w:70},{n:'PEIXÃO',p:3,c:'#5fd0f0',w:20},{n:'DOURADO',p:5,c:'#ffd23f',w:7},{n:'BOTA VELHA',p:0,c:'#8b5a3c',w:3}];
const PS={on:false,t:60,cd:3,me:null,ot:null,over:false};
const mkFisher=()=>({st:'idle',t:0,score:0,lbl:'',lt:0,lastFish:null,pop:0});
function pickFish(){let r=Math.random()*100;for(const f of FISHES){if((r-=f.w)<0)return f}return FISHES[0]}
function startFish(){
  scene='fish';PS.on=true;PS.t=60;PS.cd=3.2;PS.over=false;PS.me=mkFisher();PS.ot=mkFisher();PS.cpu=1+Math.random();
  semControles();$('fctl').style.display='block';
}
function fishTap(){unlock();const f=PS.me;if(!PS.on||PS.cd>0||PS.over)return;
  if(f.st==='idle'){f.st='wait';f.t=1.2+Math.random()*3.3;SFX.grip();fsSend()}
  else if(f.st==='wait'){f.st='idle';f.t=.6;f.lbl='PUXOU CEDO!';f.lt=1;SFX.hit();fsSend()}
  else if(f.st==='bite'){const k=pickFish();f.score+=k.p;f.lastFish=k;f.pop=1;f.lbl=k.n+(k.p?' +'+k.p:'');f.lt=1.3;f.st='got';f.t=1;SFX.fish();fsSend()}
}
function fsSend(){if(mode==='host'||mode==='guest')send({t:'fs',s:PS.me.score,st:PS.me.st,l:PS.me.lbl,f:PS.me.lastFish?FISHES.indexOf(PS.me.lastFish):-1})}
function gotFs(d){const o=PS.ot;if(!o)return;if(d.s>o.score&&d.f>=0){o.lastFish=FISHES[d.f];o.pop=1}o.score=d.s;o.st=d.st;if(d.l){o.lbl=d.l;o.lt=1.3}}
function stepFisher(f,dt,cpu){
  f.lt=Math.max(0,f.lt-dt);f.pop=Math.max(0,f.pop-dt*1.4);
  if(f.st==='wait'){f.t-=dt;if(f.t<=0){f.st='bite';f.t=.85;if(!cpu)SFX.spring()}}
  else if(f.st==='bite'){f.t-=dt;if(cpu&&f.t<.85-PS.cpu*.25){const k=pickFish();f.score+=k.p;f.lastFish=k;f.pop=1;f.lbl=k.n+(k.p?' +'+k.p:'');f.lt=1.3;f.st='got';f.t=1}
    else if(f.t<=0){f.st='idle';f.t=.4;f.lbl='ESCAPOU!';f.lt=1;if(!cpu){SFX.hit();fsSend()}}}
  else if(f.st==='got'||f.st==='idle'){f.t-=dt;if(f.st==='got'&&f.t<=0){f.st='idle';f.t=0;if(!cpu)fsSend()}
    if(cpu&&f.st==='idle'&&f.t<=0&&Math.random()<dt*2){f.st='wait';f.t=1.2+Math.random()*3.3}}
}
function fishTick(dt){
  if(!PS.on)return;tNow+=dt;
  if(PS.cd>0){PS.cd-=dt}else if(!PS.over){PS.t-=dt;stepFisher(PS.me,dt,false);if(mode==='solo')stepFisher(PS.ot,dt,true);else{PS.ot.lt=Math.max(0,PS.ot.lt-dt);PS.ot.pop=Math.max(0,PS.ot.pop-dt*1.4)}
    if(PS.t<=0){PS.t=0;PS.over=true;setTimeout(fishEnd,900)}}
  drawFish();
}
function fishEnd(){if(scene!=='fish')return;const a=PS.me.score,b=PS.ot.score;
  fimMini('fish',a>b?'VOCÊ GANHOU!':a<b?'A DUPLA GANHOU!':'EMPATOU!','Você: '+a+' pontos<br>Dupla: '+b+' pontos',a>=b)}

// ---- desenho em pixel art ----
let PBG=null;
const PEIXES_PX={};
function peixePx(f){if(PEIXES_PX[f.n])return PEIXES_PX[f.n];
  const pal={o:'#1d1634',y:f.c,Y:cMix(f.c,'#1d1634',.3),k:'#1d1634',w:'#ffffff'};
  const r=f.p?["....oooo..","oo.oyyyyo.","oyoyyyyyko","oyyyyywyyo","oyoyYYYyyo","oo.oYYYYo.","....oooo.."]:["..oooo....",".oyyyyo...",".oyyyyo...",".oyyyyoooo","oyYyyyyyyo","oyyyyyyyyo",".oooooooo."];
  return PEIXES_PX[f.n]=pxSprite(r,pal)}
function fundoPesca(){const[c,g]=mkC(W,H),hz=Math.round(H*(W>H?.4:.34));
  pGradV(g,0,0,W,hz,[[0,'#3a86ec'],[.6,'#8cc8ff'],[1,'#dff2ff']]);
  const R=rng(23);let x=-20;while(x<W+40){const mw=70+R()*70,mh=40+R()*40;montanha(g,x+mw/2,hz+2,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.6}
  for(let x2=2;x2<W;x2+=7+R()*10)pinheiro(g,x2,hz+3-R()*5,12+R()*14,Math.floor(R()*9999));
  // lago congelado
  pRect(g,0,hz+2,W,H-hz-2,CP.i1);pDither(g,0,hz+2,W,6,CP.i0,CP.i1,.5);
  for(let i=0;i<40;i++){const y=hz+8+R()*(H-hz-20),xx=R()*W,l=6+R()*24;pRect(g,xx,y,l,1,CP.i0);if(R()<.4)pRect(g,xx+3,y+1,l*.6,1,CP.i2)}
  for(let i=0;i<5;i++){let cx2=R()*W,cy2=hz+14+R()*(H-hz-30);const n=3+Math.floor(R()*3);
    for(let j=0;j<n;j++){const nx=cx2+4+R()*7,ny=cy2+(R()-.5)*4;pLine(g,cx2,cy2,nx,ny,CP.i2);pLine(g,cx2,cy2+1,nx,ny+1,CP.i0);
      if(R()<.5){const bx=cx2+(nx-cx2)/2;pLine(g,bx,cy2,bx+2+R()*3,cy2+(R()<.5?-3:3),CP.i2)}cx2=nx;cy2=ny}}
  // neve na beira de baixo
  for(let x2=0;x2<W;x2++){const b=Math.round(Math.sin(x2*.15)*1.5+Math.sin(x2*.05)*2);pRect(g,x2,H-8+b,1,10,CP.s1);pPix(g,x2,H-8+b,CP.s0);pPix(g,x2,H-7+b,CP.s2)}
  monteNeve(g,14,H-4,26,8,3);monteNeve(g,W-16,H-4,30,9,5);
  // cabaninha de pesca lá no fundo
  const hx=Math.round(W*.86);paredeTroncos(g,hx-12,hz-10,24,14);telhado(g,hx-12,hz-10,24,10,9,2);pRect(g,hx-3,hz-6,6,10,CP.blu2);
  return{c,hz}}
function drawFish(){
  const g=ctx,w=W,h=H;g.imageSmoothingEnabled=false;
  if(!PBG||PBG.c.width!==W||PBG.c.height!==H)PBG=fundoPesca();
  g.drawImage(PBG.c,0,0);
  for(let i=0;i<30;i++){const x=(i*47+tNow*8)%w,y=(i*83+tNow*14)%h;pPix(g,x|0,y|0,'#ffffff')}
  const land=w>h,hy=Math.round(h*(land?.7:.62)),pos=[Math.round(w*.3),Math.round(w*.7)];
  // peixes passando por baixo do gelo (sombrinhas)
  if(!LEVE()){g.globalAlpha=.16;for(let i=0;i<4;i++){const v=6+i*3,x=Math.round(((tNow*v*(i%2?1:-1)+i*137)%(w+60)+w+60)%(w+60))-30,y=Math.round(PBG.hz+18+i*((h-PBG.hz-34)/4)+Math.sin(tNow*.8+i)*3);
    pOval(g,x,y,5,2,'#0d2e5a');pRect(g,x+(i%2?-8:6),y-1,3,3,'#0d2e5a')}g.globalAlpha=1}
  [PS.me,PS.ot].forEach((f,k)=>{const idx=k===0?myIdx():1-myIdx(),hx=pos[k],dir=k===0?1:-1,px2=hx-dir*24;
    // montinho de neve onde o bicho fica em pé, com o balde dos peixes do lado
    pOval(g,px2-dir*3,hy+6,16,4,CP.s2);pOval(g,px2-dir*3,hy+5,15,3,CP.s1);pOval(g,px2-dir*4,hy+4,12,2,CP.s0);
    const bx=px2-dir*15,by=hy+5;pRect(g,bx-4,by-8,9,8,CP.w4);pRect(g,bx-3,by-7,7,7,CP.w2);pRect(g,bx-3,by-7,7,1,CP.w1);pRect(g,bx-3,by-4,7,1,CP.w3);pRect(g,bx-4,by-9,9,1,CP.g2);
    const nf=Math.min(4,Math.ceil(f.score/3));for(let q=0;q<nf;q++){const fx=bx-3+q*2,c=q%2?'#5fd0f0':'#ffb347';pRect(g,fx,by-11-(q%2),2,3,c);pPix(g,fx-(q%2?0:1),by-12-(q%2),c)}
    // buraco no gelo: beirada de neve, água escura que mexe
    pOval(g,hx,hy,15,6,CP.s1);pOval(g,hx,hy,14,5,CP.s0);pOval(g,hx,hy+1,12,4,CP.i4);pOval(g,hx,hy+1,10,3,'#123a6a');
    const wv=Math.floor(tNow*3)%3;pRect(g,hx-7+wv*3,hy,4,1,CP.i3);pRect(g,hx+1-wv*2,hy+2,3,1,CP.i3);
    // bicho em pé na beirada, olhando pro buraco
    const fr=petAnimFr(f.st==='bite'?'grab':f.st==='got'?'happy':'idle',tNow,k),spr=SPRITES[idx][fr][dir>0?0:1];
    g.globalAlpha=.28;pOval(g,px2,hy+5,7,2,'#1d1634');g.globalAlpha=1;
    g.drawImage(spr,px2-Math.floor(FW/2),hy+5-FH+1,FW,FH);
    // vara e linha
    const rx=px2+dir*5,ry=hy-6,tipx=hx-dir*6,tipy=hy-22-(f.st==='bite'?Math.round(Math.sin(tNow*30)*2):0);
    pLine(g,rx,ry,tipx,tipy,CP.w3);pPix(g,tipx,tipy,CP.red1);
    if(f.st==='wait'||f.st==='bite'){const bob=f.st==='bite'?Math.round(Math.sin(tNow*30)*2):Math.round(Math.sin(tNow*3));pLine(g,tipx,tipy,hx,hy-1+bob,'#ffffffaa');
      pRect(g,hx-1,hy-2+bob,3,3,CP.red1);pRect(g,hx-1,hy-2+bob,3,1,'#ffffff');if(f.st==='bite'){const r=3+Math.floor((tNow*12)%3);pRect(g,hx-r,hy+1,r*2+1,1,CP.i0)}}
    if(f.st==='bite'){const y=hy-38+Math.round(Math.sin(tNow*20)*2);pRect(g,hx-2,y,5,9,'#1d1634');pRect(g,hx-1,y+1,3,5,CP.y1);pRect(g,hx-1,y+7,3,2,CP.y1)}
    if(f.pop>0&&f.lastFish){const fy=Math.round(hy-10-(1-f.pop)*34),pf=peixePx(f.lastFish);g.drawImage(pf,hx-5,fy);if(f.lastFish.p>=5&&Math.floor(tNow*8)%2){pPix(g,hx-7,fy-2,'#ffffff');pPix(g,hx+6,fy,'#ffffff')}}
    // o que pescou: sobe em cima do buraco e some
    if(f.lt>0){g.globalAlpha=Math.min(1,f.lt*2);const tw=pxTextW(f.lbl.toUpperCase()),ly=Math.round(hy-52-(1.3-f.lt)*8);pRect(g,hx-tw/2-3,ly-2,tw+6,9,'#1d1634');pxTextC(g,f.lbl,hx,ly,f.lbl.includes('+')?'#ffd84a':'#ffffff');g.globalAlpha=1}
    // nome embaixo do bicho
    const tag=k===0?'VOCÊ':rotDupla(),tw2=pxTextW(tag);pRect(g,px2-tw2/2-3,hy+10,tw2+6,9,k===0?CP.blu2:CP.pk3);pRect(g,px2-tw2/2-3,hy+10,tw2+6,1,k===0?CP.blu0:CP.pk1);pxTextC(g,tag,px2,hy+12,'#ffffff');
    // placar em cima de cada um
    {const sc=String(f.score),bw=Math.max(24,pxTextW(sc)*2+10);pRect(g,hx-bw/2-1,4,bw+2,20,'#1d1634');pRect(g,hx-bw/2,5,bw,18,k===0?CP.blu2:CP.pk3);pRect(g,hx-bw/2,5,bw,1,k===0?CP.blu0:CP.pk1);pxTextC(g,sc,hx,9,'#ffffff',null,2)}
  });
  // tempo
  const tt=String(Math.ceil(PS.t)).padStart(2,'0');pRect(g,w/2-20,5,40,19,'#1d1634');pRect(g,w/2-19,6,38,17,'#3a2f6a');pxTextC(g,tt,w/2,9,'#ffffff',null,2);
  if(PS.cd>0){pRect(g,0,h/2-16,w,30,'#1d1634cc');pxTextC(g,PS.cd>.6?String(Math.ceil(PS.cd-.6)):'VAI!',w/2,h/2-9,'#ffd84a','#1d1634',3)}
  else if(PS.me.st==='idle'&&PS.t>57){const t2='TOCA EM PESCAR, ESPERA O ! E TOCA DE NOVO';pRect(g,w/2-pxTextW(t2)/2-4,h*.3-3,pxTextW(t2)+8,11,'#1d1634cc');pxTextC(g,t2,w/2,h*.3,'#ffffff')}
}
$('fBtn').addEventListener('pointerdown',e=>{e.preventDefault();fishTap()});
addEventListener('keydown',e=>{if(scene==='fish'&&(e.code==='Space'||e.code==='ArrowUp')&&!e.repeat)fishTap()});
