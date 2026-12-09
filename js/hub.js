// ===== MUNDO (hub 3D aberto com os minigames) =====
// Anda com o joystick, chega perto de uma estação e toca em ENTRAR.
// No visual 2D LEVE o mundo vira uma lista de botões (tela sHub).
const STATIONS=[
  {id:'climb',nome:'AMARRADOS',sub:'subam a montanha amarrados',ok:true},
  {id:'loja',nome:'LOJINHA',sub:'roupinhas grátis',ok:true},
  {id:'fish',nome:'PESCA NO GELO',sub:'quem pesca mais em 60s',ok:true},
  {id:'snow',nome:'GUERRA DE NEVE',sub:'em breve',ok:false},
  {id:'race',nome:'CORRIDA NO GELO',sub:'em breve',ok:false},
  {id:'dance',nome:'PISTA DE DANÇA',sub:'em breve',ok:false},
  {id:'car',nome:'CORRIDA DE CARRO',sub:'em breve',ok:false}];
// cada estação fica na porta de uma casinha da ilha nova (ILHA_ENT vem do js/ilha_mapa.js)
STATIONS.forEach(s=>Object.assign(s,ILHA_ENT[s.id]));
let HB=null,hubNear=null;

// ---- mapa da ilha: onde dá pra andar e a altura do chão ----
const ILHA_N=256,ILHA_R=27,ILHA_MAPA=(()=>{const b=atob(ILHA_MAPA_B64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a})();
function ilhaCel(x,z){const j=Math.floor((x+ILHA_R)/(2*ILHA_R)*ILHA_N),i=Math.floor((z+ILHA_R)/(2*ILHA_R)*ILHA_N);if(i<0||j<0||i>=ILHA_N||j>=ILHA_N)return 255;return ILHA_MAPA[i*ILHA_N+j]}
function ilhaAnda(x,z){const r=.28;return ilhaCel(x,z)!==255&&ilhaCel(x+r,z)!==255&&ilhaCel(x-r,z)!==255&&ilhaCel(x,z+r)!==255&&ilhaCel(x,z-r)!==255}
const ILHA_ALT=(()=>{const b=atob(ILHA_ALT_B64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a})();
function ilhaTopo(x,z){const j=Math.floor((x+ILHA_R)/(2*ILHA_R)*128),i=Math.floor((z+ILHA_R)/(2*ILHA_R)*128);if(i<0||j<0||i>=128||j>=128)return 0;return ILHA_ALT[i*128+j]/10}
// a câmera sobe quando uma casa/árvore/montanha fica entre ela e o bicho
function camLivre(px,py,pz,cx,cy,cz){for(let t=.12;t<1;t+=.06){const x=px+(cx-px)*t,y=py+(cy-py)*t,z=pz+(cz-pz)*t;if(ilhaTopo(x,z)>y-.4)return false}return true}
function ilhaAltura(x,z){const v=ilhaCel(x,z);return v===255?0:Math.max(-.75,v/100-1)}

// ---- modelos 3D prontos (ilha e bichos) ----
let ILHA_G=null,BICHOS_G=null;
function glbLoader(){const dr=new DRACOLoader();dr.setDecoderPath('vendor/draco/');const gl=new GLTFLoader();gl.setDRACOLoader(dr);return gl}
// deixa as cores mais vivas (a textura do gerador vem meio lavada)
function vivo(m,sat=1.35,con=1.08){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',
  `#include <map_fragment>
  {vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,${sat.toFixed(2)});c=(c-.5)*${con.toFixed(2)}+.5;diffuseColor.rgb=clamp(c,0.,1.);}`)};m.needsUpdate=true;return m}
// textura nítida de longe e de lado (filtro anisotrópico) e sem lascas: cor viva mas sem exagero
function ilhaMat(src){const t=src.map;if(t&&R3){t.anisotropy=Math.min(8,R3.rd.capabilities.getMaxAnisotropy());t.needsUpdate=true}
  // ilha repintada com cores limpas; luz em faixas de desenho animado
  // brilho: gelo e água brilham bastante, bandeirinhas um pouco, neve de leve (mapa models/ilha_brilho.webp)
  const sp=new THREE.TextureLoader().load('models/ilha_brilho.webp');sp.flipY=false;
  const m=new THREE.MeshPhongMaterial({map:t,specularMap:sp,specular:0xbfd4ff,shininess:55,side:THREE.DoubleSide});
  // trilhas e praça (mais baixas que a neve) ganham um lilás-azulado, pra ilha não ficar toda branca
  m.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vWy;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWy=(modelMatrix*vec4(transformed,1.)).y;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWy;').replace('#include <map_fragment>',
      '#include <map_fragment>\n{float low=1.-smoothstep(-.62,-.28,vWy);float snowy=smoothstep(.35,.6,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.72,1.),low*snowy);}')};
  return m}
function addIlha(sc){const mt=ILHA_G.userData.mat;if(mt.map&&R3&&mt.map.anisotropy<2){mt.map.anisotropy=Math.min(8,R3.rd.capabilities.getMaxAnisotropy());mt.map.needsUpdate=true}const o=ILHA_G.clone(true);o.traverse(m=>{if(m.isMesh){m.material=ILHA_G.userData.mat;m.receiveShadow=vis===0;m.castShadow=false}});sc.add(o);return o}
function hubStatus(t){const el=$('hSt');if(el)el.textContent=(el.dataset.base||'MUNDO')+(t?' · '+t:'')}
if(vis<2&&typeof GLTFLoader!=='undefined'){
  glbLoader().load(vis===0?'models/ilha.glb':'models/ilha-leve.glb',g=>{ILHA_G=g.scene;let mat=null;ILHA_G.traverse(m=>{if(m.isMesh&&!mat)mat=ilhaMat(m.material)});ILHA_G.userData.mat=mat;
    if(HB&&!HB.ilha){HB.ilha=addIlha(HB.sc);HB.wait.visible=false}hubStatus('')},
    x=>{if(x.total)hubStatus('CARREGANDO ILHA '+Math.round(x.loaded/x.total*100)+'%')},e=>{console.warn('ilha',e);hubStatus('ILHA NÃO CARREGOU')});
  glbLoader().load('models/bichos.glb',g=>{const m={};g.scene.traverse(o=>{if(o.isMesh)m[o.name]=o});
    const tx=Object.values(m)[0].material.map;const mat=vivo(new THREE.MeshStandardMaterial({map:tx,roughness:1,metalness:0,emissiveMap:tx,emissive:0xffffff,emissiveIntensity:.32}),1.15,1.05);BICHOS_G={mesh:m,mat};
    if(window.applyCosAll)applyCosAll()},undefined,e=>console.warn('bichos',e));
}
// clima do mundo: automático pela hora do celular (dia, fim de tarde, noite); dá pra fixar no botão
const CLIMAS={
  auto:{nome:'AUTO'},
  dia:{nome:'DIA',sky:0x5bb8ff,fogC:0x9fd4ff,hemi:.42,sun:1.0,sunC:0xfff1d6,snow:true},
  tarde:{nome:'TARDE',sky:0xffa585,fogC:0xffc8b0,hemi:.45,sun:.9,sunC:0xfff2ea,snow:true},
  noite:{nome:'NOITE',sky:0x1c1a4a,fogC:0x2a2860,hemi:.42,sun:.55,sunC:0x9fb0ff,snow:true,night:true}};
let clima='auto';try{const c=localStorage.getItem('amarrados-clima2');if(CLIMAS[c])clima=c}catch(e){}
function climaAgora(){if(clima!=='auto')return clima;const h=new Date().getHours();return h>=6&&h<17?'dia':h>=17&&h<19?'tarde':'noite'}
function climaTxt(){return 'CLIMA: '+CLIMAS[clima].nome+(clima==='auto'?' ('+CLIMAS[climaAgora()].nome+')':'')}
function trocarClima(){const ks=Object.keys(CLIMAS);clima=ks[(ks.indexOf(clima)+1)%ks.length];try{localStorage.setItem('amarrados-clima2',clima)}catch(e){}
  if(HB){HB=initHub();applyCosAll()}$('hClima').textContent=climaTxt()}

const HP=[{x:-1.2,z:3,y:0,vy:0,ry:0,mv:0},{x:1.2,z:3,y:0,vy:0,ry:0,mv:0}]; // posições no mundo (0 azul, 1 rosa)
const joy={x:0,y:0},HPART=[];let hjc=0;
function labelTex(txt,sub,col){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#1b1233';g.fillRect(8,8,496,112);g.fillStyle=col||'#5a3fa0';g.fillRect(14,14,484,100);
  g.fillStyle='#fff';g.textAlign='center';g.font='28px "Press Start 2P", monospace';g.fillText(txt,256,62);
  g.font='14px "Press Start 2P", monospace';g.fillStyle='#ffe7a0';g.fillText(sub.toUpperCase(),256,96);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}

function initHub(){
  if(!R3)return null;
  const ck=climaAgora(),CL=CLIMAS[ck];
  const sc=new THREE.Scene();sc.background=new THREE.Color(CL.sky);sc.fog=new THREE.Fog(CL.fogC,90,200);
  const cam=new THREE.PerspectiveCamera(45,W/H,.5,300);
  sc.add(new THREE.HemisphereLight(CL.night?0x8090ff:0xdff0ff,CL.night?0x302050:0x9a8ab0,CL.hemi));
  const sun=new THREE.DirectionalLight(CL.sunC,CL.sun);sun.castShadow=vis===0;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0015;sun.shadow.normalBias=.05;
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:90});sc.add(sun,sun.target);
  const R=rng(42);
  // ilha nova (chega quando termina de baixar); enquanto isso, um chão de neve simples
  const wait=new THREE.Mesh(new THREE.CylinderGeometry(27,26,1,48),new THREE.MeshLambertMaterial({color:0xeef4ff}));wait.position.y=-.55;sc.add(wait);
  // chão sólido por baixo da ilha: tapa as frestinhas do modelo (senão aparece o céu por elas)
  const tampa=new THREE.Mesh(new THREE.CircleGeometry(25.5,48),new THREE.MeshBasicMaterial({color:CL.night?0x3a4878:0xaebfe0,fog:false}));tampa.rotation.x=-Math.PI/2;tampa.position.y=-1.25;sc.add(tampa);
  let ilha=null;if(ILHA_G){ilha=addIlha(sc);wait.visible=false}
  // nuvens embaixo e em volta
  const cM=new THREE.MeshLambertMaterial({color:CL.night?0x6a6898:CL.sky===0xff9e7a?0xffd8c8:0xffffff,transparent:true,opacity:CL.night?.55:.9}),CG=organic(new THREE.SphereGeometry(1,12,8),.12,2.5,3);
  for(let i=0;i<14;i++){const g=new THREE.Group(),a=R()*Math.PI*2,r=40+R()*30;for(let k=0;k<5;k++){const b=new THREE.Mesh(CG,cM);const s=2+R()*2.5;b.scale.set(s*1.5,s*.7,s);b.position.set(k*2.6-5,R(),R()*2);g.add(b)}
    g.position.set(Math.cos(a)*r,-16+R()*20,Math.sin(a)*r);g.rotation.y=-a;sc.add(g)}
  // placas das estações (aparecem quando chega perto)
  const lab=STATIONS.map(s=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTex(s.nome,s.sub,s.ok?(s.id==='loja'?'#e8b52a':'#5a3fa0'):'#5a5470'),fog:false,sizeAttenuation:false,depthTest:false,transparent:true}));
    sp.renderOrder=10;sp.scale.set(.36,.09,1);sp.position.set(s.lx,s.ly,s.lz);sc.add(sp);sp.userData.s=s;return sp});
  // brilhinho no chão da porta de cada estação
  const doorM=new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.55,depthWrite:false});
  const doors=STATIONS.filter(s=>s.ok).map(s=>{const m=new THREE.Mesh(new THREE.RingGeometry(.9,1.25,32),doorM);m.rotation.x=-Math.PI/2;m.position.set(s.x,ilhaAltura(s.x,s.z)+.06,s.z);sc.add(m);return m});
  // bichos
  const peng=[0,1].map(i=>{const k=makePenguin(new THREE.Color(COS_DEF[i].body).getHex(),new THREE.Color(COS_DEF[i].scarf).getHex());k.g.scale.setScalar(1.8);sc.add(k.g);return k});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.75,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));ring.rotation.x=-Math.PI/2;sc.add(ring);
  const NS=220,np=new Float32Array(NS*3);for(let i=0;i<NS;i++){np[i*3]=(Math.random()-.5)*40;np[i*3+1]=Math.random()*20;np[i*3+2]=(Math.random()-.5)*40}
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));const snow=new THREE.Points(ng,new THREE.PointsMaterial({color:0xffffff,size:.14}));snow.visible=!!CL.snow;sc.add(snow);
  if(CL.night){const sp=new Float32Array(300*3);for(let i=0;i<300;i++){const a=Math.random()*Math.PI*2,e=Math.random()*1.2+.1;sp[i*3]=Math.cos(a)*150*Math.cos(e);sp[i*3+1]=Math.sin(e)*150;sp[i*3+2]=Math.sin(a)*150*Math.cos(e)}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.6,sizeAttenuation:false,fog:false})))}
  const parts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color:0xffffff}),80);parts.count=0;parts.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(240),3);sc.add(parts);
  return{sc,cam,sun,peng,ring,snow,np,parts,cx:0,cz:3,ilha,wait,lab,doors,ck};
}
let HBflag=null,HBdance=null;

function enterHub(){
  scene='hub';['sMenu','sLobby','sJoin','sMsg','sLoja','sFimP'].forEach(hide);
  $('ctl').style.display='none';$('hud').style.display='none';$('fctl').style.display='none';
  if(lite||!R3){show('sHub');$('hctl').style.display='none';renderHub2d();cv.style.display='block';$('g3').style.display='none';return}
  if(!HB||HB.ck!==climaAgora()){HB=initHub();applyCosAll()}
  hide('sHub');$('hctl').style.display='block';cv.style.display='none';$('g3').style.display='block';
  HP[0].x=-1.2;HP[1].x=1.2;HP.forEach(p=>{p.z=3;p.y=0;p.vy=0;p.gy=ilhaAltura(p.x,p.z)});
  $('hClima').textContent=climaTxt();
  $('hSt').dataset.base=mode==='solo'?'MUNDO · SOZINHO':'MUNDO · DUPLA CONECTADA';
  hubStatus(ILHA_G?'':'CARREGANDO ILHA');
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
  const sp=7,nx=p.x+jx*sp*dt,nz=p.z+jz*sp*dt;if(ilhaAnda(nx,nz)){p.x=nx;p.z=nz}else if(ilhaAnda(nx,p.z))p.x=nx;else if(ilhaAnda(p.x,nz))p.z=nz;p.mv=m>.1?1:0;if(m>.1)p.ry=Math.atan2(jx,jz);
  if(hjc!==p.ljc){p.ljc=hjc;if(p.y<=0){p.vy=7.5;SFX.jump()}}
  p.vy-=20*dt;p.y=Math.max(0,p.y+p.vy*dt);if(p.y===0)p.vy=Math.max(0,p.vy);
  // limites e colisão com as estações
  if(!ilhaAnda(p.x,p.z)){if(p.okx!==undefined){p.x=p.okx;p.z=p.okz}else{p.x=0;p.z=3}}else{p.okx=p.x;p.okz=p.z}
  hubNear=null;
  STATIONS.forEach(s=>{if(Math.hypot(p.x-s.x,p.z-s.z)<2.6)hubNear=s});
  // a dupla: online vem pela rede; sozinho, segue tu
  if(mode==='solo'){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d>2.2){const k=(d-2.2)*Math.min(1,dt*4),nx=o.x+dx/d*k,nz=o.z+dz/d*k;if(ilhaAnda(nx,nz)){o.x=nx;o.z=nz}else if(d>6){o.x=p.x-dx/d*1.5;o.z=p.z-dz/d*1.5}o.ry=Math.atan2(dx,dz);o.mv=1}else o.mv=0;o.y=Math.max(0,o.y-8*dt)}
  else if(o.has){const kk=Math.min(1,dt*12);o.x+=(o.tx-o.x)*kk;o.z+=(o.tz-o.z)*kk;o.y+=(o.ty-o.y)*kk;o.ry=o.tr}
  if(mode!=='solo'&&fn%3===0)send({t:'h',p:[+p.x.toFixed(2),+p.z.toFixed(2),+p.ry.toFixed(2),+p.y.toFixed(2),p.mv]});
  // botão ENTRAR
  const b=$('hEnter');if(hubNear){b.style.display='flex';b.className='act px '+(hubNear.ok?'pYel':'pDark');b.querySelector('b').textContent=hubNear.ok?'ENTRAR':'EM BREVE';b.querySelector('small').textContent=hubNear.nome}else b.style.display='none';
  renderHub(dt);
}
function renderHub(dt){
  tNow+=dt;const S=HB,me=myIdx(),p=HP[me];
  S.cx+=(p.x-S.cx)*Math.min(1,dt*6);S.cz+=(p.z-S.cz)*Math.min(1,dt*6);
  HP.forEach(q=>{const g=ilhaAltura(q.x,q.z);q.gy=q.gy===undefined?g:q.gy+(g-q.gy)*Math.min(1,dt*10)});
  S.cy=(S.cy===undefined?p.gy:S.cy+(p.gy-S.cy)*Math.min(1,dt*4));
  const land=W>H,oy=land?16:24,oz=land?20:29;let up=0;
  for(up=0;up<1;up+=.1){const y=S.cy+oy+up*8,z=S.cz+oz*(1-up*.75);if(camLivre(S.cx,S.cy+1,S.cz,S.cx,y,z))break}
  S.up=(S.up===undefined?up:S.up+(up-S.up)*Math.min(1,dt*3));
  S.cam.position.set(S.cx,S.cy+oy+S.up*8,S.cz+oz*(1-S.up*.75));S.cam.lookAt(S.cx,S.cy+1.2,S.cz-(land?1.5:3)*(1-S.up));
  S.lab.forEach(sp=>{const s=sp.userData.s,d=Math.hypot(s.x-S.cx,s.z-S.cz);sp.material.opacity=Math.max(0,Math.min(1,(16-d)/5));sp.visible=sp.material.opacity>0});
  S.doors.forEach((m,i)=>{m.material.opacity=.35+Math.sin(tNow*3)*.2});
  S.sun.position.set(S.cx+12,25,S.cz+14);S.sun.target.position.set(S.cx,0,S.cz);
  HP.forEach((q,i)=>{const k=S.peng[i],t=tNow+i*1.7;k.g.position.set(q.x,q.y+(q.gy||0),q.z);
    let d=q.ry-k.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));k.g.rotation.y+=d*Math.min(1,dt*12);
    let bob=0,tilt=0,fl=.15;
    if(q.y>.05){fl=1.2+Math.sin(t*20)*.3}else if(q.mv){const w=t*14;bob=Math.abs(Math.sin(w))*.07;tilt=Math.sin(w)*.16;fl=.3+Math.abs(Math.sin(w))*.3;k.feet[0].position.z=.08+Math.sin(w)*.1;k.feet[1].position.z=.08-Math.sin(w)*.1;
      if(Math.random()<dt*14){const tc=trailCol(i);if(tc&&HPART.length<80)HPART.push({x:q.x,y:q.y+.6,z:q.z,vx:(Math.random()-.5),vy:1+Math.random(),vz:(Math.random()-.5),l:.8,c:tc})}}
    k.inner.position.y=bob;k.inner.rotation.z=tilt;k.flip[0].rotation.z=-fl;k.flip[1].rotation.z=fl;
    k.eyes.forEach(e=>e.scale.y=e.userData.sy*((t%3.4)<.12?.12:1));k.tail.rotation.z=Math.sin(t*7)*.25});
  if(HBflag)HBflag.rotation.y=Math.sin(tNow*3)*.35;
  if(HBdance){HBdance.userData.ball.rotation.y+=dt*2;HBdance.userData.tiles.forEach((t,i)=>t.material.emissiveIntensity=(Math.sin(tNow*6+i*1.3)>0?1.6:.3))}
  S.ring.position.set(p.x,(p.gy||0)+.05,p.z);S.ring.material.opacity=.45+Math.sin(tNow*4)*.25;
  const np=S.np;for(let i=0;i<np.length/3;i++){np[i*3+1]-=1.5*dt;if(np[i*3+1]<0)np[i*3+1]=20}S.snow.position.set(S.cx,S.cy||0,S.cz);S.snow.geometry.attributes.position.needsUpdate=true;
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
