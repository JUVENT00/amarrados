// ===== CORRIDA DE CARRO (minigame) =====
// Estrada de 3 faixas vista de lado. SOBE/DESCE troca de faixa, TURBO acelera (gasta o tanque, peixe enche).
// Bate em cone, barril ou caminhão = roda e perde velocidade. Poça de gelo = escorrega de faixa.
// 60 segundos. Pontos = metros andados + 20 por peixe. A dupla aparece como carro-fantasma na mesma estrada.
const CR={me:null,ot:null,itens:[],bg:null,t:0,spr:{}};
const CR_FX=[AGY-24,AGY-6,AGY+12]; // altura do chão de cada faixa (0 = lá no fundo, 2 = na frente)
const crJog=()=>({d:0,v:60,f:1,tf:1,y:1,bate:0,inv:0,moedas:0,turbo:1,usaT:0,t:0,feliz:0,tx:0,lc:0});
function crStart(){mgStart('car',60,{cls:'carro',a:['TURBO','segura']});
  CR.me=crJog();CR.ot=crJog();CR.t=0;MPART.length=0;MTXT.length=0;CR.bg=null;CR.cpu={ol:0};
  const R=rng(MSEED||9);CR.itens=[];let x=260;
  while(x<17000){const livre=Math.floor(R()*3),k=R();
    if(k<.12){const f=(livre+1+Math.floor(R()*2))%3;CR.itens.push({x,f,k:'caminhao',w:34,v:70})}
    else{[0,1,2].forEach(f=>{if(f===livre)return;if(R()<.55)CR.itens.push({x:x+Math.floor(R()*20),f,k:R()<.5?'cone':R()<.6?'barril':'poca',w:8})})}
    if(R()<.7)for(let i=0;i<3;i++)CR.itens.push({x:x+20+i*16,f:livre,k:'peixe',w:8});
    x+=110+Math.floor(R()*90)}
  CR.itens.forEach(o=>o.x0=o.x)}
function crScore(p){return Math.floor(p.d/10)+p.moedas*20}
function crPasso(p,dt,eu,sobe,desce,turbo){p.t+=dt;p.inv=Math.max(0,p.inv-dt);p.feliz=Math.max(0,p.feliz-dt);
  if(p.bate>0){p.bate-=dt;p.v=Math.max(40,p.v-200*dt)}
  else{if(sobe&&p.f>0)p.f--;if(desce&&p.f<2)p.f++;
    const quer=turbo&&p.turbo>0?265:175;p.usaT=turbo&&p.turbo>0;if(p.usaT){p.turbo=Math.max(0,p.turbo-dt*.32);if(eu&&Math.random()<dt*30)MPART.push({x:70-16,y:CR_FX[Math.round(p.y)]-6,vx:-60-Math.random()*40,vy:-10+Math.random()*20,l:.25,c:Math.random()<.5?'#ffb050':'#ffe08a',g:0})}
    else p.turbo=Math.min(1,p.turbo+dt*.04);
    p.v+=(quer-p.v)*Math.min(1,dt*(quer>p.v?1.4:2.5))}
  p.y+=(p.f-p.y)*Math.min(1,dt*10);p.d+=p.v*dt;
  // batidas e peixes (na faixa onde o carro tá)
  const fx=Math.round(p.y);
  CR.itens.forEach(o=>{if(o.f!==fx||o['p'+(eu?0:1)])return;const dx=o.x-p.d;if(Math.abs(dx)>o.w/2+12)return;
    if(o.k==='peixe'){o['p'+(eu?0:1)]=1;p.moedas++;p.turbo=Math.min(1,p.turbo+.12);if(eu){SFX.moeda();mTexto(70,CR_FX[fx]-30,'+20','#ffd84a')}return}
    if(p.inv>0||p.bate>0)return;
    if(o.k==='poca'){o['p'+(eu?0:1)]=1;const nf=p.f===1?(Math.random()<.5?0:2):1;p.f=nf;if(eu){SFX.erro();mTexto(70,CR_FX[fx]-30,'ESCORREGOU','#7fd8ff')}return}
    o['p'+(eu?0:1)]=1;p.bate=.7;p.inv=1.6;p.v*=.35;if(eu){SFX.bate();vibra(60);mPuff(84,CR_FX[fx]-6,12,'#ffffff',70,20,.5);mTexto(70,CR_FX[fx]-30,'BATEU!','#ff8fb5')}})}
function crTick(dt){
  const st=mgTempo(dt),g=ctx;tNow+=dt;const me=CR.me,ot=CR.ot;
  if(st==='jogo'){CR.t+=dt;
    CR.itens.forEach(o=>{if(o.k==='caminhao')o.x=o.x0+o.v*CR.t});
    const sobe=GIN.uc!==me.luc,desce=GIN.dc!==me.ldc;me.luc=GIN.uc;me.ldc=GIN.dc;crPasso(me,dt,true,sobe,desce,!!GIN.a);
    if(mode==='solo')crCpu(dt);else{const k=Math.min(1,dt*10);ot.tx+=ot.v*dt;ot.d+=(ot.tx-ot.d)*k;ot.y+=(ot.f-ot.y)*Math.min(1,dt*10);ot.t+=dt;ot.bate=Math.max(0,ot.bate-dt)}
    if(mode!=='solo'&&fn%3===0)mgSend({k:'p',d:Math.round(me.d),v:Math.round(me.v),f:me.f,b:me.bate>0?1:0,m:me.moedas,u:me.usaT?1:0});
    MJ.me=crScore(me);MJ.ot=crScore(ot)}
  else{me.luc=GIN.uc;me.ldc=GIN.dc}
  if(st==='fim')mgResultado('car','pontos');
  crDesenha(g,dt)}
// computador: olha a faixa na frente, desvia, pega peixe quando dá e usa turbo na reta livre
function crCpu(dt){const p=CR.ot,c=CR.cpu;let sobe=false,desce=false,turbo=false;
  const perigo=(f,a,b)=>CR.itens.some(o=>o.f===f&&o.k!=='peixe'&&o.x-p.d>a&&o.x-p.d<b);
  c.ol-=dt;
  if(c.ol<=0&&p.bate<=0){const olho=50+p.v*.45;
    if(perigo(p.f,-6,olho)&&Math.random()>.1){const op=[p.f-1,p.f+1].filter(f=>f>=0&&f<=2&&!perigo(f,-20,olho+40));if(op.length){const f=op[Math.floor(Math.random()*op.length)];if(f<p.f)sobe=true;else desce=true}c.ol=.25}
    else{const peixe=[p.f-1,p.f+1].find(f=>f>=0&&f<=2&&CR.itens.some(o=>o.f===f&&o.k==='peixe'&&o.x-p.d>20&&o.x-p.d<110)&&!perigo(f,-20,140));
      if(peixe!=null&&Math.random()<.04){if(peixe<p.f)sobe=true;else desce=true;c.ol=.4}}}
  turbo=p.turbo>.3&&!perigo(p.f,0,240);
  crPasso(p,dt,false,sobe,desce,turbo)}
function crNet(d){const o=CR.ot;if(!o||d.k!=='p')return;o.tx=d.d;o.v=d.v;o.f=d.f;if(d.b&&o.bate<=0)o.bate=.6;o.moedas=d.m;o.usaT=!!d.u}

// ---------- desenho ----------
function crCarroSpr(cor){if(CR.spr[cor])return CR.spr[cor];const[c,g]=mkC(36,16),r=rampa(cor);
  // carroceria arredondada com luz em cima e sombra embaixo
  const S=[[2,6,32,7],[6,4,24,3],[4,5,28,2]];pRect(g,1,6,34,8,r.o);pRect(g,5,3,26,4,r.o);
  pRect(g,2,7,32,6,r.r[2]);pRect(g,6,4,24,3,r.r[2]);pRect(g,2,7,32,1,r.r[1]);pRect(g,6,4,24,1,r.r[0]);pRect(g,2,11,32,2,r.r[3]);pRect(g,2,12,32,1,r.r[4]);
  pRect(g,30,8,3,2,'#fff2a6');pPix(g,33,8,'#ffffff');pRect(g,2,8,2,2,'#ff5a6a');// farol e lanterna
  pRect(g,8,9,18,1,r.r[3]);pRect(g,14,7,1,5,r.r[3]);// porta
  pRect(g,24,1,2,4,'#9fd8ff');pRect(g,24,1,1,4,'#ffffff');pRect(g,23,1,1,4,r.o);// para-brisa
  S.length=0;return CR.spr[cor]=c}
function crRoda(g,x,y,giro){pOval(g,x,y,4,4,'#1d1634');pOval(g,x,y,3,3,'#3a3550');pPix(g,x,y,'#c8c4dc');const a=Math.floor(giro)%4,d=[[0,-2],[2,0],[0,2],[-2,0]][a];pPix(g,x+d[0],y+d[1],'#8a86a0')}
function crCarro(g,idx,x,y,p,fantasma){const cor=idx===0?'#3f74e6':'#ff5fa0';
  if(fantasma)g.globalAlpha=.55;if(p.inv>0&&!fantasma&&Math.floor(tNow*12)%2)g.globalAlpha=.4;
  const giro=p.d/6,bob=p.v>100&&Math.floor(tNow*14)%2?1:0,gira=p.bate>0?Math.sin(p.bate*20)*2:0;
  const a0=g.globalAlpha;g.globalAlpha=a0*.3;pOval(g,x,y+1,18,2,'#1d1634');g.globalAlpha=a0;
  // bicho sentado (só aparece do peito pra cima)
  const fr=petAnimFr(p.bate>0?'fall':p.feliz>0?'happy':'idle',tNow,idx),spr=SPRITES[idx][fr][0];
  g.drawImage(spr,Math.round(x-FW/2-1),Math.round(y-FH-7-bob+gira),FW,FH);
  g.drawImage(crCarroSpr(cor),Math.round(x-18),Math.round(y-15-bob));
  crRoda(g,Math.round(x-10),y-3,giro);crRoda(g,Math.round(x+10),y-3,giro);
  if(p.usaT){const fl=Math.floor(tNow*20)%2;pRect(g,x-21-fl*2,y-8,3+fl*2,3,'#ffb050');pRect(g,x-19,y-7,2,1,'#fff2a6')}
  else if(Math.floor(tNow*6)%3===0){g.globalAlpha=a0*.5;pRect(g,x-21,y-7,2,2,'#c8c8dc');g.globalAlpha=a0}
  if(p.bate>0)mgTonto(g,x,y-34);
  g.globalAlpha=1}
function crItem(g,o,x,y){switch(o.k){
  case'cone':pRect(g,x-3,y-1,8,2,'#b84a14');pRect(g,x-2,y-9,6,8,'#ff8a2a');pRect(g,x-1,y-11,4,2,'#ff8a2a');pRect(g,x-2,y-6,6,2,'#ffffff');pPix(g,x,y-12,'#ffd0a0');pRect(g,x+2,y-9,1,8,'#e06a18');break;
  case'barril':pRect(g,x-4,y-11,9,11,'#7a3a1a');pRect(g,x-3,y-11,7,11,'#b25a2a');pRect(g,x-3,y-11,2,11,'#d07a40');pRect(g,x-4,y-8,9,1,'#4a2410');pRect(g,x-4,y-3,9,1,'#4a2410');pRect(g,x-3,y-12,7,1,'#ffffff');break;
  case'poca':pOval(g,x,y-2,9,2,CP.i3);pOval(g,x,y-2,8,1,CP.i1);pPix(g,x-4,y-3,'#ffffff');pPix(g,x+3,y-2,'#ffffff');break;
  case'peixe':{const b=Math.round(Math.sin(tNow*5+o.x)*1.5);g.drawImage(PEIXE,x-5,y-14+b);if(Math.floor(tNow*4+o.x)%6===0){pPix(g,x-6,y-16,'#ffffff');pPix(g,x+5,y-13,'#ffffff')}break}
  case'caminhao':{pRect(g,x-17,y-21,26,18,'#1d1634');pRect(g,x-16,y-20,24,16,'#f4f0ff');pRect(g,x-16,y-20,24,2,'#ffffff');pRect(g,x-16,y-8,24,2,'#c8c4dc');pxText(g,'GELO',x-12,y-15,'#3f74e6');
    pRect(g,x+9,y-15,9,12,'#1d1634');pRect(g,x+10,y-14,8,10,'#e8455a');pRect(g,x+13,y-13,4,4,'#9fd8ff');pRect(g,x+10,y-14,8,1,'#ff7a8a');pRect(g,x+16,y-7,2,2,'#fff2a6');
    crRoda(g,x-10,y-3,CR.t*8);crRoda(g,x+12,y-3,CR.t*8);break}}}
function crFundo(){const oy=MJ.oy,top=oy+CR_FX[0]-16,[ceu,g]=mkC(W,H);
  pGradV(g,0,0,W,top,[[0,'#3a86ec'],[.6,'#8cc8ff'],[1,'#dff2ff']]);pRect(g,0,top,W,H-top,CP.s1);
  const[ser,g2]=mkC(512,top+2);const R=rng(81);let x=-20;while(x<540){const mw=70+R()*80,mh=26+R()*34;montanha(g2,x+mw/2,top,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.6}
  const[pin,g3]=mkC(320,top+4);const R2=rng(82);for(let x2=0;x2<320;x2+=6+R2()*14)pinheiro(g3,x2,top+2-R2()*3,11+R2()*14,Math.floor(R2()*9999));
  for(let x2=0;x2<320;x2+=60){pRect(g3,x2+20,top-28,2,26,CP.g3);pRect(g3,x2+16,top-30,10,3,CP.g2);pRect(g3,x2+17,top-29,3,1,'#fff2a6')}// postes
  // estrada (repete a cada 64px): asfalto, faixas tracejadas, guard-rail em cima e neve embaixo
  const ry0=oy+CR_FX[0]-12,ry1=oy+CR_FX[2]+6,[est,g4]=mkC(64,ry1-ry0+10);
  pRect(g4,0,0,64,ry1-ry0,'#4a4660');pDither(g4,0,0,64,ry1-ry0,'#4a4660','#55516c',.25);
  const R3=rng(83);for(let i=0;i<14;i++)pPix(g4,R3()*64,R3()*(ry1-ry0),'#3a3650');
  [CR_FX[0]+3,CR_FX[1]+3].forEach(fy=>{for(let x2=0;x2<64;x2+=32)pRect(g4,x2,oy+fy-ry0,18,1,'#fff2a6')});
  pRect(g4,0,0,64,2,'#2e2a42');pRect(g4,0,ry1-ry0-1,64,1,'#2e2a42');
  pRect(g4,0,ry1-ry0,64,10,CP.s1);pRect(g4,0,ry1-ry0,64,2,CP.s0);for(let x2=0;x2<64;x2+=4)pPix(g4,x2+(x2%8?1:3),ry1-ry0+3,CP.s2);
  const[gr,g5]=mkC(48,10);pRect(g5,0,3,48,3,'#c8c4dc');pRect(g5,0,3,48,1,'#ffffff');pRect(g5,0,6,48,1,'#8a86a0');for(let x2=4;x2<48;x2+=24){pRect(g5,x2,3,2,7,'#8a86a0')}pRect(g5,0,2,48,1,CP.s0);
  return{ceu,ser,pin,est,gr,ry0,top,W,H}}
function crDesenha(g,dt){
  if(W<=H){mgVira(g);return}
  if(!CR.bg||CR.bg.W!==W||CR.bg.H!==H)CR.bg=crFundo();
  const B=CR.bg,me=CR.me,ot=CR.ot,oy=MJ.oy,cam=me.d,X0=MJ.ox+70;
  g.drawImage(B.ceu,0,0);rcRepete(g,B.ser,-cam*.06,0);rcRepete(g,B.pin,-cam*.25,0);rcRepete(g,B.gr,-cam,B.ry0-10);rcRepete(g,B.est,-cam,B.ry0);
  // placas de metros
  for(let m=1000;m<20000;m+=1000){const sx=X0+(m-cam);if(sx<-20||sx>W+20)continue;pRect(g,sx,B.ry0-26,1,16,CP.g3);pRect(g,sx-10,B.ry0-33,21,8,'#2fa86e');pxTextC(g,(m/10)+'M',sx+1,B.ry0-31,'#ffffff')}
  // itens e carros, de trás (faixa 0) pra frente (faixa 2)
  for(let f=0;f<3;f++){const yy=oy+CR_FX[f];
    CR.itens.forEach(o=>{if(o.f!==f||o['p0']&&o.k==='peixe')return;const sx=Math.round(X0+(o.x-cam));if(sx<-30||sx>W+30)return;crItem(g,o,sx,yy)});
    if(Math.round(ot.y)===f){const sx=X0+(ot.d-cam);if(sx>-30&&sx<W+30)crCarro(g,1-myIdx(),Math.round(sx),Math.round(oy+CR_FX[0]+(CR_FX[1]-CR_FX[0])*ot.y),ot,true)}
    if(Math.round(me.y)===f)crCarro(g,myIdx(),X0,Math.round(oy+CR_FX[0]+(CR_FX[1]-CR_FX[0])*me.y),me,false)}
  // a dupla fora da tela: setinha com a distância
  {const sx=X0+(ot.d-cam);if(sx<-30||sx>W+30){const dir=sx>W?1:-1,ax=dir>0?W-10:10,ay=oy+CR_FX[1]-14,c=souAzul()?CP.pk2:CP.blu1;pRect(g,ax-4,ay-4,9,9,'#1d1634');pRect(g,ax-3,ay-3,7,7,c);pPix(g,ax+dir*2,ay,'#ffffff');pPix(g,ax+dir,ay-1,'#ffffff');pPix(g,ax+dir,ay+1,'#ffffff');pxTextC(g,Math.abs(Math.round((ot.d-me.d)/10))+'M',ax-dir*14,ay-2,'#ffffff','#1d1634')}}
  if(me.v>200)for(let i=0;i<4;i++){const y=oy+CR_FX[0]-8+i*9,x=((-tNow*700+i*131)%W+W)%W;pRect(g,x,y,14,1,'#ffffff99')}
  g.save();g.translate(MJ.ox,MJ.oy);mPartes(g,dt);mTextos(g,dt);g.restore();
  mgPlacar(g,MJ.me,MJ.ot,MJ.t);
  // tanque do turbo embaixo do teu placar
  const tx=W/2-62-15,ty=35;pRect(g,tx-1,ty-1,32,6,'#1d1634');pRect(g,tx,ty,30,4,'#3a2f6a');pRect(g,tx,ty,Math.round(30*me.turbo),4,me.turbo>.25?'#ffb050':CP.red1);pRect(g,tx,ty,Math.round(30*me.turbo),1,'#fff2a6');
  mgContagem(g,'SOBE E DESCE PRA DESVIAR · PEGA OS PEIXES');
}
MINI.car={start:crStart,tick:crTick,net:crNet};
