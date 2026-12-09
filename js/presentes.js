// ===== CÓDIGOS DE PRESENTE (OPÇÕES → CÓDIGO DE PRESENTE) =====
// Cada código libera um item que não aparece na lojinha pra mais ninguém. Os códigos não ficam escritos aqui:
// só a "impressão digital" de cada um (hash). Pra criar um código novo: calcula presHash('CODIGO') no console e põe na lista.
// O item fica guardado no celular (amarrados-pres) e a dupla online vê ele normalmente.
const PRESENTES=[
  {h:'1t26x5nwtt1',cat:'hat',v:'coroagelo',nome:'COROA DE GELO'},
  {h:'hofjgpv9ak',cat:'hat',v:'mago',nome:'CHAPÉU DE MAGO'},
  {h:'4whaxj71w9',cat:'acc',v:'asas',nome:'ASINHAS'},
  {h:'1mxbcstk89w',cat:'trail',v:'aurora',nome:'EFEITO AURORA'},
  {h:'1q7h20px9sq',cat:'rope',v:'luzinhas',nome:'CORDA DE LUZINHAS'}];
const presHash=(str,seed=7)=>{str='pengu-presente:'+String(str).replace(/[^A-Z0-9]/gi,'').toUpperCase();let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;
  for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507);h1^=Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507);h2^=Math.imul(h1^(h1>>>13),3266489909);
  return(4294967296*(2097151&h2)+(h1>>>0)).toString(36)};
let MEUS_PRES=[];try{MEUS_PRES=JSON.parse(localStorage.getItem('amarrados-pres')||'[]')||[]}catch(e){}
const temPresente=(cat,v)=>MEUS_PRES.includes(cat+':'+v);
const ehPresente=(cat,v)=>PRESENTES.some(p=>p.cat===cat&&p.v===v);
// itens de uma aba da lojinha: os normais + os presentes que este celular ganhou
function itensLoja(cat){return CAT[cat].itens.concat(PRESENTES.filter(p=>p.cat===cat&&temPresente(cat,p.v)).map(p=>p.v))}

// ---------- tela do código ----------
let cdVolta=null,CDP=null;
function abrirCodigo(volta){cdVolta=volta||null;$('cdIn').value='';$('cdSt').textContent='';$('cdSub').textContent='digita o código que tu ganhou';$('sCodigo').classList.remove('ganhou');CDP=null;show('sCodigo');cdPreview();setTimeout(()=>{try{$('cdIn').focus()}catch(e){}},80)}
function resgatar(){const cod=$('cdIn').value.replace(/[^A-Z0-9]/gi,'').toUpperCase();const st=$('cdSt');unlock();
  if(cod.length<4){st.textContent='Digita o código inteiro';cdTreme();return}
  const h=presHash(cod),p=PRESENTES.find(x=>x.h===h);
  if(!p){st.textContent='Esse código não existe. Confere as letras';SFX.erro();vibra(40);cdTreme();return}
  const k=p.cat+':'+p.v;
  if(MEUS_PRES.includes(k)){st.textContent='Esse presente já é teu! Tá na lojinha';SFX.click();CDP={p,t:performance.now()};return}
  MEUS_PRES.push(k);try{localStorage.setItem('amarrados-pres',JSON.stringify(MEUS_PRES))}catch(e){}
  // já veste o presente
  myCos={...getMyCos(),[p.cat]:p.v};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}syncCos();
  $('cdSub').textContent='tu ganhou';st.textContent=p.nome+'! Já tá no teu bicho. Dá pra trocar na lojinha';
  $('sCodigo').classList.add('ganhou');CDP={p,t:performance.now(),festa:1};SFX.win();vibra(80)}
function cdTreme(){const e=$('cdIn');e.classList.remove('treme');void e.offsetWidth;e.classList.add('treme')}
// prévia: teu bicho com o presente, confete quando acabou de ganhar
function cdPreview(){const cv=$('cdCv'),g=cv.getContext('2d');g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;const parts=[];
  const loop=()=>{if(!$('sCodigo').classList.contains('show'))return;requestAnimationFrame(loop);
    const t=performance.now()/1000,w=cv.width/2,h=cv.height/2;
    pGradV(g,0,0,w,h,[[0,'#2a1a5c'],[.7,'#4a2f8a'],[1,'#6a4ab8']]);
    for(let i=0;i<12;i++){const x=(i*37+t*5)%w|0,y=(i*23+t*9)%h|0;pPix(g,x,y,'#ffffff66')}
    if(!CDP){// presente fechado balançando
      const b=Math.round(Math.sin(t*3)*1.5),x=w/2-9,y=h/2-8+b;pRect(g,x,y,18,16,'#1d1634');pRect(g,x+1,y+1,16,14,'#e8455a');pRect(g,x+1,y+1,16,2,'#ff7a90');
      pRect(g,x+8,y+1,2,14,'#ffd23f');pRect(g,x+1,y+6,16,2,'#ffd23f');pRect(g,x+5,y-3,3,4,'#ffd23f');pRect(g,x+10,y-3,3,4,'#ffd23f');pPix(g,x+8,y-1,'#fff2a6');
      if(Math.floor(t*2)%3===0){pPix(g,x-3,y+2,'#ffffff');pPix(g,x+21,y+9,'#ffffff')}return}
    const c={...getMyCos(),[CDP.p.cat]:CDP.p.v},k=JSON.stringify(c);if(CDP.k!==k){CDP.k=k;CDP.spr=petSprites(c)}
    pOval(g,w/2,h-8,17,4,'#b8862e');pOval(g,w/2,h-9,17,4,CP.y1);pOval(g,w/2,h-10,14,2,CP.y0);
    const sp=CDP.spr[petAnimFr((t%3)<1?'happy':'idle',t)][0],pulo=CDP.festa&&t*1000-CDP.t<1500?Math.round(Math.abs(Math.sin(t*9))*4):0;
    g.drawImage(sp,Math.round(w/2-FW/2),h-11-FH+1-pulo,FW,FH);
    if(CDP.p.cat==='rope')for(let x=2;x<w-2;x++){const y=Math.round(h-22+Math.sin(x/4+t*2)*2);pPix(g,x,y+1,'#1d3a2a');pPix(g,x,y,cordaCor('luzinhas',x,t))}
    const tc=TRAIL_COL[c.trail];if(tc&&Math.random()<.6)parts.push({x:w/2+(Math.random()-.5)*18,y:h-26,vx:(Math.random()-.5)*6,vy:-6-Math.random()*8,l:1,c:tc[Math.random()*tc.length|0]});
    if(CDP.festa&&t*1000-CDP.t<2500&&Math.random()<.8)parts.push({x:Math.random()*w,y:-2,vx:(Math.random()-.5)*10,vy:14+Math.random()*16,l:1.6,c:['#ff6fae','#3f74e6','#ffd23f','#5fe3c6'][Math.random()*4|0]});
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.l-=1/60;if(q.l<=0){parts.splice(i,1);continue}q.x+=q.vx/60;q.y+=q.vy/60;g.globalAlpha=Math.min(1,q.l*1.5);pRect(g,q.x,q.y,2,2,q.c);g.globalAlpha=1}};
  loop()}
$('oCod').onclick=()=>{SFX.abre();hide('sOpc');abrirCodigo(()=>{renderOpc();show('sOpc')})};
$('cdOk').onclick=resgatar;
$('cdIn').addEventListener('keydown',e=>{if(e.key==='Enter')resgatar()});
$('cdIn').addEventListener('input',e=>{const v=e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12);if(v!==e.target.value)e.target.value=v});
$('cdBack').onclick=()=>{hide('sCodigo');SFX.volta();if(cdVolta)cdVolta()};
