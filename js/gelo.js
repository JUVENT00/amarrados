// ===== CORRIDA NO GELO (minigame) =====
// Duas pistas de patinação: a de baixo é a tua, a de cima é da dupla. Toca IMPULSO quando o risquinho tá no verde
// (impulso perfeito), PULA os montes de neve e as rachaduras, passa nas flechas azuis pra ganhar turbo. Quem chegar primeiro ganha.
const RC={me:null,ot:null,obs:[],L:4200,bg:null,cpu:null,t:0,fimT:0};
const RC_PE=[AGY+8,AGY-14]; // onde pisa: [minha pista, pista da dupla]
const RC_ZONA=[.72,.92];     // parte verde do medidor
const rcJog=()=>({d:0,v:0,z:0,vz:0,med:0,tonto:0,feliz:0,t:0,fim:0,pulo:0,emp:0,tx:0});
function rcStart(){mgStart('race',90,{cls:'gelo',a:['IMPULSO','no verde'],b:['PULAR','os montinhos']});
  RC.me=rcJog();RC.ot=rcJog();RC.t=0;RC.fimT=0;MPART.length=0;MTXT.length=0;RC.cpu={prox:.5};RC.bg=null;
  // pista igual pros dois (mesma semente): montes de neve, rachaduras e flechas de turbo
  const R=rng(MSEED||7);RC.obs=[];let x=520;while(x<RC.L-260){const r=R();RC.obs.push({x,k:r<.42?'neve':r<.74?'buraco':'turbo'});x+=230+R()*230}}
function rcPasso(p,dt,toque,pula,eu){p.t+=dt;p.tonto=Math.max(0,p.tonto-dt);p.feliz=Math.max(0,p.feliz-dt);p.emp=Math.max(0,p.emp-dt);
  if(p.fim){p.v=Math.max(0,p.v-p.v*1.6*dt);p.d+=p.v*dt;return}
  // medidor anda sozinho (0 → 1 em 0,7s) e volta pro começo
  p.med+=dt/.7;if(p.med>1)p.med-=1;
  const chao=p.z<=0;
  if(toque&&chao&&p.tonto<=0){const m=p.med;let ganho,txt,cor;
    if(m>=RC_ZONA[0]&&m<=RC_ZONA[1]){ganho=42;txt='PERFEITO';cor='#5fe3c6'}else if(m>=RC_ZONA[0]-.17&&m<=RC_ZONA[1]+.05){ganho=24;txt='BOM';cor='#ffd84a'}else{ganho=9;txt='';cor=''}
    p.v=Math.min(250,p.v+ganho);p.med=0;p.emp=.18;
    if(eu){if(txt){mTexto(92+(Math.random()*10-5|0),RC_PE[0]-48,txt,cor);if(ganho>40)SFX.perfeito();else SFX.click()}else SFX.erro()}
    for(let i=0;i<4;i++)MPART.push({x:(eu?90:90+(p.d-RC.me.d))-6,y:RC_PE[eu?0:1],vx:-30-Math.random()*40,vy:-20-Math.random()*25,l:.35,c:'#ffffff',g:200})}
  if(pula&&chao&&p.tonto<=0){p.vz=150;p.pulo=1;if(eu)SFX.jump()}
  p.vz-=520*dt;p.z=Math.max(0,p.z+p.vz*dt);if(p.z<=0)p.vz=Math.max(0,p.vz);
  // gelo escorrega: perde velocidade devagar
  p.v=Math.max(0,p.v-(p.v*.33+6)*dt);p.d+=p.v*dt;
  // obstáculos (só quem tá no chão bate)
  RC.obs.forEach((o,i)=>{const passou=p.d>=o.x-4&&p.d<=o.x+10;if(!passou)return;const key='o'+i;if(p[key])return;
    if(o.k==='turbo'&&p.z<=2){p[key]=1;p.v=Math.min(270,p.v+70);if(eu){SFX.turbo();mTexto(92,RC_PE[0]-56,'TURBO!','#7fd8ff')}}
    else if(o.k!=='turbo'&&p.z<=3){p[key]=1;p.v*=.3;p.tonto=.8;if(eu){SFX.bate();vibra(50);mTexto(92,RC_PE[0]-48,'OPA!','#ff8fb5')}}
    else if(o.k!=='turbo'&&p.z>3)p[key]=1});
  if(p.d>=RC.L&&!p.fim){p.fim=RC.t;p.feliz=3}}
function rcTick(dt){
  const st=mgTempo(dt),g=ctx;tNow+=dt;const me=RC.me,ot=RC.ot,jogando=st==='jogo'||st==='fim';
  if(jogando&&!MJ.fim){RC.t+=dt;
    const toque=GIN.ac!==me.lac;me.lac=GIN.ac;const pula=GIN.bc!==me.lbc;me.lbc=GIN.bc;rcPasso(me,dt,toque,pula,true);
    if(mode==='solo')rcCpu(dt);else{const k=Math.min(1,dt*10);ot.tx+=ot.v*dt;ot.d+=(ot.tx-ot.d)*k;ot.t+=dt;ot.tonto=Math.max(0,ot.tonto-dt)}
    if(mode!=='solo'&&fn%3===0)mgSend({k:'p',d:Math.round(me.d),v:Math.round(me.v),z:Math.round(me.z),n:me.tonto>0?1:0,f:me.fim?+me.fim.toFixed(2):0});
    if(me.fim&&!RC.fimT){RC.fimT=RC.t;SFX.win();mTexto(92,RC_PE[0]-40,'CHEGOU!','#ffd84a')}
    // acaba quando os dois chegam, ou 8s depois do primeiro, ou no tempo
    const prim=Math.min(me.fim||1e9,ot.fim||1e9);if((me.fim&&ot.fim)||(prim<1e9&&RC.t-prim>8)||st==='fim')rcFim()}
  else{me.lac=GIN.ac;me.lbc=GIN.bc}
  rcDesenha(g,dt)}
function rcFim(){const me=RC.me,ot=RC.ot,a=me.fim,b=ot.fim,ganhei=a&&(!b||a<b),f=t=>t?t.toFixed(1)+'s':'não chegou';
  MJ.me=Math.round(me.d/10);MJ.ot=Math.round(ot.d/10);
  mgAcabou(ganhei?'VOCÊ GANHOU!':(!a&&!b)?(me.d>=ot.d?'VOCÊ GANHOU!':'A DUPLA GANHOU!'):'A DUPLA GANHOU!','Você: '+f(a)+'<br>Dupla: '+f(b),ganhei||(!a&&!b&&me.d>=ot.d))}
// computador: acerta o verde na maioria das vezes e pula quase sempre na hora
function rcCpu(dt){const p=RC.ot,c=RC.cpu,me=RC.me;let toque=false,pula=false;
  const bom=.6+(me.d>p.d+60?.18:0)-(p.d>me.d+120?.2:0);
  if(p.med>=RC_ZONA[0]&&p.med<=RC_ZONA[1]&&!c.dec){c.dec=1;toque=Math.random()<bom}
  if(p.med<.3)c.dec=0;
  if(!toque&&p.med>.97&&Math.random()<.5)toque=true;
  RC.obs.forEach(o=>{if(o.k==='turbo'||o.cpu)return;const falta=o.x-p.d;if(falta>0&&falta<p.v*.3+8){o.cpu=1;if(Math.random()<.86)pula=true}});
  rcPasso(p,dt,toque,pula,false)}
function rcNet(d){const o=RC.ot;if(!o)return;if(d.k==='p'){o.tx=d.d;o.v=d.v;o.z=d.z;if(d.n&&o.tonto<=0)o.tonto=.5;if(d.f&&!o.fim){o.fim=d.f;o.feliz=3}}}

// ---------- desenho ----------
function rcCamadas(){const W2=W,H2=H,oy=MJ.oy,top=oy+AGY-40;
  const[ceu,g]=mkC(W2,H2);pGradV(g,0,0,W2,top,[[0,'#3a86ec'],[.6,'#8cc8ff'],[1,'#dff2ff']]);pRect(g,0,top,W2,H2-top,CP.s1);
  // serras (andam devagar), repetidas
  const[ser,g2]=mkC(512,top+4);const R=rng(61);let x=-20;while(x<540){const mw=70+R()*80,mh=30+R()*40;montanha(g2,x+mw/2,top+2,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.6}
  // pinheiros e cerquinha com público (andam mais rápido)
  const[pin,g3]=mkC(384,top+8);const R2=rng(62);for(let x2=0;x2<384;x2+=7+R2()*12)pinheiro(g3,x2,top+4-R2()*3,12+R2()*14,Math.floor(R2()*9999));
  // torcida: cerca de madeira, bonecos de neve torcendo e varal de bandeirinhas preso em postes altos
  const[pub,g4]=mkC(256,36),cores=[CP.red1,CP.y1,CP.blu1,CP.p1,CP.pk2];
  [[34,0],[100,1],[164,2],[226,3]].forEach(([bx,k])=>{boneco(g4,bx,35);if(k%2){pRect(g4,bx-11,17,2,6,CP.w3);pRect(g4,bx-12,15,4,3,cores[k])}else{pRect(g4,bx+10,15,2,6,CP.w3);pRect(g4,bx+9,13,4,3,cores[k+1])}});
  for(let x2=4;x2<256;x2+=16){pRect(g4,x2,23,2,12,CP.w2);pPix(g4,x2,23,CP.w1);pRect(g4,x2,22,2,1,CP.s0)}
  pRect(g4,0,26,256,2,CP.w2);pRect(g4,0,26,256,1,CP.w1);pRect(g4,0,31,256,2,CP.w2);pRect(g4,0,31,256,1,CP.w1);pRect(g4,0,25,256,1,CP.s0);
  const postes=[60,188];
  [[-68,60],[60,188],[188,316]].forEach(([a,b])=>{for(let x2=a;x2<=b;x2++){if(x2<0||x2>255)continue;const t=(x2-a)/(b-a),y=Math.round(4+Math.sin(t*Math.PI)*6);pPix(g4,x2,y,'#5a4a7a');
    const k=Math.floor((x2-a)/6);if((x2-a)%6===2&&x2-a>3&&b-x2>3){const c=cores[(k+(a<0?3:0))%5];pRect(g4,x2-1,y+1,3,2,c);pPix(g4,x2,y+3,c)}}});
  postes.forEach(px=>{pRect(g4,px-1,2,3,33,CP.w3);pRect(g4,px,2,1,33,CP.w2);pRect(g4,px-2,1,5,2,CP.s0);pPix(g4,px,0,CP.y1)});
  // textura da pista de gelo (repete a cada 256px)
  const[gel,g5]=mkC(256,52);pRect(g5,0,0,256,52,CP.i1);pDither(g5,0,0,256,4,CP.i0,CP.i1,.5);
  const R3=rng(63);for(let i=0;i<40;i++){const yy=3+R3()*46|0,xx=R3()*256|0,l=6+R3()*30|0;pRect(g5,xx,yy,l,1,R3()<.6?CP.i0:CP.i2)}
  for(let x2=0;x2<256;x2+=16)pRect(g5,x2,25,9,1,'#ffffffcc'); // risca do meio
  pRect(g5,0,0,256,1,CP.s0);pRect(g5,0,51,256,1,CP.i3);
  return{ceu,ser,pin,pub,gel,W:W2,H:H2}}
function rcRepete(g,img,x,y){const w=img.width;let sx=((x%w)+w)%w-w;for(;sx<W;sx+=w)g.drawImage(img,Math.round(sx),y)}
function rcObs(g,o,sx,pe){if(o.k==='neve'){monteNeve(g,sx+6,pe+2,8,6,o.x%97);pPix(g,sx+3,pe-4,'#ffffff')}
  else if(o.k==='buraco'){pOval(g,sx+6,pe,9,2,CP.i3);pOval(g,sx+6,pe,7,1,'#123a6a');pPix(g,sx-1,pe-1,CP.i0);pPix(g,sx+13,pe+1,CP.i0);pLine(g,sx-4,pe+1,sx-1,pe,CP.i3);pLine(g,sx+13,pe,sx+17,pe-1,CP.i3)}
  else{const a=Math.floor(tNow*6)%3;for(let k=0;k<3;k++){const xx=sx+k*5,c=k===a?'#ffffff':'#3fa2ff';pLine(g,xx,pe-3,xx+3,pe,c);pLine(g,xx,pe+3,xx+3,pe,c)}}}
function rcDesenha(g,dt){
  if(W<=H){mgVira(g);return}
  if(!RC.bg||RC.bg.W!==W||RC.bg.H!==H)RC.bg=rcCamadas();
  const B=RC.bg,me=RC.me,ot=RC.ot,oy=MJ.oy,cam=me.d,X0=MJ.ox+90,top=oy+AGY-40,PE=[oy+RC_PE[0],oy+RC_PE[1]];
  g.drawImage(B.ceu,0,0);rcRepete(g,B.ser,-cam*.08,0);rcRepete(g,B.pin,-cam*.3,0);rcRepete(g,B.pub,-cam,top-28);
  rcRepete(g,B.gel,-cam,oy+AGY-34);pRect(g,0,oy+AGY+18,W,H,CP.s1);pDither(g,0,oy+AGY+18,W,3,CP.s0,CP.s1,.4);
  // placas de distância e chegada
  for(let m=500;m<RC.L;m+=500){const sx=X0+(m-cam);if(sx<-20||sx>W+20)continue;pRect(g,sx,top-12,2,18,CP.g3);pPix(g,sx,top-12,CP.g1);pRect(g,sx-10,top-20,21,9,'#1d1634');pRect(g,sx-9,top-19,19,7,CP.blu2);pRect(g,sx-9,top-19,19,1,CP.blu0);pxTextC(g,(m/10)+'M',sx+1,top-18,'#ffffff')}
  {const sx=X0+(RC.L-cam);if(sx>-40&&sx<W+40){for(let y=oy+AGY-34;y<oy+AGY+18;y+=3)for(let k=0;k<2;k++)pRect(g,sx+k*3,y,3,3,((y/3|0)+k)%2?'#1d1634':'#ffffff');
    [sx-22,sx+24].forEach(px=>{pRect(g,px,top-30,3,37,CP.g3);pRect(g,px+1,top-30,1,37,CP.g1);pRect(g,px-1,top+5,5,2,CP.g3)});
    pRect(g,sx-25,top-39,54,12,'#1d1634');pRect(g,sx-24,top-38,52,10,CP.red2);pRect(g,sx-24,top-38,52,1,CP.red0);pxTextC(g,'CHEGADA',sx+2,top-35,'#ffffff');
    if(!LEVE())for(let k=0;k<6;k++){const a=tNow*3+k,px=Math.round(sx+2+Math.cos(a)*26),py=Math.round(top-44+Math.sin(a*1.7)*3);if(Math.sin(tNow*5+k)>0)pPix(g,px,py,[CP.y1,CP.pk1,CP.i1][k%3])}}}
  // obstáculos nas duas pistas
  RC.obs.forEach(o=>{const sx=X0+(o.x-cam);if(sx<-30||sx>W+30)return;rcObs(g,o,sx,PE[1]);rcObs(g,o,sx,PE[0])});
  // bichos: a dupla (pista de cima) e tu
  const ia=myIdx(),ib=1-ia,est=p=>p.tonto>0?'fall':p.z>0?(p.vz>0?'jump':'fall'):p.fim&&p.v<20?'happy':p.v>8?'walk':'idle';
  const ox2=X0+(ot.d-cam);
  if(ox2>-20&&ox2<W+20){mgBicho(g,ib,ox2,PE[1],1,est(ot),ot.t*(.5+ot.v/150),ot.z);if(ot.tonto>0)mgTonto(g,ox2,PE[1]-27)}
  else{const dir=ox2>W?1:-1,ax=dir>0?W-10:10,ay=PE[1]-12,c=souAzul()?CP.pk2:CP.blu1;pRect(g,ax-4,ay-4,9,9,'#1d1634');pRect(g,ax-3,ay-3,7,7,c);pPix(g,ax+dir*2,ay,'#ffffff');pPix(g,ax+dir,ay-1,'#ffffff');pPix(g,ax+dir,ay+1,'#ffffff');
    pxTextC(g,Math.abs(Math.round((ot.d-me.d)/10))+'M',ax-dir*14,ay-2,'#ffffff','#1d1634')}
  if(me.v>150)for(let i=0;i<3;i++){const y=PE[0]-6-i*7,x=((-tNow*500+i*97)%W+W)%W;pRect(g,x,y,10,1,'#ffffff88')}
  mgBicho(g,ia,X0,PE[0],1,est(me),me.t*(.5+me.v/150),me.z,me.emp>0?.25:0);if(me.tonto>0)mgTonto(g,X0,PE[0]-27);
  // medidor do impulso em cima do teu bicho
  if(!me.fim){const L=40,mx=X0-20,my=PE[0]-37-Math.round(me.z);pRect(g,mx-1,my-1,L+2,7,'#1d1634');pRect(g,mx,my,L,5,CP.red2);pRect(g,mx+Math.round(L*(RC_ZONA[0]-.17)),my,Math.round(L*.22),5,CP.y2);
    pRect(g,mx+Math.round(L*RC_ZONA[0]),my,Math.round(L*(RC_ZONA[1]-RC_ZONA[0])),5,'#2fd39a');pRect(g,mx,my,L,1,'#ffffff44');const mk=mx+Math.round(me.med*(L-1));pRect(g,mk-1,my-2,3,9,'#1d1634');pRect(g,mk,my-1,1,7,'#ffffff')}
  g.save();g.translate(MJ.ox,MJ.oy);mPartes(g,dt);mTextos(g,dt);g.restore();
  // topo: barra de progresso com os dois e o relógio
  const bx=W/2-80,by=8;pRect(g,bx-2,by-2,164,12,'#1d1634');pRect(g,bx,by,160,8,'#3a2f6a');for(let k=0;k<4;k++)pRect(g,bx+156+(k%2)*2,by+(k>>1)*4,2,4,k%3?'#ffffff':'#1d1634');
  [[ot,souAzul()?CP.pk2:CP.blu1],[me,souAzul()?CP.blu1:CP.pk2]].forEach(([p,c])=>{const px=bx+Math.round(Math.min(1,p.d/RC.L)*152);pRect(g,px,by-1,6,10,'#1d1634');pRect(g,px+1,by,4,8,c)});
  pxTextC(g,'VOCÊ',bx-16,by+1,'#ffffff','#1d1634');
  const tt=RC.t.toFixed(1)+'s';pRect(g,W/2-20,by+14,40,11,'#1d1634');pxTextC(g,tt,W/2,by+17,'#ffffff');
  mgContagem(g,'TOCA IMPULSO NO VERDE · PULA OS MONTES');
}
MINI.race={start:rcStart,tick:rcTick,net:rcNet};
