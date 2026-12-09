// ===== RENDER 3D (2.5D: modelos 3D, câmera de lado, pixelado) =====
// A física continua 2D (fisica.js). Aqui só desenha em 3D.
// 1 tile = 1 unidade 3D. x3 = px/10, y3 = -px/10 (y pra cima).
// Visual: vis 0 = 3D ALTO, 1 = 3D LEVE, 2 = 2D LEVE (render.js)
let Q3=2.6,R3=null,use3d=false;
const VIS_TXT=['3D ALTO','3D LEVE','2D LEVE'];

function setVisual(){
  lite=vis===2;Q3=vis===0?2.6:1.5;
  if(!lite&&!R3){R3=init3d();if(R3&&window.applyCosAll)applyCosAll()}
  use3d=!lite&&!!R3;
  if(R3){const hi=vis===0;R3.rd.shadowMap.type=hi?THREE.PCFSoftShadowMap:THREE.BasicShadowMap;R3.sun.shadow.mapSize.set(hi?1024:512,hi?1024:512);
    if(R3.sun.shadow.map){R3.sun.shadow.map.dispose();R3.sun.shadow.map=null}R3.clouds.visible=hi;resize3d()}
  cv.style.display=use3d?'none':'block';
  $('g3').style.display=use3d?'block':'none';
  $('mLite').textContent='VISUAL: '+(use3d?VIS_TXT[vis]:'2D LEVE');
}

function resize3d(){if(!R3)return;R3.rd.setSize(Math.round(W*Q3),Math.round(H*Q3),false);R3.cam.aspect=W/H;R3.cam.updateProjectionMatrix()}

function pxTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.encoding=THREE.sRGBEncoding;return t}

function makePenguin(body,scarf){
  const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.65,metalness:0});
  const bodyMat=M(body),scarfMat=M(scarf);
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const sph=new THREE.SphereGeometry(1,18,14);
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,par=inner)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  add(sph,bodyMat,0,.46,0,.4,.46,.38);
  add(sph,M(0xf6f2ff),0,.42,.16,.32,.36,.26);
  add(sph,bodyMat,0,.8,-.02,.27,.18,.25);
  const eyes=[-1,1].map(s=>{const e=add(sph,M(0x14102a),s*.13,.66,.31,.055,.065,.04);add(sph,M(0xffffff),s*.12+.015,.685,.345,.015,.015,.01);return e});
  add(sph,M(0xff8fb0),-.22,.56,.27,.05,.03,.02);add(sph,M(0xff8fb0),.22,.56,.27,.05,.03,.02);
  const beak=add(new THREE.ConeGeometry(.08,.22,8),M(0xff9a2e),0,.58,.42);beak.rotation.x=Math.PI/2;
  const sc=add(new THREE.TorusGeometry(.33,.075,8,20),scarfMat,0,.36,0);sc.rotation.x=Math.PI/2;
  const tailPiv=new THREE.Group();tailPiv.position.set(.2,.34,.28);inner.add(tailPiv);
  add(new THREE.BoxGeometry(.1,.26,.06),scarfMat,0,-.12,0,1,1,1,tailPiv);
  const flip=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.set(s*.38,.55,0);inner.add(piv);
    add(sph,bodyMat,0,-.17,0,.06,.19,.12,piv);return piv});
  const feet=[-1,1].map(s=>add(sph,M(0xff9a2e),s*.14,.03,.08,.1,.04,.15));
  const hat=new THREE.Group();hat.position.y=.9;inner.add(hat);const acc=new THREE.Group();acc.position.y=.88;inner.add(acc);
  return{g,inner,flip,feet,eyes,tail:tailPiv,bodyMat,scarfMat,hat,acc};
}

function init3d(){
  if(!window.THREE)return null;
  try{
    const rd=new THREE.WebGLRenderer({canvas:$('g3'),antialias:false,powerPreference:'default'});
    if(THREE.ColorManagement)THREE.ColorManagement.legacyMode=false;
    rd.setPixelRatio(1);rd.outputEncoding=THREE.sRGBEncoding;
    rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;
    const sc=new THREE.Scene();sc.background=new THREE.Color(0x3a2370);sc.fog=new THREE.Fog(0x3a2370,70,190);
    const cam=new THREE.PerspectiveCamera(40,W/H,1,500);
    sc.add(new THREE.HemisphereLight(0xe2d8ff,0x40284f,.9));
    const sun=new THREE.DirectionalLight(0xffe6cc,1.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0015;
    Object.assign(sun.shadow.camera,{left:-14,right:14,top:16,bottom:-16,near:1,far:90});sc.add(sun,sun.target);
    const rim=new THREE.DirectionalLight(0x9fb8ff,.55);rim.position.set(-20,10,-30);sc.add(rim);

    const rockT=pxTex(16,16,(g,w,h)=>{g.fillStyle='#4a2a63';g.fillRect(0,0,w,h);const R=rng(5);for(let i=0;i<50;i++){g.fillStyle=R()<.6?'#5e3a7c':'#331a48';g.fillRect(R()*w|0,R()*h|0,1+(R()<.3),1)}});
    const woodT=pxTex(16,8,(g,w,h)=>{g.fillStyle='#9a5a32';g.fillRect(0,0,w,h);g.fillStyle='#c27b45';g.fillRect(0,0,w,1);g.fillStyle='#5a2f17';g.fillRect(0,h-1,w,1);g.fillStyle='#6a3a1d';g.fillRect(5,1,1,h-2);g.fillRect(12,1,1,h-2);g.fillStyle='#b06a3a';g.fillRect(2,3,2,1);g.fillRect(8,5,3,1)});
    const snowDraw=(g,w,h)=>{g.fillStyle='#f3f5ff';g.fillRect(0,0,w,h);const R=rng(9);for(let i=0;i<22;i++){g.fillStyle=R()<.5?'#dfe6ff':'#ffffff';g.fillRect(R()*w|0,R()*h|0,1,1)}};
    const snowT=pxTex(16,16,snowDraw),groundT=pxTex(16,16,snowDraw);
    groundT.wrapS=groundT.wrapT=THREE.RepeatWrapping;groundT.repeat.set(40,22);
    const S=o=>new THREE.MeshStandardMaterial({roughness:.9,metalness:0,...o});

    // fase em instâncias (poucas chamadas de desenho)
    const lists={rock:[],snow:[],wood:[],ice:[],spike:[],ici:[]};
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const t=MAP[r][c],x=c+.5,top=-r;
      if(t==='#'){if(r===ROWS-1)continue;lists.rock.push([x,top-.5,0,1,1,2.4]);
        if(tileAt(c,r-1)!=='#'){lists.snow.push([x,top+.1,0,1.04,.22,2.48]);if((c*7+r)%3===0)lists.ici.push([x+.2,top-1.1,.9])}}
      else if(t==='='||t==='B')lists.wood.push([x,top-.22,0,1,.44,2]);
      else if(t==='I'){lists.ice.push([x,top-.28,0,1,.56,2]);if((c+r)%2)lists.ici.push([x,top-.75,.7])}
      else if(t==='^')for(const k of[.27,.73])for(const z of[-.5,.45])lists.spike.push([c+k,-(r+1)+.25,z,1,1,1]);
    }
    const dm=new THREE.Object3D(),box=new THREE.BoxGeometry(1,1,1);
    const inst=(geo,mat,arr,cast)=>{const m=new THREE.InstancedMesh(geo,mat,Math.max(1,arr.length));
      arr.forEach((a,i)=>{dm.position.set(a[0],a[1],a[2]);dm.scale.set(a[3]||1,a[4]||1,a[5]||1);dm.rotation.set(a.length===3?Math.PI:0,0,0);dm.updateMatrix();m.setMatrixAt(i,dm.matrix)});
      m.count=arr.length;m.receiveShadow=true;m.castShadow=!!cast;sc.add(m);return m};
    inst(box,S({map:rockT}),lists.rock,true);
    inst(box,S({map:snowT}),lists.snow);
    inst(box,S({map:woodT,roughness:.8}),lists.wood,true);
    inst(box,new THREE.MeshStandardMaterial({color:0x8fdcff,roughness:.15,metalness:.1,transparent:true,opacity:.85}),lists.ice);
    inst(new THREE.ConeGeometry(.2,.5,6),S({color:0xdfe8ff,roughness:.4}),lists.spike);
    inst(new THREE.ConeGeometry(.07,.4,5),new THREE.MeshStandardMaterial({color:0xcfefff,roughness:.2,transparent:true,opacity:.8}),lists.ici);

    // chão aberto de neve, sem paredes: o mundo continua pros lados
    const floorY=-(ROWS-1);
    const ground=new THREE.Mesh(new THREE.BoxGeometry(160,1,90),S({map:groundT,color:0xc9d0ea}));ground.position.set(9,floorY-.5,-30);ground.receiveShadow=true;sc.add(ground);
    const tR=rng(21);
    for(let i=0;i<26;i++){const x=9+(tR()<.5?-1:1)*(12+tR()*40),z=-4-tR()*45,s=1.4+tR()*2.2,t=new THREE.Group();
      const tr=new THREE.Mesh(new THREE.CylinderGeometry(.15*s,.2*s,.8*s,6),S({color:0x5a3520}));tr.position.y=.4*s;t.add(tr);
      for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.ConeGeometry((1-k*.25)*s,1.3*s,7),S({color:k%2?0x2f6e5a:0x3d8a6c}));c.position.y=(1+k*.7)*s;c.castShadow=true;t.add(c);
        const sn=new THREE.Mesh(new THREE.ConeGeometry((1-k*.25)*s*.55,.5*s,7),S({color:0xf3f5ff}));sn.position.y=(1.42+k*.7)*s;t.add(sn)}
      t.position.set(x,floorY,z);sc.add(t)}

    // montanhas ao fundo
    const mg=new THREE.Group();sc.add(mg);
    [[-44,-110,26,40,0x7458c2],[-8,-135,36,58,0x5f47a8],[26,-118,30,46,0x7458c2],[60,-145,38,62,0x4f3a96],[-70,-145,34,54,0x4f3a96],[12,-95,18,26,0x8268d4],[90,-130,30,44,0x6a50b8]].forEach(([x,z,r,h,col])=>{
      const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshStandardMaterial({color:col,flatShading:true,roughness:1}));m.position.set(9+x,h/2,z);mg.add(m);
      const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.32,h*.32,7),new THREE.MeshStandardMaterial({color:0xf2ecff,flatShading:true,roughness:1}));cap.position.set(9+x,h-h*.16+.2,z);mg.add(cap)});

    // nuvens passando devagar
    const clouds=new THREE.Group();sc.add(clouds);const cM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.75});const cR=rng(33);
    for(let i=0;i<9;i++){const g=new THREE.Group();for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),cM);const s=1.2+cR()*1.6;b.scale.set(s*1.4,s*.8,s);b.position.set(k*1.6-2.4,cR()*.6,cR());g.add(b)}
      g.position.set(-40+cR()*100,(cR()-.5)*34,-70-cR()*30);g.scale.setScalar(1.6);g.userData.v=.4+cR()*.8;clouds.add(g)}

    // estrelas e lua
    const sky=new THREE.Group();sc.add(sky);
    const sp=new Float32Array(200*3);for(let i=0;i<200;i++){sp[i*3]=-110+Math.random()*240;sp[i*3+1]=-10+Math.random()*90;sp[i*3+2]=-180}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const starM=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false});sky.add(new THREE.Points(sg,starM));
    const moon=new THREE.Mesh(new THREE.SphereGeometry(6,16,12),new THREE.MeshBasicMaterial({color:0xfff3d6,transparent:true,opacity:0,fog:false}));moon.position.set(55,48,-180);sky.add(moon);

    // neve
    const NS=180,np=new Float32Array(NS*3),nv=new Float32Array(NS);
    for(let i=0;i<NS;i++){np[i*3]=-8+Math.random()*34;np[i*3+1]=(Math.random()-.5)*36;np[i*3+2]=-6+Math.random()*18;nv[i]=1+Math.random()*1.6}
    const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(np,3));
    const snow=new THREE.Points(ng,new THREE.PointsMaterial({color:0xffffff,size:.17,transparent:true,opacity:.9}));sc.add(snow);

    // pinguins, corda, peixes, molas, bandeiras, partículas
    const peng=PAL.map(p=>{const k=makePenguin(new THREE.Color(p.b).getHex(),new THREE.Color(p.s).getHex());sc.add(k.g);return k});
    const marker=new THREE.Mesh(new THREE.ConeGeometry(.16,.3,4),new THREE.MeshBasicMaterial({color:0xffffff}));marker.rotation.x=Math.PI;sc.add(marker);
    const rope=new THREE.InstancedMesh(new THREE.SphereGeometry(.085,6,5),S({color:0xc98a4b,roughness:.8}),56);rope.userData.mat=rope.material;rope.castShadow=true;sc.add(rope);
    const fishM=S({color:0xffb347,roughness:.4,emissive:0x5a3000}),tailM=S({color:0xff8a2a});
    const fish=FISH.map(f=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),fishM);b.scale.set(.34,.2,.14);g.add(b);
      const t=new THREE.Mesh(new THREE.ConeGeometry(.14,.22,4),tailM);t.rotation.z=Math.PI/2;t.position.x=.4;g.add(t);
      const e=new THREE.Mesh(new THREE.SphereGeometry(.04,6,4),S({color:0x1b1233}));e.position.set(-.18,.05,.12);g.add(e);g.position.set(f.x/10,-f.y/10,.3);sc.add(g);return g});
    const spr=SPR.map(s=>{const g=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.2,10),S({color:0xffe1c4}));st.position.y=.1;g.add(st);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.34,14,8,0,Math.PI*2,0,Math.PI/2),S({color:0xff4f8b,roughness:.5}));cap.position.y=.18;cap.scale.y=.7;g.add(cap);
      for(let k=0;k<3;k++){const d=new THREE.Mesh(new THREE.SphereGeometry(.06,6,4),S({color:0xffffff}));d.position.set(Math.cos(k*2.1)*.2,.36,Math.sin(k*2.1)*.2);g.add(d)}
      g.position.set(s.c+.5,-s.r,.2);sc.add(g);return g});
    const poleM=S({color:0xe8e2ff});
    const flags=CPS.map((c,i)=>{if(!i)return null;const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.4,6),poleM);pole.position.y=.7;g.add(pole);
      const fl=new THREE.Mesh(new THREE.BoxGeometry(.5,.32,.04),S({color:0x8b84a8}));fl.position.set(.27,1.22,0);g.add(fl);g.position.set(c.x/10,-c.y/10,-.4);sc.add(g);return fl});
    const top=new THREE.Group();{const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.4,8),poleM);pole.position.y=1.2;top.add(pole);
      const a=new THREE.Mesh(new THREE.BoxGeometry(.8,.3,.05),S({color:0x3f74e6}));a.position.set(.42,2.15,0);top.add(a);
      const b=new THREE.Mesh(new THREE.BoxGeometry(.8,.3,.05),S({color:0xff6fae}));b.position.set(.42,1.85,0);top.add(b);
      top.position.set(9,-SUMMIT_Y/10,-.5);sc.add(top)}
    const parts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color:0xffffff}),PMAX);parts.count=0;sc.add(parts);
    parts.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(PMAX*3),3);

    rd.setSize(Math.round(W*Q3),Math.round(H*Q3),false);
    return{rd,sc,cam,sun,mg,sky,starM,moon,snow,np,nv,peng,marker,rope,fish,spr,flags,top,parts,clouds,yc0:null,shake:0};
  }catch(e){console.warn('3D indisponível',e);return null}
}

const _c3=window.THREE?new THREE.Color():null,_d3=window.THREE?new THREE.Object3D():null;
function render3d(dt){
  tNow+=dt;
  const S=R3,maxCam=ROWS*T-H,prog=Math.max(0,Math.min(1,1-camY/maxCam));
  if(S.yc0===null)S.yc0=-(camBottom+H/2)/10;
  const land=W>H,D=land?19:27,half=Math.tan(Math.PI/9)*D*W/H,lo=Math.min(half-.6,9),hi=Math.max(18.6-half,9);
  const mxp=((A.x+B.x)/2+4)/10;S.cx=S.cx===undefined?mxp:S.cx+(Math.max(lo,Math.min(hi,mxp))-S.cx)*Math.min(1,dt*4);
  const pm=Math.max(-((A.y+B.y)/2+9)/10+(land?1.4:.6),-(ROWS-1)+(land?5.2:4.6));S.cy=S.cy===undefined||Math.abs(S.cy-pm)>30?pm:S.cy+(pm-S.cy)*Math.min(1,dt*5);
  if(flash>.95)S.shake=.35;S.shake=Math.max(0,S.shake-dt);const sk=S.shake*.5;
  S.cam.position.set(S.cx+1.5+(Math.random()-.5)*sk,S.cy+(land?4:5.5)+(Math.random()-.5)*sk,D);S.cam.lookAt(S.cx,S.cy,0);
  S.sc.background.set(mix('#c27ab8','#140c3a',prog));S.sc.fog.color.copy(S.sc.background);
  S.sun.position.set(S.cx+8,S.cy+18,24);S.sun.target.position.set(S.cx,S.cy,0);
  S.mg.position.y=S.cy-38-(S.cy-S.yc0)*.12;
  S.sky.position.y=S.cy;
  S.clouds.position.y=S.cy;S.clouds.children.forEach(g=>{g.position.x+=g.userData.v*dt;if(g.position.x>75)g.position.x=-55});
  const sa=Math.max(0,Math.min(1,(prog-.25)*1.6));S.starM.opacity=sa;S.moon.material.opacity=sa;
  const np=S.np;for(let i=0;i<S.nv.length;i++){np[i*3+1]-=S.nv[i]*dt;np[i*3]+=Math.sin(tNow+i)*.3*dt;if(np[i*3+1]<-18){np[i*3+1]=18;np[i*3]=-8+Math.random()*34}}
  S.snow.position.set(S.cx-9,S.cy,0);S.snow.geometry.attributes.position.needsUpdate=true;
  // pinguins com animação
  const me=mode==='host'?0:mode==='guest'?1:mode==='solo'?act:-1;
  PL.forEach((p,i)=>{const k=S.peng[i],f=frameOf(p),t=tNow+i*1.7;
    k.g.position.set((p.x+4)/10,-(p.y+p.h)/10,0);
    const ry=p.face>0?.95:-.95;k.g.rotation.y+=(ry-k.g.rotation.y)*Math.min(1,dt*14);
    let bob=0,tilt=0,sy=1,sx=1,fl=.15,look=0;
    if(f===4){sy=.8;sx=1.08;fl=-.5}
    else if(f===3){sy=1.06;fl=1.2+Math.sin(t*20)*.35;tilt=-(p.vx||0)*.002}
    else if(f===1||f===2){const w=t*16;bob=Math.abs(Math.sin(w))*.07;tilt=Math.sin(w)*.16;fl=.3+Math.abs(Math.sin(w))*.3;k.feet[0].position.z=.08+Math.sin(w)*.1;k.feet[1].position.z=.08-Math.sin(w)*.1}
    else{sy=1+Math.sin(t*3)*.025;look=Math.sin(t*.7)*.35*(Math.sin(t*.23)>.3?1:0);k.feet[0].position.z=k.feet[1].position.z=.08}
    if(p.sq){sy*=1-p.sq*.9;sx*=1+p.sq*.6}
    if(p.st){sy*=1+p.st*.7;sx*=1-p.st*.3}
    k.inner.position.y=bob;k.inner.rotation.z=tilt;k.inner.rotation.y=look;k.inner.scale.set(sx,sy,sx);
    k.flip[0].rotation.z=-fl;k.flip[1].rotation.z=fl;
    const blink=(t%3.4)<.12?.12:1;k.eyes.forEach(e=>e.scale.y=.065*blink);
    k.tail.rotation.z=Math.sin(t*7)*.25-Math.max(-.6,Math.min(.6,(p.vx||0)*.006));k.tail.rotation.x=f===3?-.6:Math.sin(t*5)*.1;
    if(i===me){S.marker.visible=true;S.marker.position.set(k.g.position.x,k.g.position.y+1.4+Math.sin(tNow*4)*.08,0);S.marker.rotation.y+=dt*3}});
  if(me<0)S.marker.visible=false;
  // corda
  const a=S.peng[0].g.position,b=S.peng[1].g.position,d=Math.hypot(b.x-a.x,b.y-a.y),sag=Math.max(0,ropeL/10-d)*.55;
  const mx=(a.x+b.x)/2+Math.sin(tNow*2)*sag*.15,my=(a.y+b.y)/2+.45-sag,n=S.rope.count;
  for(let i=0;i<n;i++){const t=i/(n-1),u=1-t;_d3.position.set(u*u*a.x+2*u*t*mx+t*t*b.x,u*u*(a.y+.45)+2*u*t*my+t*t*(b.y+.45),.32);_d3.scale.set(1,1,1);_d3.rotation.set(0,0,0);_d3.updateMatrix();S.rope.setMatrixAt(i,_d3.matrix)}
  S.rope.instanceMatrix.needsUpdate=true;S.rope.material.color.set(COSP[0].rope);
  FISH.forEach((f,i)=>{const g=S.fish[i];g.visible=!f.got;if(!f.got){g.rotation.y+=dt*2.2;g.position.y=-f.y/10+Math.sin(tNow*3+f.x)*.12;g.children[1].rotation.y=Math.sin(tNow*12+i)*.5}});
  SPR.forEach((s,i)=>{const g=S.spr[i];g.scale.y=s.t>0?.5:1+Math.sin(tNow*4+i)*.04;g.scale.x=g.scale.z=s.t>0?1.25:1});
  S.flags.forEach((fl,i)=>{if(fl){fl.material.color.set(i<=cp?0xffd23f:0x8b84a8);fl.rotation.y=Math.sin(tNow*4+i)*.3}});
  S.top.children[1].rotation.y=Math.sin(tNow*4)*.3;S.top.children[2].rotation.y=Math.sin(tNow*4+.6)*.3;
  // partículas
  const P=S.parts;P.count=PART.length;
  PART.forEach((q,i)=>{const k=Math.max(.2,q.l/q.ml)*q.s;_d3.position.set(q.x/10,-q.y/10,.4+q.z*.5);_d3.scale.set(k,k,k);_d3.rotation.set(q.l*4,q.l*3,0);_d3.updateMatrix();P.setMatrixAt(i,_d3.matrix);
    _c3.set(q.c);P.instanceColor.setXYZ(i,_c3.r,_c3.g,_c3.b)});
  P.instanceMatrix.needsUpdate=true;P.instanceColor.needsUpdate=true;
  S.rd.render(S.sc,S.cam);
  return zoneTick(dt);
}
