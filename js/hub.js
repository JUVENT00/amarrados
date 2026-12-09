// ===== MUNDO (hub 3D aberto com os minigames) =====
// Anda com o joystick, chega perto de uma estação e toca em ENTRAR.
// No visual 2D LEVE o mundo vira uma lista de botões (tela sHub).
const STATIONS=[
  {id:'climb',nome:'AMARRADOS',sub:'subam a montanha amarrados',x:0,z:-15,r:4.2,ok:true},
  {id:'loja',nome:'LOJINHA',sub:'roupinhas grátis',x:-12,z:-5,r:3,ok:true},
  {id:'fish',nome:'PESCA NO GELO',sub:'quem pesca mais em 60s',x:12,z:-5,r:3.6,ok:true},
  {id:'snow',nome:'GUERRA DE NEVE',sub:'em breve',x:-15,z:8,r:2.2,ok:false},
  {id:'race',nome:'CORRIDA NO GELO',sub:'em breve',x:15,z:8,r:2.2,ok:false},
  {id:'dance',nome:'PISTA DE DANÇA',sub:'em breve',x:-7,z:17,r:2.2,ok:false},
  {id:'car',nome:'CORRIDA DE CARRO',sub:'em breve',x:7,z:17,r:2.2,ok:false}];
let HB=null,hubNear=null;
const HP=[{x:-1.2,z:4,y:0,vy:0,ry:0,mv:0},{x:1.2,z:4,y:0,vy:0,ry:0,mv:0}]; // posições no mundo (0 azul, 1 rosa)
const joy={x:0,y:0},HPART=[];let hjc=0;

function labelTex(txt,sub,col){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#1b1233';g.fillRect(8,8,496,112);g.fillStyle=col||'#5a3fa0';g.fillRect(14,14,484,100);
  g.fillStyle='#fff';g.textAlign='center';g.font='28px "Press Start 2P", monospace';g.fillText(txt,256,62);
  g.font='14px "Press Start 2P", monospace';g.fillStyle='#ffe7a0';g.fillText(sub.toUpperCase(),256,96);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}

function initHub(){
  if(!R3)return null;
  const sc=new THREE.Scene();sc.background=new THREE.Color(0xd9a6d6);sc.fog=new THREE.Fog(0xd9a6d6,30,80);
  const cam=new THREE.PerspectiveCamera(45,W/H,.5,200);
  sc.add(new THREE.HemisphereLight(0xe8deff,0x5a3f6a,.9));
  const sun=new THREE.DirectionalLight(0xffe6cc,1.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.001;
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:80});sc.add(sun,sun.target);
  const S=o=>new THREE.MeshStandardMaterial({roughness:.9,metalness:0,...o}),add=(geo,mat,x,y,z,par=sc)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;par.add(m);return m};
  const snowT=pxTex(16,16,(g,w,h)=>{g.fillStyle='#f3f5ff';g.fillRect(0,0,w,h);const R=rng(9);for(let i=0;i<22;i++){g.fillStyle=R()<.5?'#dfe6ff':'#ffffff';g.fillRect(R()*w|0,R()*h|0,1,1)}});
  snowT.wrapS=snowT.wrapT=THREE.RepeatWrapping;snowT.repeat.set(30,30);
  const ground=add(new THREE.CylinderGeometry(40,40,1,40),S({map:snowT,color:0xdde3f5}),0,-.5,0);ground.castShadow=false;
  // caminho até as estações
  const pathM=S({color:0xb9c3e6});STATIONS.forEach(s=>{const d=Math.hypot(s.x,s.z-4),p=add(new THREE.BoxGeometry(1.6,.04,d),pathM,s.x/2,.02,(s.z+4)/2);p.rotation.y=Math.atan2(s.x,s.z-4);p.castShadow=false});
  add(new THREE.CylinderGeometry(3,3,.06,24),S({color:0xb9c3e6}),0,.03,4).castShadow=false;
  // pinheiros em volta
  const tR=rng(77);
  for(let i=0;i<34;i++){const a=i/34*Math.PI*2+tR()*.1,r=26+tR()*9,s=1.4+tR()*1.8,x=Math.cos(a)*r,z=Math.sin(a)*r,t=new THREE.Group();
    add(new THREE.CylinderGeometry(.15*s,.2*s,.8*s,6),S({color:0x5a3520}),0,.4*s,0,t);
    for(let k=0;k<3;k++){add(new THREE.ConeGeometry((1-k*.25)*s,1.3*s,7),S({color:k%2?0x2f6e5a:0x3d8a6c}),0,(1+k*.7)*s,0,t);add(new THREE.ConeGeometry((1-k*.25)*s*.55,.5*s,7),S({color:0xf3f5ff}),0,(1.42+k*.7)*s,0,t)}
    t.position.set(x,0,z);sc.add(t)}
  // montanhas longe
  [[-30,-60,22,34],[0,-75,30,48],[32,-62,24,38],[-60,-40,20,30],[60,-40,22,32]].forEach(([x,z,r,h])=>{add(new THREE.ConeGeometry(r,h,7),new THREE.MeshStandardMaterial({color:0x7458c2,flatShading:true}),x,h/2,z);add(new THREE.ConeGeometry(r*.32,h*.32,7),new THREE.MeshStandardMaterial({color:0xf2ecff,flatShading:true}),x,h-h*.16,z)});
  // estações
  const lab=[];
  STATIONS.forEach(s=>{const g=new THREE.Group();g.position.set(s.x,0,s.z);sc.add(g);
    if(s.id==='climb'){add(new THREE.ConeGeometry(4,8,7),new THREE.MeshStandardMaterial({color:0x5a43a0,flatShading:true}),0,4,0,g);add(new THREE.ConeGeometry(1.4,2.8,7),new THREE.MeshStandardMaterial({color:0xf3f5ff,flatShading:true}),0,6.6,0,g);
      for(let k=0;k<4;k++)add(new THREE.BoxGeometry(1.6,.2,.8),S({color:0x9a5a32}),Math.sin(k*1.7)*1.6,1.4+k*1.5,3.2-k*.75,g);
      add(new THREE.CylinderGeometry(.06,.06,2,6),S({color:0xffffff}),0,8.9,0,g);add(new THREE.BoxGeometry(.9,.35,.05),S({color:0x3f74e6}),.45,9.6,0,g);add(new THREE.BoxGeometry(.9,.35,.05),S({color:0xff6fae}),.45,9.25,0,g)}
    else if(s.id==='loja'){add(new THREE.SphereGeometry(2.6,20,12,0,Math.PI*2,0,Math.PI/2),S({color:0xf6f8ff}),0,0,0,g);
      const door=add(new THREE.CylinderGeometry(.9,.9,1.2,16,1,false,0,Math.PI),S({color:0x2a1c4e}),0,0,2.2,g);door.rotation.x=Math.PI/2;door.rotation.z=Math.PI;
      ['#ff6fae','#ffd23f','#5fe3c6','#3f74e6','#e8455a'].forEach((col,i)=>{const f=add(new THREE.ConeGeometry(.2,.35,3),S({color:col}),-1.6+i*.8,2.1-Math.abs(i-2)*.25,1.6,g);f.rotation.x=Math.PI})}
    else if(s.id==='fish'){const ice=add(new THREE.CylinderGeometry(3.6,3.6,.08,28),new THREE.MeshStandardMaterial({color:0x9fe3ff,roughness:.1,metalness:.1}),0,.05,0,g);ice.castShadow=false;
      [-1.3,1.3].forEach(x=>{add(new THREE.CylinderGeometry(.6,.6,.1,16),S({color:0x10304a}),x,.08,0,g);const rod=add(new THREE.CylinderGeometry(.03,.03,1.8,5),S({color:0x6a3a1d}),x+.5,.8,.4,g);rod.rotation.z=.5});
      add(new THREE.BoxGeometry(.8,.5,.5),S({color:0x3f74e6}),-2.8,.25,1.2,g)}
    else{add(new THREE.BoxGeometry(2.4,1.8,2),S({color:0x8f5a3a}),0,.9,0,g);const roof=add(new THREE.ConeGeometry(2,1.2,4),S({color:0xf3f5ff}),0,2.4,0,g);roof.rotation.y=Math.PI/4;add(new THREE.BoxGeometry(.7,1.1,.05),S({color:0x2a1c4e}),0,.55,1.02,g)}
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTex(s.nome,s.sub,s.ok?(s.id==='loja'?'#e8b52a':'#5a3fa0'):'#5a5470'),fog:false}));
    sp.scale.set(5,1.25,1);sp.position.set(s.x,s.id==='climb'?11:s.id==='loja'?4.3:3.6,s.z);sc.add(sp);lab.push(sp)});
  // pinguins
  const peng=[0,1].map(i=>{const k=makePenguin(new THREE.Color(COS_DEF[i].body).getHex(),new THREE.Color(COS_DEF[i].scarf).getHex());k.g.scale.setScalar(1.3);sc.add(k.g);return k});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.75,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;sc.add(ring);
  // neve e partículas
  const NS=200,np=new Float32Array(NS*3);for(let i=0;i<NS;i++){np[i*3]=(Math.random()-.5)*40;np[i*3+1]=Math.random()*20;np[i*3+2]=(Math.random()-.5)*40}
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));const snow=new THREE.Points(ng,new THREE.PointsMaterial({color:0xffffff,size:.12}));sc.add(snow);
  const parts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color:0xffffff}),80);parts.count=0;parts.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(240),3);sc.add(parts);
  return{sc,cam,sun,peng,ring,snow,np,parts,cx:0,cz:4};
}

function enterHub(){
  scene='hub';['sMenu','sLobby','sJoin','sMsg','sLoja','sFimP'].forEach(hide);
  $('ctl').style.display='none';$('hud').style.display='none';$('fctl').style.display='none';
  if(lite||!R3){show('sHub');$('hctl').style.display='none';renderHub2d();cv.style.display='block';$('g3').style.display='none';return}
  if(!HB){HB=initHub();applyCosAll()}
  hide('sHub');$('hctl').style.display='block';cv.style.display='none';$('g3').style.display='block';
  HP[0].x=-1.2;HP[1].x=1.2;HP.forEach(p=>{p.z=4;p.y=0;p.vy=0});
  $('hSt').textContent=mode==='solo'?'MUNDO · SOZINHO':'MUNDO · DUPLA CONECTADA';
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
  const rr=Math.hypot(p.x,p.z);if(rr>24){p.x*=24/rr;p.z*=24/rr}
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
  const land=W>H;S.cam.position.set(S.cx,land?11:17,S.cz+(land?13:19));S.cam.lookAt(S.cx,1.2,S.cz-(land?2:4));
  S.sun.position.set(S.cx+12,25,S.cz+14);S.sun.target.position.set(S.cx,0,S.cz);
  HP.forEach((q,i)=>{const k=S.peng[i],t=tNow+i*1.7;k.g.position.set(q.x,q.y,q.z);
    let d=q.ry-k.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));k.g.rotation.y+=d*Math.min(1,dt*12);
    let bob=0,tilt=0,fl=.15;
    if(q.y>.05){fl=1.2+Math.sin(t*20)*.3}else if(q.mv){const w=t*14;bob=Math.abs(Math.sin(w))*.07;tilt=Math.sin(w)*.16;fl=.3+Math.abs(Math.sin(w))*.3;k.feet[0].position.z=.08+Math.sin(w)*.1;k.feet[1].position.z=.08-Math.sin(w)*.1;
      if(Math.random()<dt*14){const tc=trailCol(i);if(tc&&HPART.length<80)HPART.push({x:q.x,y:q.y+.6,z:q.z,vx:(Math.random()-.5),vy:1+Math.random(),vz:(Math.random()-.5),l:.8,c:tc})}}
    k.inner.position.y=bob;k.inner.rotation.z=tilt;k.flip[0].rotation.z=-fl;k.flip[1].rotation.z=fl;
    k.eyes.forEach(e=>e.scale.y=.065*((t%3.4)<.12?.12:1));k.tail.rotation.z=Math.sin(t*7)*.25});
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
