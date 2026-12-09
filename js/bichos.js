// ===== BICHOS EM PIXEL ART (alta definição) =====
// 4 bichos: pinguim (azul, topete), pinguina (rosa, laço), gato e coelho. Olhando pra direita (espelha pra esquerda).
// Cada quadro é desenhado em 44x52 pontinhos e aparece com o tamanho de 22x26 pixels do cenário:
// cada pixel do bicho é meio pixel do mundo, então dá pra ter mais detalhe (olho, brilho, pelinho) sem perder o estilo.
// As partes são ovais com luz de volume (claro em cima-esquerda, sombra embaixo, luz de contorno atrás) e contorno da própria cor.
const FW=22,FH=26,PW=44,PH=52;
const BICHOS={pinguim:{nome:'PINGUIM',cor:'#3b6fe0'},pinguina:{nome:'PINGUINA',cor:'#ff6fae'},gato:{nome:'GATO',cor:'#ff9a3c'},coelho:{nome:'COELHO',cor:'#f4efff'}};
// rampas de cor: [brilho, claro, base, sombra, fundo], contorno, luz de trás
const RP={
  azul:{r:['#b4d0ff','#74a0ff','#3e70e2','#2b52bc','#1e3a8e'],o:'#121636',rim:'#9ad8ff'},
  rosa:{r:['#ffd6ea','#ffa2cc','#ff70ae','#dc4c8e','#a8346c'],o:'#3a0f2e',rim:'#ffe0f2'},
  branco:{r:['#ffffff','#ffffff','#f3f5ff','#cfd5f0','#a2abd8'],o:'#2e3260'},
  laranja:{r:['#ffd9a2','#ffbb68','#ff9c3e','#df7226','#ab4e18'],o:'#381808',rim:'#ffe8b8'},
  creme:{r:['#fffcf4','#fff5e4','#f8e4c4','#dfc39c','#bb986e'],o:'#46281a'},
  neve:{r:['#ffffff','#ffffff','#f2edff','#d6cbf2','#ab9cd8'],o:'#36305e',rim:'#ffffff'},
  pe:{r:['#ffe28c','#ffc44c','#ffa02e','#e2761c','#b25214'],o:'#461f08'},
  bico:{r:['#ffe9a0','#ffcc55','#ffa630','#e2781c','#b25214'],o:'#461f08'},
  orelha:{r:['#ffd0e2','#ffbcd6','#ffa8c8','#f08ab0','#cc6a92'],o:'#4a1a30'},
  laco:{r:['#ff9db0','#ff6d86','#f0465e','#c22c48','#8e1c36'],o:'#3a0818'}};
const OLHO={pinguim:'#3d66e0',pinguina:'#9a4ae0',gato:'#2fb36a',coelho:'#d0405e'};
const LN=(()=>{const v=[-.5,-.62,.6],m=Math.hypot(...v);return v.map(a=>a/m)})();

// ---- buffer de pontinhos ----
let PB=null,PARTS=[],PXP={};
function pbNew(){PB={c:new Array(PW*PH).fill(null),p:new Int16Array(PW*PH).fill(-1)};PARTS=[];PXP={}}
function pbPart(o){PARTS.push(o);return PARTS.length-1}
function pbPut(x,y,col,pid){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=PW||y>=PH)return;const i=y*PW+x;PB.c[i]=col;PB.p[i]=pid}
function pbGetP(x,y){return x<0||y<0||x>=PW||y>=PH?-1:PB.p[y*PW+x]}
function tom(nx,ny,x,y,bias){const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));const I=nx*LN[0]+ny*LN[1]+nz*LN[2]+(bias||0)+(BAYER[y&3][x&3]/16-.47)*.2;return I>.8?0:I>.5?1:I>.12?2:I>-.2?3:4}
// risca a borda de uma parte por cima das partes de trás (contorno de desenho)
function pbEdge(pid){const o=PARTS[pid].o,add=[];for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){if(PB.p[y*PW+x]!==pid)continue;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=pbGetP(x+dx,y+dy);if(q!==-1&&q!==pid&&!PARTS[q].noEdge){add.push([x,y]);break}}}
  add.forEach(([x,y])=>{PB.c[y*PW+x]=o})}
// oval (ou junção de ovais) com luz de volume; region troca a rampa (barriga, focinho)
function pbBlob(ovs,rp,opt={}){const pid=pbPart({o:rp.o,noEdge:opt.noEdge});let x0=PW,y0=PH,x1=0,y1=0;
  ovs.forEach(o=>{x0=Math.min(x0,o[0]-o[2]-1);y0=Math.min(y0,o[1]-o[3]-1);x1=Math.max(x1,o[0]+o[2]+1);y1=Math.max(y1,o[1]+o[3]+1)});
  for(let y=Math.max(0,Math.floor(y0));y<=Math.min(PH-1,y1);y++)for(let x=Math.max(0,Math.floor(x0));x<=Math.min(PW-1,x1);x++){
    let b=null,bd=9;for(const o of ovs){const nx=(x+.5-o[0])/o[2],ny=(y+.5-o[1])/o[3],d=nx*nx+ny*ny;if(d<=1&&d<bd){bd=d;b=[nx,ny]}}if(!b)continue;
    let R=rp;if(opt.region){const r2=opt.region(x,y);if(r2)R=r2}
    const t=tom(b[0],b[1],x,y,opt.bias);let c=R.r[t];if(R.rim&&b[0]>.6&&t>=3&&b[1]>-.7&&b[1]<.6)c=R.rim;pbPut(x,y,c,pid)}
  if(opt.edge)pbEdge(pid);return pid}
// cápsula (braço, orelha, perna)
function pbCap(x1,y1,x2,y2,r,rp,opt={}){const pid=pbPart({o:rp.o,noEdge:opt.noEdge}),dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy||1;
  for(let y=Math.floor(Math.min(y1,y2)-r-1);y<=Math.max(y1,y2)+r+1;y++)for(let x=Math.floor(Math.min(x1,x2)-r-1);x<=Math.max(x1,x2)+r+1;x++){
    const px=x+.5,py=y+.5,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/L2)),cx=x1+dx*t,cy=y1+dy*t,nx=(px-cx)/r,ny=(py-cy)/r;if(nx*nx+ny*ny>1)continue;
    let R=rp;if(opt.tip&&t>opt.tipT)R=opt.tip;if(opt.inner&&nx*nx+ny*ny<.3&&t>.15&&t<.9)R=opt.inner;
    pbPut(x,y,R.r[tom(nx,ny,x,y,opt.bias)],pid)}
  if(opt.edge)pbEdge(pid);return pid}
// cápsula que afina da base (r1) até a ponta (r2): asinha, bracinho, pedaço de rabo
function pbTaper(x1,y1,x2,y2,r1,r2,rp,opt={}){const pid=opt.pid!=null?opt.pid:pbPart({o:rp.o,noEdge:opt.noEdge}),dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy||1,R=Math.max(r1,r2);
  for(let y=Math.floor(Math.min(y1,y2)-R-1);y<=Math.max(y1,y2)+R+1;y++)for(let x=Math.floor(Math.min(x1,x2)-R-1);x<=Math.max(x1,x2)+R+1;x++){
    const px=x+.5,py=y+.5,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/L2)),r=r1+(r2-r1)*t,cx=x1+dx*t,cy=y1+dy*t,nx=(px-cx)/r,ny=(py-cy)/r;if(nx*nx+ny*ny>1)continue;
    let RR=rp;if(opt.tip&&t>opt.tipT)RR=opt.tip;if(opt.stripe&&opt.stripe(t))RR={r:rp.r.map((c,i)=>rp.r[Math.min(4,i+2)])};
    pbPut(x,y,RR.r[tom(nx,ny,x,y,opt.bias)],pid)}
  if(opt.edge)pbEdge(pid);return pid}
// polígono com luz simples
function pbPoly(pts,rp,opt={}){const pid=pbPart({o:rp.o});let x0=PW,y0=PH,x1=0,y1=0,cx=0,cy=0;pts.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);cx+=p[0]/pts.length;cy+=p[1]/pts.length});
  const sx=(x1-x0)/2||1,sy=(y1-y0)/2||1;
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const yc=y+.5,xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc&&b[1]>yc)||(b[1]<=yc&&a[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.round(xs[k]);x<Math.round(xs[k+1]);x++){const nx=Math.max(-.95,Math.min(.95,(x+.5-cx)/sx*.8)),ny=Math.max(-.95,Math.min(.95,(yc-cy)/sy*.8));pbPut(x,y,rp.r[tom(nx,ny,x,y,opt.bias)],pid)}}
  if(opt.edge)pbEdge(pid);return pid}
function pbPx(x,y,c){if(PXP[c]==null)PXP[c]=pbPart({o:c,noEdge:1});pbPut(x,y,c,PXP[c])}
// contorno em volta de tudo, da cor de cada parte
function pbOutline(){const add=[];for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){if(PB.p[y*PW+x]!==-1)continue;let q=-1;
  for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const v=pbGetP(x+dx,y+dy);if(v!==-1){q=v;break}}if(q!==-1)add.push([x,y,PARTS[q].o])}
  add.forEach(([x,y,c])=>{PB.c[y*PW+x]=c;PB.p[y*PW+x]=-2})}
const RGBC={};function rgbOf(c){if(RGBC[c])return RGBC[c];let r;if(c[0]==='#'){r=hexRGB(c).concat(255)}else{const m=c.match(/[\d.]+/g).map(Number);r=[m[0],m[1],m[2],Math.round((m[3]==null?1:m[3])*255)]}return RGBC[c]=r}
function pbCanvas(){const cv2=document.createElement('canvas');cv2.width=PW;cv2.height=PH;const g=cv2.getContext('2d'),id=g.createImageData(PW,PH),d=id.data;
  for(let i=0;i<PW*PH;i++){const c=PB.c[i];if(!c)continue;const v=rgbOf(c);d[i*4]=v[0];d[i*4+1]=v[1];d[i*4+2]=v[2];d[i*4+3]=v[3]}
  g.putImageData(id,0,0);return cv2}

// ---- rampa de 5 tons a partir de uma cor (sombra puxa pro roxo, luz puxa pro amarelo) ----
function hsl(h){const[r,g,b]=hexRGB(h).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let H=0,S=0;
  if(mx!==mn){const d=mx-mn;S=l>.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H*=60}return[H,S,l]}
function hslHex(H,S,L){H=((H%360)+360)%360;S=Math.max(0,Math.min(1,S));L=Math.max(0,Math.min(1,L));const c=(1-Math.abs(2*L-1))*S,x=c*(1-Math.abs((H/60)%2-1)),m=L-c/2;
  const[r,g,b]=H<60?[c,x,0]:H<120?[x,c,0]:H<180?[0,c,x]:H<240?[0,x,c]:H<300?[x,0,c]:[c,0,x];return rgbHex([r+m,g+m,b+m].map(v=>Math.round(v*255)))}
function puxa(h,alvo,q){let d=((alvo-h+540)%360)-180;return h+Math.sign(d)*Math.min(Math.abs(d),q)}
const RAMPAS={};
function rampa(hex){if(RAMPAS[hex])return RAMPAS[hex];let[H,S,L]=hsl(hex);const cinza=S<.12;
  const sh=(dl,q,ds)=>cinza?hslHex(250,.28,L+dl):hslHex(puxa(H,260,q),S+ds,L+dl),li=(dl,q)=>cinza?hslHex(H,S,L+dl):hslHex(puxa(H,60,q),S-.04,L+dl);
  const r=[li(.24,12),li(.12,6),hex,sh(-.15,14,.04),sh(-.28,24,.06)];return RAMPAS[hex]={r,o:hslHex(cinza?250:puxa(H,260,30),cinza?.3:Math.min(.7,S),Math.max(.08,L-.5))}}

// ---- olho, bochecha, cachecol ----
function pbOlho(cx,cy,iris,modo,cilio){const o='#16122e';
  if(modo==='pisca'){for(let x=-2;x<=2;x++)pbPx(cx+x,cy+1+(Math.abs(x)===2?-1:0),o);return}
  if(modo==='feliz'){[[-1,-1],[0,-1],[1,-1],[-2,0],[2,0],[-2,1],[2,1]].forEach(([x,y])=>pbPx(cx+x,cy+y,o));return}
  const rx=2.6,ry=3.6,pid=pbPart({o,noEdge:1});
  for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const nx=(x+.5-cx)/rx,ny=(y+.5-cy)/ry;if(nx*nx+ny*ny>1)continue;
    let c=ny>.25?iris:o;if(ny>.65)c=cMix(iris,'#ffffff',.25);if(modo==='foco'&&ny<-.2)c=null;if(c)pbPut(x,y,c,pid)}
  if(modo==='foco'){for(let x=-2;x<=2;x++)pbPx(cx+x,cy-1,o)}else{pbPx(cx-1,cy-2,'#ffffff');pbPx(cx,cy-2,'#ffffff');pbPx(cx-1,cy-1,'#ffffff');pbPx(cx,cy-1,'#ffffff');pbPx(cx+1,cy+2,'#ffffff')}
  if(cilio){pbPx(cx+2,cy-4,o);pbPx(cx+3,cy-3,o);pbPx(cx+1,cy-5,o)}}
function pbBochecha(cx,cy,c){for(let y=-1;y<=1;y++)for(let x=-2;x<=2;x++){if(Math.abs(x)===2&&Math.abs(y)===1)continue;if((x+y+4)%2===0||y===0)pbPx(cx+x,cy+y,c||'#ff8fb5')}}
// cachecol: faixa de tricô no pescoço + nó atrás com duas pontas que balançam
function pbCachecol(cx,ny,meia,cor,ph,vento){vento=vento==null?.2:vento;const rp=rampa(cor),t={l:rp.r[1],m:rp.r[2],d:rp.r[3]},dk=rp.r[4];
  const pid=pbPart({o:rp.o});
  for(let x=Math.floor(cx-meia);x<=cx+meia;x++){const u=(x+.5-cx)/meia,yy=ny+Math.round(u*u*1.6);
    for(let j=0;j<4;j++){if(PB.p[(yy+j)*PW+x]===-1&&(j===0||j===3))continue;
      let c=j===0?t.l:j===3?t.d:(j===1?((x&1)?t.m:t.l):((x&1)?t.d:t.m));if(u>.55&&j>0)c=j===3?dk:t.d;pbPut(x,yy+j,c,pid)}}
  const kx=Math.round(cx-meia+2.5),ky=ny+Math.round(1.6)+1;
  const ddx=-(.32+.62*vento),ddy=1-.62*vento;
  [[6.5,0,0],[8.5,.8,1.3]].forEach(([L,oy,f])=>{let px=kx,py=ky+oy;for(let s=1;s<=L;s++){const w=Math.sin(ph*Math.PI*2+s*.6+f)*(.6+vento)*(s/L),nx=kx+s*ddx-w*ddy*.6+oy*.5,ny2=ky+oy+s*ddy+w*.6;
      pbTaper(px,py,nx,ny2,1.45,1.3,rp,{pid});px=nx;py=ny2}
    for(let k=-1;k<=1;k++)pbPut(px-1+k,py+2,k?t.d:t.m,pid)});
  pbBlob([[kx+.5,ky+.5,2.3,2]],rp,{edge:0});
  pbEdge(pid);return pid}

// ---- chapéus e acessórios (por cima da cabeça) ----
function pbChapeu(h,hx,hy){
  const R=(a)=>({r:a,o:cMix(a[4],'#000000',.4)});
  switch(h){
    case'gorro':{pbBlob([[hx,hy+3,9,7]],R(['#ff96a6','#ff6a7e','#ec4a60','#bc2c46','#8c1c34']),{edge:1});for(let x=-9;x<=9;x++)for(let y=0;y<3;y++)pbPx(hx+x,hy+5+y,y===0?'#ffffff':(x+y)%2?'#eef2ff':'#d4dcf4');
      pbBlob([[hx-1,hy-4,2.6,2.6]],RP.branco,{edge:1});for(let x=-6;x<=6;x+=3)pbPx(hx+x,hy+1,'#ff96a6');break}
    case'cartola':{const r=R(['#5a4a92','#3e3270','#2a2152','#1c1538','#120d26']);pbBlob([[hx,hy+6,12,2]],r,{edge:1});
      for(let y=-8;y<=5;y++)for(let x=-6;x<=6;x++){const c=x<-4?'#4a3d80':x>3?'#160f2c':'#271e4c';pbPx(hx+x,hy+y,y>=2&&y<=3?(x<-4?'#ff7088':x>3?'#a8243c':'#e0405a'):c)}
      for(let x=-6;x<=6;x++)pbPx(hx+x,hy-9,'#3e3270');break}
    case'coroa':{for(let x=-8;x<=8;x++){for(let y=0;y<5;y++)pbPx(hx+x,hy+2+y,y===0?'#fff2a6':x<-5?'#ffe06a':x>5?'#d49a18':'#ffcf3a')}
      [[-7,0],[-3,-2],[1,-3],[5,-2]].forEach(([dx,dy])=>{for(let k=0;k<4;k++){pbPx(hx+dx+1,hy+1+dy+k,'#ffcf3a');pbPx(hx+dx,hy+2+dy+k,'#ffe06a');pbPx(hx+dx+2,hy+2+dy+k,'#d49a18')}pbPx(hx+dx+1,hy+dy,'#fff6c0')});
      pbPx(hx-4,hy+4,'#e0405a');pbPx(hx-3,hy+4,'#ff7088');pbPx(hx+1,hy+4,'#3a8cff');pbPx(hx+2,hy+4,'#8fc0ff');pbPx(hx+5,hy+4,'#2fb36a');
      for(let x=-8;x<=8;x++)pbPx(hx+x,hy+7,'#a8740e');break}
    case'chifres':{pbBlob([[hx,hy+5,9.5,7]],R(['#eef0f8','#c8cede','#a4abc2','#7c839e','#585e78']),{edge:1});for(let x=-9;x<=9;x++)pbPx(hx+x,hy+9,'#6a7090');
      [-1,1].forEach(s=>{for(let k=0;k<9;k++){const x=hx+s*(8+k*.7),y=hy+3-k*1.1+(k>6?(k-6)*.8:0);pbPx(x,y,k>6?'#fffaf0':'#f4e6c8');pbPx(x,y+1,'#d4bc94');pbPx(x-s,y,'#fffcf4')}});break}
    case'bone':{pbBlob([[hx,hy+4,9,6]],R(['#9cf0c0','#5fd896','#2fb36a','#1e8a50','#156a3c']),{edge:1});for(let x=0;x<11;x++){pbPx(hx+6+x,hy+7,'#2fb36a');pbPx(hx+6+x,hy+8,'#156a3c')}pbPx(hx,hy-1,'#9cf0c0');pbPx(hx-3,hy+2,'#ffffff');pbPx(hx-2,hy+2,'#ffffff');break}
    case'flor':{for(let x=-9;x<=9;x++){pbPx(hx+x,hy+7+Math.round(Math.sin(x*.8)),'#2fb36a');pbPx(hx+x,hy+8+Math.round(Math.sin(x*.8)),'#1e8a50')}
      [[-7,'#ff8fc8'],[-2,'#ffd23f'],[3,'#ff8fc8'],[8,'#a6c8ff']].forEach(([dx,c])=>{const x=hx+dx,y=hy+5;pbPx(x,y-2,c);pbPx(x-2,y,c);pbPx(x+2,y,c);pbPx(x,y+2,c);pbPx(x-1,y-1,c);pbPx(x+1,y-1,c);pbPx(x-1,y+1,c);pbPx(x+1,y+1,c);pbPx(x,y,'#fff6c0')});break}
    case'aureola':{for(let a=0;a<28;a++){const t=a/28*Math.PI*2,x=hx+Math.cos(t)*8,y=hy-3+Math.sin(t)*2.2;pbPx(x,y,Math.sin(t)<0?'#fff2a0':'#ffcf3a')}break}
    case'gato':{[-1,1].forEach(s=>{const x0=hx+s*6;pbPoly([[x0-4,hy+7],[x0+s*1,hy-3],[x0+4,hy+7]],R(['#5a4a92','#3e3270','#2a2152','#1c1538','#120d26']),{edge:1});pbPoly([[x0-2,hy+6],[x0+s*1,hy+1],[x0+2,hy+6]],RP.orelha)});break}
  }}
function pbAcess(a,ex,ey,neck,backX){
  switch(a){
    case'oculos':{const o='#3e2f6e';for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.hypot(x/4.2,y/4.4);if(d>1)continue;if(d>.72)pbPx(ex+x,ey+y,o);else{const i=(ey+y)*PW+(ex+x),c=PB.c[i];if(c&&c[0]==='#')PB.c[i]=cMix(c,'#9fe0ff',.28)}}
      for(let k=1;k<9;k++)pbPx(ex-4-k,ey-1+Math.floor(k/5),o);pbPx(ex-2,ey-2,'#ffffff');break}
    case'gravata':{const x=ex+1,y=neck+4,rp={r:['#ff8aa0','#ff6a7e','#ec4a60','#bc2c46','#8c1c34'],o:'#4a0c1c'};pbPoly([[x-4,y-2],[x,y+1],[x-4,y+4]],rp,{edge:1});pbPoly([[x+4,y-2],[x,y+1],[x+4,y+4]],rp,{edge:1});pbBlob([[x,y+1,1.6,1.6]],rp,{edge:1});break}
    case'bigode':{const o='#2a1a10';for(let x=-4;x<=4;x++){const y=ey+6+Math.round(Math.abs(x)*.35-(Math.abs(x)>3?1:0));pbPx(ex+3+x,y,o);if(Math.abs(x)<3)pbPx(ex+3+x,y+1,o)}break}
    case'mochila':{pbBlob([[backX,neck+8,5,6.5]],{r:['#e8a868','#c98a4b','#9a6234','#744624','#523018'],o:'#2c1408'},{edge:1});for(let y=-3;y<=3;y++)pbPx(backX+4,neck+8+y,'#5a3018');pbPx(backX-1,neck+10,'#ffd23f');pbPx(backX,neck+10,'#ffd23f');break}
  }}

// ---- pose → desenho ----
// pose: bob (sobe/desce), sy/sx (estica/amassa), braço da frente e de trás (ângulo, 0 = pra baixo, + = pra frente),
// pés (deslocamento e altura), orelha, rabo, fase do cachecol, olhos (aberto, pisca, feliz, foco)
function pbBicho(type,pose,cos){pbNew();
  // ângulo dos braços: 0 = pra baixo, positivo = pra frente (direita), negativo = pra trás
  const P={bob:0,sy:1,sx:1,aN:0,aF:0,fF:[0,0],fB:[0,0],ear:0,tail:0,sc:0,vento:.2,olho:'aberto',...pose};
  const b=P.bob,pelo=type==='gato'||type==='coelho';
  const corpo=type==='pinguim'?RP.azul:type==='pinguina'?RP.rosa:type==='gato'?RP.laranja:RP.neve;
  const barriga=type==='gato'?RP.creme:RP.branco;
  const escuro={r:corpo.r.slice(1).concat([cMix(corpo.r[4],'#000000',.3)]),o:corpo.o};
  const listra={r:[corpo.r[2],corpo.r[3],corpo.r[4],cMix(corpo.r[4],'#000000',.2),cMix(corpo.r[4],'#000000',.35)],o:corpo.o};
  const pf=(dx,dy,rp,front)=>pbBlob([[(front?26:16)+dx,49.4+dy,pelo?4.2:4.6,2.5]],rp,{edge:front});
  const braco=(x,y,a,L,r1,r2,rp,o)=>pbTaper(x,y,x+Math.sin(a)*L,y+Math.cos(a)*L,r1,r2,rp,o);
  const post=[];
  if(!pelo){
    // ---------- pinguins: corpo de ovo (cabeça e corpo juntos) ----------
    const aN=P.aN-.35,aF=P.aF-.45;
    const ry=12.6*P.sy,rx=13*P.sx,bcy=49.6-ry+b,hcy=bcy-15*P.sy;
    braco(16,bcy-4,aF,9,3.2,1.4,escuro,{noEdge:1});
    pf(P.fB[0],P.fB[1],{r:RP.pe.r.slice(1).concat(['#8a3a0e']),o:RP.pe.o},false);
    pbBlob([[21,bcy,rx,ry],[22,hcy,12.6*P.sx,11.6*P.sy]],corpo,{region:(x,y)=>{const bel=((x+.5-27)/8)**2+((y+.5-bcy-.5)/(10*P.sy))**2<=1,fac=((x+.5-28.6)/7.4)**2+((y+.5-hcy-1.6)/(7*P.sy))**2<=1;return(bel&&y>hcy+5)||fac?RP.branco:null}});
    pf(P.fF[0],P.fF[1],RP.pe,true);
    const by=Math.round(hcy+2.5);pbPoly([[33,by-1.5],[39.5,by+.6],[33,by+2.6]],RP.bico,{edge:1});pbPx(35,by+1,'#b25214');pbPx(36,by+1,'#b25214');
    pbOlho(29,Math.round(hcy-1),OLHO[type],P.olho,type==='pinguina');pbBochecha(32,Math.round(hcy+4),type==='pinguina'?'#ff6fa8':'#ff8fb5');
    pbCachecol(21.5,Math.round(hcy+8.5),12.2*P.sx,cos.scarf||'#ffd23f',P.sc,P.vento);
    const semChapeu=!cos.hat||cos.hat==='nada';
    if(type==='pinguim'&&semChapeu){const tx=21,ty=Math.round(hcy-11.6*P.sy);[[0,0],[0,-1],[1,-2],[-1,-1],[-2,-2],[2,-1],[3,-2]].forEach(([x,y],i)=>pbPx(tx+x,ty+y,i<3?corpo.r[2]:corpo.r[1]));pbPx(tx+1,ty-3,corpo.o);pbPx(tx-3,ty-3,corpo.o);pbPx(tx+4,ty-3,corpo.o)}
    if(type==='pinguina'&&semChapeu){const lx=27,ly=Math.round(hcy-11*P.sy);pbBlob([[lx-3,ly,3.4,2.6]],RP.laco,{edge:1});pbBlob([[lx+3.5,ly,3.4,2.6]],RP.laco,{edge:1});pbBlob([[lx+.2,ly+.4,1.7,1.7]],RP.laco,{edge:1})}
    braco(18.5,bcy-4.5,aN,10,3.9,1.6,escuro,{edge:1});
    P.hx=22;P.hy=Math.round(hcy-11.6*P.sy-3);P.ex=29;P.ey=Math.round(hcy-1);P.neck=Math.round(hcy+8.5);P.back=8;
  }else{
    // ---------- gato e coelho: cabeça grande em cima do corpinho, bracinhos curtos na frente ----------
    const aN=P.aN+.35,aF=P.aF+.5;
    const ry=9.2*P.sy,rx=10*P.sx,bcy=49.4-ry+b,hcy=bcy-16*P.sy+(type==='coelho'?1:0);
    if(type==='gato'){
      // rabo listrado subindo atrás, com a pontinha enrolando pra frente
      const tw=P.tail,pts=[[13,bcy+2.5],[9,bcy+1.6],[6,bcy-1],[4.6,bcy-4.6],[4.6,bcy-8.2],[5.8,bcy-11.2],[8,bcy-13]].map(([x,y],i)=>[x+Math.sin(tw+i*.5)*i*.32,y]);
      const pid=pbPart({o:corpo.o});for(let i=0;i<pts.length-1;i++){const r1=2.5-i*.12,r2=2.5-(i+1)*.12;pbTaper(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],r1,r2,(i===2||i===4)?listra:corpo,{pid})}
      pbEdge(pid)}
    else pbBlob([[11,bcy+2.5,3.8,3.6]],RP.branco);
    braco(19,bcy-4.5,aF,5.5,2.4,2.1,escuro,{noEdge:1});
    pf(P.fB[0],P.fB[1],escuro,false);
    pbBlob([[21,bcy,rx,ry]],corpo,{region:(x,y)=>((x+.5-25.5)/5.6)**2+((y+.5-bcy-1)/(7*P.sy))**2<=1?barriga:null});
    pf(P.fF[0],P.fF[1],corpo,true);
    if(type==='gato'){[[13,0],[26,1]].forEach(([x0,k])=>{const tip=[x0+3.5+P.ear*4,hcy-17+k];pbPoly([[x0-1,hcy-5],tip,[x0+8.5,hcy-6.5]],corpo,{edge:k});pbPoly([[x0+1.5,hcy-6.5],[tip[0]+.3,tip[1]+3.5],[x0+6,hcy-7]],RP.orelha)})}
    else{[[16.5,-.32,12,0],[24,-.04,13,1]].forEach(([x0,a,L,k])=>{const aa=a+P.ear,x2=x0+Math.sin(aa)*L,y2=hcy-7-Math.cos(aa)*L;pbCap(x0,hcy-6,x2,y2,3.2,corpo,{edge:k,inner:RP.orelha})})}
    pbBlob([[22.5,hcy,13.2*P.sx,11.4*P.sy]],corpo,{edge:1,region:(x,y)=>((x+.5-31.5)/5.2)**2+((y+.5-hcy-5)/3.4)**2<=1?barriga:null});
    if(type==='gato'){[[18,hcy-10],[21,hcy-11],[24,hcy-10]].forEach(([x,y])=>{for(let k=0;k<3;k++)pbPx(x,Math.round(y)+k,corpo.r[4])});[[15,bcy-5],[14,bcy-2]].forEach(([x,y])=>{for(let k=0;k<3;k++)pbPx(x+k,Math.round(y),corpo.r[4])})}
    pbOlho(29,Math.round(hcy-1),OLHO[type],P.olho,false);pbBochecha(30,Math.round(hcy+5),'#ff8fb5');
    const nx=35,ny=Math.round(hcy+3);pbPx(nx,ny,'#ff6f98');pbPx(nx+1,ny,'#ff6f98');pbPx(nx,ny+1,'#d84a76');pbPx(nx+1,ny+1,'#ff8fb0');pbPx(nx,ny+2,corpo.o);pbPx(nx-1,ny+3,corpo.o);pbPx(nx+1,ny+3,corpo.o);
    if(type==='gato')post.push([37,ny+1],[38,ny+1],[39,ny],[37,ny+3],[38,ny+3],[39,ny+4]);
    pbCachecol(21,Math.round(bcy-ry+1.5),9.6*P.sx,cos.scarf||'#ffd23f',P.sc,P.vento);
    braco(22.5,bcy-4.5,aN,6.2,2.9,2.3,corpo,{edge:1,tip:barriga,tipT:.66});
    P.hx=22;P.hy=Math.round(hcy-11.4*P.sy-3);P.ex=29;P.ey=Math.round(hcy-1);P.neck=Math.round(bcy-ry+1.5);P.back=9;
  }
  if(cos.acc&&cos.acc!=='nada')pbAcess(cos.acc,P.ex,P.ey,P.neck,P.back);
  if(cos.hat&&cos.hat!=='nada')pbChapeu(cos.hat,P.hx,P.hy+(type==='coelho'?2:0));
  pbOutline();
  post.forEach(([x,y])=>{if(x>=0&&x<PW&&y>=0&&y<PH)PB.c[y*PW+x]='rgba(255,248,236,.9)'});
  return pbCanvas()}

// ---- animações (quadros prontos) ----
// FR: onde começa cada animação dentro da lista de quadros
const FR={idle:0,walk:8,jump:16,fall:18,grab:20,happy:22,blink:26};
const PET_NF=27;
function poseDe(k){const S=Math.sin,C=Math.cos,T=Math.PI*2;
  // 0-7 parado respirando
  if(k<8){const p=k/8;return{bob:Math.round(S(p*T)*.6),sy:1+S(p*T)*.02,aN:S(p*T)*.07,aF:-S(p*T)*.05,ear:S(p*T+1)*.05,tail:S(p*T)*.6,sc:p,_base:1}}
  // 8-15 andando (pé na frente, pé atrás, braços balançando ao contrário)
  if(k<16){const p=(k-8)/8,f=p*T;return{bob:-Math.round(Math.abs(S(f))*1.6),aN:S(f)*.6,aF:-S(f)*.55,fF:[Math.round(S(f)*4),-Math.max(0,Math.round(C(f)*2))],fB:[-Math.round(S(f)*4),-Math.max(0,Math.round(-C(f)*2))],ear:S(f-1)*.14,tail:S(f)*.9,sc:p*2,vento:.85,_base:1}}
  // 16-17 subindo no pulo (esticado, braços pra cima)
  if(k<18)return{bob:-2,sy:1.07,sx:.95,aN:-2.4+(k-16)*.25,aF:-2.2,fF:[2,-2],fB:[-1,-3],ear:-.25,tail:1.2,sc:(k-16)/2,vento:.4};
  // 18-19 caindo (braços abertos pra trás)
  if(k<20)return{bob:-1,sy:.98,sx:1.02,aN:-1.5+(k-18)*.3,aF:-1.2,fF:[3,-1],fB:[-3,-1],ear:.3,tail:-.5,sc:(k-18)/2,vento:-.3};
  // 20-21 segurando firme (agachado, olho focado)
  if(k<22)return{bob:1,sy:.9,sx:1.06,aN:.9,aF:.7,fF:[3,0],fB:[-3,0],ear:.1,tail:.3,sc:(k-20)/2,olho:'foco'};
  // 22-25 comemorando (pulinho, olho feliz, bracinhos pra cima)
  if(k<26){const p=(k-22)/4;return{bob:-Math.round(Math.abs(S(p*Math.PI))*4),sy:1+Math.abs(S(p*Math.PI))*.05,aN:-2.7+S(p*T)*.35,aF:-2.5,fF:[1,-1],fB:[-1,-1],ear:-.2+S(p*T)*.1,tail:S(p*T),sc:p,vento:.5,olho:'feliz'}}
  // 26 piscando
  return{olho:'pisca'}}
function petAnimFr(st,t,s){t+=(s||0)*1.7;switch(st){
  case'walk':return FR.walk+(Math.floor(t*13)%8);case'jump':return FR.jump+(Math.floor(t*8)%2);case'fall':return FR.fall+(Math.floor(t*8)%2);
  case'grab':return FR.grab+(Math.floor(t*3)%2);case'happy':return FR.happy+(Math.floor(t*10)%4);
  default:return(t%3.3)<.13?FR.blink:FR.idle+(Math.floor(t*6)%8)}}
function espelha(c){const m=document.createElement('canvas');m.width=c.width;m.height=c.height;const g=m.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return m}
// todos os quadros de um jogador: SPR[quadro][0=direita,1=esquerda]
// gráfico LEVE: o jogo não tem os pontinhos extras, então o bicho é reduzido pra 22x26 (média das cores, borda firme)
function encolhe(c){const m=document.createElement('canvas');m.width=FW;m.height=FH;const g=m.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,0,0,FW,FH);
  const id=g.getImageData(0,0,FW,FH),d=id.data;for(let i=3;i<d.length;i+=4)d[i]=d[i]>110?255:0;g.putImageData(id,0,0);return m}
function petSprites(cos){const t=BICHOS[cos.animal]?cos.animal:'pinguim';return Array.from({length:PET_NF},(_,k)=>{let c=pbBicho(t,poseDe(k),cos);if(F===1)c=encolhe(c);return[c,espelha(c)]})}
function bichoIcon(t){return pbBicho(t,poseDe(0),{scarf:t==='pinguina'?'#5fe3c6':'#ffd23f'})}

function abrirBichos(depois){
  const atual=getMyCos().animal;
  $('bcList').innerHTML=Object.keys(BICHOS).map(t=>`<button class="ljIt px ${t===atual?'pYel':'pDark'}" data-t="${t}"><canvas width="${PW}" height="${PH}"></canvas><span class="ljN">${BICHOS[t].nome}</span></button>`).join('');
  $('bcList').querySelectorAll('button').forEach(b=>{const t=b.dataset.t;b.querySelector('canvas').getContext('2d').drawImage(bichoIcon(t),0,0);
    b.onclick=()=>{myCos={...getMyCos(),animal:t};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}SFX.fish();syncCos();hide('sBicho');if(depois)depois()}});
  show('sBicho')}
