// ===== RENDER 3D (2.5D: modelos 3D, câmera de lado, pixelado) =====
// A física continua 2D (fisica.js). Aqui só desenha em 3D.
// 1 tile = 1 unidade 3D. x3 = px/10, y3 = -px/10 (y pra cima).
const Q3=1.5; // resolução interna = 180x320 * Q3 (baixa = leve e pixelado)
let R3=null,use3d=false;

function setVisual(){
  if(!lite&&!R3)R3=init3d();
  use3d=!lite&&!!R3;
  cv.style.display=use3d?'none':'block';
  $('g3').style.display=use3d?'block':'none';
  $('mLite').textContent='VISUAL: '+(use3d?'3D':'2D LEVE');
}

function resize3d(){if(!R3)return;R3.rd.setSize(W*Q3,H*Q3,false);R3.cam.aspect=W/H;R3.cam.updateProjectionMatrix()}

function pxTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;return t}

function makePenguin(body,scarf){
  const M=c=>new THREE.MeshLambertMaterial({color:c});
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const sph=new THREE.SphereGeometry(1,10,8);
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,par=inner)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  add(sph,M(body),0,.46,0,.4,.46,.38);
  add(sph,M(0xf6f2ff),0,.42,.16,.32,.36,.26);
  add(sph,M(0x14102a),-.13,.66,.31,.05,.06,.04);
  add(sph,M(0x14102a),.13,.66,.31,.05,.06,.04);
  const beak=add(new THREE.ConeGeometry(.08,.22,6),M(0xff9a2e),0,.58,.42);beak.rotation.x=Math.PI/2;
  const sc=add(new THREE.TorusGeometry(.33,.07,6,14),M(scarf),0,.36,0);sc.rotation.x=Math.PI/2;
  add(new THREE.BoxGeometry(.1,.24,.06),M(scarf),.2,.22,.3);
  const flip=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.set(s*.38,.55,0);inner.add(piv);
    add(new THREE.BoxGeometry(.07,.32,.18),M(body),0,-.16,0,1,1,1,piv);return piv});
  const feet=[-1,1].map(s=>add(new THREE.BoxGeometry(.16,.06,.24),M(0xff9a2e),s*.14,.03,.08));
  return{g,inner,flip,feet};
}

function init3d(){
  if(!window.THREE)return null;
  try{
    const rd=new THREE.WebGLRenderer({canvas:$('g3'),antialias:false,powerPreference:'low-power'});
    rd.setPixelRatio(1);rd.setSize(W*Q3,H*Q3,false);
    rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.BasicShadowMap;
    const sc=new THREE.Scene();sc.background=new THREE.Color(0x3a2370);sc.fog=new THREE.Fog(0x3a2370,80,190);
    const cam=new THREE.PerspectiveCamera(40,W/H,1,400);
    sc.add(new THREE.HemisphereLight(0xd8ccff,0x3a2050,.8));
    const sun=new THREE.DirectionalLight(0xfff0e0,.85);sun.castShadow=true;sun.shadow.mapSize.set(512,512);
    Object.assign(sun.shadow.camera,{left:-12,right:12,top:16,bottom:-16,near:1,far:90});sc.add(sun,sun.target);

    // texturas pixel
    const rockT=pxTex(16,16,(g,w,h)=>{g.fillStyle='#4a2a63';g.fillRect(0,0,w,h);const R=rng(5);for(let i=0;i<40;i++){g.fillStyle=R()<.6?'#5e3a7c':'#331a48';g.fillRect(R()*w|0,R()*h|0,1,1)}});
    const woodT=pxTex(16,8,(g,w,h)=>{g.fillStyle='#9a5a32';g.fillRect(0,0,w,h);g.fillStyle='#c27b45';g.fillRect(0,0,w,1);g.fillStyle='#5a2f17';g.fillRect(0,h-1,w,1);g.fillStyle='#6a3a1d';g.fillRect(5,1,1,h-2);g.fillRect(12,1,1,h-2)});
    const L=(o)=>new THREE.MeshLambertMaterial(o);

    // fase em instâncias (poucas chamadas de desenho)
    const lists={rock:[],snow:[],wood:[],ice:[],spike:[]};
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const t=MAP[r][c],x=c+.5,top=-r;
      if(t==='#'){const d=(c===0||c===COLS-1||r===ROWS-1)?3.2:2.4;lists.rock.push([x,top-.5,0,1,1,d]);if(tileAt(c,r-1)!=='#')lists.snow.push([x,top+.1,0,1.04,.22,d+.08])}
      else if(t==='='||t==='B')lists.wood.push([x,top-.22,0,1,.44,2]);
      else if(t==='I')lists.ice.push([x,top-.28,0,1,.56,2]);
      else if(t==='^')for(const k of[.27,.73])for(const z of[-.5,.45])lists.spike.push([c+k,-(r+1)+.25,z,1,1,1]);
    }
    const dm=new THREE.Object3D(),box=new THREE.BoxGeometry(1,1,1);
    const inst=(geo,mat,arr)=>{const m=new THREE.InstancedMesh(geo,mat,Math.max(1,arr.length));
      arr.forEach((a,i)=>{dm.position.set(a[0],a[1],a[2]);dm.scale.set(a[3],a[4],a[5]);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)});
      m.count=arr.length;m.receiveShadow=true;sc.add(m);return m};
    inst(box,L({map:rockT}),lists.rock);
    inst(box,L({color:0xf3f5ff}),lists.snow);
    inst(box,L({map:woodT}),lists.wood);
    inst(box,new THREE.MeshPhongMaterial({color:0x8fdcff,shininess:90,transparent:true,opacity:.88}),lists.ice);
    inst(new THREE.ConeGeometry(.2,.5,5),L({color:0xdfe8ff}),lists.spike);

    // montanhas ao fundo
    const mg=new THREE.Group();sc.add(mg);
    [[-40,-110,26,40,0x6d52b8],[-6,-130,34,54,0x5a43a0],[26,-115,28,44,0x6d52b8],[56,-140,36,58,0x4b3790],[-64,-140,32,50,0x4b3790],[12,-95,18,26,0x7c62cc]].forEach(([x,z,r,h,col])=>{
      const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,6),new THREE.MeshPhongMaterial({color:col,flatShading:true,shininess:0}));m.position.set(9+x,h/2,z);mg.add(m);
      const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.3,h*.3,6),new THREE.MeshPhongMaterial({color:0xefe6ff,flatShading:true,shininess:0}));cap.position.set(9+x,h-h*.15+.2,z);mg.add(cap)});

    // estrelas e lua (andam junto com a câmera)
    const sky=new THREE.Group();sc.add(sky);
    const sp=new Float32Array(160*3);for(let i=0;i<160;i++){sp[i*3]=-90+Math.random()*200;sp[i*3+1]=-5+Math.random()*80;sp[i*3+2]=-160}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const starM=new THREE.PointsMaterial({color:0xffffff,size:1.5,sizeAttenuation:false,transparent:true,opacity:0,fog:false});sky.add(new THREE.Points(sg,starM));
    const moon=new THREE.Mesh(new THREE.SphereGeometry(6,12,10),new THREE.MeshBasicMaterial({color:0xfff3d6,transparent:true,opacity:0,fog:false}));moon.position.set(55,48,-160);sky.add(moon);

    // neve
    const NS=140,np=new Float32Array(NS*3),nv=new Float32Array(NS);
    for(let i=0;i<NS;i++){np[i*3]=-2+Math.random()*22;np[i*3+1]=Math.random()*36;np[i*3+2]=-4+Math.random()*16;nv[i]=1+Math.random()*1.6}
    const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));
    const snow=new THREE.Points(ng,new THREE.PointsMaterial({color:0xffffff,size:.16,transparent:true,opacity:.85}));sc.add(snow);

    // pinguins, corda, peixes, molas, bandeiras
    const peng=PAL.map(p=>{const k=makePenguin(new THREE.Color(p.b).getHex(),new THREE.Color(p.s).getHex());sc.add(k.g);return k});
    const marker=new THREE.Mesh(new THREE.ConeGeometry(.16,.3,4),new THREE.MeshBasicMaterial({color:0xffffff}));marker.rotation.x=Math.PI;sc.add(marker);
    const rope=new THREE.InstancedMesh(new THREE.SphereGeometry(.09,5,4),L({color:0xc98a4b}),48);rope.castShadow=true;sc.add(rope);
    const fishM=L({color:0xffb347}),tailM=L({color:0xff8a2a});
    const fish=FISH.map(f=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),fishM);b.scale.set(.34,.2,.14);g.add(b);
      const t=new THREE.Mesh(new THREE.ConeGeometry(.12,.2,4),tailM);t.rotation.z=Math.PI/2;t.position.x=.32;g.add(t);g.position.set(f.x/10,-f.y/10,.3);sc.add(g);return g});
    const spr=SPR.map(s=>{const g=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,8),L({color:0xffe1c4}));st.position.y=.1;g.add(st);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.34,10,6,0,Math.PI*2,0,Math.PI/2),L({color:0xff4f8b}));cap.position.y=.18;cap.scale.y=.7;g.add(cap);
      g.position.set(s.c+.5,-s.r,.2);sc.add(g);return g});
    const poleM=L({color:0xe8e2ff});
    const flags=CPS.map((c,i)=>{if(!i)return null;const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.4,5),poleM);pole.position.y=.7;g.add(pole);
      const fl=new THREE.Mesh(new THREE.BoxGeometry(.5,.32,.04),L({color:0x8b84a8}));fl.position.set(.27,1.22,0);g.add(fl);g.position.set(c.x/10,-c.y/10,-.4);sc.add(g);return fl});
    {const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.4,6),poleM);pole.position.y=1.2;g.add(pole);
      const a=new THREE.Mesh(new THREE.BoxGeometry(.8,.3,.05),L({color:0x3f74e6}));a.position.set(.42,2.15,0);g.add(a);
      const b=new THREE.Mesh(new THREE.BoxGeometry(.8,.3,.05),L({color:0xff6fae}));b.position.set(.42,1.85,0);g.add(b);
      g.position.set(9,-SUMMIT_Y/10,-.5);sc.add(g)}

    return{rd,sc,cam,sun,mg,sky,starM,moon,snow,np,nv,peng,marker,rope,fish,spr,flags,yc0:null};
  }catch(e){console.warn('3D indisponível',e);return null}
}

function render3d(dt){
  tNow+=dt;
  const S=R3,maxCam=ROWS*T-H,prog=Math.max(0,Math.min(1,1-camY/maxCam)),yc=-(camY+H/2)/10;
  if(S.yc0===null)S.yc0=-(camBottom+H/2)/10;
  const land=W>H,D=land?19:28,half=Math.tan(Math.PI/9)*D*W/H,lo=Math.min(half-.6,9),hi=Math.max(18.6-half,9);
  const mxp=((A.x+B.x)/2+4)/10;S.cx=S.cx===undefined?mxp:S.cx+(Math.max(lo,Math.min(hi,mxp))-S.cx)*Math.min(1,dt*4);
  const pm=Math.max(-((A.y+B.y)/2+9)/10+(land?1.4:2.6),-(ROWS-1)+(land?5.2:8.5));S.cy=S.cy===undefined||Math.abs(S.cy-pm)>30?pm:S.cy+(pm-S.cy)*Math.min(1,dt*5);
  S.cam.position.set(S.cx+1.5,S.cy+(land?4:5.5),D);S.cam.lookAt(S.cx,S.cy,0);
  S.sc.background.set(mix('#c27ab8','#140c3a',prog));S.sc.fog.color.copy(S.sc.background);
  S.sun.position.set(S.cx+7,S.cy+18,24);S.sun.target.position.set(S.cx,S.cy,0);
  S.mg.position.y=yc-38-(yc-S.yc0)*.12;
  S.sky.position.y=yc;
  const sa=Math.max(0,Math.min(1,(prog-.25)*1.6));S.starM.opacity=sa;S.moon.material.opacity=sa;
  // neve cai em volta da câmera
  const np=S.np;for(let i=0;i<S.nv.length;i++){np[i*3+1]-=S.nv[i]*dt;np[i*3]+=Math.sin(tNow+i)*.3*dt;if(np[i*3+1]<-18){np[i*3+1]=18;np[i*3]=-2+Math.random()*22}}
  S.snow.position.y=S.cy;S.snow.geometry.attributes.position.needsUpdate=true;
  // pinguins
  const me=mode==='host'?0:mode==='guest'?1:mode==='solo'?act:-1;
  PL.forEach((p,i)=>{const k=S.peng[i],f=frameOf(p);
    k.g.position.set((p.x+4)/10,-(p.y+p.h)/10,0);
    const ry=p.face>0?.95:-.95;k.g.rotation.y+=(ry-k.g.rotation.y)*Math.min(1,dt*14);
    let bob=0,tilt=0,sy=1,fl=.15;
    if(f===4){sy=.82;fl=-.4}
    else if(f===3){sy=1.08;fl=1.3}
    else if(f===1||f===2){const w=tNow*16;bob=Math.abs(Math.sin(w))*.06;tilt=Math.sin(w)*.14;k.feet[0].position.z=.08+Math.sin(w)*.08;k.feet[1].position.z=.08-Math.sin(w)*.08}
    else sy=1+Math.sin(tNow*3+i)*.02;
    k.inner.position.y=bob;k.inner.rotation.z=tilt;k.inner.scale.set(1,sy,1);
    k.flip[0].rotation.z=-fl;k.flip[1].rotation.z=fl;
    if(i===me){S.marker.visible=Math.floor(tNow*3)%2===0;S.marker.position.set(k.g.position.x,k.g.position.y+1.35,0)}});
  if(me<0)S.marker.visible=false;
  // corda (contas ao longo da curva)
  const a=S.peng[0].g.position,b=S.peng[1].g.position,d=Math.hypot(b.x-a.x,b.y-a.y),sag=Math.max(0,ropeL/10-d)*.55;
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2+.45-sag,dm=new THREE.Object3D(),n=S.rope.count;
  for(let i=0;i<n;i++){const t=i/(n-1),u=1-t;dm.position.set(u*u*a.x+2*u*t*mx+t*t*b.x,u*u*(a.y+.45)+2*u*t*my+t*t*(b.y+.45),.32);dm.updateMatrix();S.rope.setMatrixAt(i,dm.matrix)}
  S.rope.instanceMatrix.needsUpdate=true;
  FISH.forEach((f,i)=>{const g=S.fish[i];g.visible=!f.got;if(!f.got){g.rotation.y+=dt*2.2;g.position.y=-f.y/10+Math.sin(tNow*3+f.x)*.12}});
  SPR.forEach((s,i)=>{S.spr[i].scale.y=s.t>0?.55:1});
  S.flags.forEach((fl,i)=>{if(fl){fl.material.color.set(i<=cp?0xffd23f:0x8b84a8);fl.rotation.y=Math.sin(tNow*4+i)*.25}});
  S.rd.render(S.sc,S.cam);
  return zoneTick(dt);
}
