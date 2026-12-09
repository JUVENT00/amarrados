// ===== GUERRA DE NEVE (minigame) =====
// Cada um no seu forte. Segura BOLA pra encher a força e solta pra jogar (a bola faz curva). ABAIXA atrás do muro pra se proteger.
// 60 segundos, quem acertar mais boladas ganha. Sozinho: o forte da direita é do computador.
const SN={me:null,ot:null,bolas:[],bg:null,cpu:null,neve:[]};
const SN_GY=AGY,SN_WX=112,SN_ZONA=[16,100],SN_G=300,SN_ANG=45*Math.PI/180,SN_V=[122,193];
const BOLA=pxSprite([".ww.","wwwb","wwbb",".bb."],{w:'#ffffff',b:'#c4d0f0'});
const snJog=(x,face)=>({x,tx:x,face,duck:false,carga:0,carr:false,tc:0,cool:0,ammo:3,rel:0,tonto:0,feliz:0,t:0,mv:0,jogou:0});
function snStart(){mgStart('snow',60,{cls:'neve',a:['BOLA','segura e solta'],b:['ABAIXA','se protege']});
  SN.me=snJog(52,1);SN.ot=snJog(AW-52,-1);SN.bolas=[];MPART.length=0;MTXT.length=0;
  SN.cpu={prox:2.2,alvo:AW-60,troca:0,mira:null};SN.bg=null}
// bola sai da mão do bicho
function snJoga(p,carga,meu){const v=SN_V[0]+SN_V[1]*carga,b={x:p.x+6*p.face,y:SN_GY-18,vx:Math.cos(SN_ANG)*v*p.face,vy:-Math.sin(SN_ANG)*v,dono:meu?0:1};
  SN.bolas.push(b);p.ammo--;p.cool=.35;p.jogou=.25;SFX.joga();if(meu)mgSend({k:'b',x:+b.x.toFixed(1),y:+b.y.toFixed(1),vx:+b.vx.toFixed(1),vy:+b.vy.toFixed(1)});return b}
// onde a bola cruza a altura do peito do alvo (pro computador mirar)
function snOndeCai(x0,face,carga,altura){let x=x0+6*face,y=SN_GY-18;const v=SN_V[0]+SN_V[1]*carga;let vx=Math.cos(SN_ANG)*v*face,vy=-Math.sin(SN_ANG)*v;
  for(let i=0;i<300;i++){vy+=SN_G/60;x+=vx/60;y+=vy/60;if(vy>0&&y>=altura)return x}return x}
function snProtegido(p,meu){const wx=meu?SN_WX:AW-SN_WX;return p.duck&&Math.abs(p.x-wx)<26}
function snPasso(p,dt,meu){p.t+=dt;p.cool=Math.max(0,p.cool-dt);p.tonto=Math.max(0,p.tonto-dt);p.feliz=Math.max(0,p.feliz-dt);p.jogou=Math.max(0,p.jogou-dt);
  if(p.ammo<3){p.rel+=dt;if(p.rel>=.9){p.rel=0;p.ammo++}}else p.rel=0}

function snTick(dt){
  const st=mgTempo(dt),g=ctx;tNow+=dt;if(st==='vira'){mgVira(g);return}
  const me=SN.me,ot=SN.ot,jogando=st==='jogo';
  snPasso(me,dt,true);snPasso(ot,dt,false);
  // ---- eu ----
  if(jogando&&me.tonto<=0){
    me.duck=!!GIN.b&&!me.carr;
    let mv=0;if(!me.duck){if(GIN.l)mv-=1;if(GIN.r)mv+=1}
    me.x=Math.max(SN_ZONA[0],Math.min(SN_ZONA[1],me.x+mv*(me.carr?30:62)*dt));me.mv=mv?1:0;
    if(GIN.a&&!me.carr&&!me.duck&&me.ammo>0&&me.cool<=0){me.carr=true;me.tc=0}
    if(me.carr){me.tc+=dt;me.carga=(1-Math.cos(me.tc*4.4))/2;if(!GIN.a){snJoga(me,me.carga,true);me.carr=false;me.carga=0}}
  }else{me.carr=false;me.carga=0;me.mv=0;if(me.tonto>0)me.duck=false}
  // ---- a dupla ----
  if(mode==='solo'){if(jogando)snCpu(dt);else{ot.mv=0;ot.carr=false}}
  else{const k=Math.min(1,dt*12);ot.mv=Math.abs(ot.tx-ot.x)>.6?1:0;ot.x+=(ot.tx-ot.x)*k}
  if(mode!=='solo'&&fn%3===0&&MJ.cd<=.4)mgSend({k:'p',x:+me.x.toFixed(1),d:me.duck?1:0,c:me.carr?1:0,g:+me.carga.toFixed(2),z:me.tonto>0?1:0});
  // ---- bolas ----
  for(let i=SN.bolas.length-1;i>=0;i--){const b=SN.bolas[i];b.vy+=SN_G*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;let fim=false;
    if(Math.random()<dt*20)MPART.push({x:b.x,y:b.y+1,vx:0,vy:0,l:.18,c:'#e8eeff',g:0});
    // muro
    [SN_WX,AW-SN_WX].forEach(wx=>{if(!fim&&Math.abs(b.x-wx)<8&&b.y>SN_GY-15){fim=true;mPuff(b.x,b.y,8,'#ffffff',50,20,.4)}});
    // bichos
    const alvo=b.dono===0?ot:me,meuAlvo=b.dono===1;
    if(!fim&&alvo.tonto<=0&&Math.abs(b.x-alvo.x)<7&&b.y>SN_GY-(alvo.duck?11:21)&&b.y<SN_GY+1&&!snProtegido(alvo,meuAlvo)){fim=true;
      mPuff(b.x,b.y,14,'#ffffff',70,30,.5);SFX.neve();
      if(meuAlvo){me.tonto=.75;MJ.ot++;ot.feliz=.9;vibra(45);mTexto(me.x,SN_GY-34,'AI!','#ff8fb5');mgSend({k:'ai'})}
      else if(mode==='solo'){ot.tonto=.75;MJ.me++;me.feliz=.9;mTexto(ot.x,SN_GY-34,'+1','#ffd84a')}
      else{ot.tonto=.5}}
    if(!fim&&b.y>=SN_GY){fim=true;mPuff(b.x,SN_GY,6,'#ffffff',40,15,.35)}
    if(fim||b.x<-30||b.x>AW+30)SN.bolas.splice(i,1)}
  if(st==='fim')mgResultado('snow','boladas');
  snDesenha(g,dt);
}
// computador: anda pelo forte, desvia (às vezes) e joga mirando em ti com um errinho
function snCpu(dt){const c=SN.cpu,p=SN.ot,me=SN.me;if(p.tonto>0){p.carr=false;p.mv=0;return}
  c.troca-=dt;if(c.troca<=0){c.troca=1.4+Math.random()*1.8;c.alvo=AW-SN_ZONA[1]+Math.random()*(SN_ZONA[1]-SN_ZONA[0])}
  // bola vindo? decide uma vez por bola se desvia
  let perigo=false;SN.bolas.forEach(b=>{if(b.dono!==0||b.vista)return;
    let x=b.x,y=b.y,vx=b.vx,vy=b.vy;for(let i=0;i<200&&y<SN_GY-10;i++){vy+=SN_G/60;x+=vx/60;y+=vy/60}
    if(Math.abs(x-p.x)<16){b.vista=true;if(Math.random()<.55){b.desvia=true}}});
  SN.bolas.forEach(b=>{if(b.desvia&&b.dono===0)perigo=true});
  p.duck=false;
  if(perigo){if(Math.abs(p.x-(AW-SN_WX))<28)p.duck=true;else c.alvo=p.x+(p.x<AW-60?-30:30)}
  let mv=0;if(!p.duck&&!p.carr&&Math.abs(c.alvo-p.x)>3)mv=Math.sign(c.alvo-p.x);
  p.x=Math.max(AW-SN_ZONA[1],Math.min(AW-SN_ZONA[0],p.x+mv*48*dt));p.mv=mv?1:0;
  c.prox-=dt;
  if(!p.carr&&c.prox<=0&&p.ammo>0&&!p.duck){let melhor=.5,erro=1e9;for(let k=0;k<=50;k++){const q=k/50,x=snOndeCai(p.x,-1,q,SN_GY-10),e=Math.abs(x-me.x);if(e<erro){erro=e;melhor=q}}
    c.mira=Math.max(0,Math.min(1,melhor+(Math.random()-.5)*.16));p.carr=true;p.tc=0}
  if(p.carr){p.tc+=dt;p.carga=Math.min(c.mira,p.tc*1.6);if(p.carga>=c.mira){snJoga(p,c.mira,false);p.carr=false;p.carga=0;c.prox=1+Math.random()*1.3}}}
function snNet(d){const ot=SN.ot;if(!ot)return;
  if(d.k==='p'){ot.tx=AW-d.x;ot.duck=!!d.d;ot.carr=!!d.c;ot.carga=d.g||0;if(d.z&&ot.tonto<=0)ot.tonto=.4}
  else if(d.k==='b'){SN.bolas.push({x:AW-d.x,y:d.y,vx:-d.vx,vy:d.vy,dono:1});SFX.joga()}
  else if(d.k==='ai'){MJ.me++;SN.me.feliz=.9;mTexto(ot.x,SN_GY-34,'+1','#ffd84a')}}

// ---------- desenho ----------
function snFundo(){const[c,g]=mkC(W,H),ox=MJ.ox,oy=MJ.oy,gy=oy+SN_GY,hz=gy-34,R=rng(41);
  pGradV(g,0,0,W,hz,[[0,'#3a86ec'],[.55,'#86c4ff'],[1,'#dcf1ff']]);
  // sol e nuvenzinhas
  pOval(g,W-46,24,10,10,'#fff6c8');pOval(g,W-46,24,7,7,'#fffbe6');
  [[40,30],[150,18],[250,36]].forEach(([x,y],i)=>{const S=shp(36,12);sOval(S,10,8,9,4,6);sOval(S,20,6,10,5,6);sOval(S,28,8,7,4,6);g.drawImage(sBake(S),ox+x-18,y)});
  let x=-30;while(x<W+40){const mw=80+R()*80,mh=34+R()*36;montanha(g,x+mw/2,hz+2,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.6}
  for(let x2=0;x2<W;x2+=5+R()*11)pinheiro(g,x2,hz+3-R()*4,11+R()*15,Math.floor(R()*9999));
  // campo de neve
  pRect(g,0,hz,W,H-hz,CP.s1);pDither(g,0,hz,W,4,CP.s0,CP.s1,.5);
  for(let i=0;i<90;i++){const yy=hz+5+R()*(H-hz-5),xx=R()*W,l=2+R()*(4+(yy-hz)*.08);pRect(g,xx,yy,l,1,R()<.5?CP.s2:CP.s0)}
  for(let i=0;i<26;i++){const xx=R()*W,yy=gy+4+R()*(H-gy-6);pPix(g,xx,yy,CP.s3);pPix(g,xx+2,yy+1,CP.s3)}
  // montinhos no meio (terra de ninguém)
  monteNeve(g,ox+AW/2-24,gy+3,22,6,11);monteNeve(g,ox+AW/2+20,gy+2,16,5,13);monteNeve(g,ox+AW/2-2,hz+10,30,6,5);
  // iglu de cada lado (lá atrás)
  [[ox-6,1],[ox+AW+6,-1]].forEach(([ix,d])=>{const S=shp(54,30);sOval(S,27,30,26,26,6);g.globalAlpha=.25;pOval(g,ix+d*4,gy,30,3,CP.s4);g.globalAlpha=1;comContorno(g,sBake(S),ix-27,gy-30,CP.s3);
    for(let k=1;k<4;k++){const yy=gy-k*7,hw=Math.round(26*Math.sqrt(Math.max(0,1-((k*7)/26)**2)));pRect(g,ix-hw+2,yy,hw*2-4,1,CP.s2)}
    for(let k=0;k<4;k++)for(let j=0;j<5;j++){const yy=gy-3-k*7,xx=ix-20+j*9+(k%2)*4;if(Math.abs(xx-ix)<24-k*4)pRect(g,xx,yy-4,1,4,CP.s2)}
    pOval(g,ix+d*14,gy-5,6,6,CP.s3);pRect(g,ix+d*14-6,gy-5,13,5,CP.s3);pOval(g,ix+d*14,gy-4,4,5,'#2a2f5e');pRect(g,ix+d*14-4,gy-4,9,4,'#2a2f5e')});
  // muros de bloco de neve (o teu na esquerda) e bandeiras com a cor de cada um
  const minha=souAzul()?[CP.blu1,CP.blu0,CP.blu2]:[CP.pk2,CP.pk1,CP.pk3],dela=souAzul()?[CP.pk2,CP.pk1,CP.pk3]:[CP.blu1,CP.blu0,CP.blu2];
  [[SN_WX,minha,1],[AW-SN_WX,dela,-1]].forEach(([wx,cor,d])=>{const S=shp(26,22);sRect(S,1,5,24,17,6);for(let i=1;i<24;i+=6)sRect(S,i,1,4,5,6);
    g.globalAlpha=.3;pOval(g,ox+wx+3,gy+1,16,3,CP.s4);g.globalAlpha=1;comContorno(g,sBake(S),ox+wx-13,gy-21,CP.s4);
    for(let row=0;row<4;row++){const yy=gy-16+row*4;pRect(g,ox+wx-11,yy,23,1,CP.s2);for(let xx=ox+wx-10+(row%2?3:0);xx<ox+wx+12;xx+=6)pRect(g,xx,yy+1,1,3,CP.s2)}
    for(let i=1;i<24;i+=6)pRect(g,ox+wx-13+i,gy-21,4,1,'#ffffff');
    const fx=ox+wx-d*9;pRect(g,fx,gy-40,1,22,CP.g3);pRect(g,fx+1,gy-40,1,22,CP.g1);
    const fl=d>0?fx+2:fx-8;pRect(g,fl,gy-40,7,5,cor[0]);pRect(g,fl,gy-40,7,1,cor[1]);pRect(g,fl,gy-36,7,1,cor[2]);pPix(g,fx,gy-42,CP.y1)});
  // montinho de bolas prontas atrás de cada um
  [[30],[AW-30]].forEach(([bx])=>{for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const x=ox+bx-6+j*6+i*3,y=gy-3-i*5;pOval(g,x,y,3,3,CP.s3);pOval(g,x,y,2,2,'#ffffff');pPix(g,x+1,y+1,CP.s2);pPix(g,x-1,y-1,'#ffffff')}});
  return c}
function snBicho(g,p,idx,meu){const x=MJ.ox+p.x,y=MJ.oy+SN_GY,dir=p.face;
  let est='idle',sq=0;if(p.tonto>0)est='fall';else if(p.duck){est='grab';sq=.35}else if(p.carr)est='jump';else if(p.feliz>0)est='happy';else if(p.mv)est='walk';
  mgBicho(g,idx,x,y,dir,est,p.t,0,sq);
  if(p.carr){const bx=Math.round(x-dir*3-2),by=y-30;g.drawImage(BOLA,bx,by)}
  if(p.tonto>0)mgTonto(g,x,y-27);
  // força (barrinha do lado)
  if(p.carr&&meu){const bx=Math.round(x-dir*14-1),by=y-26,h=Math.round(p.carga*20);pRect(g,bx-1,by-1,5,22,'#1d1634');pRect(g,bx,by,3,20,'#3a2f6a');
    pRect(g,bx,by+20-h,3,h,p.carga>.75?CP.red1:p.carga>.45?CP.y1:'#5fe3c6');pRect(g,bx,by+20-h,3,1,'#ffffff')}}
function snDesenha(g,dt){
  if(W<=H){mgVira(g);return}
  if(!SN.bg||SN.bg.width!==W||SN.bg.height!==H||SN.bg.az!==souAzul()){SN.bg=snFundo();SN.bg.az=souAzul()}
  g.drawImage(SN.bg,0,0);const ox=MJ.ox,oy=MJ.oy;
  // dica da mira: pontinhos do começo da curva
  const me=SN.me;if(me.carr){const v=SN_V[0]+SN_V[1]*me.carga;let x=me.x+6,y=SN_GY-18,vx=Math.cos(SN_ANG)*v,vy=-Math.sin(SN_ANG)*v;
    for(let i=1;i<=9;i++){for(let k=0;k<3;k++){vy+=SN_G/60;x+=vx/60;y+=vy/60}if(i%2)pPix(g,ox+x,oy+y,'#ffffffcc')}}
  const ia=myIdx(),ib=1-ia;snBicho(g,SN.ot,ib,false);snBicho(g,me,ia,true);
  SN.bolas.forEach(b=>{g.globalAlpha=.25;pRect(g,ox+b.x-1,oy+SN_GY,3,1,'#1d1634');g.globalAlpha=1;g.drawImage(BOLA,Math.round(ox+b.x-2),Math.round(oy+b.y-2))});
  g.save();g.translate(ox,oy);mPartes(g,dt);mTextos(g,dt);g.restore();
  // flocos caindo
  SNOW_H.forEach((s,i)=>{if(i%2)return;s.y+=s.v*dt;s.x+=Math.sin(tNow+s.o)*6*dt;if(s.y>H){s.y=-2;s.x=Math.random()*W}pRect(g,((s.x%W)+W)%W,s.y,s.s,s.s,'#ffffffcc')});
  mgPlacar(g,MJ.me,MJ.ot,MJ.t);
  // munição: bolinhas embaixo do teu placar
  for(let i=0;i<3;i++){const x=W/2-62-7+i*6;if(i<me.ammo)g.drawImage(BOLA,x,35);else pRect(g,x+1,36,2,2,'#ffffff55')}
  mgContagem(g,'SEGURA BOLA E SOLTA PRA JOGAR');
}
MINI.snow={start:snStart,tick:snTick,net:snNet};
