// ===== KART (corrida com a câmera atrás do kart, chão em perspectiva: cada linha da tela estica a pista vista de cima) =====
// O chão é uma imagem da pista vista de cima; a cada quadro cada linha da tela é "esticada" conforme a distância (fica parecendo 3D).
// Árvores, peixes e karts são figurinhas que crescem quando chegam perto. 3 voltas. Sozinho: tu + 3 bichos do computador.
// Online: tu e a dupla (sem computador). Derrapagem: segura DERRAPA virando → faísca azul, depois laranja → solta = turbo.
const KT={on:false,karts:[],s:[],N:0,map:null,cls:null,tex:null,mip:null,bg:null,off:null,spr:{},pinhos:[],peixes:[],deco:[],t:0,cd:0,fim:false};
const KT_M=640,KT_RW=40,KT_VOLTAS=3;
const KT_PTS=[[270,563],[342,568],[474,556],[558,520],[588,448],[570,376],[510,340],[438,352],[378,376],[318,352],[294,292],[330,232],[414,208],[498,184],[546,136],[510,88],[426,82],[318,100],[222,124],[150,172],[108,256],[102,352],[120,448],[150,520],[210,556]];
const KT_CPU_COR=['#2fb37a','#ff8a2a','#9a5ae0'];
const ktCam={x:0,y:0,a:0};
const angN=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a};

// ---------- pista: caminho suave pelos pontos (Catmull-Rom), um ponto a cada ~2 unidades ----------
function ktCaminho(){const P=KT_PTS,n=P.length,out=[];
  for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n],seg=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),k=Math.max(2,Math.round(seg/2));
    for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t,f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);out.push({x:f(p0[0],p1[0],p2[0],p3[0]),y:f(p0[1],p1[1],p2[1],p3[1])})}}
  out.forEach((p,i)=>{const q=out[(i+1)%out.length],r=out[(i-1+out.length)%out.length],dx=q.x-r.x,dy=q.y-r.y,m=Math.hypot(dx,dy)||1;p.tx=dx/m;p.ty=dy/m});
  KT.s=out;KT.N=out.length}
// ---------- textura do chão (pista vista de cima) e mapa de tipo de chão ----------
// tipo: 0 neve fofa (lento), 1 pista, 2 zebra, 3 turbo
function ktTextura(){const M=KT_M,[c,g]=mkC(M,M),cls=new Uint8Array(M*M),R=rng(77);
  // neve com brilhinho
  pRect(g,0,0,M,M,'#e4ecfb');for(let i=0;i<9000;i++){const x=R()*M|0,y=R()*M|0;pPix(g,x,y,R()<.5?'#d3ddf3':'#f4f8ff')}
  for(let i=0;i<40;i++){const x=R()*M,y=R()*M;pOval(g,x,y,8+R()*14,3+R()*5,'#d8e2f6')}
  const disco=(x,y,r,cor,k)=>{const xi=Math.round(x),yi=Math.round(y),ri=Math.ceil(r);g.fillStyle=cor;
    for(let dy=-ri;dy<=ri;dy++){const hw=Math.floor(Math.sqrt(Math.max(0,r*r-dy*dy)));g.fillRect(xi-hw,yi+dy,hw*2+1,1);if(k!=null){const yy=yi+dy;if(yy<0||yy>=M)continue;for(let xx=Math.max(0,xi-hw);xx<=Math.min(M-1,xi+hw);xx++)cls[yy*M+xx]=Math.max(cls[yy*M+xx],k)}}};
  // borda de neve batida, zebra vermelha e branca nas beiradas, depois o asfalto por cima
  KT.s.forEach(p=>disco(p.x,p.y,KT_RW/2+6,'#c9d3ec'));
  KT.s.forEach((p,i)=>disco(p.x,p.y,KT_RW/2+3,Math.floor(i/4)%2?'#ffffff':'#e8455a',2));
  KT.s.forEach(p=>disco(p.x,p.y,KT_RW/2,'#56537a',1));
  // textura do asfalto
  for(let i=0;i<14000;i++){const x=R()*M|0,y=R()*M|0;if(cls[y*M+x]===1)pPix(g,x,y,R()<.5?'#625f88':'#4c4970')}
  // marquinhas de pneu nas curvas e faixa pontilhada no meio
  KT.s.forEach((p,i)=>{if(i%10<5)pPix(g,p.x,p.y,'#8a87ac')});
  // linha de chegada (xadrez) no começo
  const p0=KT.s[0],nx=-p0.ty,ny=p0.tx;
  for(let u=-4;u<4;u++)for(let v=-KT_RW/2;v<KT_RW/2;v++){const x=Math.round(p0.x+p0.tx*u+nx*v),y=Math.round(p0.y+p0.ty*u+ny*v);pPix(g,x,y,(Math.floor((u+4)/2)+Math.floor((v+40)/3))%2?'#1d1634':'#ffffff')}
  // placas de turbo (flechas amarelas) em 4 retas
  KT.turbos=[.07,.36,.6,.82].map((f,k)=>{const i=Math.floor(f*KT.N),p=KT.s[i],off=(k%2?1:-1)*8;return{i,x:p.x-p.ty*off,y:p.y+p.tx*off,tx:p.tx,ty:p.ty}});
  KT.turbos.forEach(t=>{for(let u=-8;u<=8;u++)for(let v=-8;v<=8;v++){const x=Math.round(t.x+t.tx*u-t.ty*v),y=Math.round(t.y+t.ty*u+t.tx*v);if(x<0||y<0||x>=M||y>=M)continue;
    const ch=((u+20+Math.abs(v)*.9)%7);pPix(g,x,y,Math.abs(v)>=7||Math.abs(u)>=8?'#b8580e':ch<3.5?'#ffd23f':'#ff8a2a');cls[y*M+x]=3}});
  KT.map=c;KT.cls=cls;KT.tex=new Uint32Array(g.getImageData(0,0,M,M).data.buffer);
  // versão pela metade (pra longe, tremelica menos)
  const[c2,g2]=mkC(M/2,M/2);g2.imageSmoothingEnabled=true;g2.drawImage(c,0,0,M/2,M/2);KT.mip=new Uint32Array(g2.getImageData(0,0,M/2,M/2).data.buffer);
  // mini mapa
  const[mm,gm]=mkC(64,64);KT.s.forEach((p,i)=>{if(i%2)return;pRect(gm,p.x/10-1,p.y/10-1,3,3,'#1d1634')});KT.s.forEach((p,i)=>{if(i%2)return;pPix(gm,p.x/10,p.y/10,'#dfe8ff')});KT.mini=mm;
  const cor=hexRGB('#e4ecfb');KT.fora=(255<<24)|(cor[2]<<16)|(cor[1]<<8)|cor[0]}
const ktTipo=(x,y)=>{const xi=x|0,yi=y|0;if(xi<0||yi<0||xi>=KT_M||yi>=KT_M)return 0;return KT.cls[yi*KT_M+xi]};

// ---------- figurinhas: kart de trás, kart de lado, pinheiro, boneco, peixe, pneus, arco de largada ----------
function ktTras(animal,cos,cor,vira){const key=animal+cor+(cos.scarf||'')+(cos.hat||'')+vira;if(KT.spr[key])return KT.spr[key];
  const[c,g]=mkC(40,44),P=PET_PAL[animal],r=rampa(cor),o='#1d1634',sh=vira*2,Y=2;g.translate(0,6); // 6px de folga em cima pras orelhas do coelho
  const roda=(x,y)=>{pRect(g,x,y,8,11,o);pRect(g,x+1,y+1,6,9,'#2e2a42');for(let k=0;k<4;k++)pRect(g,x+1,y+2+k*2,6,1,'#4a4660');pRect(g,x+1,y+1,1,9,'#5d5a78')};
  roda(1,23+Y+(vira>0?1:0));roda(31,23+Y+(vira<0?1:0));
  // chassi com luz em cima e sombra embaixo
  pRect(g,6,20+Y,28,10,o);pRect(g,7,21+Y,26,8,r.r[2]);pRect(g,7,21+Y,26,1,r.r[0]);pRect(g,7,22+Y,26,1,r.r[1]);pRect(g,7,27+Y,26,2,r.r[3]);
  pRect(g,9,29+Y,22,3,o);pRect(g,10,29+Y,20,2,'#5d5a78');pRect(g,10,29+Y,20,1,'#8a86a0');
  [[13,26+Y],[26,26+Y]].forEach(([x,y])=>{pOval(g,x,y,2,2,o);pOval(g,x,y,1,1,'#a8a4c0');pPix(g,x,y,'#1d1634')});
  // ---- bicho de costas ----
  const hx=20+sh,hy=10;
  // rabo do gato saindo por trás do banco, enroladinho
  if(animal==='gato'){const tx=hx+(vira>0?-11:9);pRect(g,tx,hy+5,4,9,o);pRect(g,tx+1,hy+6,2,8,P.B);pRect(g,tx+1,hy+8,2,1,P.t);pRect(g,tx+1,hy+11,2,1,P.t);pRect(g,tx-1,hy+3,4,3,o);pRect(g,tx,hy+4,2,2,P.B)}
  // orelhas compridas do coelho (atrás da cabeça)
  if(animal==='coelho'){[[hx-4,-1],[hx+4,1]].forEach(([ex])=>{pRect(g,ex-2,hy-17,5,13,o);pRect(g,ex-1,hy-16,3,12,P.B);pRect(g,ex-1,hy-16,1,11,P.L);pRect(g,ex+1,hy-15,1,10,P.D)})}
  // ombros e bracinhos (asinhas no pinguim) segurando o volante dos lados
  pOval(g,hx,hy+9,9,4,o);pOval(g,hx,hy+9,8,3,P.B);pRect(g,hx-7,hy+10,15,2,P.D);
  [-1,1].forEach(d=>{const ax=hx+d*10;pRect(g,ax-2,hy+6,4,6,o);pRect(g,ax-1,hy+7,2,4,animal==='coelho'?P.D:P.D);pPix(g,ax-1,hy+7,P.B)});
  // cabeça redondona com luz em cima-esquerda
  pOval(g,hx,hy,8,7,o);pOval(g,hx,hy,7,6,P.B);pOval(g,hx-2,hy-3,3,2,P.L);pPix(g,hx-5,hy-1,P.L);pRect(g,hx-6,hy+4,13,2,P.D);pPix(g,hx+5,hy+3,P.D);pPix(g,hx+6,hy+2,P.D);
  // orelhas do gato (triângulos em cima)
  if(animal==='gato'){[hx-5,hx+5].forEach(ex=>{for(let k=0;k<5;k++){const hw=k>>1;pRect(g,ex-hw-1,hy-11+k,hw*2+3,1,o)}for(let k=1;k<5;k++){const hw=k>>1;pRect(g,ex-hw,hy-11+k,hw*2+1,1,k<3?P.L:P.B)}});
    pRect(g,hx-1,hy-6,1,3,P.t);pRect(g,hx+2,hy-5,1,3,P.t);pRect(g,hx-4,hy-4,1,2,P.t);pRect(g,hx+4,hy-3,1,2,P.t)}
  const semChapeu=!cos.hat||cos.hat==='nada';
  if(animal==='pinguim'&&semChapeu){pPix(g,hx,hy-7,o);pPix(g,hx-1,hy-8,o);pPix(g,hx+1,hy-8,o);pPix(g,hx,hy-8,P.L);pPix(g,hx-2,hy-9,o);pPix(g,hx+2,hy-9,o)}
  if(animal==='pinguina'&&semChapeu){pOval(g,hx+2,hy-6,3,2,o);pOval(g,hx+2,hy-6,2,1,'#ff4f6d');pOval(g,hx+7,hy-5,3,2,o);pOval(g,hx+7,hy-5,2,1,'#ff4f6d');pRect(g,hx+4,hy-7,2,3,'#c22a48')}
  // cachecol com a pontinha voando pro lado
  const ct=tons(cos.scarf||'#ffd23f');pRect(g,hx-8,hy+5,17,3,o);pRect(g,hx-7,hy+5,15,2,ct.m);pRect(g,hx-7,hy+6,15,1,ct.d);
  const lado=vira||1;pRect(g,hx-lado*9-(lado>0?3:0),hy+6,4,2,ct.m);pRect(g,hx-lado*12-(lado>0?3:0),hy+7,4,2,ct.d);
  // chapéu visto de trás (simplificado)
  const hc=cos.hat;
  if(hc==='gorro'){pOval(g,hx,hy-4,7,4,'#e8455a');pRect(g,hx-7,hy-2,15,2,'#ffffff');pOval(g,hx,hy-9,1,1,'#ffffff')}
  else if(hc==='cartola'){pRect(g,hx-5,hy-14,11,11,o);pRect(g,hx-4,hy-13,9,9,'#2a2152');pRect(g,hx-4,hy-7,9,2,'#e8455a');pRect(g,hx-8,hy-4,17,2,o)}
  else if(hc==='coroa'){pRect(g,hx-6,hy-7,13,3,'#ffd23f');[-6,-2,2,5].forEach(d=>pRect(g,hx+d,hy-10,2,3,'#ffd23f'));pPix(g,hx,hy-6,'#e8455a')}
  else if(hc==='bone'){pOval(g,hx,hy-4,7,4,'#2fb37a');pRect(g,hx-7,hy-1,15,1,'#1e8a50');pPix(g,hx,hy-8,'#7fe0a8')}
  else if(hc==='chifres'){pOval(g,hx,hy-4,7,4,'#aab4c8');pRect(g,hx-7,hy-1,15,1,'#6a7090');pRect(g,hx-11,hy-8,3,2,'#fff2d6');pRect(g,hx+9,hy-8,3,2,'#fff2d6');pPix(g,hx-11,hy-9,'#fff2d6');pPix(g,hx+11,hy-9,'#fff2d6')}
  else if(hc==='flor'){[-5,-2,1,4].forEach((d,k)=>{pRect(g,hx+d-1,hy-7,3,2,['#ff8fc8','#ffd23f','#ff8fc8','#a6c8ff'][k])});pRect(g,hx-6,hy-5,13,1,'#2fb37a')}
  else if(hc==='aureola'){pRect(g,hx-5,hy-12,11,1,'#ffd23f');pPix(g,hx-6,hy-11,'#ffd23f');pPix(g,hx+6,hy-11,'#ffd23f');pRect(g,hx-5,hy-10,11,1,'#ffd23f')}
  else if(hc==='gato'){pRect(g,hx-7,hy-9,3,3,o);pRect(g,hx+5,hy-9,3,3,o);pPix(g,hx-6,hy-8,'#ff8fc8');pPix(g,hx+6,hy-8,'#ff8fc8')}
  // banco/aerofólio na frente das costas
  pRect(g,8+sh,17+Y,24,3,o);pRect(g,9+sh,18+Y,22,1,r.r[1]);pRect(g,12,20+Y,2,2,o);pRect(g,26,20+Y,2,2,o);
  return KT.spr[key]=c}
function ktLado(idx,cor,esq){const key='L'+idx+cor+esq+(SPRK[idx]||'');if(KT.spr[key])return KT.spr[key];const[c,g]=mkC(40,36),spr=SPRITES[idx]||KT.cpuSpr[idx];
  g.drawImage(spr[0][0],8,1);g.drawImage(crCarroSpr(cor),2,17);crRoda(g,10,30,0);crRoda(g,30,30,0);
  let out=c;if(esq){const[m,gm]=mkC(40,36);gm.translate(40,0);gm.scale(-1,1);gm.drawImage(c,0,0);out=m}return KT.spr[key]=out}
function ktDecoSpr(){if(KT.spr.pinho)return;KT.spr.pinho=[0,1,2].map(k=>{const[c,g]=mkC(26,40);pinheiro(g,13,39,36+k*2,30+k*17);return c});
  {const[c,g]=mkC(18,26);boneco(g,9,25);KT.spr.boneco=c}
  {const[c,g]=mkC(14,14);for(let i=0;i<3;i++){pOval(g,7,12-i*4,6,2,'#1d1634');pOval(g,7,11-i*4,5,1,'#3a3550');pRect(g,3,11-i*4,8,1,'#55516c')}pRect(g,2,0,10,2,'#ffffff');KT.spr.pneu=c}
  {const[c,g]=mkC(12,9);g.drawImage(PEIXE,1,1);KT.spr.peixe=c}
  {const[c,g]=mkC(64,34);pRect(g,2,4,4,30,'#1d1634');pRect(g,58,4,4,30,'#1d1634');pRect(g,3,4,2,30,'#c8c4dc');pRect(g,59,4,2,30,'#c8c4dc');
    pRect(g,0,0,64,11,'#1d1634');pRect(g,1,1,62,9,'#e8455a');pRect(g,1,1,62,1,'#ff8a9a');for(let i=0;i<31;i++)pRect(g,1+i*2,8,1,1,i%2?'#ffffff':'#1d1634');pxTextC(g,'LARGADA',32,2,'#ffffff');KT.spr.arco=c}
  {const[c,g]=mkC(10,22);pRect(g,1,0,1,22,'#8a86a0');pRect(g,2,1,7,5,'#3f74e6');pRect(g,2,6,7,5,'#ff6fae');KT.spr.bandeira=c}}

// ---------- começo ----------
function ktStart(){mgStart('kart',240,{cls:'kart',a:['DERRAPA','na curva']});MJ.cd=0;KT.yH=Math.round(H*.34);KT.f=H*1.3;
  if(!KT.s.length)ktCaminho();if(!KT.map)ktTextura();ktDecoSpr();
  KT.t=0;KT.cd=4;KT.fim=false;KT.fimT=0;MPART.length=0;MTXT.length=0;KT.ult=-1;
  const meuA=getMyCos().animal,me=myIdx();
  const mk=(idx,animal,cos,cor,i,cpu)=>{const p=KT.s[(KT.N-12-i*16)%KT.N];const off=(i%2?1:-1)*9;
    return{idx,animal,cos,cor,cpu,x:p.x-p.ty*off,y:p.y+p.tx*off,a:Math.atan2(p.ty,p.tx),v:0,si:(KT.N-12-i*16)%KT.N,volta:0,drift:0,dc:0,boost:0,peixes:0,fim:0,vira:0,lane:off*.6,skill:.9+Math.random()*.08,bate:0,tx:0,ty:0,ta:0,has:false}};
  KT.karts=[];
  if(mode==='solo'){KT.cpuSpr={};const outros=Object.keys(BICHOS).filter(a=>a!==meuA);
    KT.karts.push(mk(0,meuA,getMyCos(),'#3f74e6',0,false));
    outros.forEach((a,k)=>{const cos={animal:a,scarf:['#ffd23f','#5fe3c6','#e8455a'][k],hat:'nada'};KT.cpuSpr[10+k]=petSprites(cos);KT.karts.push(mk(10+k,a,cos,KT_CPU_COR[k],k+1,true))})}
  else{KT.cpuSpr={};[0,1].forEach(i=>{const c=i===me?getMyCos():COSP[i];KT.karts.push(mk(i,c.animal,c,i===0?'#3f74e6':'#ff5fa0',i,false))})}
  KT.eu=KT.karts.find(k=>k.idx===me&&!k.cpu)||KT.karts[0];
  // pinheiros, bonecos e pneus em volta da pista (sempre fora do asfalto)
  if(!KT.deco.length){const R=rng(123);KT.s.forEach((p,i)=>{if(i%9)return;[-1,1].forEach(l=>{if(R()<.35)return;const d=KT_RW/2+12+R()*40,x=p.x-p.ty*d*l,y=p.y+p.tx*d*l;
      let livre=true;for(let a=0;a<6;a++){if(ktTipo(x+Math.cos(a)*14,y+Math.sin(a)*14)){livre=false;break}}if(!livre)return;
      KT.deco.push({x,y,k:R()<.85?'pinho':R()<.5?'boneco':'pneu',v:Math.floor(R()*3)})})});
    for(let i=0;i<70;i++){const x=R()*KT_M,y=R()*KT_M;let livre=true;for(let a=0;a<8;a++)if(ktTipo(x+Math.cos(a)*20,y+Math.sin(a)*20)){livre=false;break}if(livre)KT.deco.push({x,y,k:'pinho',v:Math.floor(R()*3)})}
    const p0=KT.s[0];KT.deco.push({x:p0.x,y:p0.y,k:'arco'});
    [KT.N*.25,KT.N*.5,KT.N*.75].forEach(f=>{const p=KT.s[Math.floor(f)];[-1,1].forEach(l=>KT.deco.push({x:p.x-p.ty*(KT_RW/2+6)*l,y:p.y+p.tx*(KT_RW/2+6)*l,k:'bandeira'}))})}
  // peixes em fileiras de 3 pela pista
  const R2=rng(MSEED||5);KT.peixes=[];for(let f=.12;f<.98;f+=.11){const p=KT.s[Math.floor(f*KT.N)],l=(R2()-.5)*16;[-8,0,8].forEach(d=>KT.peixes.push({x:p.x-p.ty*(l+d),y:p.y+p.tx*(l+d),t:0}))}
  const e=KT.eu;ktCam.a=e.a;ktCam.x=e.x-Math.cos(e.a)*30;ktCam.y=e.y-Math.sin(e.a)*30}

// ---------- física de um kart ----------
function ktAnda(k,dt,s,dr){
  const tipo=ktTipo(k.x,k.y);let vmax=(tipo===0?40:90)+Math.min(10,k.peixes)*1.3;if(k.cpu)vmax*=k.skill;
  if(tipo===3&&k.boost<.6){k.boost=.9;if(k===KT.eu){SFX.turbo();mTexto(W/2,KT.yH+30,'TURBO!','#ffd84a')}}
  if(k.boost>0){k.boost-=dt;vmax+=38}
  if(k.bate>0){k.bate-=dt;vmax*=.5}
  k.v+=(vmax>k.v?55:-95)*dt;if(k.v<0)k.v=0;
  // derrapagem
  if(dr&&!k.drift&&Math.abs(s)>.3&&k.v>45&&tipo!==0){k.drift=Math.sign(s);k.dc=0;k.pulo=.15;if(k===KT.eu)SFX.jump()}
  if(k.drift){if(!dr||k.v<30||tipo===0){if(k.dc>1.5){k.boost=1.1;if(k===KT.eu){SFX.turbo();mTexto(W/2,KT.yH+30,'SUPER TURBO!','#ff8a2a')}}else if(k.dc>.75){k.boost=.6;if(k===KT.eu){SFX.turbo();mTexto(W/2,KT.yH+30,'TURBO!','#7fd8ff')}}k.drift=0}
    else k.dc+=dt*(Math.sign(s)===k.drift?1+Math.abs(s)*.5:.6)}
  k.pulo=Math.max(0,(k.pulo||0)-dt);
  let giro=s*2.1;if(k.drift)giro=k.drift*1.35+s*.8;
  k.a=angN(k.a+giro*dt*Math.min(1,k.v/55));k.vira+=((k.drift?k.drift:Math.round(s))-k.vira)*Math.min(1,dt*10);
  const mov=k.a-(k.drift?k.drift*.3:0);k.x+=Math.cos(mov)*k.v*dt;k.y+=Math.sin(mov)*k.v*dt;
  k.x=Math.max(8,Math.min(KT_M-8,k.x));k.y=Math.max(8,Math.min(KT_M-8,k.y));
  ktProgresso(k)}
// onde o kart tá na pista (pra contar volta e posição)
function ktProgresso(k){let best=k.si,bd=1e9;for(let d=-30;d<=30;d++){const i=(k.si+d+KT.N)%KT.N,p=KT.s[i],dd=(p.x-k.x)**2+(p.y-k.y)**2;if(dd<bd){bd=dd;best=i}}
  if(k.si>KT.N*.85&&best<KT.N*.15)k.volta++;else if(k.si<KT.N*.15&&best>KT.N*.85)k.volta--;k.si=best;
  if(k.volta>KT_VOLTAS&&!k.fim){k.fim=KT.t;if(k===KT.eu){SFX.win();vibra(80)}}}
const ktProg=k=>k.fim?1e9-k.fim:k.volta*KT.N+k.si;
// computador: segue a pista um pouco à frente, cada um na sua faixa
function ktCpu(k,dt){const N=KT.N,look=Math.round(12+k.v*.14),t=KT.s[(k.si+look)%N],tx=t.x-t.ty*k.lane,ty=t.y+t.tx*k.lane;
  const want=Math.atan2(ty-k.y,tx-k.x),diff=angN(want-k.a),s=Math.max(-1,Math.min(1,diff*2.6));
  const eu=KT.eu,atras=ktProg(eu)-ktProg(k);k.skill=Math.max(.86,Math.min(1.04,k.skill+(atras>60?.02:atras<-60?-.02:0)*dt));
  ktAnda(k,dt,s,false)}

function ktTick(dt){const g=ctx;tNow+=dt;arena();
  if(W<=H){mgVira(g);return}
  const eu=KT.eu;if(!eu)return;
  if(KT.cd>0){const a=Math.ceil(KT.cd);KT.cd-=dt;const b=Math.ceil(KT.cd);if(b!==a){if(b>0&&b<=3)SFX.tick();else if(b===0)SFX.vai()}}
  else if(!MJ.fim){KT.t+=dt;
    const s=(GIN.r?1:0)-(GIN.l?1:0);if(!eu.fim)ktAnda(eu,dt,s,!!GIN.a);else ktCpu(eu,dt);
    KT.karts.forEach(k=>{if(k===eu)return;if(k.cpu)ktCpu(k,dt);else{const q=Math.min(1,dt*10);k.tx+=Math.cos(k.ta)*k.v*dt;k.ty+=Math.sin(k.ta)*k.v*dt;k.x+=(k.tx-k.x)*q;k.y+=(k.ty-k.y)*q;k.a+=angN(k.ta-k.a)*q;ktProgresso(k)}});
    // batidinha entre karts
    for(let i=0;i<KT.karts.length;i++)for(let j=i+1;j<KT.karts.length;j++){const a=KT.karts[i],b=KT.karts[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d<6&&d>0){const p=(6-d)/2;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p;if(a===eu||b===eu){if(!KT.bt||KT.t-KT.bt>.4){KT.bt=KT.t;SFX.bate();vibra(25)}}}}
    // peixes
    KT.peixes.forEach(f=>{if(f.t>0){f.t-=dt;return}KT.karts.forEach(k=>{if(f.t<=0&&Math.abs(k.x-f.x)<5&&Math.abs(k.y-f.y)<5){f.t=5;k.peixes++;if(k===eu){SFX.moeda();if(k.peixes<=10)mTexto(W/2,KT.yH+40,'+1 PEIXE','#ffd84a')}}})});
    if(mode!=='solo'&&fn%4===0)mgSend({k:'p',x:+eu.x.toFixed(1),y:+eu.y.toFixed(1),a:+eu.a.toFixed(3),v:Math.round(eu.v),d:eu.drift,l:eu.volta,i:eu.si,f:eu.fim?+eu.fim.toFixed(2):0,p:eu.peixes});
    // fim: quando eu chego, espera um pouquinho os outros
    if(eu.fim&&!KT.fimT)KT.fimT=KT.t;
    const todos=KT.karts.every(k=>k.fim);if(KT.fimT&&(todos||KT.t-KT.fimT>6))ktFim()}
  // câmera atrás do kart (com um atrasinho na virada)
  ktCam.a+=angN(eu.a-ktCam.a)*Math.min(1,dt*6);const cd=30;ktCam.x=eu.x-Math.cos(ktCam.a)*cd;ktCam.y=eu.y-Math.sin(ktCam.a)*cd;
  ktDesenha(g,dt)}
function ktNet(d){if(d.k!=='p')return;const k=KT.karts.find(k=>k!==KT.eu);if(!k)return;k.tx=d.x;k.ty=d.y;k.ta=d.a;k.v=d.v;k.drift=d.d;k.volta=d.l;k.si=d.i;k.peixes=d.p;if(d.f&&!k.fim)k.fim=d.f;if(!k.has){k.x=d.x;k.y=d.y;k.a=d.a;k.has=true}}
function ktFim(){const ord=KT.karts.slice().sort((a,b)=>ktProg(b)-ktProg(a)),pos=ord.indexOf(KT.eu)+1,t=KT.eu.fim;
  MJ.me=pos;const nome=k=>k===KT.eu?'Você':k.cpu?BICHOS[k.animal].nome.toLowerCase():'Dupla';
  mgAcabou(pos===1?'1º LUGAR!':pos+'º LUGAR',ord.map((k,i)=>(i+1)+'º '+nome(k)+(k.fim?' · '+k.fim.toFixed(1)+'s':'')).join('<br>'),pos===1)}

// ---------- desenho ----------
function ktCeu(){const yH=KT.yH,bw=1005,[c,g]=mkC(bw,yH+2),R=rng(9);
  pGradV(g,0,0,bw,yH+2,[[0,'#3a86ec'],[.6,'#86c4ff'],[1,'#dcf1ff']]);
  [[90,14],[380,22],[640,10],[860,26]].forEach(([x,y])=>{const S=shp(36,12);sOval(S,10,8,9,4,6);sOval(S,20,6,10,5,6);sOval(S,28,8,7,4,6);g.drawImage(sBake(S),x,y)});
  let x=-40;while(x<bw+40){const mw=70+R()*90,mh=18+R()*26;montanha(g,x+mw/2,yH+2,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.55}
  for(let x2=0;x2<bw;x2+=4+R()*7)pinheiro(g,x2,yH+2,6+R()*8,Math.floor(R()*9999));
  return c}
function ktChao(g){const yH=KT.yH,h=10,f=KT.f,ca=Math.cos(ktCam.a),sa=Math.sin(ktCam.a),rows=H-yH-1,step=LEVE()?2:1;
  if(!KT.off||KT.off.width!==W||KT.off.height!==rows){const[c,g2]=mkC(W,rows);KT.off=c;KT.offG=g2;KT.img=g2.createImageData(W,rows);KT.buf=new Uint32Array(KT.img.data.buffer)}
  const buf=KT.buf,tex=KT.tex,mip=KT.mip,M=KT_M,M2=M/2,fora=KT.fora,neb=KT.nevoa;
  for(let r=0;r<rows;r++){const y=yH+1+r,d=h*f/(y-yH),k=d/f,cx=ktCam.x+ca*d,cy=ktCam.y+sa*d;
    let wx=cx+sa*k*(W/2),wy=cy-ca*k*(W/2);const sx=-sa*k*step,sy=ca*k*step,longe=d>90,row=r*W,dith=r<6?6-r:0;
    for(let x=0;x<W;x+=step){let c;if(longe){const ix=(wx*.5)|0,iy=(wy*.5)|0;c=(ix<0||iy<0||ix>=M2||iy>=M2)?fora:mip[iy*M2+ix]}else{const ix=wx|0,iy=wy|0;c=(ix<0||iy<0||ix>=M||iy>=M)?fora:tex[iy*M+ix]}
      if(dith&&BAYER[r&3][x&3]<dith*2.4)c=neb;buf[row+x]=c;if(step===2)buf[row+x+1]=c;wx+=sx;wy+=sy}}
  KT.offG.putImageData(KT.img,0,0);g.drawImage(KT.off,0,yH+1)}
function ktProj(x,y){const dx=x-ktCam.x,dy=y-ktCam.y,ca=Math.cos(ktCam.a),sa=Math.sin(ktCam.a),d=dx*ca+dy*sa;if(d<4)return null;const lat=-dx*sa+dy*ca,s=KT.f/d;
  return{x:W/2+lat*s,y:KT.yH+10*s,s,d}}
function ktDesenha(g,dt){
  KT.yH=Math.round(H*.34);KT.f=H*1.3;
  if(!KT.bg||KT.bg.height!==KT.yH+2)KT.bg=ktCeu();
  {const c=hexRGB('#dcf1ff');KT.nevoa=(255<<24)|(c[2]<<16)|(c[1]<<8)|c[0]}
  // céu gira junto com a câmera
  const bw=KT.bg.width;let ox=-(((ktCam.a/(Math.PI*2))*bw)%bw);if(ox>0)ox-=bw;for(let x=ox;x<W;x+=bw)g.drawImage(KT.bg,Math.round(x),0);
  ktChao(g);
  // figurinhas do mundo (longe primeiro)
  const L=[];const add=(x,y,img,ww,wh,extra)=>{const p=ktProj(x,y);if(!p||p.d>320||(!extra&&p.d<9))return;const w=ww*p.s,h=wh*p.s;if(p.x+w<0||p.x-w>W)return;L.push({p,img,w,h,extra})};
  KT.deco.forEach(o=>{if(o.k==='pinho')add(o.x,o.y,KT.spr.pinho[o.v],13,20);else if(o.k==='boneco')add(o.x,o.y,KT.spr.boneco,9,13);else if(o.k==='pneu')add(o.x,o.y,KT.spr.pneu,7,7);
    else if(o.k==='bandeira')add(o.x,o.y,KT.spr.bandeira,5,11);else if(o.k==='arco')add(o.x,o.y,KT.spr.arco,KT_RW+8,21)});
  KT.peixes.forEach(f=>{if(f.t<=0)add(f.x,f.y,KT.spr.peixe,4,3,{peixe:1})});
  const eu=KT.eu;
  KT.karts.forEach(k=>{if(k===eu)return;if(!k.cpu&&!k.has)return;const rel=angN(k.a-ktCam.a),ar=Math.abs(rel);let img;
    if(ar<.7||ar>2.6)img=ktTras(k.animal,k.cos,k.cor,ar>.3&&ar<.7?Math.sign(rel):k.drift);else img=ktLado(k.idx,k.cor,rel<0);
    add(k.x,k.y,img,5.2,img.height===44?5.7:4.7,{kart:k})});
  L.sort((a,b)=>b.p.d-a.p.d).forEach(o=>{const w=Math.max(1,Math.round(o.w)),h=Math.max(1,Math.round(o.h)),x=Math.round(o.p.x-w/2),y=Math.round(o.p.y-h);
    if(o.extra&&o.extra.kart){g.globalAlpha=.3;pOval(g,o.p.x,o.p.y,Math.max(1,w*.45),Math.max(1,w*.1),'#1d1634');g.globalAlpha=1}
    const bob=o.extra&&o.extra.peixe?Math.round(Math.sin(tNow*5+o.p.x)*o.p.s*.6):0;g.drawImage(o.img,x,y-bob,w,h)});
  // meu kart (fixo embaixo, no meio)
  const ky=Math.round(KT.yH+10*KT.f/30),pulo=eu.pulo>0?Math.round(Math.sin(eu.pulo/.15*Math.PI)*4):0,tre=eu.v>60&&Math.floor(tNow*20)%2?1:0;
  const spr=ktTras(eu.animal,eu.cos,eu.cor,Math.round(eu.vira));g.globalAlpha=.35;pOval(g,W/2,ky,17,3,'#1d1634');g.globalAlpha=1;
  g.drawImage(spr,Math.round(W/2-20),ky-42-pulo+tre);
  // faíscas da derrapagem e fogo do turbo
  if(eu.drift){const cor=eu.dc>1.5?['#ff8a2a','#ffd23f','#ffffff']:eu.dc>.75?['#3fa2ff','#7fd8ff','#ffffff']:['#c8c4dc','#ffffff','#c8c4dc'];
    [-15,15].forEach(wx=>{for(let i=0;i<(eu.dc>.75?6:2);i++){const x=W/2+wx+(Math.random()-.5)*8,y=ky-1-Math.random()*7,c=cor[i%3];pPix(g,x,y,c);if(eu.dc>.75&&i%2===0){pPix(g,x+1,y,c);pPix(g,x,y-1,c)}}})}
  if(eu.boost>0){const fl=Math.floor(tNow*24)%2;[13,26].forEach(x=>{pRect(g,W/2-20+x-1,ky-9+fl,3,3+fl,'#ff8a2a');pRect(g,W/2-20+x,ky-9+fl,1,2,'#fff2a6')})}
  if(eu.v>70&&ktTipo(eu.x,eu.y)===0&&Math.random()<.6)for(let i=0;i<2;i++)pPix(g,W/2+(Math.random()-.5)*34,ky-Math.random()*6,'#ffffff');
  mTextos(g,dt);
  // placar: posição, volta, peixes, mini mapa
  const ord=KT.karts.slice().sort((a,b)=>ktProg(b)-ktProg(a)),pos=ord.indexOf(eu)+1,cp=pos===1?'#ffd23f':pos===2?'#c8d4f0':pos===3?'#ff9a5a':'#ffffff';
  pRect(g,5,5,42,24,'#1d1634');pRect(g,6,6,40,22,'#3a2f6a');pxText(g,String(pos),9,8,cp,'#1d1634',3);pxText(g,'º',24,8,cp);pxText(g,'DE '+KT.karts.length,24,19,'#ffffff');
  const vt='VOLTA '+Math.max(1,Math.min(KT_VOLTAS,eu.volta))+'/'+KT_VOLTAS;pRect(g,W/2-30,5,60,12,'#1d1634');pxTextC(g,vt,W/2,9,'#ffffff');
  pRect(g,W/2-22,19,44,10,'#1d1634');pxTextC(g,KT.t.toFixed(1)+'S',W/2,21,'#ffd84a');
  pRect(g,5,32,42,11,'#1d1634');g.drawImage(PEIXE,7,34);pxText(g,'X'+Math.min(10,eu.peixes),19,35,'#ffffff');
  {const mx=W-70,my=40;g.globalAlpha=.85;pRect(g,mx-2,my-2,68,68,'#1d1634');g.globalAlpha=1;g.drawImage(KT.mini,mx,my);
    KT.karts.slice().reverse().forEach(k=>{const c=k===eu?'#ffffff':k.cor;pRect(g,mx+k.x/10-1,my+k.y/10-1,3,3,'#1d1634');pPix(g,mx+k.x/10,my+k.y/10,c)})}
  // semáforo da largada
  if(KT.cd>0){const n=Math.ceil(KT.cd),cx=W/2,cy=40;pRect(g,cx-25,cy-9,50,18,'#1d1634');pRect(g,cx-24,cy-8,48,16,'#3a3550');
    for(let i=0;i<3;i++){const on=n<=3&&i>=n-1&&n>0||n<=0,c=n===0?'#2fd39a':on?'#e8455a':'#5a1a2a';pOval(g,cx-14+i*14,cy,5,5,'#1d1634');pOval(g,cx-14+i*14,cy,4,4,c);if(on)pPix(g,cx-16+i*14,cy-2,'#ffffff')}
    if(n>3){const dica='VIRA NAS SETAS · SEGURA DERRAPA NA CURVA',dw=pxTextW(dica);pRect(g,W/2-dw/2-4,cy+14,dw+8,11,'#1d1634cc');pxTextC(g,dica,W/2,cy+17,'#ffffff')}}
  else if(KT.t<.8){pxTextC(g,'VAI!',W/2,34,'#2fd39a','#1d1634',3)}
}
MINI.kart={start:ktStart,tick:ktTick,net:ktNet};
