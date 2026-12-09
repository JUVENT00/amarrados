// ===== CENÁRIO EM PIXEL ART (kit de desenho) =====
// Formas orgânicas (pinheiro, pedra, montanha, monte de neve, telhado) são feitas numa grade de materiais e
// "assadas" com luz de cima-esquerda, sombra embaixo-direita, contorno da própria cor e neve nas partes de cima.
// Casinhas, janelas, portas e placas são desenhadas direto, pixel a pixel.
const CP={
  out:'#1d1634',
  s0:'#ffffff',s1:'#eaf2ff',s2:'#cddbf5',s3:'#a3b5e3',s4:'#7486c4',
  i0:'#effcff',i1:'#aee8ff',i2:'#62c6f4',i3:'#2f88cc',i4:'#1c4f8a',
  w0:'#f2b878',w1:'#cf8846',w2:'#975a2c',w3:'#62341a',w4:'#3c1e10',
  r0:'#b3a6fa',r1:'#8676e0',r2:'#5e4eb8',r3:'#3b3086',r4:'#251c58',
  p0:'#6fe0a2',p1:'#3cb478',p2:'#22885a',p3:'#155e42',p4:'#0d3c2c',
  red0:'#ff7a90',red1:'#ec4a60',red2:'#b42c46',red3:'#701a34',
  blu0:'#8ab0ff',blu1:'#5585ff',blu2:'#3858d0',blu3:'#233c92',
  pk0:'#ffc6e0',pk1:'#ff94ca',pk2:'#ff62a4',pk3:'#c63e86',
  y0:'#fff7c6',y1:'#ffd84a',y2:'#ffa83c',y3:'#d06c1e',
  cr0:'#fffaf0',cr1:'#f6e6ca',cr2:'#dcc098',cr3:'#a98a60',
  g0:'#dde1f0',g1:'#aeb3cc',g2:'#7a80a2',g3:'#4c5172',
  br0:'#e88466',br1:'#c05a40',br2:'#843a2a',
  vi0:'#d7a6ff',vi1:'#a868f0',vi2:'#7438c8',vi3:'#4a2088'};
// materiais: [brilho, claro, base, sombra, contorno], neve por cima?
const MAT={
  1:{r:[CP.p0,CP.p1,CP.p2,CP.p3,CP.p4],snow:1},       // pinheiro (camada A)
  2:{r:[CP.p1,CP.p1,CP.p2,CP.p3,CP.p4],snow:1},       // pinheiro (camada B)
  3:{r:[CP.w1,CP.w2,CP.w3,CP.w4,CP.w4]},              // tronco
  4:{r:[CP.r0,CP.r1,CP.r2,CP.r3,CP.r4],snow:1},       // pedra (lado claro)
  5:{r:[CP.r1,CP.r2,CP.r3,CP.r4,CP.r4],snow:1},       // pedra (lado escuro)
  6:{r:[CP.s0,CP.s0,CP.s1,CP.s2,CP.s3]},              // neve (monte)
  7:{r:[CP.s0,CP.s1,CP.s2,CP.s3,CP.s4]},              // neve na sombra
  8:{r:[CP.red0,CP.red1,CP.red2,CP.red3,CP.red3],snow:1}, // telhado vermelho
  9:{r:[CP.blu0,CP.blu1,CP.blu2,CP.blu3,CP.blu3],snow:1}, // telhado azul
  10:{r:[CP.pk0,CP.pk1,CP.pk2,CP.pk3,CP.pk3],snow:1},     // telhado rosa
  11:{r:[CP.i0,CP.i1,CP.i2,CP.i3,CP.i4]},             // gelo
  12:{r:[CP.w0,CP.w1,CP.w2,CP.w3,CP.w4],snow:1},      // madeira com neve
  13:{r:[CP.g0,CP.g1,CP.g2,CP.g3,CP.g3],snow:1},      // pedra cinza / metal
  14:{r:[CP.vi0,CP.vi1,CP.vi2,CP.vi3,CP.vi3],snow:1}, // telhado roxo
  15:{r:[CP.i0,CP.i0,CP.i1,CP.i2,CP.i3]}};            // bloco de gelo claro
function shp(w,h){return{w:Math.ceil(w),h:Math.ceil(h),m:new Uint8Array(Math.ceil(w)*Math.ceil(h))}}
function sSet(S,x,y,v){x=Math.floor(x);y=Math.floor(y);if(x>=0&&y>=0&&x<S.w&&y<S.h)S.m[y*S.w+x]=v}
function sGet(S,x,y){return x>=0&&y>=0&&x<S.w&&y<S.h?S.m[y*S.w+x]:0}
function sRect(S,x,y,w,h,v){for(let j=0;j<h;j++)for(let i=0;i<w;i++)sSet(S,x+i,y+j,v)}
function sOval(S,cx,cy,rx,ry,v){for(let y=Math.floor(cy-ry-1);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx-1);x<=Math.ceil(cx+rx);x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)sSet(S,x,y,v)}}
function sPoly(S,pts,v){let y0=1e9,y1=-1e9;pts.forEach(p=>{y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const xs=[],yc=y+.5;
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc&&b[1]>yc)||(b[1]<=yc&&a[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.round(xs[k]);x<Math.round(xs[k+1]);x++)sSet(S,x,y,v)}}
// assa a grade numa imagem com luz e neve
function sBake(S,opt={}){
  const c=document.createElement('canvas');c.width=S.w;c.height=S.h;const g=c.getContext('2d'),id=g.createImageData(S.w,S.h),d=id.data;
  const snowOn=opt.snow!==false,deep=opt.deep||2;
  for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++){const m=S.m[y*S.w+x];if(!m)continue;const M=MAT[m]||MAT[6],R=M.r;
    const n0=(dx,dy)=>sGet(S,x+dx,y+dy)===0,ne=(dx,dy)=>sGet(S,x+dx,y+dy)!==m;
    const edge=n0(0,-1)||n0(0,1)||n0(-1,0)||n0(1,0);
    let col;
    const t1=ne(0,-1),t2=ne(0,-2),t3=ne(0,-3);
    if(snowOn&&M.snow&&(t1||t2||(t3&&((x*7+y*3)%5<3)))){
      // neve: borda de cima clarinha, contorno azulado nas laterais
      if(edge&&!t1&&!t2)col=CP.s3;else if(n0(0,-1))col=CP.s3;else if(t1)col=CP.s0;else if(n0(-1,0)||n0(1,0))col=CP.s2;else col=(n0(0,1)||ne(0,1)&&!ne(0,2))?CP.s2:CP.s1;
      if(t1&&!n0(0,-1))col=CP.s0;
      if(n0(0,-1))col=(x+y)%7===0?CP.s0:CP.s3;
    }else if(edge)col=R[4];
    else{
      const ul=ne(0,-1)||ne(-1,0),dr=ne(0,1)||ne(1,0),dr2=ne(0,deep)||ne(deep,0);
      const underSnow=snowOn&&M.snow&&(ne(0,-4)||ne(0,-3));
      if(ul)col=(ne(0,-1)&&ne(-1,0))?R[0]:R[1];else if(dr||underSnow)col=R[3];else if(dr2&&((x+y)&1))col=R[3];else col=R[2];
    }
    const v=hexRGB(col),k=(y*S.w+x)*4;d[k]=v[0];d[k+1]=v[1];d[k+2]=v[2];d[k+3]=255}
  g.putImageData(id,0,0);return c}

// ---- pinheiro ----
function pinheiro(g,cx,by,h,seed,neve=true){
  const R=rng(seed||cx*13+by),w=Math.round(h*.62)+4,S=shp(w,h+2),ox=Math.floor(w/2);
  const trunk=Math.max(2,Math.round(h*.13)),tiers=Math.max(2,Math.round(h/7.5)),top=1,body=h-trunk;
  sRect(S,ox-1,h-trunk,3,trunk+1,3);
  for(let i=tiers-1;i>=0;i--){
    const ty=top+Math.round(i*body/(tiers+.4)),th=Math.round(body/tiers*1.45),hw=Math.round((w/2-1)*(.38+.62*(i+1)/tiers));
    const pts=[[ox+.5,ty],[ox+.5+hw,ty+th],[ox+.5-hw,ty+th]];sPoly(S,pts,i%2?2:1);
    // pontinhas penduradas na beirada
    for(let x=-hw+1;x<hw;x+=3)sSet(S,ox+x,ty+th,i%2?2:1);
  }
  g.drawImage(sBake(S,{snow:neve}),Math.round(cx-ox),Math.round(by-h-1))}
// ---- montanha (pico recortado, lado claro e escuro, rachaduras, saliências com neve) ----
function montanha(g,cx,by,w,h,seed,cols,det){
  const R=rng(seed),S=shp(w+2,h+2),ox=w/2;
  const pk=ox+(R()-.5)*w*.14,n=10,L=[[0,h]];
  const jag=(t)=>(R()-.5)*h*.07+(R()<.25?-h*.05:0);
  for(let i=1;i<n;i++){const t=i/n;L.push([pk*t+(R()-.5)*w*.03,h-h*t+jag(t)])}
  L.push([pk,0]);L.push([pk+2+R()*3,1+R()*3]);
  for(let i=n-1;i>0;i--){const t=i/n;L.push([pk+(w-pk)*(1-t)+(R()-.5)*w*.03,h-h*t+jag(t)])}L.push([w,h]);
  sPoly(S,L,4);
  // lado da sombra: da crista pra direita, com recortes
  const ridge=[[pk,0]];for(let i=1;i<=8;i++){const t=i/8;ridge.push([pk+(R()-.35)*w*.07+t*w*.07,h*t])}
  for(let y=0;y<S.h;y++){let rx=pk;for(let i=0;i<ridge.length-1;i++){const a=ridge[i],b=ridge[i+1];if(y>=a[1]&&y<=b[1])rx=a[0]+(y-a[1])/(b[1]-a[1]||1)*(b[0]-a[0])}
    for(let x=Math.round(rx);x<S.w;x++)if(sGet(S,x,y))sSet(S,x,y,5)}
  // capa de neve com pontas escorrendo
  const cap=h*(.28+R()*.1);
  for(let x=0;x<S.w;x++){const drip=(R()<.12)?h*(.02+R()*.06):0,lim=cap+Math.sin(x*.5+seed)*3+Math.sin(x*1.9)*1.5+drip;for(let y=0;y<lim;y++){const m=sGet(S,x,y);if(m===4||m===5)sSet(S,x,y,m===4?6:7)}}
  let img=sBake(S,{snow:false});const g2=img.getContext('2d');
  if(det!==false){
    // rachaduras descendo
    for(let k=0;k<Math.round(w/14);k++){let x=R()*w,y=cap+R()*h*.3;const len=6+R()*h*.35;
      for(let j=0;j<len;j++){x+=(R()-.5)*1.6;y+=1;const m=sGet(S,Math.round(x),Math.round(y));if(m===4){pPix(g2,x,y,CP.r2)}else if(m===5){pPix(g2,x,y,CP.r4)}}}
    // saliências com neve
    for(let k=0;k<Math.round(w/16);k++){const x=Math.round(R()*w),y=Math.round(cap+R()*(h-cap)*.8),m=sGet(S,x,y),lw=3+Math.round(R()*6);
      if(m!==4&&m!==5)continue;for(let i=0;i<lw;i++){if(!sGet(S,x+i,y))break;pPix(g2,x+i,y,CP.s1);pPix(g2,x+i,y+1,m===4?CP.r3:CP.r4);if(i>0&&i<lw-1)pPix(g2,x+i,y-1,CP.s0)}}
    // pontinhos de textura
    for(let k=0;k<w*h/40;k++){const x=Math.round(R()*w),y=Math.round(cap+R()*(h-cap)),m=sGet(S,x,y);if(m===4)pPix(g2,x,y,R()<.5?CP.r0:CP.r2);else if(m===5)pPix(g2,x,y,CP.r2)}}
  if(cols){g2.globalCompositeOperation='source-atop';g2.fillStyle=cols;g2.fillRect(0,0,img.width,img.height);g2.globalCompositeOperation='source-over'}
  g.drawImage(img,Math.round(cx-ox),Math.round(by-h))}
// ---- pedra com neve ----
function pedra(g,cx,by,w,h,seed){const S=shp(w+2,h+2);const R=rng(seed);
  const pts=[];for(let i=0;i<10;i++){const a=Math.PI+i/9*Math.PI;pts.push([w/2+Math.cos(a)*w/2*(.85+R()*.15),h+Math.sin(a)*h*(.85+R()*.2)])}sPoly(S,pts,4);
  for(let y=0;y<S.h;y++)for(let x=Math.round(w*.6);x<S.w;x++)if(sGet(S,x,y))sSet(S,x,y,5);
  g.drawImage(sBake(S),Math.round(cx-w/2),Math.round(by-h-1))}
// ---- monte de neve ----
function monteNeve(g,cx,by,w,h,seed){const S=shp(w+2,h+2);const R=rng(seed||cx);
  for(let i=0;i<3;i++){const x=w*(.25+i*.25)+(R()-.5)*4;sOval(S,x+1,h+1,w*.28+R()*2,h*(.7+R()*.35),6)}
  g.drawImage(sBake(S),Math.round(cx-w/2),Math.round(by-h-1))}

// ---- luzes (janelas, postes) — lembradas pra brilhar à noite ----
let LUZES=[];
function luz(x,y,r,c){LUZES.push({x,y,r,c:c||'#ffc860'})}

// ---- arquitetura ----
// parede de troncos (cabana)
function paredeTroncos(g,x,y,w,h){
  for(let j=0;j<h;j+=4){const hh=Math.min(4,h-j);pRect(g,x,y+j,w,hh,CP.w2);pRect(g,x,y+j,w,1,CP.w1);if(hh>2)pRect(g,x,y+j+hh-1,w,1,CP.w3);
    for(let i=(j*7)%9;i<w;i+=9)pPix(g,x+i,y+j+2,CP.w3);
    // ponta dos troncos aparecendo dos lados
    pRect(g,x-2,y+j,2,hh-1,CP.w1);pPix(g,x-2,y+j+1,CP.w0);pRect(g,x+w,y+j,2,hh-1,CP.w1);pPix(g,x+w+1,y+j+1,CP.w2)}
  pRect(g,x-2,y+h,w+4,1,CP.w4)}
// parede de tábuas em pé
function paredeTabuas(g,x,y,w,h,c0,c1,c2){
  pRect(g,x,y,w,h,c1);for(let i=0;i<w;i+=4){pRect(g,x+i,y,1,h,c2);pRect(g,x+i+1,y,1,h,c0)}
  for(let i=2;i<w;i+=8)pPix(g,x+i,y+3,c2),pPix(g,x+i,y+h-4,c2);
  pRect(g,x,y+h-1,w,1,c2)}
// parede lisa com rodapé
function paredeLisa(g,x,y,w,h,c0,c1,c2){pRect(g,x,y,w,h,c1);pRect(g,x,y,w,1,c0);pRect(g,x,y+h-3,w,3,c2);for(let i=3;i<w;i+=11)pPix(g,x+i,y+5+(i%3),c0)}
// telhado de duas águas com neve grossa e pingentes de gelo
function telhado(g,x,y,w,h,mat,over=4){
  const S=shp(w+over*2+2,h+3),cx=(w+over*2)/2;
  sPoly(S,[[cx,0],[w+over*2,h],[0,h]],mat);sRect(S,0,h,w+over*2,2,mat);
  // telhas: linhas mais escuras
  const img=sBake(S);const g2=img.getContext('2d');const R=MAT[mat].r;
  for(let j=6;j<h;j+=4)for(let i=1;i<S.w-1;i++)if(sGet(S,i,j)===mat&&sGet(S,i,j-4)===mat&&sGet(S,i-1,j)===mat&&sGet(S,i+1,j)===mat&&(i+j/4)%5!==0){g2.fillStyle=R[3];g2.fillRect(i,j,1,1)}
  g.drawImage(img,Math.round(x-over),Math.round(y-h));
  // pingentes na beirada
  for(let i=1;i<w+over*2-1;i+=3){const L=1+((i*5)%4===0?2:(i%2));pRect(g,x-over+i,y+2,1,L,CP.i1);pPix(g,x-over+i,y+2,CP.s0)}}
// janela com moldura, vidro (acesa à noite) e neve no peitoril
function janela(g,x,y,w,h,acesa){
  pRect(g,x-1,y-1,w+2,h+2,CP.w3);pRect(g,x,y,w,h,acesa?CP.y1:CP.i2);
  if(acesa){pRect(g,x,y+h-2,w,2,CP.y2);pPix(g,x+1,y+1,CP.y0)}else{pRect(g,x,y,w,2,CP.i1);pPix(g,x+1,y+2,CP.i0);pPix(g,x+w-2,y+h-2,CP.i3)}
  pRect(g,x+Math.floor(w/2),y,1,h,CP.w3);pRect(g,x,y+Math.floor(h/2),w,1,CP.w3);
  pRect(g,x-2,y+h+1,w+4,1,CP.w2);pRect(g,x-2,y+h,w+4,1,CP.s0);pRect(g,x-1,y+h-1,w+2,1,CP.s1);
  luz(x+w/2,y+h/2,Math.max(w,h)*1.6)}
// porta de madeira arredondada com maçaneta
function porta(g,x,y,w,h,c0,c1,c2){
  pRect(g,x-1,y-1,w+2,h+1,CP.w4);pRect(g,x,y,w,h,c1);pRect(g,x,y,w,1,c0);for(let i=1;i<w;i+=3)pRect(g,x+i,y+1,1,h-1,c2);
  pPix(g,x+w-2,y+Math.floor(h/2),CP.y1);pPix(g,x+w-2,y+Math.floor(h/2)+1,CP.y3);
  pRect(g,x-2,y+h,w+4,1,CP.g2)}
// chaminé de tijolo com neve
function chamine(g,x,y,h){pRect(g,x,y,6,h,CP.br1);for(let j=1;j<h;j+=3)for(let i=(j%2)*2;i<6;i+=4)pRect(g,x+i,y+j,3,1,CP.br2);pRect(g,x,y,6,1,CP.br0);
  pRect(g,x-1,y-2,8,2,CP.s1);pRect(g,x-1,y-3,8,1,CP.s0);pPix(g,x-1,y,CP.s2);pPix(g,x+6,y,CP.s2)}
// placa de madeira com texto. o.pernas = tamanho dos pés (padrão 5, 0 = presa na parede);
// o.pendura = [y, x1, x2]: pendurada por duas cordinhas até a altura y (no arco, na trave)
function placa(g,cx,y,txt,cor,sub,o){o=o||{};
  const w=pxTextW(txt)+8,x=Math.round(cx-w/2),h=sub?15:9,pe=o.pernas==null?5:o.pernas;
  if(o.pendura){const[ty,x1,x2]=o.pendura;[x1==null?x+3:x1,x2==null?x+w-4:x2].forEach(px=>{for(let yy=ty;yy<y;yy++)pPix(g,px,yy,(yy&1)?CP.w2:CP.w1);pPix(g,px,y-1,CP.g2)})}
  else if(pe>0){[x+2,x+w-4].forEach(px=>{pRect(g,px,y+h,2,pe,CP.w2);pRect(g,px+1,y+h,1,pe,CP.w3)})}
  pRect(g,x-1,y-1,w+2,h+2,CP.w4);pRect(g,x,y,w,h,cor||CP.w1);pRect(g,x,y,w,1,CP.w0);pRect(g,x,y+h-1,w,1,CP.w3);
  pRect(g,x-1,y-2,w+2,2,CP.s0);pPix(g,x-1,y-1,CP.s2);
  pxTextC(g,txt,cx,y+2,CP.cr0,CP.w4);
  if(sub){pRect(g,x+3,y+8,w-6,6,CP.y1);pxTextC(g,sub,cx,y+8,CP.w4)}}
// poste de luz
function poste(g,x,by){pRect(g,x,by-26,2,26,CP.g3);pRect(g,x-1,by-2,4,2,CP.g3);pRect(g,x+1,by-26,1,24,CP.g2);
  pRect(g,x-2,by-31,6,5,CP.g3);pRect(g,x-1,by-30,4,3,CP.y1);pPix(g,x,by-30,CP.y0);pRect(g,x-3,by-33,8,2,CP.s0);luz(x+1,by-28,26,'#ffd77a')}
// cerquinha
function cerca(g,x,by,w){for(let i=0;i<=w;i+=6){pRect(g,x+i,by-9,2,9,CP.w2);pPix(g,x+i,by-9,CP.w1);pRect(g,x+i,by-11,2,2,CP.s0)}
  pRect(g,x,by-7,w+2,1,CP.w1);pRect(g,x,by-4,w+2,1,CP.w1);pRect(g,x,by-8,w+2,1,CP.s0)}
// bonequinho de neve
function boneco(g,x,by){const S=shp(16,24);sOval(S,8,18,6.5,5.5,6);sOval(S,8,9.5,4.5,4,6);g.drawImage(sBake(S),x-8,by-23);
  pPix(g,x+1,by-16,CP.out);pPix(g,x+4,by-16,CP.out);pRect(g,x+4,by-14,4,1,CP.y2);pPix(g,x+7,by-14,CP.y3);
  pRect(g,x-2,by-11,10,2,CP.red1);pRect(g,x-3,by-10,2,4,CP.red2);pPix(g,x+3,by-7,CP.out);pPix(g,x+3,by-4,CP.out);
  pRect(g,x-3,by-24,8,2,CP.out);pRect(g,x-1,by-28,5,4,CP.out);pRect(g,x-1,by-25,5,1,CP.red1);
  pRect(g,x-9,by-11,5,1,CP.w3);pPix(g,x-10,by-12,CP.w3);pRect(g,x+8,by-11,5,1,CP.w3);pPix(g,x+13,by-12,CP.w3)}
