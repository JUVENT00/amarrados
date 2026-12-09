// ===== TELA INICIAL, OPÇÕES E TRANSIÇÕES =====
// Tela inicial: a vila passa atrás e os dois bichos andam amarrados pela corda. JOGAR → SOZINHO ou MULTIPLAYER.

// ---------- transição: losangos de pixel fecham a tela, troca a cena e abrem de novo ----------
// se pedirem outra troca enquanto a tela tá fechando, vale a última (as duas não brigam)
const TR={on:false,fase:0,fn:null};
function trocaTela(fn){
  if(TR.on&&TR.fase===0){TR.fn=fn;return}
  if(TR.on||document.hidden){fn();return}
  TR.on=true;TR.fase=0;TR.fn=fn;const c=$('tr');c.style.display='block';
  const cw=Math.ceil(innerWidth/6),ch=Math.ceil(innerHeight/6);c.width=cw;c.height=ch;const g=c.getContext('2d');
  const cel=8,nx=Math.ceil(cw/cel)+1,ny=Math.ceil(ch/cel)+1,dur=240;let t0=performance.now(),fase=0;
  const passo=now=>{let p=(now-t0)/dur;
    if(p>=1){if(fase===0){fase=1;TR.fase=1;t0=now;p=0;const f=TR.fn;TR.fn=null;try{f()}catch(e){console.error(e)}}else{c.style.display='none';TR.on=false;TR.fase=0;return}}
    g.clearRect(0,0,cw,ch);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const d=(i+j)/(nx+ny),k=Math.max(0,Math.min(1,p*1.7-d*.7)),a=fase===0?k:1-k;if(a<=0)continue;
      const r=Math.round(a*cel),cx=i*cel,cy=j*cel;
      for(let y=-r;y<=r;y++){const hw=r-Math.abs(y);g.fillStyle=Math.abs(y)>r-2||hw<2?'#2a1650':'#0e0820';g.fillRect(cx-hw,cy+y,hw*2+1,1)}}
    requestAnimationFrame(passo)};
  requestAnimationFrame(passo)}

// ---------- tela inicial ----------
const MENU={x:SPAWN,dir:1,t:0};
function menuTick(dt){
  if(!MW||MW.W!==W||MW.H!==H||MW.ck!==climaAgora())buildMundo();
  tNow+=dt;MENU.t+=dt;const LT=laneTop();
  MENU.x+=MENU.dir*20*dt;if(MENU.x>WW-150)MENU.dir=-1;if(MENU.x<150)MENU.dir=1;
  const d=MENU.dir;
  HP[0].x=MENU.x+d*13;HP[1].x=MENU.x-d*13;HP[0].y=LT+25;HP[1].y=LT+27;
  HP.forEach(q=>{q.face=d;q.mv=1;q.z=0;q.vz=0;q.has=true;q.t+=dt});
  MW.cam=Math.max(0,Math.min(WW-W,MENU.x-W*(W>H?.5:.5)));hubNear=null;
  renderMundo(dt)}
// corda entre os dois (só na tela inicial): cai um pouquinho no meio
function cordaMenu(g,cam){const a=HP[0],b=HP[1],ax=a.x-cam,ay=a.y-9,bx=b.x-cam,by=b.y-9,mx=(ax+bx)/2,my=Math.max(ay,by)+4,cor=COSP[0].rope||'#c98a4b';
  const n=Math.ceil(Math.abs(bx-ax))+2,sb=cordaSombra(cor);for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=Math.round(u*u*ax+2*u*t*mx+t*t*bx),y=Math.round(u*u*ay+2*u*t*my+t*t*by);pPix(g,x,y+1,sb);pPix(g,x,y,cordaCor(cor,i))}}

// letras do título pulando uma de cada vez
{const l=$('logo');l.innerHTML=l.textContent.split('').map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('')}

// ---------- OPÇÕES ----------
const FAIXAS=['vila','menu','montanha','pesca','neve','gelo','danca','carro','kart','ursinho'];
let opcVolta=null;
function abrirOpc(depois){opcVolta=depois||null;renderOpc();show('sOpc')}
function renderOpc(){
  document.querySelectorAll('#sOpc .bar').forEach(b=>{const k=b.dataset.k,v=Math.round(OPC[k]*10);
    if(!b.children.length)b.innerHTML=Array.from({length:10},(_,i)=>`<i data-n="${i+1}"></i>`).join('');
    [...b.children].forEach((e,i)=>e.classList.toggle('on',i<v));b.nextElementSibling&&(b.nextElementSibling.textContent=v*10+'%')});
  document.querySelectorAll('#sOpc .tog').forEach(t=>{const k=t.dataset.k,vs=t.dataset.v.split(','),ns=t.dataset.n.split(','),cur=String(k==='clima'?clima:OPC[k]);
    t.innerHTML=vs.map((v,i)=>`<button class="mini px ${v===cur?'pYel':'pDark'}" data-v="${v}">${ns[i]}</button>`).join('');
    t.querySelectorAll('button').forEach(b=>b.onclick=()=>mudaOpc(k,b.dataset.v))});
  $('fxN').textContent=SONGS[OPC.faixa]?SONGS[OPC.faixa].nome:'VILA NEVADA';$('oNome').textContent=NOME||'ESCOLHER'}
function mudaOpc(k,v){
  if(k==='clima'){clima=v;try{localStorage.setItem('amarrados-clima2',clima)}catch(e){}MW=null}
  else if(k==='vib')OPC.vib=+v;
  else if(k==='graf'){OPC.graf=v;MW=null}
  salvaOpc();renderOpc()}
// barrinhas de volume: toca ou arrasta o dedo
document.querySelectorAll('#sOpc .bar').forEach(b=>{let arr=false;
  const set=e=>{const r=b.getBoundingClientRect();let v=Math.ceil((e.clientX-r.left)/r.width*10)/10;v=Math.max(0,Math.min(1,v));if(e.clientX<r.left+r.width*.06)v=0;
    if(OPC[b.dataset.k]!==v){OPC[b.dataset.k]=v;unlock();aplicaVolume();salvaOpc();renderOpc();if(b.dataset.k!=='mus')SFX.click()}};
  b.addEventListener('pointerdown',e=>{e.preventDefault();arr=true;b.setPointerCapture(e.pointerId);set(e)});
  b.addEventListener('pointermove',e=>{if(arr)set(e)});['pointerup','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>arr=false))});
// música da vila: escolhe e já ouve
function trocaFaixa(d){let i=FAIXAS.indexOf(OPC.faixa);i=(i+d+FAIXAS.length)%FAIXAS.length;OPC.faixa=FAIXAS[i];salvaOpc();renderOpc();unlock();tocar(OPC.faixa,true)}
$('oNome').onclick=()=>{hide('sOpc');abrirNome(()=>{renderOpc();show('sOpc')})};
$('fxA').onclick=()=>trocaFaixa(-1);$('fxB').onclick=()=>trocaFaixa(1);
$('oBack').onclick=()=>{hide('sOpc');SFX.volta();tocar(musicaDaCena());if(opcVolta)opcVolta()};

// ---------- toque nos botões: barulhinho e vibração ----------
function vibra(ms){if(OPC.vib&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}}
document.addEventListener('pointerdown',e=>{unlock();const b=e.target.closest&&e.target.closest('button');if(b&&!b.disabled){SFX.click();vibra(8)}},true);
// música de cada lugar
function musicaDaCena(){return{menu:'menu',hub:OPC.faixa,climb:'montanha',fish:'pesca',snow:'neve',race:'gelo',dance:'danca',car:'carro',kart:'kart',fps:'ursinho'}[scene]||'menu'}
