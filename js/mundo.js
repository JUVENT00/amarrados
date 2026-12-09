// ===== MUNDO: vila de neve em pixel art, vista de lado =====
// Anda pros lados e pra frente/trás numa faixa de chão. Cada lugar tem sua casinha; chega na porta e toca ENTRAR.
// Fundo em camadas que andam em velocidades diferentes (montanhas longe, pinheiros, vila, neve na frente).
const WW=1920;
const STATIONS=[
  {id:'climb',nome:'AMARRADOS',sub:'subam a montanha amarrados',ok:true,x:168},
  {id:'loja',nome:'LOJINHA',sub:'roupinhas grátis',ok:true,x:338},
  {id:'fish',nome:'PESCA NO GELO',sub:'quem pesca mais em 60s',ok:true,x:742},
  {id:'snow',nome:'GUERRA DE NEVE',sub:'acerta a dupla com bola de neve',ok:true,x:915},
  {id:'race',nome:'CORRIDA NO GELO',sub:'patina até a chegada',ok:true,x:1085},
  {id:'dance',nome:'PISTA DE DANÇA',sub:'acerta as setas no ritmo',ok:true,x:1255},
  {id:'car',nome:'CORRIDA DE CARRO',sub:'desvia e pega os peixes',ok:true,x:1418},
  {id:'kart',nome:'KART',sub:'3 voltas, derrapa pra ganhar turbo',ok:true,x:1612},
  {id:'fps',nome:'GUERRA DE URSINHO',sub:'primeira pessoa: taca ursinho nos bichos',ok:true,x:1812}];
const SPAWN=520;
let hubNear=null,MW=null;
const HP=[{x:SPAWN-14,y:0,z:0,vz:0,face:1,mv:0,t:0},{x:SPAWN+14,y:0,z:0,vz:0,face:-1,mv:0,t:0}]; // 0 azul, 1 rosa
const joy={x:0,y:0};let hjc=0;

// clima: automático pela hora do celular (dia, fim de tarde, noite); o botão fixa um
const CLIMAS={auto:{nome:'AUTO'},dia:{nome:'DIA'},tarde:{nome:'TARDE'},noite:{nome:'NOITE'}};
let clima='auto';try{const c=localStorage.getItem('amarrados-clima2');if(CLIMAS[c])clima=c}catch(e){}
function climaAgora(){if(clima!=='auto')return clima;const h=new Date().getHours();return h>=6&&h<17?'dia':h>=17&&h<19?'tarde':'noite'}
function climaTxt(){return 'CLIMA: '+CLIMAS[clima].nome+(clima==='auto'?' ('+CLIMAS[climaAgora()].nome+')':'')}

const laneTop=()=>W>H?H-46:Math.round(H*.6); // em pé, a vila sobe e os botões ficam no chão de neve
function mkC(w,h){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const g=c.getContext('2d');g.imageSmoothingEnabled=false;return[c,g]}
// tinge uma camada (fim de tarde / noite) sem mexer no transparente
function tingir(c,cor,op){const[t,g]=mkC(c.width,c.height);g.drawImage(c,0,0);g.globalCompositeOperation=op||'multiply';g.fillStyle=cor;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);g.globalCompositeOperation='source-over';return t}

// ---------- céu ----------
function ceu(ck){const LT=laneTop(),[c,g]=mkC(W,H);
  const st=ck==='noite'?[[0,'#07061c'],[.55,'#16154a'],[1,'#34307a']]:ck==='tarde'?[[0,'#3a2a7c'],[.4,'#b65a9c'],[.72,'#ff9468'],[1,'#ffd28c']]:[[0,'#3a86ec'],[.55,'#7fc0ff'],[1,'#d6efff']];
  pGradV(g,0,0,W,LT,st);pRect(g,0,LT,W,H-LT,st[st.length-1][1]);
  if(ck==='dia'){const sx=Math.round(W*.78),sy=30;pOval(g,sx,sy,12,12,'#fff6c8');pOval(g,sx,sy,9,9,'#fffbe6');
    for(let a=0;a<8;a++){const r=16,x=sx+Math.round(Math.cos(a*.785)*r),y=sy+Math.round(Math.sin(a*.785)*r);pPix(g,x,y,'#fff6c8')}}
  if(ck==='tarde'){const sx=Math.round(W*.7),sy=LT-58;pOval(g,sx,sy,16,16,'#ffb86a');pOval(g,sx,sy,13,13,'#ffd88a');pOval(g,sx,sy,9,9,'#fff0b8')}
  if(ck==='noite'){const R=rng(99);
    // aurora (faixas verdes e azuis pontilhadas)
    for(let b=0;b<3;b++){const cy=26+b*9,col=['#3df0b0','#3ac8e8','#8a6cf0'][b];for(let x=0;x<W;x++){const y=Math.round(cy+Math.sin(x*.035+b)*7+Math.sin(x*.011)*5);for(let j=0;j<10;j++){if(BAYER[(y+j)&3][x&3]<10-j)pPix(g,x,y+j,col)}}}
    const mx=Math.round(W*.8);pOval(g,mx,26,9,9,'#fff3d6');pOval(g,mx+4,23,8,8,st[0][1]);pPix(g,mx-4,27,'#e8dcc0');pPix(g,mx-2,31,'#e8dcc0')}
  return c}
// estrelinhas que piscam (só à noite)
const ESTRELAS=Array.from({length:60},(_,i)=>({x:(i*97)%420,y:(i*53)%110,p:i*.9}));

// ---------- montanhas longe ----------
function camadaLonge(ck){const LT=laneTop(),w=Math.ceil(W+WW*.22)+60,[c,g]=mkC(w,LT+4);
  const R=rng(5);let x=-30;while(x<w+40){const mw=90+R()*90,mh=60+R()*55;montanha(g,x+mw/2,LT-14,mw,mh,Math.floor(R()*999),'rgba(150,180,240,.28)');x+=mw*.62}
  return ck==='dia'?c:tingir(c,ck==='noite'?'#5a62b8':'#f0b0c0')}
// ---------- morros com pinheiros ----------
function camadaMeio(ck){const LT=laneTop(),w=Math.ceil(W+WW*.5)+60,[c,g]=mkC(w,LT+6);const R=rng(17);
  const S=shp(w,40);for(let x=-20;x<w+40;x+=34+R()*30)sOval(S,x,40,40+R()*26,16+R()*12,7);g.drawImage(sBake(S),0,LT-40);
  for(let x=4;x<w;x+=9+R()*16){const h=18+R()*24;pinheiro(g,x,LT-6-R()*14,h,Math.floor(R()*9999))}
  for(let x=10;x<w;x+=14+R()*20){const h=12+R()*10;pinheiro(g,x,LT-2,h,Math.floor(R()*9999))}
  const t=tingir(c,'rgba(170,190,240,1)','source-atop');const[f,fg]=mkC(w,LT+6);fg.drawImage(c,0,0);fg.globalAlpha=.22;fg.drawImage(t,0,0);
  return ck==='dia'?f:tingir(f,ck==='noite'?'#6068bc':'#f4bcc4')}

// ---------- a vila (chão + casinhas) ----------
function camadaVila(ck){const LT=laneTop(),[c,g]=mkC(WW,H);LUZES=[];MW_FX={fumaca:[],piscas:[],bandeiras:[],brilhos:[],disco:null,som:[]};
  const noite=ck==='noite',R=rng(31);
  // chão de neve
  pRect(g,0,LT-4,WW,H-LT+4,CP.s1);
  for(let x=0;x<WW;x++){const b=Math.round(Math.sin(x*.21)*1.2+Math.sin(x*.07)*1.5);pRect(g,x,LT-6+b,1,3,CP.s0);pPix(g,x,LT-6+b,CP.s2)}
  pDither(g,0,LT+2,WW,3,CP.s1,CP.s2,.3);
  // trilha batida no meio da faixa
  for(let x=0;x<WW;x++){const cy=Math.round(LT+25+Math.sin(x/70)*4),hh=6+Math.round(Math.sin(x/33)*1.5);pRect(g,x,cy-hh,1,hh*2,CP.s2);if((x*7)%5===0)pPix(g,x,cy-hh,CP.s3);if((x*11)%7===0)pPix(g,x,cy+hh-1,CP.s3)}
  for(let i=0;i<70;i++){const x=R()*WW|0,y=LT+8+R()*(H-LT-14)|0;pPix(g,x,y,CP.s3);pPix(g,x+2,y+1,CP.s3)} // pegadas
  for(let i=0;i<26;i++){const x=R()*WW|0,y=LT+4+R()*(H-LT-8)|0;pRect(g,x,y,1,2,CP.w2);pPix(g,x+1,y-1,CP.w1);pPix(g,x-1,y,CP.w3)} // matinhos
  // pinheiros do fundo da vila
  [24,48,272,404,612,836,1000,1176,1336,1496,10,1508,1540,1700,1712,1744,1900,1912].forEach((x,i)=>pinheiro(g,x,LT-3,26+((x*7)%16),x+5));
  desMontanha(g,LT,noite);desLoja(g,LT,noite);desPraca(g,LT,noite);desPesca(g,LT,noite);desForte(g,LT,noite);desPista(g,LT,noite);desDisco(g,LT,noite);desGaragem(g,LT,noite);desKart(g,LT,noite);desUrso(g,LT,noite);
  [282,412,606,842,996,1172,1334,1530,1730].forEach(x=>poste(g,x,LT-1));
  let out=c;if(ck!=='dia'){out=tingir(c,noite?'#6a70c4':'#ffd2c4');if(noite){const g2=out.getContext('2d');LUZES.forEach(l=>{if(l.q){pRect(g2,l.q[0],l.q[1],l.q[2],l.q[3],CP.y1);pRect(g2,l.q[0],l.q[1]+l.q[3]-2,l.q[2],2,CP.y2);pPix(g2,l.q[0]+1,l.q[1]+1,CP.y0)}})}}
  return out}
let MW_FX={fumaca:[],piscas:[],bandeiras:[],brilhos:[],disco:null,som:[]};
function janelaL(g,x,y,w,h,noite){janela(g,x,y,w,h,noite);LUZES[LUZES.length-1].q=[x,y,w,h]}

// AMARRADOS: montanha com trilha de tábuas e portal
function desMontanha(g,LT,noite){
  montanha(g,96,LT+2,120,96,41);montanha(g,182,LT+2,190,150,7);
  [[72,LT-4,16],[98,LT-14,13],[236,LT-6,18],[252,LT-2,22],[120,LT-30,10],[226,LT-40,9]].forEach(([x,y,h],i)=>pinheiro(g,x,y,h,i*91+7));
  pedra(g,118,LT+1,14,8,3);pedra(g,246,LT+1,12,7,5);
  // trilha em zigue-zague
  const P=[[150,LT-8],[214,LT-34],[146,LT-60],[206,LT-86],[160,LT-110]];
  for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],n=Math.ceil(Math.abs(b[0]-a[0])/4);for(let k=0;k<=n;k++){const x=Math.round(a[0]+(b[0]-a[0])*k/n),y=Math.round(a[1]+(b[1]-a[1])*k/n);pRect(g,x-2,y,5,2,CP.w1);pPix(g,x-2,y,CP.w0);pRect(g,x-2,y+2,5,1,CP.w3);pPix(g,x,y-1,CP.s0)}}
  for(let i=1;i<P.length;i++){pRect(g,P[i][0]-1,P[i][1]-6,1,6,CP.w3);pRect(g,P[i][0]-2,P[i][1]-7,3,1,CP.s0)}
  MW_FX.bandeiras.push({x:160,y:LT-112,h:16,c:[CP.blu1,CP.pk2]});
  // portal de madeira com corda enrolada
  pRect(g,150,LT-30,4,30,CP.w2);pRect(g,182,LT-30,4,30,CP.w2);pRect(g,151,LT-30,1,30,CP.w1);pRect(g,183,LT-30,1,30,CP.w1);
  pRect(g,146,LT-34,44,5,CP.w2);pRect(g,146,LT-34,44,1,CP.w1);pRect(g,146,LT-30,44,1,CP.w3);pRect(g,145,LT-36,46,2,CP.s0);
  for(let i=0;i<5;i++){pRect(g,156+i*5,LT-28+Math.round(Math.sin(i)*1),4,1,'#c98a4b');}
  placa(g,168,LT-48,'AMARRADOS',CP.w2);
  pRect(g,140,LT-16,2,16,CP.w3);pRect(g,138,LT-20,6,4,CP.y2);pPix(g,140,LT-19,CP.y0);luz(141,LT-18,18,'#ffb050');
  pRect(g,194,LT-16,2,16,CP.w3);pRect(g,192,LT-20,6,4,CP.y2);pPix(g,194,LT-19,CP.y0);luz(195,LT-18,18,'#ffb050');
  monteNeve(g,130,LT+1,22,7,3);monteNeve(g,214,LT+1,26,8,4)}
// LOJINHA: casinha creme com telhado rosa, toldo listrado e vitrine com chapéus
function desLoja(g,LT,noite){const x=292,w=92,wy=LT-36;
  chamine(g,362,wy-30,22);MW_FX.fumaca.push({x:365,y:wy-32});
  paredeTabuas(g,x,wy,w,36,CP.cr0,CP.cr1,CP.cr2);telhado(g,x,wy,w,26,10);
  // vitrine
  pRect(g,298,LT-27,30,19,CP.w3);pRect(g,299,LT-26,28,17,noite?CP.y0:CP.i1);pRect(g,299,LT-26,28,3,noite?CP.y1:CP.i0);
  pRect(g,302,LT-15,5,1,CP.out);pRect(g,303,LT-19,3,4,CP.out);pRect(g,303,LT-17,3,1,CP.red1); // cartola
  pRect(g,310,LT-16,6,2,CP.y1);pPix(g,310,LT-18,CP.y1);pPix(g,313,LT-18,CP.y1);pPix(g,315,LT-18,CP.y1);pPix(g,312,LT-16,CP.red1); // coroa
  pRect(g,319,LT-18,5,3,CP.red1);pRect(g,319,LT-16,5,1,CP.s0);pPix(g,321,LT-19,CP.s0); // gorro
  pRect(g,299,LT-10,28,1,CP.w2);
  // toldo listrado
  for(let i=0;i<34;i++){const c=(Math.floor(i/4)%2)?CP.s0:CP.pk2;pRect(g,296+i,LT-32,1,5,c);if(i%4<3)pPix(g,296+i,LT-27,c)}
  pRect(g,296,LT-33,34,1,CP.pk3);pRect(g,295,LT-34,36,1,CP.s0);
  porta(g,334,LT-21,12,21,CP.pk1,CP.pk2,CP.pk3);pRect(g,337,LT-17,6,4,noite?CP.y1:CP.i1);
  janelaL(g,356,LT-26,16,12,noite);
  // floreira
  pRect(g,354,LT-12,20,3,CP.w2);for(let i=0;i<9;i++)pPix(g,355+i*2,LT-13-(i%2),i%3?CP.red1:CP.p1);
  placa(g,338,LT-50,'LOJINHA',CP.pk3);MW_FX.brilhos.push({x:313,y:LT-17,c:CP.y0});
  monteNeve(g,292,LT+1,18,6,9)}
// PRAÇA: pinheirão de natal, boneco de neve, banco e presentes
function desPraca(g,LT,noite){
  pinheiro(g,520,LT-1,74,1234);
  // estrela
  const sx=520,sy=LT-78;pRect(g,sx-1,sy-3,3,7,CP.y1);pRect(g,sx-3,sy-1,7,3,CP.y1);pPix(g,sx,sy,CP.y0);pPix(g,sx-2,sy-3,CP.y1);pPix(g,sx+2,sy-3,CP.y1);
  MW_FX.brilhos.push({x:sx,y:sy,c:CP.y0});
  // pisca-pisca no pinheiro
  const R=rng(8);for(let i=0;i<34;i++){const t=R(),y=LT-70+t*64,hw=4+t*22,x=520+(R()*2-1)*hw*.8;MW_FX.piscas.push({x:Math.round(x),y:Math.round(y),c:[CP.red0,CP.y1,CP.blu0,CP.p0,CP.pk1][i%5],p:R()*6})}
  // presentes
  [[494,8,CP.red1,CP.y1],[503,6,CP.blu1,CP.s0],[538,7,CP.p1,CP.red1],[548,6,CP.pk2,CP.y1]].forEach(([x,s,c,f])=>{pRect(g,x,LT-s,s,s,c);pRect(g,x+Math.floor(s/2),LT-s,1,s,f);pRect(g,x,LT-s+Math.floor(s/2),s,1,f);pPix(g,x+Math.floor(s/2)-1,LT-s-1,f);pPix(g,x+Math.floor(s/2)+1,LT-s-1,f);pRect(g,x,LT-1,s,1,cMix(c,'#000000',.3))});
  boneco(g,462,LT);
  // banco
  pRect(g,566,LT-9,22,2,CP.w1);pRect(g,566,LT-13,22,2,CP.w2);pRect(g,567,LT-7,2,7,CP.w3);pRect(g,585,LT-7,2,7,CP.w3);pRect(g,566,LT-15,22,2,CP.s0);pRect(g,566,LT-10,22,1,CP.s0)}
// PESCA: lago congelado com buracos e cabaninha azul
function desPesca(g,LT,noite){
  // placa em pé na margem de lá: o lago (desenhado depois) cobre o pé dela
  placa(g,684,LT-48,'PESCA NO GELO',CP.blu2,null,{pernas:40});
  const S=shp(200,22);sOval(S,100,12,98,10,11);g.drawImage(sBake(S),624,LT-14);
  for(let i=0;i<12;i++){const x=640+i*15,y=LT-9+(i%3)*3;pRect(g,x,y,6,1,CP.i0)}
  [[662,LT-6],[700,LT-3]].forEach(([x,y])=>{pOval(g,x,y,7,2,CP.i3);pOval(g,x,y,6,1,CP.i4);pRect(g,x-4,y-1,8,1,CP.i3);MW_FX.brilhos.push({x:x+2,y:y,c:CP.i0})});MW_FX.pula={x:700,y:LT-3};
  // vara fincada num montinho de neve do lado do buraco, com a linha caindo dentro dele
  monteNeve(g,674,LT-2,10,4,7);pLine(g,673,LT-6,666,LT-22,CP.w3);pLine(g,674,LT-6,667,LT-22,CP.w2);pPix(g,666,LT-23,CP.red1);
  MW_FX.boia={x:665,y:LT-8,tx:666,ty:LT-22};
  // cabaninha
  const x=724,w=38,wy=LT-26;paredeTroncos(g,x,wy,w,26);telhado(g,x,wy,w,16,9,3);
  porta(g,736,LT-18,12,18,CP.blu1,CP.blu2,CP.blu3);janelaL(g,752,LT-20,7,7,noite);
  chamine(g,752,LT-44,8);MW_FX.fumaca.push({x:755,y:LT-46});
  // placa de peixe
  pRect(g,726,LT-22,8,5,CP.w1);pRect(g,727,LT-21,5,3,CP.y2);pPix(g,732,LT-21,CP.y2);pPix(g,732,LT-19,CP.y2);pPix(g,728,LT-21,CP.out);
  // vara encostada na parede da cabana e um balde de madeira com peixe
  pLine(g,763,LT-1,766,LT-22,CP.w3);pPix(g,766,LT-23,CP.red1);
  pRect(g,766,LT-7,9,7,CP.w4);pRect(g,767,LT-6,7,6,CP.w2);pRect(g,767,LT-6,7,1,CP.w1);pRect(g,767,LT-3,7,1,CP.w3);pRect(g,766,LT-8,9,1,CP.g2);
  pRect(g,768,LT-10,2,3,'#ffb347');pPix(g,767,LT-11,'#ffb347');pPix(g,769,LT-11,'#ffb347');pRect(g,771,LT-9,2,2,'#5fd0f0');pPix(g,772,LT-11,'#5fd0f0');
  monteNeve(g,812,LT+1,24,7,12)}
// GUERRA DE NEVE: forte de blocos de neve com torres e bandeiras
function desForte(g,LT,noite){const x0=868,x1=962;
  const S=shp(x1-x0+2,44);sRect(S,6,18,x1-x0-12,26,15);sRect(S,0,6,16,38,15);sRect(S,x1-x0-16,6,16,38,15);
  for(let i=6;i<x1-x0-6;i+=8)sRect(S,i,13,5,5,15);for(let i=0;i<16;i+=6){sRect(S,i,1,4,5,15);sRect(S,x1-x0-16+i,1,4,5,15)}
  g.drawImage(sBake(S),x0,LT-44);
  for(let y=LT-38;y<LT;y+=5)for(let x=x0+((y/5)%2?2:5);x<x1;x+=8)pRect(g,x,y,1,4,CP.s3);
  pRect(g,909,LT-16,12,16,CP.s4);pRect(g,910,LT-15,10,15,'#5d6fb0');pRect(g,909,LT-17,12,1,CP.s3);
  MW_FX.bandeiras.push({x:874,y:LT-56,h:12,c:[CP.red1]},{x:956,y:LT-56,h:12,c:[CP.blu1]});
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)pOval(g,972+j*5+i*2.5,LT-3-i*4,2,2,CP.s0),pPix(g,973+j*5+i*2.5,LT-2-i*4,CP.s3);
  placa(g,915,LT-51,'GUERRA DE NEVE',CP.red2,null,{pernas:11})}
// CORRIDA NO GELO: pista de gelo com cerquinha e portal xadrez
function desPista(g,LT,noite){
  const S=shp(150,16);sRect(S,0,4,150,12,11);g.drawImage(sBake(S),1012,LT-14);for(let i=0;i<9;i++)pRect(g,1018+i*15,LT-9+(i%2)*3,8,1,CP.i0);
  cerca(g,1010,LT-1,40);cerca(g,1120,LT-1,42);MW_FX.patina={x0:1026,x1:1146,y:LT-5};
  pRect(g,1060,LT-44,3,44,CP.g3);pRect(g,1108,LT-44,3,44,CP.g3);pRect(g,1061,LT-44,1,44,CP.g1);pRect(g,1109,LT-44,1,44,CP.g1);
  for(let i=0;i<48;i++)for(let j=0;j<6;j++)pPix(g,1062+i,LT-46+j,((i>>1)+(j>>1))%2?CP.out:CP.s0);pRect(g,1061,LT-47,50,1,CP.s0);
  MW_FX.bandeiras.push({x:1061,y:LT-58,h:10,c:[CP.y1]},{x:1109,y:LT-58,h:10,c:[CP.p1]});
  [[1040,LT-1],[1132,LT-1],[1150,LT+0]].forEach(([x,y])=>{pRect(g,x,y-5,3,5,CP.y2);pRect(g,x-1,y-1,5,1,CP.y3);pRect(g,x,y-3,3,1,CP.s0)});
  placa(g,1085,LT-34,'CORRIDA NO GELO',CP.blu3,null,{pendura:[LT-40,1065,1105]})}
// PISTA DE DANÇA: iglu disco com luzinhas e globo
function desDisco(g,LT,noite){
  const S=shp(96,42);sOval(S,48,42,47,40,15);g.drawImage(sBake(S),1207,LT-42);
  for(let y=LT-36;y<LT;y+=6){const half=Math.round(47*Math.sqrt(Math.max(0,1-((LT-y)/40)**2)));pRect(g,1255-half+2,y,half*2-4,1,CP.i2);for(let x=1255-half+((y/6)%2?4:9);x<1255+half-3;x+=10)pRect(g,x,y-5,1,5,CP.i2)}
  pRect(g,1245,LT-18,20,18,CP.vi3);pOval(g,1255,LT-18,10,4,CP.vi3);pRect(g,1247,LT-16,16,16,CP.vi2);pOval(g,1255,LT-16,8,3,CP.vi2);
  luz(1255,LT-8,22,'#c070ff');
  MW_FX.disco={x:1255,y:LT-46};pRect(g,1254,LT-42,3,3,CP.g3);pRect(g,1255,LT-42,1,3,CP.g1);pRect(g,1252,LT-40,7,1,CP.g2);
  for(let i=0;i<18;i++){const a=Math.PI*(.1+.8*i/17),r=46;MW_FX.piscas.push({x:Math.round(1255-Math.cos(a)*r*.98),y:Math.round(LT-2-Math.sin(a)*r*.86),c:[CP.pk1,CP.y1,CP.i1,CP.p0,CP.vi0][i%5],p:i})}
  // caixas de som
  [[1194,LT],[1306,LT]].forEach(([x,y])=>{pRect(g,x-1,y-17,13,17,CP.out);pRect(g,x,y-16,11,16,CP.w3);pRect(g,x,y-16,11,1,CP.w2);pRect(g,x+1,y-15,9,14,'#2a2142');
    pOval(g,x+5,y-11,2,2,'#4a3d70');pPix(g,x+5,y-11,'#8a7ab8');pOval(g,x+5,y-5,3,3,'#4a3d70');pOval(g,x+5,y-5,1,1,'#1d1634');pPix(g,x+4,y-7,'#8a7ab8');
    pRect(g,x-1,y-19,13,2,CP.s0);pRect(g,x,y-20,11,1,CP.s1);pRect(g,x-2,y,15,1,cMix(CP.s3,'#000000',.1));MW_FX.som.push({x:x+5,y:y-5})});
  placa(g,1255,LT-34,'PISTA DE DANÇA',CP.vi2,null,{pernas:0})}
// CORRIDA DE CARRO: garagem com portão de enrolar, pneus e um carrinho
function desGaragem(g,LT,noite){const x=1370,w=96,wy=LT-40;
  paredeLisa(g,x,wy,w,40,CP.g0,CP.g1,CP.g2);pRect(g,x-3,wy-5,w+6,5,CP.g2);pRect(g,x-3,wy-5,w+6,1,CP.g1);pRect(g,x-4,wy-8,w+8,3,CP.s0);pRect(g,x-3,wy-9,w+6,1,CP.s1);
  for(let i=0;i<w+8;i+=4)pRect(g,x-4+i,wy-5,1,2+(i%3),CP.i1);
  pRect(g,1400,LT-28,36,28,CP.g3);for(let j=0;j<26;j+=3)pRect(g,1401,LT-27+j,34,2,j<6?(((j/3)%2)?CP.y1:CP.out):CP.g1);
  janelaL(g,1378,LT-30,12,9,noite);janelaL(g,1446,LT-30,12,9,noite);
  // pneus
  for(let i=0;i<3;i++){pOval(g,1478,LT-4-i*6,6,3,CP.out);pOval(g,1478,LT-4-i*6,3,1,CP.g3)}pRect(g,1473,LT-22,11,2,CP.s0);
  // carrinho vermelho
  const cx=1338,cy=LT-2;pRect(g,cx,cy-10,26,7,CP.red1);pRect(g,cx+5,cy-15,14,6,CP.red1);pRect(g,cx+7,cy-14,4,4,CP.i1);pRect(g,cx+13,cy-14,5,4,CP.i1);pRect(g,cx,cy-10,26,1,CP.red0);pRect(g,cx,cy-4,26,1,CP.red2);
  pRect(g,cx+24,cy-8,2,2,CP.y1);pRect(g,cx+5,cy-16,14,1,CP.s0);[cx+5,cx+20].forEach(x=>{pOval(g,x,cy-2,3,3,CP.out);pPix(g,x,cy-2,CP.g1)});
  placa(g,1418,LT-60,'CORRIDA DE CARRO',CP.g3)}

// KART: portal xadrez de largada, pedacinho de pista com zebra, pneus empilhados e um kartzinho
function desKart(g,LT,noite){const x0=1566,x1=1658,cx=(x0+x1)/2;
  pRect(g,x0-16,LT-8,x1-x0+32,8,'#56537a');pRect(g,x0-16,LT-8,x1-x0+32,1,'#6e6b94');for(let i=x0-16;i<x1+16;i+=4){pRect(g,i,LT-9,4,2,Math.floor(i/4)%2?'#e8455a':'#ffffff');pRect(g,i,LT,4,1,Math.floor(i/4)%2?'#ffffff':'#e8455a')}
  for(let j=0;j<2;j++)for(let i=0;i<4;i++)pRect(g,cx-4+i*2,LT-8+j*4,2,4,(i+j)%2?'#1d1634':'#ffffff');
  [x0+6,x1-9].forEach(px=>{pRect(g,px,LT-48,4,40,CP.out);pRect(g,px+1,LT-48,2,40,CP.g2);pRect(g,px+1,LT-48,1,40,CP.g1)});
  pRect(g,x0+2,LT-56,x1-x0-4,11,CP.out);for(let i=0;i<x1-x0-6;i+=3)for(let j=0;j<3;j++)pRect(g,x0+3+i,LT-55+j*3,3,3,((i/3|0)+j)%2?'#ffffff':'#1d1634');pRect(g,x0+2,LT-57,x1-x0-4,1,CP.s0);
  placa(g,cx,LT-72,'KART',CP.red2);
  [[x0-12],[x1+12],[x1+24]].forEach(([x],k)=>{for(let i=0;i<3-(k>1?1:0);i++){pOval(g,x,LT-4-i*6,6,3,CP.out);pOval(g,x,LT-4-i*6,4,1,'#3a3550');pRect(g,x-4,LT-5-i*6,9,1,'#55516c')}pRect(g,x-5,LT-(k>1?16:22),11,2,CP.s0)});
  // kartzinho azul parado na pista
  const kx=x0+24,ky=LT-2;pRect(g,kx,ky-7,24,5,CP.out);pRect(g,kx+1,ky-6,22,3,CP.blu1);pRect(g,kx+1,ky-6,22,1,CP.blu0);pRect(g,kx+8,ky-11,6,5,CP.out);pRect(g,kx+9,ky-10,4,4,'#3a3550');
  pRect(g,kx+20,ky-10,2,4,CP.out);pRect(g,kx-2,ky-6,3,2,CP.g2);[kx+4,kx+19].forEach(x=>{pOval(g,x,ky-1,3,3,CP.out);pPix(g,x,ky-1,CP.g1)});
  MW_FX.bandeiras.push({x:x0,y:LT-70,h:10,c:[CP.blu1,CP.pk2]},{x:x1-2,y:LT-70,h:10,c:[CP.y1,CP.red1]});
  monteNeve(g,1702,LT+1,24,7,21)}

// GUERRA DE URSINHO: lojinha de brinquedo rosa com um ursão sentado no telhado
function desUrso(g,LT,noite){const x=1768,w=88,wy=LT-38,cx=x+w/2;
  paredeTabuas(g,x,wy,w,38,CP.pk0,CP.pk1,CP.pk2);telhado(g,x,wy,w,22,10);
  porta(g,cx-7,LT-22,14,22,CP.w1,CP.w2,CP.w3);janelaL(g,x+8,LT-28,16,12,noite);janelaL(g,x+w-24,LT-28,16,12,noite);
  // vitrine com ursinhos
  [[x+12,LT-20],[x+w-20,LT-20]].forEach(([bx,by])=>{pOval(g,bx,by,3,3,'#5a3018');pOval(g,bx,by,2,2,'#a0642f');pPix(g,bx-1,by-1,'#1d1634');pPix(g,bx+1,by-1,'#1d1634')});
  // ursão no telhado
  const ux=cx,uy=wy-20,o='#3a2010',b='#a0642f',m='#ecc58f';
  [[ux-9,uy-12],[ux+9,uy-12]].forEach(([ex,ey])=>{pOval(g,ex,ey,4,4,o);pOval(g,ex,ey,3,3,b);pOval(g,ex,ey,1,1,m)});
  pOval(g,ux,uy+6,11,8,o);pOval(g,ux,uy+6,10,7,b);pOval(g,ux,uy+8,6,4,m);
  pOval(g,ux,uy-6,10,8,o);pOval(g,ux,uy-6,9,7,b);pOval(g,ux-3,uy-9,3,2,'#c8874a');pOval(g,ux,uy-3,4,3,m);pRect(g,ux-1,uy-4,3,2,o);
  pRect(g,ux-5,uy-8,2,2,o);pRect(g,ux+4,uy-8,2,2,o);pPix(g,ux-5,uy-8,'#ffffff');pPix(g,ux+4,uy-8,'#ffffff');
  pRect(g,ux-6,uy+1,5,3,'#e8455a');pRect(g,ux+2,uy+1,5,3,'#e8455a');pRect(g,ux-1,uy+1,3,3,'#b8283e');
  pOval(g,ux-12,uy+6,3,4,o);pOval(g,ux-12,uy+6,2,3,'#7a4a22');MW_FX.urso={x:ux+12,y:uy+6};pRect(g,ux-11,uy-14,22,1,CP.s0);
  placa(g,cx,LT-84,'GUERRA DE URSINHO',CP.pk3);monteNeve(g,1904,LT+1,26,8,31)}

// ---------- neve da frente ----------
function camadaFrente(){const w=Math.ceil(W+WW*1.15)+40,[c,g]=mkC(w,24);const R=rng(77);
  for(let x=0;x<w;x+=50+R()*90){monteNeve(g,x,24,30+R()*30,6+R()*6,Math.floor(R()*99))}return c}

function buildMundo(){const ck=climaAgora(),LTa=MW?MW.LT:null;MW={ck,W,H,LT:laneTop(),ceu:ceu(ck),longe:camadaLonge(ck),meio:camadaMeio(ck),vila:camadaVila(ck),frente:camadaFrente(),fx:MW_FX,luzes:LUZES.slice(),cam:0};
  // brilho das luzes (só à noite): bolinha pontilhada que soma luz
  MW.glow={};
  // a tela girou (em pé ↔ deitado): o chão mudou de altura, leva os bichos junto
  if(LTa!=null&&LTa!==MW.LT)HP.forEach(q=>{q.y+=MW.LT-LTa})}
function glowSpr(r,c){const k=r+c;if(MW.glow[k])return MW.glow[k];const s=Math.ceil(r*2+2),[cv2,g]=mkC(s,s),rgb=hexRGB(c);
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const d=Math.hypot(x-s/2,y-s/2)/r;if(d>1)continue;const a=(1-d)*(1-d)*.55;if(BAYER[y&3][x&3]/16<a*1.6){g.fillStyle=`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(2)})`;g.fillRect(x,y,1,1)}}
  return MW.glow[k]=cv2}

// ---------- entrar / andar ----------
// mv de cada bicho: 0 parado, 1 andando, 2 correndo, 3 no trenó (vai igual pela rede, a dupla vê)
const RIDE={on:false},RUN={t:0,d:0};
function enterHub(){const de=scene; // de onde veio: volta na porta daquele jogo (do menu, na praça)
  scene='hub';ALLSCR.forEach(hide);semControles();$('hctl').style.display='block';tocar(OPC.faixa);
  if(!MW||MW.ck!==climaAgora()||MW.W!==W||MW.H!==H)buildMundo();
  const st=STATIONS.find(s=>s.id===de),bx=st?st.x:SPAWN;RIDE.on=false;RUN.t=0;
  const LT=laneTop();HP[0].x=bx-16;HP[1].x=bx+16;HP.forEach((p,i)=>{p.y=LT+20+i*4;p.z=0;p.vz=0;p.face=i?-1:1;p.has=false;p.mv=0;p.treno=0});
  MW.cam=Math.max(0,Math.min(WW-W,bx-W/2));
  hubStatus();
}
function hubStatus(){$('hSt').textContent=mode==='solo'?'MUNDO · SOZINHO':nomeDupla()?'MUNDO · COM '+nomeDupla():'MUNDO · DUPLA CONECTADA'}
function hubTick(dt){
  if(!MW||MW.W!==W||MW.H!==H||MW.ck!==climaAgora())buildMundo();
  tNow+=dt;const LT=laneTop(),y0=LT+8,y1=LT+41;
  const me=myIdx(),p=HP[me],o=HP[1-me];
  if(RIDE.on)trenoTick(dt,p,o,LT);
  else{
    let jx=joy.x,jy=joy.y;const k=keys;if(k.ArrowLeft||k.KeyA)jx=-1;if(k.ArrowRight||k.KeyD)jx=1;if(k.ArrowUp||k.KeyW)jy=-1;if(k.ArrowDown||k.KeyS)jy=1;
    const m=Math.hypot(jx,jy);if(m>1){jx/=m;jy/=m}
    // segurando firme pra um lado: depois de meio segundo o bicho corre
    const dd=Math.abs(jx)>.6?Math.sign(jx):0;if(dd&&dd===RUN.d)RUN.t+=dt;else{RUN.t=0;RUN.d=dd}
    const kr=Math.max(0,Math.min(1,(RUN.t-.45)/.35)),vx=78+kr*100;
    p.x=Math.max(12,Math.min(WW-12,p.x+jx*vx*dt));p.y=Math.max(y0,Math.min(y1,p.y+jy*46*dt));p.mv=m>.15?(kr>.5?2:1):0;if(Math.abs(jx)>.15)p.face=jx>0?1:-1;
    if(hjc!==p.ljc){p.ljc=hjc;if(p.z<=0){p.vz=150;SFX.jump();for(let i=0;i<5;i++)HPART.push({x:p.x+(Math.random()-.5)*8,y:p.y,vx:(Math.random()-.5)*30,vy:-15-Math.random()*15,l:.4})}}
  }
  p.vz-=520*dt;p.z=Math.max(0,p.z+p.vz*dt);if(p.z===0){if(p.vz<-60){p.sq=.25;for(let i=0;i<6;i++)HPART.push({x:p.x+(Math.random()-.5)*10,y:p.y,vx:(Math.random()-.5)*36,vy:-6-Math.random()*12,l:.35})}p.vz=Math.max(0,p.vz)}
  if(p.z===0&&p.mv===1&&Math.random()<dt*8)HPART.push({x:p.x-p.face*4,y:p.y,vx:-p.face*8,vy:-10,l:.35});
  if(p.z===0&&p.mv===2){if(Math.random()<dt*20)HPART.push({x:p.x-p.face*5,y:p.y,vx:-p.face*(14+Math.random()*16),vy:-12-Math.random()*12,l:.4});
    if(!LEVE()&&Math.random()<dt*9)HPART.push({x:p.x-p.face*(8+Math.random()*8),y:p.y-5-Math.random()*12,vx:-p.face*36,vy:0,l:.16,ln:1})}
  hubNear=null;if(!RIDE.on)STATIONS.forEach(s=>{if(Math.abs(p.x-s.x)<18)hubNear=s});
  // a dupla: online vem pela rede; sozinho, segue tu (ou vem no trenó amarrado atrás)
  if(mode==='solo'){if(!o.treno){const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy),vm=p.mv===2?7:3.2;if(d>26){const kk=Math.min(1,dt*vm);o.x+=dx*kk*(1-26/d);o.y+=dy*kk*(1-26/d);o.mv=p.mv===2&&d>40?2:1;o.face=dx>0?1:-1}else o.mv=0}
    o.z=Math.max(0,o.z+(o.vz-=520*dt)*dt);if(o.z===0)o.vz=0;if(p.vz>100&&o.z===0&&Math.random()<.5)o.vz=140}
  else if(o.has){const kk=Math.min(1,dt*12),ty=LT+Math.max(4,Math.min(44,o.ry));o.x+=(o.tx-o.x)*kk;o.y+=(ty-o.y)*kk;o.z+=(o.tz-o.z)*kk}
  // a altura vai em relação ao chão: em pé e deitado o chão fica em lugares diferentes da tela
  if(mode!=='solo'&&fn%3===0)send({t:'h',p:[Math.round(p.x),Math.round(p.y-LT),p.face,Math.round(p.z),p.mv]});
  HP.forEach(q=>{q.t+=dt*(q.mv===2?1.8:1);q.sq=Math.max(0,(q.sq||0)-dt)});
  const b=$('hEnter');if(hubNear){b.style.display='flex';b.className='act px '+(hubNear.ok?'pYel':'pDark');b.querySelector('b').textContent=hubNear.ok?'ENTRAR':'EM BREVE';b.querySelector('small').textContent=hubNear.nome}else b.style.display='none';
  const alvo=Math.max(0,Math.min(WW-W,p.x-W/2+(RIDE.on?p.face*W*.12:0)));MW.cam+=(alvo-MW.cam)*Math.min(1,dt*(RIDE.on?11:5));
  renderMundo(dt);
}

// ---------- viagem de trenó (botão JOGOS): desliza pela vila até a casinha e entra ----------
function viajar(id){const s=STATIONS.find(s=>s.id===id);if(!s||scene!=='hub'||RIDE.on)return;
  const me=myIdx(),p=HP[me],o=HP[1-me],d=Math.abs(s.x-p.x);
  if(d<20){openStation(id);return}
  Object.assign(RIDE,{on:true,id,de:p.x,para:s.x,t:-.32,dur:Math.max(.8,Math.min(1.9,.6+d/1100)),y:laneTop()+25,fim:0,chegou:0,foi:0,entrou:0});
  p.mv=3;p.face=s.x>p.x?1:-1;p.vz=120;p.z=Math.max(p.z,.1);RUN.t=0;if(mode==='solo'){o.treno=1;o.mv=3;o.vz=110}
  SFX.jump();vibra(10);banner(s.nome,'indo de trenó');mPuffHub(p.x,p.y)}
function mPuffHub(x,y){for(let i=0;i<8;i++)HPART.push({x:x+(Math.random()-.5)*20,y:y-Math.random()*3,vx:(Math.random()-.5)*40,vy:-10-Math.random()*20,l:.45})}
function trenoTick(dt,p,o,LT){
  RIDE.t+=dt;p.ljc=hjc;p.mv=3;const dir=RIDE.para>RIDE.de?1:-1;p.face=dir;
  const u=Math.max(0,Math.min(1,RIDE.t/RIDE.dur)),e=u<.5?2*u*u:1-2*(1-u)*(1-u),x0=p.x;
  if(RIDE.t>0&&!RIDE.foi){RIDE.foi=1;SFX.treno(RIDE.dur)}
  if(RIDE.t>=0)p.x=RIDE.de+(RIDE.para-RIDE.de)*e;
  p.y+=(RIDE.y-p.y)*Math.min(1,dt*5);
  const v=Math.abs(p.x-x0)/Math.max(dt,1e-4);
  // neve espirrando atrás e risquinhos de velocidade
  if(v>40&&Math.random()<dt*(LEVE()?14:30))HPART.push({x:p.x-dir*12,y:p.y-1,vx:-dir*(20+Math.random()*30),vy:-14-Math.random()*18,l:.45});
  if(v>450&&!LEVE()&&Math.random()<dt*16)HPART.push({x:p.x-dir*(14+Math.random()*34),y:p.y-4-Math.random()*18,vx:-dir*70,vy:0,l:.14,ln:1});
  if(mode==='solo'){o.treno=1;o.mv=3;o.face=dir;const tx=p.x-dir*38,ty=p.y-3,kk=Math.min(1,dt*(RIDE.t>0?16:7));o.x+=(tx-o.x)*kk;o.y+=(ty-o.y)*kk}
  if(RIDE.t>=RIDE.dur){
    if(!RIDE.chegou){RIDE.chegou=1;SFX.freia();vibra(14);for(let i=0;i<12;i++)HPART.push({x:p.x+dir*14,y:p.y-1,vx:dir*(10+Math.random()*50),vy:-16-Math.random()*26,l:.5})}
    RIDE.fim+=dt;
    if(RIDE.fim>.38&&!RIDE.entrou){RIDE.entrou=1;openStation(RIDE.id)} // fica no trenó até a cena trocar
  }
}
// trenó de madeira com a ponta da frente enrolada (virado pra direita; espelha pra esquerda)
const TRENO={};
function trenoSpr(dir){const k=dir>0?'d':'e';if(TRENO[k])return TRENO[k];const G=gGrid(32,13);
  for(let x=2;x<=24;x++){gSet(G,x,9,'L');gSet(G,x,10,'M')}
  for(let y=0;y<13;y++)for(let x=18;x<32;x++){const dx=x+.5-24.5,dy=y+.5-6.5,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    if(d>=2.6&&d<=4.6&&a>-2.55&&a<1.62)gSet(G,x,y,d<3.6?'L':'M')}
  for(let x=4;x<=22;x+=6)gSet(G,x,10,'D');gSet(G,2,10,'D');
  gOutline(G,'o');return TRENO[k]=gCanvas(G,{L:'#f2c07a',M:'#c98048',D:'#8a4e24',o:'#3a1e14'},dir<0)}
const HPART=[];
// filhote de pinguim (cinza fofinho) pra patinar na pista
const FILHOTE={};
function filhoteSpr(dir){const k=dir>0?'d':'e';if(FILHOTE[k])return FILHOTE[k];const G=gGrid(9,9);
  gStamp(G,["..BBB..",".BBwwB.",".BBwkwy",".BBwwB.",".DBwwB.","..DDD..","..y.y.."],1,1);gOutline(G,'o',['y']);
  return FILHOTE[k]=gCanvas(G,{B:'#9aa3c2',D:'#7a83a6',w:'#ffffff',k:'#1d1634',y:'#ffbe3d',o:PET_OUT},dir<0)}
function gotHub(a){if(!Array.isArray(a)||a.length<5)return;const o=HP[1-myIdx()];o.tx=Math.max(0,Math.min(WW,+a[0]||0));o.ry=+a[1]||20;o.face=a[2]>0?1:-1;o.tz=Math.max(0,+a[3]||0);o.mv=a[4]|0;
  if(!o.has){o.x=o.tx;o.y=laneTop()+Math.max(4,Math.min(44,o.ry));o.z=o.tz}o.has=true}
function petQuadro(q){if(q.z>0)return petAnimFr(q.vz>0?'jump':'fall',q.t);if(q.mv)return petAnimFr('walk',q.t);return petAnimFr(q.feliz>0?'happy':'idle',q.t)}

// efeitos animados da vila: fumaça, pisca-pisca, brilhos, globo da discoteca, bandeiras e brilho das luzes à noite
function fxMundo(g,cam){const LT=laneTop(),fx=MW.fx,noite=MW.ck==='noite';
  // fumaça das chaminés
  fx.fumaca.forEach(f=>{for(let i=0;i<5;i++){const t=(tNow*.5+i/5)%1,x=f.x-cam+Math.round(Math.sin(t*6+i)*2+t*8),y=f.y-Math.round(t*26),r=1+Math.round(t*2.5);if(x<-10||x>W+10)continue;g.globalAlpha=.75*(1-t);pOval(g,x,y,r,r,noite?'#9aa0d0':'#ffffff');g.globalAlpha=1}});
  // boia da vara fincada: balança e de vez em quando afunda (peixe beliscando), com uma rodinha na água
  if(fx.boia){const b=fx.boia,x=b.x-cam;if(x>-10&&x<W+10){const fisga=Math.sin(tNow*.9+2)>.92,dy=fisga?1+Math.round(Math.abs(Math.sin(tNow*18))):Math.round(Math.sin(tNow*2.2)*.6);
    for(let y=b.ty+1;y<b.y+dy;y+=2)pPix(g,b.tx-cam-1,y,'#ffffffaa');pRect(g,x-1,b.y+dy,3,2,CP.red1);pPix(g,x-1,b.y+dy,'#ffffff');
    if(fisga||Math.floor(tNow*1.3)%4===0){const r=2+Math.floor((tNow*6)%3);pRect(g,x-r,b.y+2,r*2+1,1,CP.i0)}}}
  // ursão do telhado: braço da direita parado ou dando tchau
  if(fx.urso){const u=fx.urso,x=u.x-cam;if(x>-20&&x<W+20){const t=tNow%5.2,acena=t>3.8,ax=acena?x+3+Math.round(Math.sin(tNow*14)*2):x,ay=acena?u.y-9:u.y;
    pOval(g,ax,ay,3,4,'#3a2010');pOval(g,ax,ay,2,3,'#7a4a22');if(acena)pPix(g,ax-1,ay-2,'#a0642f')}}
  // um peixe pula do buraco da pesca de vez em quando
  if(fx.pula&&!LEVE()){const b=fx.pula,x=b.x-cam,t=(tNow+1.3)%6.5;if(x>-20&&x<W+20&&t<.9){const u=t/.9,fx2=Math.round(x-4+u*9),fy=Math.round(b.y-Math.sin(u*Math.PI)*13),d=u<.5?-1:1;
      pRect(g,fx2-2,fy-1,5,3,'#1d1634');pRect(g,fx2-1,fy,3,1,'#ffb347');pPix(g,fx2+2,fy-1+(d>0?1:0),'#ffb347');pPix(g,fx2-2,fy+(d>0?0:1),'#e8741e');
      if(u<.18||u>.82){pPix(g,x-3,b.y-2,'#ffffff');pPix(g,x+3,b.y-3,'#ffffff');pPix(g,x,b.y-4,'#ffffff')}}}
  // filhote de pinguim patinando na pista de gelo
  if(fx.patina){const p=fx.patina,per=7,t=(tNow%per)/per,u=t<.5?t*2:2-t*2,e=u<.5?2*u*u:1-2*(1-u)*(1-u),xw=p.x0+(p.x1-p.x0)*e,x=Math.round(xw-cam);
    if(x>-10&&x<W+10){const dir=t<.5?1:-1,s=filhoteSpr(dir),bob=Math.abs(Math.sin(tNow*6))>.8?1:0;g.globalAlpha=.25;pRect(g,x-3,p.y+1,7,1,'#1d1634');g.globalAlpha=1;g.drawImage(s,x-4,p.y-s.height+1-bob);
      if(Math.floor(tNow*10)%3===0)pPix(g,x-dir*5,p.y,'#ffffff')}}
  // caixas de som do iglu: o cone pula no ritmo e saem notinhas musicais
  (fx.som||[]).forEach((c,k)=>{const x=c.x-cam;if(x<-20||x>W+20)return;const bt=(tNow*118/60)%1;if(bt<.25){pOval(g,x,c.y,4,4,'#4a3d70');pOval(g,x,c.y,2,2,'#1d1634');pPix(g,x-1,c.y-2,'#8a7ab8')}
    if(LEVE())return;for(let i=0;i<3;i++){const t=(tNow*.45+i/3+k*.17)%1,nx=Math.round(x+Math.sin(t*7+i*2+k)*5+(k?4:-4)*t),ny=Math.round(c.y-20-t*26);if(t>.92)continue;
      const cor=[CP.pk1,CP.y1,CP.i1][(i+k)%3];g.globalAlpha=t<.15?t/.15:t>.7?(.92-t)/.22:1;pRect(g,nx,ny,2,2,cor);pRect(g,nx+1,ny-5,1,5,cor);pPix(g,nx+2,ny-5,cor);pPix(g,nx+3,ny-4,cor);g.globalAlpha=1}});
  // pisca-pisca, estrela, globo de discoteca, bandeiras
  fx.piscas.forEach(l=>{const x=l.x-cam;if(x<-2||x>W+2)return;if(Math.sin(tNow*3+l.p)>-.2){pPix(g,x,l.y,l.c);if(noite)pPix(g,x,l.y-1,l.c+'88')}});
  fx.brilhos.forEach((s,i)=>{const x=s.x-cam;if(x<-4||x>W+4)return;const k=Math.floor(tNow*3+i)%4;if(k===0){pPix(g,x,s.y-2,s.c);pPix(g,x,s.y+2,s.c);pPix(g,x-2,s.y,s.c);pPix(g,x+2,s.y,s.c)}});
  if(fx.disco){const x=fx.disco.x-cam,y=fx.disco.y;pOval(g,x,y,4,4,CP.g1);for(let j=-3;j<=3;j+=2)for(let i=-3;i<=3;i+=2)if((i+j+Math.floor(tNow*6))%4===0)pPix(g,x+i,y+j,'#ffffff');
    for(let i=0;i<6;i++){const a=tNow*1.5+i;const lx=Math.round(x+Math.cos(a)*30),ly=Math.round(LT-6+Math.sin(a*1.3)*4);pPix(g,lx,ly,[CP.pk1,CP.y1,CP.i1,CP.p0][i%4])}}
  fx.bandeiras.forEach(b=>{const x=b.x-cam;if(x<-20||x>W+10)return;pRect(g,x,b.y,1,b.h+2,CP.g3);const w=Math.floor(tNow*5+b.x)%2;
    b.c.forEach((c,i)=>{pRect(g,x+1,b.y+i*3,7+(w&&i===b.c.length-1?1:0),3,c);pPix(g,x+7+w,b.y+i*3+1,c)})});
  // brilho das luzes à noite
  if(noite&&!LEVE()){g.globalCompositeOperation='lighter';MW.luzes.forEach(l=>{const x=l.x-cam;if(x<-l.r||x>W+l.r)return;const s=glowSpr(Math.round(l.r*(1+.04*Math.sin(tNow*4+l.x))),l.c);g.drawImage(s,Math.round(x-s.width/2),Math.round(l.y-s.height/2))});g.globalCompositeOperation='source-over'}
}
function renderMundo(dt){
  const g=ctx,LT=laneTop(),cam=Math.round(MW.cam),fx=MW.fx,noite=MW.ck==='noite';
  g.imageSmoothingEnabled=false;
  g.drawImage(MW.ceu,0,0);
  if(noite){ESTRELAS.forEach(s=>{if(s.x>W||s.y>LT-40)return;const a=.5+.5*Math.sin(tNow*2+s.p);if(a>.35){g.fillStyle=a>.8?'#ffffff':'#b8c0ff';g.fillRect(s.x,s.y,1,1)}});estrelaCadente(g)}
  g.drawImage(MW.longe,-Math.round(cam*.22),0);
  g.drawImage(MW.meio,-Math.round(cam*.5),0);
  g.drawImage(MW.vila,cam,0,W,H,0,0,W,H);
  fxMundo(g,cam);
  vidaTick(dt,cam);vidaChao(g,cam);
  // setinha em cima da porta quando tá perto
  if(hubNear){const x=hubNear.x-cam,y=LT-6-Math.round(Math.abs(Math.sin(tNow*5))*3);pRect(g,x-3,y-4,7,1,'#ffffff');pRect(g,x-2,y-3,5,1,'#ffffff');pRect(g,x-1,y-2,3,1,'#ffffff');pPix(g,x,y-1,'#ffffff')}
  // poeirinha dos passos e efeito da lojinha
  for(let i=HPART.length-1;i>=0;i--){const q=HPART[i];q.l-=dt;if(q.l<=0){HPART.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;if(!q.ln)q.vy+=(q.c?10:40)*dt;g.globalAlpha=Math.min(1,q.l*3);
    if(q.ln)pRect(g,q.x-cam-2,q.y,4,1,'#ffffff');else if(q.s)pRect(g,q.x-cam,q.y,q.s,q.s,q.c);else pPix(g,q.x-cam,q.y,q.c||'#ffffff');g.globalAlpha=1}
  const me=myIdx(),tags=[];
  // sozinho, os dois trenós vão amarrados pela corda
  if(mode==='solo'&&HP[0].mv===3&&HP[1].mv===3){const a=HP[me],o=HP[1-me],d=a.face;cordaEntre(g,a.x-d*12-cam,a.y-4,o.x+d*15-cam,o.y-8,COSP[0].rope||'#c98a4b')}
  // bichos e passarinhos do fundo pra frente (quem tá mais embaixo na tela fica na frente)
  const L=[];[0,1].forEach(i=>{const q=HP[i];if(mode!=='solo'&&scene==='hub'&&i!==me&&!q.has)return;L.push({y:q.y,i})});
  if(!LEVE())AVES.forEach(a=>{if(a.st!=='fora')L.push({y:a.z>10?1e4:LT+a.ry,a})});
  L.sort((a,b)=>a.y-b.y).forEach(o=>{if(o.a){aveDesenha(g,o.a,cam);return}
    const i=o.i,q=HP[i],x=Math.round(q.x-cam),y=Math.round(q.y),tr=q.mv===3;
    const anda=Math.abs(q.x-(q.px==null?q.x:q.px))>.4;q.px=q.x;const bob=tr&&anda?Math.floor(tNow*16+i)%2:0;
    g.globalAlpha=.28;pOval(g,x+(tr?q.face*2:0),y,tr?15:7-Math.min(3,q.z/12),2,'#1d1634');g.globalAlpha=1;
    const fr=tr?petAnimFr('happy',q.t):petQuadro(q),spr=SPRITES[i][fr][q.face>0?0:1],sq=(q.sq||0),sw=Math.round(FW*(1+sq*.3)),sh=Math.round(FH*(1-sq*.3)),top=y-sh+1-Math.round(q.z)-(tr?1+bob:0);
    g.drawImage(spr,x-Math.floor(sw/2),top,sw,sh);
    if(tr){const t=trenoSpr(q.face);g.drawImage(t,q.face>0?x-13:x-18,y-12-bob)}
    // nome em cima do bicho (o teu sempre; o da dupla quando é gente de verdade), coladinho na cabeça (ou no chapéu)
    if(scene==='hub'){const nm=i===me?meuNome():mode!=='solo'?NICKS[i]:'';if(nm)tags.push({t:nm,x,y:top+sprTopo(spr)-10,eu:i===me})}
  });
  // plaquinha com o nome; se os dois nomes encostam, o de trás sobe um pouco
  if(tags.length===2){const[a,b]=tags;if(Math.abs(a.x-b.x)<(pxTextW(a.t)+pxTextW(b.t))/2+6&&Math.abs(a.y-b.y)<10){const c=a.y<=b.y?a:b;c.y=Math.min(a.y,b.y)-10}}
  tags.forEach(tg=>{const w=pxTextW(tg.t),x0=tg.x-Math.ceil(w/2)-2;g.globalAlpha=.62;pRect(g,x0,tg.y-2,w+4,9,'#1d1634');g.globalAlpha=1;
    pPix(g,tg.x,tg.y+7,'#1d1634');pxTextC(g,tg.t,tg.x,tg.y,tg.eu?'#ffffff':'#ffd84a')});
  if(scene==='menu')cordaMenu(g,cam);
  // neve da frente e flocos caindo
  g.drawImage(MW.frente,-Math.round(cam*1.15),H-14);
  SNOW_H.forEach((s,i)=>{if(LEVE()&&i%2)return;s.y+=s.v*dt;s.x+=Math.sin(tNow+s.o)*6*dt;if(s.y>H){s.y=-2;s.x=Math.random()*W}g.fillStyle=noite?'#dfe4ffcc':'#ffffffdd';g.fillRect(Math.round(((s.x-cam*.3)%W+W)%W),Math.round(s.y),s.s,s.s)});
}
// primeira linha com desenho de uma figurinha (pra plaquinha do nome ficar logo acima da cabeça ou do chapéu)
function sprTopo(c){if(c._topo!=null)return c._topo;let t=0;try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;t=c.height;
  for(let y=0;y<c.height&&t===c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){t=y;break}}catch(e){}return c._topo=t}
function cordaEntre(g,ax,ay,bx,by,cor){const mx=(ax+bx)/2,my=Math.max(ay,by)+3,n=Math.ceil(Math.abs(bx-ax))+2,sb=cordaSombra(cor);for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=Math.round(u*u*ax+2*u*t*mx+t*t*bx),y=Math.round(u*u*ay+2*u*t*my+t*t*by);pPix(g,x,y+1,sb);pPix(g,x,y,cordaCor(cor,i))}}
const SNOW_H=Array.from({length:46},()=>({x:Math.random()*420,y:Math.random()*220,v:9+Math.random()*16,s:Math.random()<.25?2:1,o:Math.random()*6}));

// joystick
{const base=$('joy'),knob=$('joyK');let pid=null;
  const upd=e=>{const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;let dx=(e.clientX-cx)/R,dy=(e.clientY-cy)/R;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*R*.6}px,${dy*R*.6}px)`};
  base.addEventListener('pointerdown',e=>{e.preventDefault();unlock();pid=e.pointerId;base.setPointerCapture(pid);upd(e)});
  base.addEventListener('pointermove',e=>{if(e.pointerId===pid)upd(e)});
  ['pointerup','pointercancel'].forEach(ev=>base.addEventListener(ev,e=>{if(e.pointerId===pid){pid=null;joy.x=joy.y=0;knob.style.transform=''}}));
  $('hJump').addEventListener('pointerdown',e=>{e.preventDefault();hjc++});
  addEventListener('keydown',e=>{if(scene==='hub'&&e.code==='Space'&&!e.repeat)hjc++;if(scene==='hub'&&e.code==='Enter'&&hubNear)openStation(hubNear.id)});
  $('hEnter').addEventListener('click',()=>{if(hubNear)openStation(hubNear.id)});
}
function openStation(id){const s=STATIONS.find(s=>s.id===id);if(!s||!s.ok)return;if(id==='loja'){abrirLoja();return}goScene(id)}
