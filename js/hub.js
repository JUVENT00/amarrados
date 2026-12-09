// ===== MUNDO (hub 3D aberto com os minigames) =====
// Anda com o joystick, chega perto de uma estação e toca em ENTRAR.
// No visual 2D LEVE o mundo vira uma lista de botões (tela sHub).
const STATIONS=[
  {id:'climb',nome:'AMARRADOS',sub:'subam a montanha amarrados',x:-2,z:-14,r:6,ok:true},
  {id:'loja',nome:'LOJINHA',sub:'roupinhas grátis',x:-14,z:-3,r:3.8,ok:true},
  {id:'fish',nome:'PESCA NO GELO',sub:'quem pesca mais em 60s',x:12,z:-6,r:6,ok:true},
  {id:'snow',nome:'GUERRA DE NEVE',sub:'em breve',x:-11,z:11,r:2.6,ok:false},
  {id:'race',nome:'CORRIDA NO GELO',sub:'em breve',x:14,z:8,r:2.6,ok:false},
  {id:'dance',nome:'PISTA DE DANÇA',sub:'em breve',x:-2,z:17,r:2.6,ok:false},
  {id:'car',nome:'CORRIDA DE CARRO',sub:'em breve',x:7,z:15,r:2.6,ok:false}];
let HB=null,hubNear=null;
// ilha 3D pronta (models/ilha-neve.glb): carrega uma vez, só no visual 3D ALTO
let ILHA_G=null,ILHA_ST='';
function addIlha(sc,src){const o=src.clone(true);const b=new THREE.Box3().setFromObject(o);const sz=b.getSize(new THREE.Vector3());const s=54/Math.max(sz.x,sz.z,.001);o.scale.setScalar(s);
  o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o);const c=b2.getCenter(new THREE.Vector3());
  // chão = altura onde tem mais vértices (a superfície de neve), não o topo da torre
  let gy=b2.max.y;{const hist=new Map(),bw=.05;o.traverse(m=>{if(m.isMesh){const pa=m.geometry.attributes.position,mw=m.matrixWorld.elements;for(let i=0;i<pa.count;i+=3){const y=mw[1]*pa.getX(i)+mw[5]*pa.getY(i)+mw[9]*pa.getZ(i)+mw[13],k=Math.round(y/bw);hist.set(k,(hist.get(k)||0)+1)}}});
    let best=0;hist.forEach((v,k)=>{if(v>best){best=v;gy=k*bw}})}
  o.position.set(-c.x,-gy,-c.z);
  o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});sc.add(o);return o}
if(typeof GLTFLoader!=='undefined'&&typeof DRACOLoader!=='undefined'&&vis===0){const dr=new DRACOLoader();dr.setDecoderPath('vendor/draco/');const gl=new GLTFLoader();gl.setDRACOLoader(dr);const st=t=>{ILHA_ST=t;const el=document.getElementById('hSt');if(el)el.textContent=(el.dataset.base||'')+' · '+t};st('ILHA: BAIXANDO...');gl.load('models/ilha-neve.glb',g=>{ILHA_G=g.scene;st('ILHA: OK');if(HB){HB.procIsl.forEach(o=>o.visible=false);addIlha(HB.sc,ILHA_G)}},x=>{if(x.total)st('ILHA: '+Math.round(x.loaded/x.total*100)+'%')},e=>{st('ILHA: ERRO '+(e&&e.message||e));console.warn('ilha 3D não carregou',e)})}
// clima do mundo (cada celular escolhe o seu)
const CLIMAS={
  verao:{nome:'VERÃO',sky:0xbfe6ff,hemi:1.05,sun:1.6,sunC:0xfff4e0,ground:'grass',edge:'grass',path:'dirt',water:true,roof:'wood'},
  outono:{nome:'OUTONO',sky:0xf6d2a8,hemi:1,sun:1.5,sunC:0xffe0b8,ground:'leaves',edge:'dirt',path:'dirt',water:true,roof:'wood',fall:0xe8833a},
  neve:{nome:'NEVE',sky:0xe7c6ec,hemi:1,sun:1.55,sunC:0xfff0dc,ground:'snow',edge:'snow',path:'path',water:false,roof:'snow',snow:true},
  noite:{nome:'NOITE',sky:0x1c1640,hemi:.5,sun:.5,sunC:0x9fb0ff,ground:'snow',edge:'snow',path:'path',water:false,roof:'snow',snow:true,night:true}};
let clima='verao';try{clima=localStorage.getItem('amarrados-clima')||'verao'}catch(e){}
function trocarClima(){const ks=Object.keys(CLIMAS);clima=ks[(ks.indexOf(clima)+1)%ks.length];try{localStorage.setItem('amarrados-clima',clima)}catch(e){}
  if(HB){HB=initHub();applyCosAll()}$('hClima').textContent='CLIMA: '+CLIMAS[clima].nome}
const HP=[{x:-1.2,z:4,y:0,vy:0,ry:0,mv:0},{x:1.2,z:4,y:0,vy:0,ry:0,mv:0}]; // posições no mundo (0 azul, 1 rosa)
const joy={x:0,y:0},HPART=[];let hjc=0;

function labelTex(txt,sub,col){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#1b1233';g.fillRect(8,8,496,112);g.fillStyle=col||'#5a3fa0';g.fillRect(14,14,484,100);
  g.fillStyle='#fff';g.textAlign='center';g.font='28px "Press Start 2P", monospace';g.fillText(txt,256,62);
  g.font='14px "Press Start 2P", monospace';g.fillStyle='#ffe7a0';g.fillText(sub.toUpperCase(),256,96);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}

function initHub(){
  if(!R3)return null;
  const CL=CLIMAS[clima]||CLIMAS.verao;
  const sc=new THREE.Scene();sc.background=new THREE.Color(CL.sky);sc.fog=new THREE.Fog(CL.sky,45,120);
  const cam=new THREE.PerspectiveCamera(45,W/H,.5,250);
  sc.add(new THREE.HemisphereLight(CL.night?0x8090ff:0xf0e8ff,0x6a4a7a,CL.hemi));
  const sun=new THREE.DirectionalLight(CL.sunC,CL.sun);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.001;
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:90});sc.add(sun,sun.target);
  const S=o=>new THREE.MeshStandardMaterial({roughness:.85,metalness:0,...o});
  const add=(geo,mat,x,y,z,par=sc)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;par.add(m);return m};
  const mSnow=S({map:TEX.snow(1,1)}),mEdge=S({map:TEX[CL.edge](1,1)}),mRoof=CL.roof==='snow'?mSnow:S({map:TEX.wood(1,1),color:0xd06a5a}),mWood=S({map:TEX.wood(1,1)}),mLogs=S({map:TEX.logs(2,2)}),mPost=S({color:0x7a4a2a});
  const R=rng(42);

  // ---- a ilha flutuante: topo de neve com borda irregular, pedra marrom embaixo ----
  const n0=sc.children.length;
  const IR=27;
  const top=new THREE.CylinderGeometry(IR,IR*.97,1.6,64,1);{const p=top.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),r=Math.hypot(x,z);if(r>1){const k=1+Math.sin(a*5)*.025+Math.sin(a*11+1)*.015;p.setX(i,x*k);p.setZ(i,z*k)}}top.computeVertexNormals()}
  add(top,S({map:TEX[CL.ground](12,12)}),0,-.8,0);
  // borda com neve escorrendo e pingentes
  for(let i=0;i<70;i++){const a=i/70*Math.PI*2,r=IR*(1+Math.sin(a*5)*.025)-.2;
    add(organic(new THREE.SphereGeometry(1,8,6),.15,3,i),mEdge,Math.cos(a)*r,-1.3,Math.sin(a)*r).scale.set(1.3,.7+R()*.5,1.3);
    if(CL.snow&&i%2)add(new THREE.ConeGeometry(.12,.7+R()*.6,5),S({color:0xd8f2ff,roughness:.2}),Math.cos(a)*(r+.3),-2.2,Math.sin(a)*(r+.3)).rotation.x=Math.PI}
  const under=organic(new THREE.ConeGeometry(IR*.98,20,40,8),1.4,.35,7);
  add(under,S({map:TEX.rock(6,4),color:0xb07a52}),0,-11.5,0).rotation.x=Math.PI;
  for(let i=0;i<8;i++){const a=R()*Math.PI*2,r=8+R()*16;add(organic(new THREE.DodecahedronGeometry(.8+R()*1.2,1),.2,2,i),S({map:TEX.rock(1,1),color:0xb07a52}),Math.cos(a)*r,-16-R()*10,Math.sin(a)*r)}
  const procIsl=sc.children.slice(n0);
  if(ILHA_G){procIsl.forEach(o=>o.visible=false);addIlha(sc,ILHA_G)}
  // nuvens embaixo e em volta
  const cM=S({color:CL.night?0x6a6898:0xffffff,transparent:true,opacity:CL.night?.5:.85,roughness:1}),CG=organic(new THREE.SphereGeometry(1,12,8),.12,2.5,3);
  for(let i=0;i<14;i++){const g=new THREE.Group(),a=R()*Math.PI*2,r=34+R()*30;for(let k=0;k<5;k++){const b=new THREE.Mesh(CG,cM);const s=2+R()*2.5;b.scale.set(s*1.5,s*.7,s);b.position.set(k*2.6-5,R(),R()*2);g.add(b)}
    g.position.set(Math.cos(a)*r,-14+R()*22,Math.sin(a)*r);g.rotation.y=-a;sc.add(g)}

  // ---- praça do meio com o floco de neve ----
  const flakeT=tx('floco',64,64,(g,w,h)=>{g.fillStyle='#a9b8e0';g.fillRect(0,0,w,h);g.fillStyle='#8c9dd0';g.beginPath();g.arc(32,32,30,0,7);g.fill();g.fillStyle='#c8d4f2';g.beginPath();g.arc(32,32,26,0,7);g.fill();
    g.strokeStyle='#ffffff';g.lineWidth=3;for(let k=0;k<6;k++){const a=k*Math.PI/3;g.beginPath();g.moveTo(32,32);g.lineTo(32+Math.cos(a)*20,32+Math.sin(a)*20);g.stroke();
      const mx=32+Math.cos(a)*13,my=32+Math.sin(a)*13;g.beginPath();g.moveTo(mx,my);g.lineTo(mx+Math.cos(a+.7)*6,my+Math.sin(a+.7)*6);g.moveTo(mx,my);g.lineTo(mx+Math.cos(a-.7)*6,my+Math.sin(a-.7)*6);g.stroke()}});
  add(new THREE.CylinderGeometry(3.4,3.4,.08,40),S({map:flakeT,color:0xb4bfe0}),0,.04,3).castShadow=false;
  // caminhos de neve pisada
  const pathM=S({map:CL.path==='dirt'?TEX.dirt(1,5):TEX.path(1,6)});
  STATIONS.forEach(s=>{const d=Math.hypot(s.x,s.z-3)-3,p=add(new THREE.BoxGeometry(2,.05,d),pathM,s.x/2,.025,(s.z+3)/2);p.rotation.y=Math.atan2(s.x,s.z-3);p.castShadow=false});
  // postes de luz quentinha
  [[-4,7],[4,7],[-6,-2],[6,-2],[0,-7]].forEach(([x,z])=>{add(new THREE.CylinderGeometry(.08,.1,2.4,6),S({color:0x3a2a4a}),x,1.2,z);add(new THREE.SphereGeometry(.22,10,8),new THREE.MeshStandardMaterial({color:0xffe6a0,emissive:0xffb840,emissiveIntensity:CL.night?3:1.4}),x,2.5,z)});

  // ---- estações ----
  const lab=[];
  const tm=c=>toonMat(c),glow=(c,i=1.2)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:CL.night?i*1.8:i});
  const signTex=(txt,bg,fg)=>{const c=document.createElement('canvas');c.width=256;c.height=64;const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,256,64);q.strokeStyle='#2a1840';q.lineWidth=8;q.strokeRect(4,4,248,56);q.fillStyle=fg;q.font='26px "Press Start 2P",monospace';q.textAlign='center';q.fillText(txt,128,44);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t};
  const stripes=(a,b)=>{const c=document.createElement('canvas');c.width=64;c.height=8;const q=c.getContext('2d');for(let i=0;i<8;i++){q.fillStyle=i%2?a:b;q.fillRect(i*8,0,8,8)}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t};
  const house=(g,w,h,d,wallC,roofC,opts={})=>{ // casinha fofa: parede, telhado de duas águas, porta, janelas acesas
    add(new THREE.BoxGeometry(w,h,d),tm(wallC),0,h/2,0,g);add(new THREE.BoxGeometry(w+.2,.25,d+.2),tm(0x8f5a3a),0,.12,0,g);
    const rl=Math.hypot(w/2,h*.45)+.35;[-1,1].forEach(sd=>{const r=add(new THREE.BoxGeometry(rl,.28,d+.6),CL.roof==='snow'&&!opts.noSnow?mSnow:tm(roofC),sd*w/4,h+h*.22,0,g);r.rotation.z=-sd*Math.atan2(h*.45,w/2)});
    const gab=new THREE.Shape();gab.moveTo(-w/2,0);gab.lineTo(w/2,0);gab.lineTo(0,h*.45);gab.lineTo(-w/2,0);
    [d/2,-d/2].forEach(z=>{const m=add(new THREE.ShapeGeometry(gab),tm(wallC),0,h,z,g);m.material.side=THREE.DoubleSide});
    add(new THREE.BoxGeometry(w*.24,h*.55,.08),tm(0x6a3a1d),0,h*.27,d/2+.04,g);add(new THREE.SphereGeometry(.05,8,6),tm(0xffd23f),w*.08,h*.27,d/2+.1,g);
    [-1,1].forEach(sd=>{add(new THREE.BoxGeometry(w*.2,h*.26,.06),glow(0xffd27a),sd*w*.3,h*.58,d/2+.04,g);add(new THREE.BoxGeometry(w*.24,.06,.14),tm(0xffffff),sd*w*.3,h*.43,d/2+.08,g)});
    if(opts.chimney)add(new THREE.BoxGeometry(.4,.9,.4),tm(0xb07a6a),w*.28,h+h*.4,-d*.2,g)};
  STATIONS.forEach(s=>{const g=new THREE.Group();g.position.set(s.x,0,s.z);sc.add(g);
    if(s.id==='climb'){
      [[0,0,5.5,11,1],[-3.6,1.2,3.6,7,2],[3.4,1,3.4,6.5,3]].forEach(([x,z,r,h,sd])=>{const m=makeMountain(r,h,0xa07ee0,sd);m.position.set(x,0,z);g.add(m)});
      const deco=new THREE.Group();g.add(deco);
      for(let k=0;k<6;k++){const a=k*1.05,rr=4.6-k*.55,y=1+k*1.55;const pl=add(new THREE.BoxGeometry(2,.22,1.1),mWood,Math.cos(a)*rr,y,Math.sin(a)*rr+.8,deco);pl.rotation.y=-a;
        add(new THREE.CylinderGeometry(.07,.07,y,6),mPost,Math.cos(a)*rr,y/2,Math.sin(a)*rr+.8,deco)}
      add(new THREE.BoxGeometry(2.2,.25,2.2),mWood,0,10.6,0,deco);add(new THREE.CylinderGeometry(.08,.08,3,8),mPost,0,12.2,0,deco);
      const fl=new THREE.Group();fl.position.set(0,13.2,0);deco.add(fl);add(new THREE.BoxGeometry(1.6,.5,.06),tm(0x3f74e6),.82,.2,0,fl);add(new THREE.BoxGeometry(1.6,.5,.06),tm(0xff6fae),.82,-.3,0,fl);
      g.userData.flag=fl;
      // acampamento base na frente da montanha
      const camp=new THREE.Group();camp.position.set(3.6,0,5);camp.rotation.y=-.5;g.add(camp);house(camp,2.4,1.6,2,0xc98a5a,0x3f74e6,{chimney:true});
      add(new THREE.BoxGeometry(1.8,.5,.06),new THREE.MeshBasicMaterial({map:signTex('BASE','#ffd23f','#2a1840')}),0,2.5,1.15,camp);
      outline(deco);outline(camp)}
    else if(s.id==='loja'){
      // casinha da lojinha: fachada de loja com toldo listrado, vitrine acesa e placa
      house(g,4.4,2.8,3.4,0xffe3c2,0xff7fb0,{chimney:true,noSnow:true});
      const aw=add(new THREE.BoxGeometry(4.8,.12,1.6),new THREE.MeshBasicMaterial({map:stripes('#ff6fae','#ffffff')}),0,2.25,2.3,g);aw.rotation.x=.38;
      add(new THREE.BoxGeometry(1.5,1.1,.08),glow(0xfff0b0,.9),-1.35,1.1,1.75,g);add(new THREE.BoxGeometry(1.5,1.1,.08),glow(0xfff0b0,.9),1.35,1.1,1.75,g);
      // chapéus na vitrine
      add(new THREE.CylinderGeometry(.18,.18,.34,16),tm(0x1b1233),-1.35,1.05,1.85,g);add(new THREE.CylinderGeometry(.3,.3,.04,18),tm(0x1b1233),-1.35,.88,1.85,g);
      add(new THREE.SphereGeometry(.22,16,10,0,Math.PI*2,0,Math.PI/2),tm(0xe8455a),1.35,.85,1.85,g);add(new THREE.SphereGeometry(.07,10,8),tm(0xffffff),1.35,1.1,1.85,g);
      add(new THREE.BoxGeometry(3,.7,.12),new THREE.MeshBasicMaterial({map:signTex('LOJINHA','#ffd23f','#2a1840')}),0,3.35,1.75,g);
      [-1,1].forEach(sd=>{add(new THREE.BoxGeometry(1.2,.3,.4),tm(0x6a9a4a),sd*1.35,.45,1.95,g);for(let k=0;k<4;k++)add(new THREE.SphereGeometry(.1,10,8),tm([0xff6fae,0xffd23f,0xffffff,0xe8455a][k]),sd*1.35-.45+k*.3,.66,1.95,g)});
      outline(g)}
    else if(s.id==='fish'){
      const pond=organic(new THREE.CylinderGeometry(5,5,.12,48),.25,.8,2);pond.scale(1.25,1,1);
      add(pond,CL.water?new THREE.MeshStandardMaterial({color:0x3aa6e8,roughness:.05,metalness:.3,transparent:true,opacity:.92}):new THREE.MeshStandardMaterial({map:TEX.ice(4,4),color:0x9fd8ff,roughness:.08,metalness:.15}),0,.06,0,g).castShadow=false;
      for(let i=0;i<40;i++){const a=i/40*Math.PI*2;add(organic(new THREE.SphereGeometry(.6,10,8),.1,3,i),mEdge,Math.cos(a)*6.2,.05,Math.sin(a)*5,g).scale.set(1.2,.45,1.2)}
      const deco=new THREE.Group();g.add(deco);
      [[-1.8,.6],[1.8,-.6]].forEach(([x,z])=>{add(new THREE.CylinderGeometry(.75,.75,.14,24),tm(0x0e2a44),x,.1,z,deco);add(new THREE.TorusGeometry(.78,.1,8,24),mSnow,x,.14,z,deco).rotation.x=Math.PI/2;
        const rod=add(new THREE.CylinderGeometry(.035,.035,2.2,6),mPost,x+.6,1,z+.3,deco);rod.rotation.z=.55});
      const hut=new THREE.Group();hut.position.set(5.6,0,1.8);hut.rotation.y=-.9;g.add(hut);house(hut,2.2,1.6,1.8,0x5fa8d8,0xe8455a);
      add(new THREE.BoxGeometry(1.8,.45,.06),new THREE.MeshBasicMaterial({map:signTex('PESCA','#5fe3c6','#2a1840')}),0,2.45,1.05,hut);
      add(new THREE.BoxGeometry(2.6,.15,1.2),mWood,-5.2,.2,2.4,deco);
      outline(deco);outline(hut)}
    else if(s.id==='snow'){
      // forte de neve com bandeirinha e pilha de bolas
      for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(Math.abs(a-Math.PI/2)<.35)continue;const b=add(new THREE.BoxGeometry(.9,1.2+(i%2)*.35,.6),tm(0xf3f6ff),Math.cos(a)*2,.65,Math.sin(a)*2,g);b.rotation.y=-a;b.material=mSnow}
      for(let k=0;k<6;k++)add(new THREE.SphereGeometry(.22,14,10),tm(0xffffff),-.4+(k%3)*.4,.22+Math.floor(k/3)*.35,.2,g);
      add(new THREE.CylinderGeometry(.05,.05,2.4,6),mPost,0,1.6,-1.2,g);add(new THREE.BoxGeometry(.8,.45,.04),tm(0xe8455a),.42,2.5,-1.2,g);
      outline(g)}
    else if(s.id==='race'){
      // pista de gelo com arco quadriculado e cones
      const tr=add(new THREE.RingGeometry(1.4,2.6,40),new THREE.MeshStandardMaterial({map:TEX.ice(3,3),color:0xbfe8ff,roughness:.1}),0,.04,0,g);tr.rotation.x=-Math.PI/2;tr.castShadow=false;
      const ch=document.createElement('canvas');ch.width=ch.height=16;const q=ch.getContext('2d');for(let y=0;y<4;y++)for(let x=0;x<4;x++){q.fillStyle=(x+y)%2?'#1b1233':'#ffffff';q.fillRect(x*4,y*4,4,4)}const ct=new THREE.CanvasTexture(ch);ct.magFilter=THREE.NearestFilter;
      [-1,1].forEach(sd=>add(new THREE.CylinderGeometry(.1,.1,2.4,8),tm(0xe8455a),sd*1.9,1.2,1.4,g));add(new THREE.BoxGeometry(4,.5,.1),new THREE.MeshBasicMaterial({map:ct}),0,2.3,1.4,g);
      for(let k=0;k<6;k++){const a=k/6*Math.PI*2;add(new THREE.ConeGeometry(.15,.4,12),tm(0xff8a2a),Math.cos(a)*3,.2,Math.sin(a)*3,g)}
      outline(g)}
    else if(s.id==='dance'){
      // casinha disco com chão de luzes coloridas e globo
      house(g,3,2,2.4,0x7a4fd6,0xff6fae,{noSnow:true});
      const tiles=[];for(let x=0;x<4;x++)for(let z=0;z<2;z++){const t=add(new THREE.BoxGeometry(.7,.06,.7),glow([0xff6fae,0x5fe3c6,0xffd23f,0x3f74e6][(x+z)%4],1),-1.05+x*.7,.04,1.9+z*.7,g);t.castShadow=false;tiles.push(t)}
      const ball=add(new THREE.IcosahedronGeometry(.35,1),new THREE.MeshStandardMaterial({color:0xdde4ff,metalness:.9,roughness:.15,flatShading:true}),0,3.4,0,g);
      g.userData.tiles=tiles;g.userData.ball=ball;HBdance=g;outline(g)}
    else if(s.id==='car'){
      // garagem com porta listrada, pneus e um carrinho
      house(g,3.2,2,2.6,0xb8bfd0,0x3f74e6);
      add(new THREE.BoxGeometry(1.6,1.3,.08),new THREE.MeshBasicMaterial({map:stripes('#e8455a','#ffffff')}),0,.66,1.34,g).rotation.z=Math.PI/2;
      for(let k=0;k<3;k++)add(new THREE.TorusGeometry(.22,.1,10,18),tm(0x2a2a3a),-2,.12+k*.2,.6,g).rotation.x=Math.PI/2;
      const car=new THREE.Group();car.position.set(2.2,0,1.6);car.rotation.y=-.6;g.add(car);
      add(new THREE.BoxGeometry(1.2,.35,.7),tm(0xe8455a),0,.35,0,car);add(new THREE.BoxGeometry(.6,.3,.6),tm(0xffd23f),-.05,.65,0,car);
      [[-.4,.36],[.4,.36],[-.4,-.36],[.4,-.36]].forEach(([x,z])=>add(new THREE.CylinderGeometry(.15,.15,.1,16),tm(0x1b1233),x,.16,z,car).rotation.x=Math.PI/2);
      outline(g)}
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTex(s.nome,s.sub,s.ok?(s.id==='loja'?'#e8b52a':'#5a3fa0'):'#5a5470'),fog:false,sizeAttenuation:false,depthTest:false}));
    sp.renderOrder=10;sp.scale.set(.36,.09,1);sp.position.set(s.x,s.id==='climb'?15.2:s.id==='loja'?5.6:s.id==='snow'||s.id==='race'?3.6:4.6,s.z);sc.add(sp);lab.push(sp);
    if(s.id==='climb')HBflag=g.userData.flag});
  // cerquinhas de madeira e pinheiros pela ilha
  for(let i=0;i<10;i++){const a=R()*Math.PI*2,r=9+R()*6;const fg=new THREE.Group();fg.position.set(Math.cos(a)*r,0,Math.sin(a)*r);fg.rotation.y=a;sc.add(fg);
    for(let k=0;k<3;k++)add(new THREE.BoxGeometry(.12,.8,.12),mPost,k*.8,.4,0,fg);add(new THREE.BoxGeometry(1.8,.1,.08),mWood,.8,.55,0,fg)}
  for(let i=0;i<46;i++){const a=i/46*Math.PI*2+R()*.08,r=20+R()*5.5,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(STATIONS.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+2.5))continue;const t=makeTree(1+R()*1.1,clima);t.position.set(x,0,z);sc.add(t)}
  for(let i=0;i<10;i++){const x=(R()-.5)*30,z=(R()-.5)*30;if(Math.hypot(x,z-3)<5||STATIONS.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+3))continue;const t=makeTree(.8+R()*.6,clima);t.position.set(x,0,z);sc.add(t)}
  // pinguins
  const peng=[0,1].map(i=>{const k=makePenguin(new THREE.Color(COS_DEF[i].body).getHex(),new THREE.Color(COS_DEF[i].scarf).getHex());k.g.scale.setScalar(1.55);sc.add(k.g);return k});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.75,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;sc.add(ring);
  const NS=200,np=new Float32Array(NS*3);for(let i=0;i<NS;i++){np[i*3]=(Math.random()-.5)*40;np[i*3+1]=Math.random()*20;np[i*3+2]=(Math.random()-.5)*40}
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));const snow=new THREE.Points(ng,new THREE.PointsMaterial({color:CL.fall||0xffffff,size:CL.fall?.22:.12}));snow.visible=!!(CL.snow||CL.fall);sc.add(snow);
  if(CL.night){const sp=new Float32Array(300*3);for(let i=0;i<300;i++){const a=Math.random()*Math.PI*2,e=Math.random()*1.2+.1;sp[i*3]=Math.cos(a)*150*Math.cos(e);sp[i*3+1]=Math.sin(e)*150;sp[i*3+2]=Math.sin(a)*150*Math.cos(e)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false})))}
  const parts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color:0xffffff}),80);parts.count=0;parts.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(240),3);sc.add(parts);
  return{sc,cam,sun,peng,ring,snow,np,parts,cx:0,cz:4,procIsl};
}
let HBflag=null,HBdance=null;

function enterHub(){
  scene='hub';['sMenu','sLobby','sJoin','sMsg','sLoja','sFimP'].forEach(hide);
  $('ctl').style.display='none';$('hud').style.display='none';$('fctl').style.display='none';
  if(lite||!R3){show('sHub');$('hctl').style.display='none';renderHub2d();cv.style.display='block';$('g3').style.display='none';return}
  if(!HB){HB=initHub();applyCosAll()}
  hide('sHub');$('hctl').style.display='block';cv.style.display='none';$('g3').style.display='block';
  HP[0].x=-1.2;HP[1].x=1.2;HP.forEach(p=>{p.z=4;p.y=0;p.vy=0});
  $('hClima').textContent='CLIMA: '+(CLIMAS[clima]||CLIMAS.verao).nome;
  $('hSt').dataset.base=mode==='solo'?'MUNDO · SOZINHO':'MUNDO · DUPLA CONECTADA';
  $('hSt').textContent=$('hSt').dataset.base+' · VIS '+vis+' · '+(ILHA_ST||'ILHA: SEM CARREGAR');
}
function renderHub2d(){
  $('hbList').innerHTML=STATIONS.map(s=>`<button class="big px ${s.ok?(s.id==='loja'?'pYel':s.id==='climb'?'pBlue':'pPink'):'pDark'}" data-id="${s.id}" ${s.ok?'':'disabled'}>${s.nome}<small>${s.sub}</small></button>`).join('');
  $('hbList').querySelectorAll('button').forEach(b=>b.onclick=()=>openStation(b.dataset.id));
  $('hSt2').textContent=mode==='solo'?'SOZINHO':'DUPLA CONECTADA';
}
function openStation(id){const s=STATIONS.find(s=>s.id===id);if(!s||!s.ok)return;
  if(id==='loja'){abrirLoja();return}
  goScene(id)}

function hubTick(dt){
  if(!HB||lite)return;
  const me=myIdx(),p=HP[me],o=HP[1-me];
  // movimento: joystick ou teclado
  let jx=joy.x,jz=joy.y;const k=keys;if(k.ArrowLeft||k.KeyA)jx=-1;if(k.ArrowRight||k.KeyD)jx=1;if(k.ArrowUp||k.KeyW)jz=-1;if(k.ArrowDown||k.KeyS)jz=1;
  const m=Math.hypot(jx,jz);if(m>1){jx/=m;jz/=m}
  const sp=7;p.x+=jx*sp*dt;p.z+=jz*sp*dt;p.mv=m>.1?1:0;if(m>.1)p.ry=Math.atan2(jx,jz);
  if(hjc!==p.ljc){p.ljc=hjc;if(p.y<=0){p.vy=7.5;SFX.jump()}}
  p.vy-=20*dt;p.y=Math.max(0,p.y+p.vy*dt);if(p.y===0)p.vy=Math.max(0,p.vy);
  // limites e colisão com as estações
  const rr=Math.hypot(p.x,p.z);if(rr>23.5){p.x*=23.5/rr;p.z*=23.5/rr}
  hubNear=null;
  STATIONS.forEach(s=>{const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);if(d<s.r){p.x=s.x+dx/d*s.r;p.z=s.z+dz/d*s.r}if(d<s.r+2.4)hubNear=s});
  // a dupla: online vem pela rede; sozinho, segue tu
  if(mode==='solo'){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d>2.2){o.x+=dx/d*(d-2.2)*Math.min(1,dt*4);o.z+=dz/d*(d-2.2)*Math.min(1,dt*4);o.ry=Math.atan2(dx,dz);o.mv=1}else o.mv=0;o.y=Math.max(0,o.y-8*dt)}
  else if(o.has){const kk=Math.min(1,dt*12);o.x+=(o.tx-o.x)*kk;o.z+=(o.tz-o.z)*kk;o.y+=(o.ty-o.y)*kk;o.ry=o.tr}
  if(mode!=='solo'&&fn%3===0)send({t:'h',p:[+p.x.toFixed(2),+p.z.toFixed(2),+p.ry.toFixed(2),+p.y.toFixed(2),p.mv]});
  // botão ENTRAR
  const b=$('hEnter');if(hubNear){b.style.display='flex';b.className='act px '+(hubNear.ok?'pYel':'pDark');b.querySelector('b').textContent=hubNear.ok?'ENTRAR':'EM BREVE';b.querySelector('small').textContent=hubNear.nome}else b.style.display='none';
  renderHub(dt);
}
function renderHub(dt){
  tNow+=dt;const S=HB,me=myIdx(),p=HP[me];
  S.cx+=(p.x-S.cx)*Math.min(1,dt*6);S.cz+=(p.z-S.cz)*Math.min(1,dt*6);
  const land=W>H;S.cam.position.set(S.cx,land?11:19,S.cz+(land?14:24));S.cam.lookAt(S.cx,1.4,S.cz-(land?1.5:3));
  S.sun.position.set(S.cx+12,25,S.cz+14);S.sun.target.position.set(S.cx,0,S.cz);
  HP.forEach((q,i)=>{const k=S.peng[i],t=tNow+i*1.7;k.g.position.set(q.x,q.y,q.z);
    let d=q.ry-k.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));k.g.rotation.y+=d*Math.min(1,dt*12);
    let bob=0,tilt=0,fl=.15;
    if(q.y>.05){fl=1.2+Math.sin(t*20)*.3}else if(q.mv){const w=t*14;bob=Math.abs(Math.sin(w))*.07;tilt=Math.sin(w)*.16;fl=.3+Math.abs(Math.sin(w))*.3;k.feet[0].position.z=.08+Math.sin(w)*.1;k.feet[1].position.z=.08-Math.sin(w)*.1;
      if(Math.random()<dt*14){const tc=trailCol(i);if(tc&&HPART.length<80)HPART.push({x:q.x,y:q.y+.6,z:q.z,vx:(Math.random()-.5),vy:1+Math.random(),vz:(Math.random()-.5),l:.8,c:tc})}}
    k.inner.position.y=bob;k.inner.rotation.z=tilt;k.flip[0].rotation.z=-fl;k.flip[1].rotation.z=fl;
    k.eyes.forEach(e=>e.scale.y=e.userData.sy*((t%3.4)<.12?.12:1));k.tail.rotation.z=Math.sin(t*7)*.25});
  if(HBflag)HBflag.rotation.y=Math.sin(tNow*3)*.35;
  if(HBdance){HBdance.userData.ball.rotation.y+=dt*2;HBdance.userData.tiles.forEach((t,i)=>t.material.emissiveIntensity=(Math.sin(tNow*6+i*1.3)>0?1.6:.3))}
  S.ring.position.set(p.x,.04,p.z);S.ring.material.opacity=.45+Math.sin(tNow*4)*.25;
  const np=S.np;for(let i=0;i<np.length/3;i++){np[i*3+1]-=1.5*dt;if(np[i*3+1]<0)np[i*3+1]=20}S.snow.position.set(S.cx,0,S.cz);S.snow.geometry.attributes.position.needsUpdate=true;
  for(let i=HPART.length-1;i>=0;i--){const q=HPART[i];q.l-=dt;if(q.l<=0){HPART.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}
  S.parts.count=HPART.length;HPART.forEach((q,i)=>{_d3.position.set(q.x,q.y,q.z);_d3.scale.setScalar(q.l);_d3.rotation.set(q.l*5,q.l*4,0);_d3.updateMatrix();S.parts.setMatrixAt(i,_d3.matrix);_c3.set(q.c);S.parts.instanceColor.setXYZ(i,_c3.r,_c3.g,_c3.b)});
  S.parts.instanceMatrix.needsUpdate=true;S.parts.instanceColor.needsUpdate=true;
  S.cam.aspect=W/H;S.cam.updateProjectionMatrix();
  R3.rd.render(S.sc,S.cam);
}
function gotHub(a){const o=HP[1-myIdx()];o.tx=a[0];o.tz=a[1];o.tr=a[2];o.ty=a[3];o.mv=a[4];if(!o.has){o.x=o.tx;o.z=o.tz}o.has=true}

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
