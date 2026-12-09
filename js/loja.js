// ===== LOJINHA (tudo grátis) e visual de cada bicho =====
// myCos = o que ESTE celular escolheu. COSP[0] = quem abre a sala (lado azul), COSP[1] = quem entra (lado rosa).
const COS_DEF=[{animal:'pinguim',scarf:'#ffd23f',hat:'nada',acc:'nada',rope:'#c98a4b',trail:'nada'},
               {animal:'pinguina',scarf:'#5fe3c6',hat:'nada',acc:'nada',rope:'#c98a4b',trail:'nada'}];
const CAT={
  scarf:{nome:'CACHECOL',itens:['#ffd23f','#5fe3c6','#e8455a','#3f74e6','#ff6fae','#ffffff','#2fb37a','#7a4fd6','#1b1233','#ff8a2a']},
  hat:{nome:'CHAPÉU',itens:['nada','gorro','cartola','coroa','chifres','bone','flor','aureola','gato']},
  acc:{nome:'ACESSÓRIO',itens:['nada','oculos','gravata','bigode','mochila']},
  rope:{nome:'CORDA',itens:['#c98a4b','#e8455a','#3f74e6','#ff6fae','#2fb37a','#ffd23f','#ffffff','#1b1233']},
  trail:{nome:'EFEITO',itens:['nada','estrelas','coracoes','neve','arcoiris','fogo']}
};
const NOMES={nada:'NADA',gorro:'GORRO',cartola:'CARTOLA',coroa:'COROA',chifres:'VIKING',bone:'BONÉ',flor:'FLORES',aureola:'AURÉOLA',gato:'GATINHO',
  oculos:'ÓCULOS',gravata:'GRAVATA',bigode:'BIGODE',mochila:'MOCHILA',estrelas:'ESTRELAS',coracoes:'CORAÇÕES',neve:'NEVE',arcoiris:'ARCO-ÍRIS',fogo:'FOGO',
  coroagelo:'COROA DE GELO',mago:'MAGO',asas:'ASINHAS',aurora:'AURORA',luzinhas:'LUZINHAS'};
let myCos=null;try{const s=localStorage.getItem('amarrados-cos');if(s)myCos=JSON.parse(s)}catch(e){}
const COSP=[{...COS_DEF[0]},{...COS_DEF[1]}];
const myIdx=()=>mode==='guest'?1:0;
const getMyCos=()=>{const c={...COS_DEF[myIdx()],...(myCos||{})};if(!BICHOS[c.animal])c.animal=COS_DEF[myIdx()].animal;return c};
function applyCosAll(){
  COSP[myIdx()]=getMyCos();
  // sozinho: a dupla do computador é o outro pinguim
  if(mode==='solo'||mode==='none'){const m=COSP[0].animal;COSP[1]={...COS_DEF[1],animal:m==='pinguina'?'pinguim':'pinguina',scarf:m==='pinguina'?'#ffd23f':'#5fe3c6'}}
  rebuildSprites();
}
function syncCos(){applyCosAll();if(mode==='host'||mode==='guest')send({t:'cos',c:getMyCos(),n:meuNome()})}
function gotCos(c){const i=1-myIdx();COSP[i]={...COS_DEF[i],...c};if(!BICHOS[COSP[i].animal])COSP[i].animal=COS_DEF[i].animal;rebuildSprites()}
// só refaz os desenhos de quem mudou de roupa (fazer os 27 quadros custa um tiquinho no celular fraco)
const SPRK=['',''];
function rebuildSprites(forca){[0,1].forEach(i=>{const k=JSON.stringify(COSP[i])+F;if(forca||SPRK[i]!==k||!SPRITES[i].length){SPRITES[i]=petSprites(COSP[i]);SPRK[i]=k}})}

// cor de cada pedacinho da corda (a corda de luzinhas pisca em cores)
const LUZ_COR=['#ff4f6d','#ffd23f','#5fe3c6','#6f9bff','#ff8fd0'];
function cordaCor(cor,i,t){if(cor==='luzinhas'){if(i%4)return'#2f6a44';const k=(i>>2)%5;return Math.floor((t==null?tNow:t)*3+(i>>2))%3?LUZ_COR[k]:cMix(LUZ_COR[k],'#1d1634',.45)}
  if(!/^#[0-9a-f]{6}$/i.test(cor||''))cor='#c98a4b';return(i%4<2)?cor:cMix(cor,'#ffffff',.25)}
const cordaSombra=cor=>cor==='luzinhas'?'#16301f':'#6b3a1f';
const TRAIL_COL={aurora:['#3df0b0','#3ac8e8','#8a6cf0','#b6fff0'],estrelas:['#ffd23f','#fff3a0'],coracoes:['#ff6fae','#e8455a'],neve:['#ffffff','#dfe8ff'],arcoiris:['#e8455a','#ff8a2a','#ffd23f','#2fb37a','#3f74e6','#7a4fd6'],fogo:['#ff8a2a','#e8455a','#ffd23f']};
function trailCol(i){const t=TRAIL_COL[COSP[i].trail];return t?t[Math.random()*t.length|0]:null}

let lojaTab='hat',LP=null;
// prévia: o bicho grandão num pedestal, piscando e pulando de leve, com a corda e o efeito escolhidos
function lojaPreview(){
  const cvs=$('ljCv'),g=cvs.getContext('2d');g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  if(!LP)LP={on:false,parts:[]};LP.c=getMyCos();
  if(LP.on)return;LP.on=true;
  const loop=()=>{if(!$('sLoja').classList.contains('show')){LP.on=false;return}requestAnimationFrame(loop);
    const t=performance.now()/1000,w=cvs.width/2,h=cvs.height/2;
    pGradV(g,0,0,w,h,[[0,'#3a2a7c'],[.7,'#6a4ab8'],[1,'#8a64d0']]);
    for(let i=0;i<14;i++){const x=(i*37+t*6)%w|0,y=(i*23+t*10)%h|0;pPix(g,x,y,'#ffffff88')}
    // pedestal
    pOval(g,w/2,h-6,17,4,'#b8862e');pOval(g,w/2,h-7,17,4,CP.y1);pOval(g,w/2,h-8,14,2,CP.y0);
    const spr=SPRITES[myIdx()];if(!spr||!spr.length)return;const sp=spr[petAnimFr((t%4.2)<.9?'happy':'idle',t)][0];
    g.drawImage(sp,Math.round(w/2-FW/2),h-9-FH+1,FW,FH);
    // corda
    for(let x=2;x<12;x++){const y=Math.round(h-20+Math.sin(x/3+t*2)*1.5);pPix(g,x,y+1,cordaSombra(LP.c.rope));pPix(g,x,y,cordaCor(LP.c.rope,x,t))}
    // efeito
    const tc=TRAIL_COL[LP.c.trail];if(tc&&Math.random()<.5)LP.parts.push({x:w/2+(Math.random()-.5)*16,y:h-24,vy:-8-Math.random()*8,l:1,c:tc[Math.random()*tc.length|0]});
    LP.parts=LP.parts.filter(q=>(q.l-=1/60)>0);LP.parts.forEach(q=>{q.y+=q.vy/60;g.globalAlpha=q.l;pRect(g,q.x,q.y,2,2,q.c);g.globalAlpha=1})};
  loop()}
function abrirLoja(){show('sLoja');renderLoja()}
function renderLoja(){
  const c=getMyCos();if(!CAT[lojaTab])lojaTab='hat';
  $('ljTabs').innerHTML=Object.keys(CAT).map(k=>`<button class="mini px ${k===lojaTab?'pYel':'pDark'}" data-t="${k}">${CAT[k].nome}</button>`).join('');
  $('ljItens').innerHTML=itensLoja(lojaTab).map(v=>{const on=c[lojaTab]===v,isCol=v[0]==='#',pres=ehPresente(lojaTab,v);
    return `<button class="ljIt px ${on?'pYel':'pDark'}${pres?' pres':''}" data-v="${v}">${isCol?`<span class="sw" style="background:${v}"></span>`:v==='luzinhas'?'<span class="sw luzes"></span>':`<span class="ljN">${NOMES[v]||v}</span>`}<small>${on?'USANDO':pres?'PRESENTE':'GRÁTIS'}</small></button>`}).join('');
  $('ljTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{lojaTab=b.dataset.t;renderLoja()});
  $('ljItens').querySelectorAll('button').forEach(b=>b.onclick=()=>{myCos={...getMyCos(),[lojaTab]:b.dataset.v};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}SFX.fish();syncCos();renderLoja()});
  lojaPreview();
}
