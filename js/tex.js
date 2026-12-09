// ===== TEXTURAS (pixel art gerada no código) e FORMAS ORGÂNICAS =====
// Tudo no 3D usa essas texturas pra não ficar com cara de forma geométrica lisa.
// organic() entorta os vértices com ruído pra pedra, árvore e montanha ficarem irregulares.
const TXC={};
function tx(key,w,h,draw,rx=1,ry=1){
  const k=key+':'+rx+':'+ry;if(TXC[k])return TXC[k];
  if(!TXC['c:'+key]){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,rng(key.length*131+w*7));TXC['c:'+key]=c}
  const t=new THREE.CanvasTexture(TXC['c:'+key]);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.encoding=THREE.sRGBEncoding;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);TXC[k]=t;return t}
const px1=(g,x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h)};
function blob(g,x,y,r,c){g.fillStyle=c;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r+r*.6)g.fillRect((x+i)|0,(y+j)|0,1,1)}

const TEX={
  rock:(rx,ry)=>tx('rock',32,32,(g,w,h,R)=>{px1(g,0,0,'#47285f',w,h);
    for(let i=0;i<14;i++)blob(g,R()*w,R()*h,2+R()*4,['#53306c','#3d2254','#5c3878','#432660'][i%4]);
    for(let i=0;i<5;i++){let x=R()*w,y=R()*h;for(let k=0;k<10;k++){px1(g,x,y,'#28133a');x+=R()*2-1+.4;y+=R()<.5?1:0}}
    for(let i=0;i<40;i++)px1(g,R()*w,R()*h,R()<.5?'#6e4a8c':'#2c1640')},rx,ry),
  snow:(rx,ry)=>tx('snow',32,32,(g,w,h,R)=>{px1(g,0,0,'#f2f5ff',w,h);
    for(let i=0;i<10;i++)blob(g,R()*w,R()*h,2+R()*3,R()<.5?'#e6ecfb':'#eaf0ff');
    for(let i=0;i<14;i++)px1(g,R()*w,R()*h,'#d5def5');for(let i=0;i<10;i++)px1(g,R()*w,R()*h,'#ffffff')},rx,ry),
  path:(rx,ry)=>tx('path',32,32,(g,w,h,R)=>{px1(g,0,0,'#d6def3',w,h);
    for(let i=0;i<8;i++)blob(g,R()*w,R()*h,2+R()*2,'#ccd5ee');
    for(let i=0;i<6;i++){const x=R()*w,y=R()*h;px1(g,x,y,'#b9c4e3',2,3);px1(g,x+4,y+5,'#b9c4e3',2,3)}},rx,ry),
  wood:(rx,ry)=>tx('wood',32,16,(g,w,h,R)=>{px1(g,0,0,'#9a5a32',w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((Math.sin(x*.35+y*1.7+Math.sin(x*.1)*3)>.7))px1(g,x,y,'#84492a');
    [0,8].forEach(y=>{px1(g,0,y,'#c47f49',w,1);px1(g,0,y+7,'#5a2f17',w,1)});
    [[9,3],[23,11]].forEach(([x,y])=>{blob(g,x,y,1,'#5e321a');px1(g,x,y,'#3e2010')});
    [[2,2],[29,2],[2,10],[29,10]].forEach(([x,y])=>{px1(g,x,y,'#d8dbe6');px1(g,x+1,y+1,'#7b7f8f')});
    px1(g,15,0,'#5a2f17',1,8);px1(g,6,8,'#5a2f17',1,8);px1(g,26,8,'#5a2f17',1,8)},rx,ry),
  ice:(rx,ry)=>tx('ice',32,32,(g,w,h,R)=>{px1(g,0,0,'#8fdcff',w,h);
    for(let i=0;i<6;i++){const x=R()*w;for(let k=0;k<h;k++)px1(g,x+k*.6,k,'#b8ecff',2,1)}
    for(let i=0;i<4;i++){let x=R()*w,y=R()*h;for(let k=0;k<9;k++){px1(g,x,y,'#5fb8e6');x+=R()<.5?1:-1;y+=1}}
    for(let i=0;i<12;i++)px1(g,R()*w,R()*h,'#ffffff')},rx,ry),
  bark:(rx,ry)=>tx('bark',16,16,(g,w,h,R)=>{px1(g,0,0,'#5a3520',w,h);for(let x=0;x<w;x+=3)px1(g,x,0,'#43261a',1,h);for(let i=0;i<14;i++)px1(g,R()*w,R()*h,'#7a4a2c',1,2)},rx,ry),
  pine:(rx,ry)=>tx('pine',32,32,(g,w,h,R)=>{px1(g,0,0,'#2c6a55',w,h);
    for(let i=0;i<120;i++){const x=R()*w,y=R()*h,c=['#3d8a6c','#245946','#4a9e7c','#1d4a3a'][i%4];px1(g,x,y,c);px1(g,x+1,y+1,c);px1(g,x+2,y+1,c)}
    for(let i=0;i<9;i++)blob(g,R()*w,R()*h*.6,1+R()*1.5,'#eef3ff')},rx,ry),
  brick:(rx,ry)=>tx('brick',32,16,(g,w,h,R)=>{px1(g,0,0,'#c9d4ef',w,h);
    for(let r=0;r<2;r++)for(let c=0;c<3;c++){const x=c*11+(r?5:0),y=r*8;px1(g,x+1,y+1,'#f6f8ff',9,6);px1(g,x+1,y+1,'#ffffff',9,1);px1(g,x+1,y+6,'#e1e8f8',9,1);px1(g,x-10,y+1,'#f6f8ff',r?4:0,6)}
    for(let i=0;i<8;i++)px1(g,R()*w,R()*h,'#dfe6f7')},rx,ry),
  logs:(rx,ry)=>tx('logs',16,16,(g,w,h,R)=>{for(let y=0;y<h;y+=4){px1(g,0,y,'#8f5a3a',w,4);px1(g,0,y,'#b07548',w,1);px1(g,0,y+3,'#5e3520',w,1)}for(let i=0;i<8;i++)px1(g,R()*w,R()*h,'#6e4128',2,1)},rx,ry),
  feather:(rx,ry)=>tx('feather',32,32,(g,w,h)=>{px1(g,0,0,'#ffffff',w,h);for(let y=0;y<h;y+=4)for(let x=(y/4%2)*3;x<w;x+=6){px1(g,x,y+2,'#dcdcdc',4,1);px1(g,x+1,y+3,'#e8e8e8',2,1)}},rx,ry),
  mtn:(rx,ry)=>tx('mtn',32,32,(g,w,h,R)=>{px1(g,0,0,'#6a50b8',w,h);for(let i=0;i<16;i++)blob(g,R()*w,R()*h,2+R()*4,['#5e47a6','#7660c6','#5a42a0'][i%3]);for(let i=0;i<5;i++){let x=R()*w,y=R()*h;for(let k=0;k<8;k++){px1(g,x,y,'#47338a');x+=R()*2-1;y++}}},rx,ry)
};
// fotos reais (ambientCG, CC0) por cima das texturas desenhadas, quando carregarem
function photo(key,rx,ry){const k='f:'+key+':'+rx+':'+ry;if(TXC[k])return TXC[k];
  const t=new THREE.TextureLoader().load(FOTOS[key]);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.anisotropy=4;TXC[k]=t;return t}
if(typeof FOTOS!=='undefined'){const P={rock:'pedra',snow:'neve',wood:'madeira',ice:'gelo',bark:'casca',mtn:'pedra',grass:'grama',dirt:'terra',leaves:'folhas'};
  for(const k in P){const key=P[k];TEX[k]=(rx=1,ry=1)=>photo(key,rx,ry)}}
function organic(geo,amp,freq=1.3,seed=1){
  const p=geo.attributes.position,v=new THREE.Vector3(),d=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
    const n=Math.sin(v.x*freq+seed)*Math.cos(v.z*freq*1.3+seed*2)+Math.sin(v.y*freq*1.7+seed*3)*.6+Math.sin((v.x+v.z)*freq*2.3+seed)*.3;
    d.set(v.x,v.y*.3,v.z);if(d.lengthSq()<1e-6)d.set(0,1,0);d.normalize();v.addScaledVector(d,n*amp);p.setXYZ(i,v.x,v.y,v.z)}
  geo.computeVertexNormals();return geo}
// copo de neve fofo (em vez de caixa reta)
function snowCapGeo(){const g=new THREE.BoxGeometry(1,1,1,4,1,4),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y>0)p.setY(i,y+.25*Math.cos(x*2.4)*Math.cos(z*1.1));}
  g.computeVertexNormals();return g}
// árvores: pinheiro nevado (neve/noite), pinheiro verde + árvore redonda (verão), árvore redonda laranja (outono)
const TREES={};
function makeTree(s,season='neve'){
  const snowy=season==='neve'||season==='noite';
  if(!TREES[season]){const M=o=>new THREE.MeshStandardMaterial({roughness:.95,metalness:0,...o});
    TREES[season]={trunk:new THREE.CylinderGeometry(.15,.21,.8,7,2),layers:[0,1,2].map(k=>organic(new THREE.ConeGeometry(1-k*.25,1.3,12,4),.09,3.2,k+1)),
      caps:[0,1,2].map(k=>organic(new THREE.ConeGeometry((1-k*.25)*.55,.5,12,2),.05,5,k+4)),ball:organic(new THREE.IcosahedronGeometry(1,2),.16,2.2,9),
      mBark:M({map:TEX.bark(1,2),color:0x8a5a3a}),mPine:M({map:TEX.pine(2,1),color:snowy?0xffffff:0xd8ffd0}),mSnow:M({map:TEX.snow(1,1)}),
      mLeaf:M({map:TEX.pine(2,2),color:season==='outono'?0xffa040:0xb8f0a0})}}
  const T=TREES[season],t=new THREE.Group(),add=(geo,mat,y,sc=1)=>{const m=new THREE.Mesh(geo,mat);m.position.y=y;m.scale.setScalar(sc);m.castShadow=true;t.add(m);return m};
  const round=season==='outono'||(season==='verao'&&(Math.round(s*10)%2===0));
  add(T.trunk,T.mBark,.4);
  if(round){add(T.trunk,T.mBark,1.1,.8);add(T.ball,T.mLeaf,2,1.05);add(T.ball,T.mLeaf,2.5,.7).position.x=.3;add(T.ball,T.mLeaf,1.8,.6).position.x=-.5}
  else T.layers.forEach((g,k)=>{add(g,T.mPine,1+k*.7);if(snowy)add(T.caps[k],T.mSnow,1.42+k*.7)});
  t.scale.setScalar(s);t.rotation.y=s*7;return t}
// montanha de pedra com neve no topo, toda irregular
function makeMountain(r,h,col,seed){
  const g=new THREE.Group(),rep=Math.max(2,Math.round(r/8));
  const m=new THREE.Mesh(organic(new THREE.ConeGeometry(r,h,18,7),r*.07,6/r,seed),new THREE.MeshStandardMaterial({map:TEX.mtn(rep,rep),color:col,roughness:1}));m.position.y=h/2;g.add(m);
  const c=new THREE.Mesh(organic(new THREE.ConeGeometry(r*.36,h*.36,18,4),r*.03,9/r,seed+2),new THREE.MeshStandardMaterial({map:TEX.snow(2,2),roughness:1}));c.position.y=h-h*.18+.15;g.add(c);
  return g}
