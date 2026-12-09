// ===== PIXEL ART: ferramentas =====
// Desenho por "linhas de letras": cada letra é uma cor da paleta, '.' é vazio.
// Tudo é desenhado em baixa resolução e ampliado sem borrar (pixels inteiros).

// grade de letras (pra montar os bichos em camadas antes de virar imagem)
function gGrid(w,h){return Array.from({length:h},()=>Array(w).fill('.'))}
function gStamp(G,rows,ox,oy){rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const ch=r[x];if(ch==='.'||ch===' ')continue;const yy=oy+y,xx=ox+x;if(yy>=0&&yy<G.length&&xx>=0&&xx<G[0].length)G[yy][xx]=ch}})}
// carimba só onde tá vazio (fica "atrás" do que já tem desenhado)
function gStampAtras(G,rows,ox,oy){rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const ch=r[x];if(ch==='.'||ch===' ')continue;const yy=oy+y,xx=ox+x;if(yy>=0&&yy<G.length&&xx>=0&&xx<G[0].length&&G[yy][xx]==='.')G[yy][xx]=ch}})}
function gSet(G,x,y,ch){if(y>=0&&y<G.length&&x>=0&&x<G[0].length)G[y][x]=ch}
function gGet(G,x,y){return y>=0&&y<G.length&&x>=0&&x<G[0].length?G[y][x]:'.'}
// contorno automático: qualquer vazio colado num pixel pintado vira contorno (só onde não tem contorno ainda)
function gOutline(G,ch,skip){const h=G.length,w=G[0].length,add=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(G[y][x]!=='.')continue;
    if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{const c=gGet(G,x+dx,y+dy);return c!=='.'&&c!==ch&&!(skip&&skip.includes(c))}))add.push([x,y])}
  add.forEach(([x,y])=>G[y][x]=ch)}
// grade -> canvas
function gCanvas(G,pal,flip){const h=G.length,w=G[0].length,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ch=G[y][flip?w-1-x:x];if(ch==='.')continue;const col=pal[ch];if(!col)continue;g.fillStyle=col;g.fillRect(x,y,1,1)}
  return c}
function pxSprite(rows,pal,flip){const G=gGrid(rows[0].length,rows.length);gStamp(G,rows,0,0);return gCanvas(G,pal,flip)}

// cores
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const rgbHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const cMix=(a,b,t)=>{const x=hexRGB(a),y=hexRGB(b);return rgbHex(x.map((v,i)=>v+(y[i]-v)*t))};
// tons de uma cor (escuro / meio / claro), pra recolorir cachecol e afins
function tons(h){return{d:cMix(h,'#1d1634',.38),m:h,l:cMix(h,'#ffffff',.42)}}

// ---- fonte de pixel (5 de altura) pra placas e letreiros ----
const PXF={
A:'.##.|#..#|####|#..#|#..#',B:'###.|#..#|###.|#..#|###.',C:'.###|#...|#...|#...|.###',D:'###.|#..#|#..#|#..#|###.',E:'####|#...|###.|#...|####',
F:'####|#...|###.|#...|#...',G:'.###|#...|#.##|#..#|.###',H:'#..#|#..#|####|#..#|#..#',I:'###|.#.|.#.|.#.|###',J:'..##|...#|...#|#..#|.##.',
K:'#..#|#.#.|##..|#.#.|#..#',L:'#...|#...|#...|#...|####',M:'#...#|##.##|#.#.#|#...#|#...#',N:'#..#|##.#|#.##|#..#|#..#',O:'.##.|#..#|#..#|#..#|.##.',
P:'###.|#..#|###.|#...|#...',Q:'.##.|#..#|#..#|#.#.|.#.#',R:'###.|#..#|###.|#.#.|#..#',S:'.###|#...|.##.|...#|###.',T:'#####|..#..|..#..|..#..|..#..',
U:'#..#|#..#|#..#|#..#|.##.',V:'#...#|#...#|.#.#.|.#.#.|..#..',W:'#...#|#...#|#.#.#|##.##|#...#',X:'#..#|#..#|.##.|#..#|#..#',Y:'#...#|.#.#.|..#..|..#..|..#..',
Z:'####|...#|.##.|#...|####','Ç':'.###|#...|#...|.###|..#.','Ã':'.##.|#..#|####|#..#|#..#','Á':'.##.|#..#|####|#..#|#..#','É':'####|#...|###.|#...|####','Ê':'####|#...|###.|#...|####',
'Í':'###|.#.|.#.|.#.|###','Ó':'.##.|#..#|#..#|#..#|.##.','Õ':'.##.|#..#|#..#|#..#|.##.','Ú':'#..#|#..#|#..#|#..#|.##.',
0:'.##.|#..#|#..#|#..#|.##.',1:'.#.|##.|.#.|.#.|###',2:'###.|...#|.##.|#...|####',3:'###.|...#|.##.|...#|###.',4:'#..#|#..#|####|...#|...#',
5:'####|#...|###.|...#|###.',6:'.##.|#...|###.|#..#|.##.',7:'####|...#|..#.|.#..|.#..',8:'.##.|#..#|.##.|#..#|.##.',9:'.##.|#..#|.###|...#|.##.',
' ':'..|..|..|..|..','!':'#|#|#|.|#','?':'###.|...#|.##.|....|.#..','.':'.|.|.|.|#',',':'..|..|..|.#|#.','-':'...|...|###|...|...',':':'.|#|.|#|.',
'+':'...|.#.|###|.#.|...','/':'...#|..#.|.#..|#...|....',"'":'#|#|.|.|.','*':'#.#|.#.|#.#|...|...','º':'###|#.#|###|...|...'};
const PXF_G={};for(const k in PXF)PXF_G[k]=PXF[k].split('|');
// acento por cima (Ã Ç etc. já desenhados no corpo; o til e o acento ficam numa linha acima)
const PXF_AC={'Ã':'.#.#','Õ':'.#.#','Á':'..#','É':'..#','Í':'.#','Ó':'..#','Ú':'..#','Ê':'.#.'};
function pxTextW(t){let w=0;for(const ch of t){const g=PXF_G[ch]||PXF_G['?'];w+=g[0].length+1}return Math.max(0,w-1)}
function pxText(g,t,x,y,col,sh,z){z=z||1;x=Math.round(x);y=Math.round(y);t=String(t).toUpperCase();
  if(sh){pxText(g,t,x+z,y+z,sh,null,z)}
  g.fillStyle=col;let cx=x;
  for(const ch of t){const gl=PXF_G[ch]||PXF_G['?'];gl.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]==='#')g.fillRect(cx+i*z,y+j*z,z,z)});
    const ac=PXF_AC[ch];if(ac)for(let i=0;i<ac.length;i++)if(ac[i]==='#')g.fillRect(cx+i*z,y-2*z,z,z);
    cx+=(gl[0].length+1)*z}}
function pxTextC(g,t,cx,y,col,sh,z){z=z||1;pxText(g,t,Math.round(cx-pxTextW(String(t).toUpperCase())*z/2),y,col,sh,z)}
// linha de pixel (Bresenham)
function pLine(g,x0,y0,x1,y1,c){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);g.fillStyle=c;
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;
  for(let n=0;n<400;n++){g.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}

// ---- desenho de formas em pixel (sem borrar) ----
function pRect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function pPix(g,x,y,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),1,1)}
// elipse cheia, linha por linha (borda certinha, sem serrilhado borrado)
function pOval(g,cx,cy,rx,ry,c){g.fillStyle=c;for(let y=-ry;y<=ry;y++){const t=y/(ry+.5),hw=Math.round(rx*Math.sqrt(Math.max(0,1-t*t)));g.fillRect(Math.round(cx-hw),Math.round(cy+y),hw*2+1,1)}}
// degradê com pontilhado (dither) entre duas cores, em faixas
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
function pDither(g,x,y,w,h,c1,c2,t){ // t de 0..1: quanto de c2
  g.fillStyle=c1;g.fillRect(x,y,w,h);g.fillStyle=c2;const th=t*16;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(BAYER[(y+j)&3][(x+i)&3]<th)g.fillRect(x+i,y+j,1,1)}
function pGradV(g,x,y,w,h,stops){ // stops: [[t,cor],...] — faixas com dither entre elas
  for(let j=0;j<h;j++){const t=j/(h-1||1);let k=0;while(k<stops.length-2&&t>stops[k+1][0])k++;
    const [t0,a]=stops[k],[t1,b]=stops[k+1],u=Math.max(0,Math.min(1,(t-t0)/(t1-t0||1)));
    // 4 níveis de mistura por faixa
    const lv=Math.floor(u*5)/5;pDither(g,x,y+j,w,1,a,b,lv)}}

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

