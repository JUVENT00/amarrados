// ===== BICHOS (cada um escolhe o seu) =====
// Todos com o mesmo jeitinho fofo e as mesmas partes animáveis (asinhas/bracinhos, pés, olhos, rabo, chapéu)
// pra funcionar com as animações e com a lojinha.
const BICHOS={
  pinguim:{nome:'PINGUIM',cor:'#3f74e6'},gato:{nome:'GATO',cor:'#f29a3a'},coelho:{nome:'COELHO',cor:'#ece6f4'},
  raposa:{nome:'RAPOSA',cor:'#ff7a2e'},urso:{nome:'URSO',cor:'#8b5a3c'},pato:{nome:'PATO',cor:'#ffd23f'},sapo:{nome:'SAPO',cor:'#5cc46a'}};

function makeAnimal(type,body,scarf){
  if(!BICHOS[type])type='pinguim';
  if(type==='pinguim'){const k=makePenguin(body,scarf);k.type='pinguim';return k}
  const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.42,metalness:0});
  const bodyMat=M(body),scarfMat=M(scarf),white=M(0xfaf6ff),dark=M(0x14102a),pink=M(0xff8fb0),orange=M(0xff9a2e);
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const sph=new THREE.SphereGeometry(1,18,14);
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,par=inner)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  const frog=type==='sapo',duck=type==='pato';
  // corpo e barriga
  add(sph,bodyMat,0,.38,0,.37,.38,.34);
  add(sph,frog?M(0xd8f0a0):white,0,.36,.14,.27,.28,.22);
  // cabeça
  const hy=frog?.74:.86;
  add(sph,bodyMat,0,hy,.02,frog?.4:.32,frog?.27:.3,frog?.33:.3);
  let eyeY=hy+.04,eyeZ=.27,eyeX=.12;
  if(frog){eyeY=hy+.22;eyeZ=.12;eyeX=.17;[-1,1].forEach(s=>add(sph,bodyMat,s*eyeX,eyeY-.02,eyeZ,.12,.12,.12));[-1,1].forEach(s=>add(sph,white,s*eyeX,eyeY,eyeZ+.06,.09,.09,.07));
    add(new THREE.TorusGeometry(.14,.02,6,16,Math.PI),dark,0,hy-.02,.31).rotation.z=Math.PI}
  const eyes=[-1,1].map(s=>{const e=add(sph,dark,s*eyeX,eyeY,eyeZ+(frog?.12:0),.055,.065,.04);add(sph,white,s*eyeX+.015,eyeY+.02,eyeZ+(frog?.15:.035),.015,.015,.01);return e});
  if(!frog){add(sph,pink,-.2,hy-.07,.22,.05,.03,.02);add(sph,pink,.2,hy-.07,.22,.05,.03,.02)}
  // focinho, bico, orelhas, rabo
  const tail=new THREE.Group();tail.position.set(0,.3,-.32);inner.add(tail);
  if(duck){add(sph,orange,0,hy-.05,.3,.14,.05,.12);add(new THREE.ConeGeometry(.12,.25,6),bodyMat,0,.06,-.06,1,1,1,tail).rotation.x=-.9}
  if(type==='gato'||type==='raposa'||type==='urso'){
    const snout=type==='urso'?M(0xd9b08a):white;add(sph,snout,0,hy-.08,.25,type==='raposa'?.1:.11,.08,type==='raposa'?.14:.08);add(sph,dark,0,hy-.05,type==='raposa'?.39:.33,.035,.03,.03)}
  if(type==='gato'||type==='raposa'){const big=type==='raposa';[-1,1].forEach(s=>{const e=add(new THREE.ConeGeometry(big?.12:.1,big?.26:.2,4),bodyMat,s*.17,hy+.27,0);e.rotation.z=-s*.25;const i=add(new THREE.ConeGeometry(big?.06:.05,big?.14:.11,4),pink,s*.17,hy+.25,.03);i.rotation.z=-s*.25})}
  if(type==='urso')[-1,1].forEach(s=>{add(sph,bodyMat,s*.22,hy+.22,0,.09,.09,.06);add(sph,M(0xd9b08a),s*.22,hy+.22,.03,.05,.05,.03)});
  if(type==='coelho')[-1,1].forEach(s=>{const e=add(sph,bodyMat,s*.1,hy+.4,0,.07,.24,.05);e.rotation.z=-s*.15;add(sph,pink,s*.1,hy+.4,.035,.035,.17,.02).rotation.z=-s*.15});
  if(type==='coelho'||type==='urso')add(sph,type==='coelho'?white:bodyMat,0,0,0,.1,.1,.1,tail);
  if(type==='gato'){for(let k=0;k<5;k++)add(sph,bodyMat,0,k*.08,-k*.03-Math.sin(k*.6)*.04,.05,.06,.05,tail)}
  if(type==='raposa'){add(sph,bodyMat,0,.08,-.12,.13,.13,.24,tail).rotation.x=-.6;add(sph,white,0,.2,-.3,.08,.08,.1,tail)}
  // cachecol no pescoço
  add(new THREE.TorusGeometry(.28,.07,8,20),scarfMat,0,hy-.26,0).rotation.x=Math.PI/2;
  const flip=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.set(s*.34,.52,0);inner.add(piv);add(sph,bodyMat,0,-.15,0,.06,.16,.1,piv);return piv});
  const feet=[-1,1].map(s=>add(sph,duck||frog?(duck?orange:bodyMat):bodyMat,s*.14,.04,.08,.1,.05,.14));
  const hat=new THREE.Group();hat.position.y=hy+(frog?.24:.26);inner.add(hat);
  const acc=new THREE.Group();acc.position.y=eyeY+.2;inner.add(acc);
  return{g,inner,flip,feet,eyes,tail,bodyMat,scarfMat,hat,acc,type};
}
// troca o modelo quando a pessoa muda de bicho
function swapAnimals(list,scale){if(!list)return;list.forEach((k,i)=>{const c=COSP[i];if(k.type===c.animal)return;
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
