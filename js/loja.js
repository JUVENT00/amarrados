// ===== LOJINHA (tudo grátis) e visual de cada pinguim =====
// myCos = o que ESTE celular escolheu. COSP[0] = pinguim azul (quem abre a sala), COSP[1] = rosa.
const COS_DEF=[{animal:'pinguim',body:'#3f74e6',scarf:'#ffd23f',hat:'nada',acc:'nada',rope:'#c98a4b',trail:'nada'},
               {animal:'pinguim',body:'#ff6fae',scarf:'#5fe3c6',hat:'nada',acc:'nada',rope:'#c98a4b',trail:'nada'}];
const CAT={
  body:{nome:'COR',itens:['#3f74e6','#ff6fae','#2a2a3a','#7a4fd6','#2fb37a','#ff8a2a','#e8455a','#f2c230','#5fd0f0','#a0a6b8','#8b5a3c','#ffffff']},
  scarf:{nome:'CACHECOL',itens:['#ffd23f','#5fe3c6','#e8455a','#3f74e6','#ff6fae','#ffffff','#2fb37a','#7a4fd6','#1b1233','#ff8a2a']},
  hat:{nome:'CHAPÉU',itens:['nada','gorro','cartola','coroa','chifres','bone','flor','aureola','gato']},
  acc:{nome:'ACESSÓRIO',itens:['nada','oculos','gravata','bigode','mochila']},
  rope:{nome:'CORDA',itens:['#c98a4b','#e8455a','#3f74e6','#ff6fae','#2fb37a','#ffd23f','#ffffff','#1b1233']},
  trail:{nome:'EFEITO',itens:['nada','estrelas','coracoes','neve','arcoiris','fogo']}
};
const NOMES={nada:'NADA',gorro:'GORRO',cartola:'CARTOLA',coroa:'COROA',chifres:'VIKING',bone:'BONÉ',flor:'FLORES',aureola:'AURÉOLA',gato:'GATINHO',
  oculos:'ÓCULOS',gravata:'GRAVATA',bigode:'BIGODE',mochila:'MOCHILA',estrelas:'ESTRELAS',coracoes:'CORAÇÕES',neve:'NEVE',arcoiris:'ARCO-ÍRIS',fogo:'FOGO'};
let myCos=null;try{const s=localStorage.getItem('amarrados-cos');if(s)myCos=JSON.parse(s)}catch(e){}
const COSP=[{...COS_DEF[0]},{...COS_DEF[1]}];
const myIdx=()=>mode==='guest'?1:0;
const getMyCos=()=>({...COS_DEF[myIdx()],...(myCos||{})});
function applyCosAll(){
  COSP[myIdx()]=getMyCos();
  if(mode==='solo'||mode==='none')COSP[1]={...COS_DEF[1]};
  rebuildSprites();
  if(typeof R3!=='undefined'&&R3){swapAnimals(R3.peng);R3.peng.forEach((k,i)=>applyCos3d(k,COSP[i]))}
  if(typeof HB!=='undefined'&&HB){swapAnimals(HB.peng);HB.peng.forEach((k,i)=>applyCos3d(k,COSP[i]))}
}
function syncCos(){applyCosAll();if(mode==='host'||mode==='guest')send({t:'cos',c:getMyCos()})}
function gotCos(c){COSP[1-myIdx()]={...COS_DEF[1-myIdx()],...c};applyCosAll()}

// ---- 2D: sprites com as cores escolhidas + chapéu por cima ----
function rebuildSprites(){[0,1].forEach(i=>{const c=COSP[i],col={k:'#1b1233',b:c.body,w:'#f6f2ff',o:'#ff9a2e',e:'#14102a',s:c.scarf};
  SPRITES[i]=[0,1,2,3,4].map(f=>{const rows=frameRows(f);return[0,1].map(fl=>{const cv2=document.createElement('canvas');cv2.width=12;cv2.height=17;const g=cv2.getContext('2d');
    rows.forEach((row,y)=>{for(let x=0;x<12;x++){const ch=row[fl?11-x:x];if(ch!=='.'){g.fillStyle=col[ch];g.fillRect(x,y+5,1,1)}}});
    drawHat2d(g,c,fl);return cv2})})})}
const HAT2D={
  gorro:[".....w......","....rrrr....","...rrrrrr...","...wwwwww..."],
  cartola:["....kkkk....","....kkkk....","....rrrr....","..kkkkkkkk.."],
  coroa:["...y.yy.y...","...yyyyyy...","...yryyry..."],
  chifres:["..w......w..","..ww....ww..","...wggggw...","...gggggg..."],
  bone:["....GGGG....","...GGGGGG...","...GGGGGGGGG"],
  flor:["..pyp..pyp..","...GGGGGG..."],
  aureola:["...yyyyyy...","............","............"],
  gato:["...k....k...","..kpk..kpk..","..kkk..kkk.."]};
const ACC2D={oculos:[3,"....kkkkkk.."],gravata:[7,"....r..r....","....rrrr...."],bigode:[5,".......kkk.."],mochila:[7,"kk..........","kk.........."]};
const HC={w:'#ffffff',r:'#e8455a',k:'#1b1233',y:'#ffd23f',g:'#9aa3b5',G:'#2fb37a',p:'#ff8fc8'};
function drawHat2d(g,c,fl){
  const a=ACC2D[c.acc];if(a){a.slice(1).forEach((row,j)=>{for(let x=0;x<12;x++){const ch=row[fl?11-x:x];if(ch!=='.'){g.fillStyle=HC[ch];g.fillRect(x,a[0]+5+j,1,1)}}})}
  const h=HAT2D[c.hat];if(!h)return;const y0=5-(h.length-2);
  h.forEach((row,j)=>{for(let x=0;x<12;x++){const ch=row[fl?11-x:x];if(ch!=='.'){g.fillStyle=HC[ch];g.fillRect(x,y0+j,1,1)}}})}

// ---- 3D: cores, chapéu e acessório no modelo ----
function applyCos3d(k,c){
  k.bodyMat.color.set(c.body);k.scarfMat.color.set(c.scarf);
  [k.hat,k.acc].forEach(g=>{while(g.children.length)g.remove(g.children[0])});
  const M=col=>toonMat(col),add=(geo,col,x,y,z,par,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,typeof col==='object'?col:M(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m};
  const S=r=>new THREE.SphereGeometry(r,12,8),H=k.hat,A=k.acc;
  switch(c.hat){
    case'gorro':add(new THREE.SphereGeometry(.27,14,8,0,Math.PI*2,0,Math.PI/2),0xe8455a,0,0,0,H,1,1.1,1);add(new THREE.TorusGeometry(.26,.05,6,16),0xffffff,0,.01,0,H).rotation.x=Math.PI/2;add(S(.08),0xffffff,0,.32,0,H);break;
    case'cartola':add(new THREE.CylinderGeometry(.18,.18,.34,14),0x1b1233,0,.17,0,H);add(new THREE.CylinderGeometry(.3,.3,.03,16),0x1b1233,0,.01,0,H);add(new THREE.CylinderGeometry(.185,.185,.07,14),0xe8455a,0,.06,0,H);break;
    case'coroa':add(new THREE.CylinderGeometry(.2,.2,.13,16,1,true),toonMat(0xffd23f,{side:THREE.DoubleSide}),0,.07,0,H);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;add(new THREE.ConeGeometry(.05,.12,5),0xffd23f,Math.cos(a)*.19,.19,Math.sin(a)*.19,H);add(S(.03),0xe8455a,Math.cos(a)*.2,.08,Math.sin(a)*.2,H)}break;
    case'chifres':add(new THREE.SphereGeometry(.27,14,8,0,Math.PI*2,0,Math.PI/2),0x9aa3b5,0,0,0,H);[-1,1].forEach(s=>{const h=add(new THREE.ConeGeometry(.06,.3,6),0xfff6e0,s*.3,.14,0,H);h.rotation.z=-s*.9});break;
    case'bone':add(new THREE.SphereGeometry(.26,14,8,0,Math.PI*2,0,Math.PI/2),0x2fb37a,0,0,0,H);add(new THREE.BoxGeometry(.3,.03,.24),0x2fb37a,0,.02,.3,H);break;
    case'flor':add(new THREE.TorusGeometry(.24,.03,6,18),0x2fb37a,0,.02,0,H).rotation.x=Math.PI/2;[0,1.6,3.2,4.8].forEach((a,i)=>add(S(.07),i%2?0xffd23f:0xff8fc8,Math.cos(a)*.24,.05,Math.sin(a)*.24,H));break;
    case'aureola':{const m=add(new THREE.TorusGeometry(.2,.03,6,18),toonMat(0xffe27a,{emissive:0xffc400,emissiveIntensity:.8}),0,.28,0,H);m.rotation.x=Math.PI/2;break}
    case'gato':[-1,1].forEach(s=>{add(new THREE.ConeGeometry(.09,.2,4),c.body,s*.16,.08,0,H);add(new THREE.ConeGeometry(.05,.12,4),0xff8fc8,s*.16,.07,.03,H)});break;
  }
  outline(H);
  switch(c.acc){
    case'oculos':[-1,1].forEach(s=>add(new THREE.BoxGeometry(.13,.08,.03),0x14102a,s*.12,-.2,.33,A));add(new THREE.BoxGeometry(.1,.02,.02),0x14102a,0,-.18,.34,A);break;
    case'gravata':[-1,1].forEach(s=>{const b=add(new THREE.ConeGeometry(.06,.12,4),0xe8455a,s*.06,-.56,.3,A);b.rotation.z=s*Math.PI/2});add(S(.03),0xe8455a,0,-.56,.32,A);break;
    case'bigode':[-1,1].forEach(s=>{const b=add(S(.06),0x1b1233,s*.06,-.33,.41,A,1.4,.5,.6);b.rotation.z=s*.3});break;
    case'mochila':add(new THREE.BoxGeometry(.4,.42,.18),0x8b5a3c,0,-.42,-.38,A);add(new THREE.BoxGeometry(.3,.12,.04),0xc27b45,0,-.5,-.48,A);break;
  }
  outline(A);
}

// ---- rastro (efeito) ----
const TRAIL_COL={estrelas:['#ffd23f','#fff3a0'],coracoes:['#ff6fae','#e8455a'],neve:['#ffffff','#dfe8ff'],arcoiris:['#e8455a','#ff8a2a','#ffd23f','#2fb37a','#3f74e6','#7a4fd6'],fogo:['#ff8a2a','#e8455a','#ffd23f']};
function trailCol(i){const t=TRAIL_COL[COSP[i].trail];return t?t[Math.random()*t.length|0]:null}

// ---- tela da loja ----
let lojaTab='body';
let LP=null;
function lojaPreview(){
  if(!window.THREE||lite){$('ljCv').style.display='none';$('ljPrev').style.display='block';return}
  $('ljPrev').style.display='none';$('ljCv').style.display='block';
  if(!LP){const rd=new THREE.WebGLRenderer({canvas:$('ljCv'),antialias:true,alpha:true});rd.setPixelRatio(Math.min(devicePixelRatio||1,2));rd.setSize(220,220,false);rd.outputEncoding=THREE.sRGBEncoding;
    const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x8a6aa8,1.1));const d=new THREE.DirectionalLight(0xffffff,1.2);d.position.set(2,4,5);sc.add(d);
    const cam=new THREE.PerspectiveCamera(30,1,.1,50);cam.position.set(0,1.15,3.7);cam.lookAt(0,.82,0);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.9,1,.18,40),toonMat(0xffd23f));base.position.y=-.09;sc.add(base);outline(base);
    LP={rd,sc,cam,k:null,on:false}}
  if(LP.k)LP.sc.remove(LP.k.g);const c=getMyCos();LP.k=makeAnimal(c.animal,new THREE.Color(c.body).getHex(),new THREE.Color(c.scarf).getHex());applyCos3d(LP.k,c);LP.sc.add(LP.k.g);
  if(!LP.on){LP.on=true;const loop=()=>{if(!$('sLoja').classList.contains('show')){LP.on=false;return}requestAnimationFrame(loop);const t=performance.now()/1000;
    LP.k.g.rotation.y=LP.rot!=null?LP.rot:Math.sin(t*.8)*.9;LP.k.inner.position.y=Math.abs(Math.sin(t*3))*.04;LP.k.flip[0].rotation.z=-.3-Math.sin(t*3)*.2;LP.k.flip[1].rotation.z=.3+Math.sin(t*3)*.2;
    LP.k.eyes.forEach(e=>e.scale.y=e.userData.sy*((t%3)<.12?.12:1));LP.rd.render(LP.sc,LP.cam)};loop()}}
function abrirLoja(){show('sLoja');renderLoja()}
function renderLoja(){
  const c=getMyCos();
  // bicho pronto já vem pintado: some a aba de cor
  const tabs=Object.keys(CAT).filter(k=>!(k==='body'&&typeof usaBichoPronto==='function'&&usaBichoPronto()));if(!tabs.includes(lojaTab))lojaTab=tabs[0];
  $('ljTabs').innerHTML=tabs.map(k=>`<button class="mini px ${k===lojaTab?'pYel':'pDark'}" data-t="${k}">${CAT[k].nome}</button>`).join('');
  $('ljItens').innerHTML=CAT[lojaTab].itens.map(v=>{const on=c[lojaTab]===v,isCol=v[0]==='#';
    return `<button class="ljIt px ${on?'pYel':'pDark'}" data-v="${v}">${isCol?`<span class="sw" style="background:${v}"></span>`:`<span class="ljN">${NOMES[v]||v}</span>`}<small>${on?'USANDO':'GRÁTIS'}</small></button>`}).join('');
  $('ljTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{lojaTab=b.dataset.t;renderLoja()});
  $('ljItens').querySelectorAll('button').forEach(b=>b.onclick=()=>{myCos={...getMyCos(),[lojaTab]:b.dataset.v};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}SFX.fish();syncCos();renderLoja()});
  lojaPreview();
  const g=$('ljPrev').getContext('2d');g.clearRect(0,0,48,40);g.imageSmoothingEnabled=false;
  const i=myIdx();g.drawImage(SPRITES[i][0][0],18,6);
  g.fillStyle=c.rope;for(let x=4;x<18;x++)g.fillRect(x,Math.round(26+Math.sin(x/3)*1.5),1,1);
  const tc=TRAIL_COL[c.trail];if(tc)for(let k=0;k<7;k++){g.fillStyle=tc[k%tc.length];g.fillRect(34+(k*5)%12,8+(k*7)%20,1,1)}
}
