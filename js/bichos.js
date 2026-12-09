// ===== BICHOS (cada um escolhe o seu) =====
// Todos com o mesmo jeitinho fofo e as mesmas partes animáveis (asinhas/bracinhos, pés, olhos, rabo, chapéu)
// pra funcionar com as animações e com a lojinha.
const BICHOS={
  pinguim:{nome:'PINGUIM',cor:'#3f74e6'},gato:{nome:'GATO',cor:'#f29a3a'},coelho:{nome:'COELHO',cor:'#ece6f4'},
  raposa:{nome:'RAPOSA',cor:'#ff7a2e'},urso:{nome:'URSO',cor:'#8b5a3c'},pato:{nome:'PATO',cor:'#ffd23f'},sapo:{nome:'SAPO',cor:'#5cc46a'}};

function makePenguin(body,scarf){return makeAnimal('pinguim',body,scarf)}
// bicho estilo chibi: cabeção, olhão brilhante, corpinho redondo, contorno de desenho
// medidas de cada bicho pronto (topo da cabeça, olhos, pescoço), calculadas uma vez
const BICHO_MED={};
function medBicho(type,geo){if(BICHO_MED[type])return BICHO_MED[type];
  // centraliza pela cabeça (rabo grande de raposa/gato tirava do centro)
  {const p=geo.attributes.position;let my=0;for(let i=0;i<p.count;i++)my=Math.max(my,p.getY(i));let sx=0,sz=0,n=0;
    for(let i=0;i<p.count;i++)if(p.getY(i)>my*.55&&p.getY(i)<my*.85){sx+=p.getX(i);sz+=p.getZ(i);n++}geo.translate(-sx/n,0,-sz/n)}
  const p=geo.attributes.position;let top=0;
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))<.06)top=Math.max(top,p.getY(i));
  const ey=top*.6,ny=top*.45;let face=0,neck=0;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(Math.abs(x)<.12&&Math.abs(y-ey)<.06)face=Math.max(face,z);if(Math.abs(y-ny)<.025&&Math.abs(x)<.05)neck=Math.max(neck,Math.abs(z))}
  return BICHO_MED[type]={top,ey,ny,face,neck:Math.max(.16,Math.min(neck,.34))}}
function usaBichoPronto(){return typeof BICHOS_G!=='undefined'&&!!BICHOS_G&&vis<2}
// bicho pronto (modelo 3D feito no Triverse): pintado, com cachecol, chapéu e acessório no lugar certo
function makeAnimalPronto(type,body,scarf){
  const src=BICHOS_G.mesh[type]||BICHOS_G.mesh.pinguim,M=medBicho(type,src.geometry);
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const m=new THREE.Mesh(src.geometry,BICHOS_G.mat);m.castShadow=true;inner.add(m);
  const scarfMat=toonMat(scarf),bodyMat=toonMat(body);
  const sc=new THREE.Mesh(new THREE.TorusGeometry(M.neck*.96,.065,12,32),scarfMat);sc.rotation.x=Math.PI/2;sc.position.y=M.ny;sc.castShadow=true;inner.add(sc);
  const tp=new THREE.Group();tp.position.set(M.neck*.5,M.ny-.02,M.neck*.75);inner.add(tp);const tm=new THREE.Mesh(new THREE.BoxGeometry(.1,.22,.05),scarfMat);tm.position.y=-.1;tp.add(tm);
  const dummy=()=>{const o=new THREE.Object3D();inner.add(o);return o};
  const flip=[dummy(),dummy()],feet=[dummy(),dummy()],eyes=[0,1].map(()=>{const o=dummy();o.userData.sy=1;return o});
  const hat=new THREE.Group();hat.position.y=M.top-.06;hat.scale.setScalar(1.25);inner.add(hat);
  // acessórios foram feitos pros olhos em y=-.2 e frente em z=.33 do grupo
  const acc=new THREE.Group();acc.scale.setScalar(1.12);acc.position.set(0,M.ey+.2*1.12,M.face-.36*1.12);inner.add(acc);
  outline(sc,0x2a1840,1);outline(m,0x2a1840,.8);
  return{g,inner,flip,feet,eyes,tail:tp,bodyMat,scarfMat,hat,acc,type,glb:true};
}
function makeAnimal(type,body,scarf){
  if(!BICHOS[type])type='pinguim';
  if(usaBichoPronto())return makeAnimalPronto(type,body,scarf);
  const T=c=>toonMat(c);
  const bodyMat=T(body),scarfMat=T(scarf),white=T(0xfdfaff),dark=T(0x1a1030),pink=T(0xff9cbc),orange=T(0xffa23a),shine=new THREE.MeshBasicMaterial({color:0xffffff});
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const sph=new THREE.SphereGeometry(1,32,24);
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,par=inner)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  const P=type==='pinguim',frog=type==='sapo',duck=type==='pato';
  // corpo e barriga
  add(sph,bodyMat,0,.42,0,.34,.36,.32);
  add(sph,frog?T(0xd8f0a0):white,0,.38,.13,.27,.28,.21);
  // cabeção
  const hy=.98;
  add(sph,bodyMat,0,hy,0,.38,.35,.35);
  if(P)add(sph,white,0,hy-.04,.13,.3,.27,.25);           // máscara branca do pinguim
  if(type==='raposa'||type==='gato')add(sph,white,0,hy-.12,.17,.22,.15,.18);
  if(type==='urso')add(sph,T(0xe0b890),0,hy-.1,.24,.15,.11,.12);
  // olhão com brilho
  const ey=frog?hy+.26:hy+.02,ez=frog?.16:.3,ex=frog?.17:.135;
  if(frog)[-1,1].forEach(s=>add(sph,bodyMat,s*ex,ey-.03,ez-.03,.14,.13,.13));
  const eyes=[-1,1].map(s=>{const w=add(sph,white,s*ex,ey,ez,.085,.1,.05);const e=add(sph,dark,s*ex,ey-.005,ez+.03,.066,.082,.035);
    add(sph,shine,s*ex+.022,ey+.03,ez+.06,.022,.026,.01);add(sph,shine,s*ex-.018,ey-.03,ez+.058,.011,.013,.008);
    e.userData.sy=.082;const grp={scale:{set y(v){e.scale.y=v;w.scale.y=v*1.22}}};return{userData:{sy:.082},scale:grp.scale}});
  add(sph,pink,-.22,hy-.1,.27,.06,.035,.02);add(sph,pink,.22,hy-.1,.27,.06,.035,.02);
  // boca / bico / focinho
  if(P){const b=add(new THREE.ConeGeometry(.07,.17,16),orange,0,hy-.09,.4);b.rotation.x=Math.PI/2}
  else if(duck){add(sph,orange,0,hy-.11,.33,.15,.05,.12);add(sph,orange,0,hy-.15,.31,.12,.03,.1)}
  else if(frog){const m=add(new THREE.TorusGeometry(.16,.018,8,24,Math.PI),dark,0,hy-.02,.33);m.rotation.z=Math.PI}
  else{add(sph,type==='urso'?dark:pink,0,hy-.07,type==='urso'?.36:.34,.04,.03,.03);
    [-1,1].forEach(s=>{const m=add(new THREE.TorusGeometry(.03,.009,6,12,Math.PI),dark,s*.03,hy-.12,.335);m.rotation.z=Math.PI})}
  // orelhas
  if(type==='gato'||type==='raposa'){const big=type==='raposa';[-1,1].forEach(s=>{const e=add(new THREE.ConeGeometry(big?.13:.11,big?.3:.22,20),bodyMat,s*.2,hy+.33,0);e.rotation.z=-s*.28;
    const i=add(new THREE.ConeGeometry(big?.07:.06,big?.17:.13,16),pink,s*.2,hy+.31,.04);i.rotation.z=-s*.28})}
  if(type==='urso')[-1,1].forEach(s=>{add(sph,bodyMat,s*.25,hy+.27,0,.1,.1,.07);add(sph,T(0xe0b890),s*.25,hy+.27,.035,.055,.055,.03)});
  if(type==='coelho')[-1,1].forEach(s=>{const e=add(sph,bodyMat,s*.12,hy+.5,0,.08,.27,.06);e.rotation.z=-s*.12;const i=add(sph,pink,s*.12,hy+.5,.04,.04,.19,.02);i.rotation.z=-s*.12});
  if(P)add(sph,bodyMat,0,hy+.32,-.04,.08,.08,.08);       // topetinho
  // rabinho
  const tail=new THREE.Group();tail.position.set(0,.32,-.3);inner.add(tail);
  if(P||duck)add(new THREE.ConeGeometry(.1,.2,16),bodyMat,0,-.02,-.05,1,1,1,tail).rotation.x=-1.9;
  if(type==='coelho')add(sph,white,0,0,0,.11,.11,.11,tail);
  if(type==='urso')add(sph,bodyMat,0,0,0,.08,.08,.08,tail);
  if(type==='gato')for(let k=0;k<7;k++)add(sph,bodyMat,0,k*.07,-.02-Math.sin(k*.5)*.08,.05,.05,.05,tail);
  if(type==='raposa'){add(sph,bodyMat,0,.06,-.14,.14,.14,.26,tail).rotation.x=-.6;add(sph,white,0,.19,-.33,.09,.09,.1,tail)}
  // cachecol
  add(new THREE.TorusGeometry(.27,.075,12,32),scarfMat,0,.7,0).rotation.x=Math.PI/2;
  const tp=new THREE.Group();tp.position.set(.16,.68,.22);inner.add(tp);add(new THREE.BoxGeometry(.1,.24,.05),scarfMat,0,-.11,0,1,1,1,tp);
  if(!P&&!duck&&type!=='gato'&&type!=='raposa'&&type!=='coelho'&&type!=='urso'){} // sapo sem rabo
  // bracinhos e pezinhos
  const flip=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.set(s*.32,.56,0);inner.add(piv);add(sph,bodyMat,0,-.14,0,.07,.16,.09,piv);return piv});
  const feet=[-1,1].map(s=>add(sph,P||duck?orange:bodyMat,s*.13,.05,.07,.11,.055,.15));
  const hat=new THREE.Group();hat.position.y=hy+(frog?.36:.3);hat.scale.setScalar(1.35);inner.add(hat);
  const acc=new THREE.Group();acc.position.y=ey+.22;acc.scale.setScalar(1.12);inner.add(acc);
  outline(inner,0x2a1840,1);
  return{g,inner,flip,feet,eyes,tail:P||duck?tp:tail,bodyMat,scarfMat,hat,acc,type};
}
// troca o modelo quando a pessoa muda de bicho
function swapAnimals(list,scale){if(!list)return;list.forEach((k,i)=>{const c=COSP[i];if(k.type===c.animal&&!!k.glb===usaBichoPronto())return;
  const nk=makeAnimal(c.animal,new THREE.Color(c.body).getHex(),new THREE.Color(c.scarf).getHex());const par=k.g.parent;
  nk.g.position.copy(k.g.position);nk.g.rotation.copy(k.g.rotation);nk.g.scale.copy(k.g.scale);if(par){par.remove(k.g);par.add(nk.g)}list[i]=nk})}

// ícone pixel de cada bicho pra tela de escolha
function bichoIcon(type,cor){const c=document.createElement('canvas');c.width=c.height=20;const g=c.getContext('2d'),p=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const k='#1b1233';
  if(type==='coelho'){p(6,1,2,6,cor);p(12,1,2,6,cor);p(7,2,1,4,'#ff8fb0');p(12,2,1,4,'#ff8fb0')}
  if(type==='gato'||type==='raposa'){p(4,3,3,3,cor);p(13,3,3,3,cor);p(5,4,1,1,'#ff8fb0');p(14,4,1,1,'#ff8fb0')}
  if(type==='urso'){p(4,4,3,3,cor);p(13,4,3,3,cor)}
  p(4,6,12,10,cor);p(5,5,10,1,cor);p(5,16,10,1,cor);
  if(type==='pinguim'){p(6,9,8,7,'#f6f2ff');p(9,11,2,2,'#ff9a2e')}
  else if(type==='pato')p(7,11,6,2,'#ff9a2e');
  else if(type==='sapo'){p(4,4,4,4,cor);p(12,4,4,4,cor);p(5,5,2,2,'#fff');p(13,5,2,2,'#fff');p(7,13,6,1,k)}
  else{p(7,11,6,4,type==='urso'?'#d9b08a':'#faf6ff');p(9,11,2,1,k)}
  if(type!=='sapo'){p(6,8,2,2,k);p(12,8,2,2,k);p(6,8,1,1,'#fff');p(12,8,1,1,'#fff')}else{p(5,5,1,1,k);p(13,5,1,1,k)}
  return c}

function abrirBichos(depois){
  const atual=getMyCos().animal;
  $('bcList').innerHTML=Object.keys(BICHOS).map(t=>`<button class="ljIt px ${t===atual?'pYel':'pDark'}" data-t="${t}"><canvas width="20" height="20"></canvas><span class="ljN">${BICHOS[t].nome}</span></button>`).join('');
  $('bcList').querySelectorAll('button').forEach(b=>{const t=b.dataset.t;b.querySelector('canvas').getContext('2d').drawImage(bichoIcon(t,BICHOS[t].cor),0,0);
    b.onclick=()=>{myCos={...getMyCos(),animal:t,body:BICHOS[t].cor};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}SFX.fish();syncCos();hide('sBicho');if(depois)depois()}});
  show('sBicho')}
