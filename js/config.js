// ===== CONFIG: tamanho da tela, opções salvas e constantes da montanha =====
let W=320,H=180,PXS=1,F=2;const T=10,COLS=18,ROPE_MAX=64,GRAV=900,SEED=20261208,TARGET=220,PFX='amarrados-jv-';
const ZN=['BASE NEVADA','PAREDÃO DE GELO','PICOS DE ESPINHO','CUME ESTRELADO'];
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');
// opções (tela OPÇÕES): volume geral, música e efeitos (0 a 1), gráfico, vibrar e música da vila
const OPC={vol:.8,mus:.6,sfx:.9,graf:'alto',vib:1,faixa:'vila'};
try{Object.assign(OPC,JSON.parse(localStorage.getItem('amarrados-opc')||'{}'))}catch(e){}
function salvaOpc(){try{localStorage.setItem('amarrados-opc',JSON.stringify(OPC))}catch(e){}}
const LEVE=()=>OPC.graf==='leve';
// F = quantos pontinhos tem cada pixel do jogo. ALTO usa 2 (os bichos ficam com o dobro de detalhe), LEVE usa 1.
F=LEVE()?1:2;
// a tela do jogo tem uns 180px de altura (deitado). Cada pixel vira um quadradinho inteiro no celular (nada borrado).
function dims(){const dpr=window.devicePixelRatio||1,dw=Math.round(innerWidth*dpr),dh=Math.round(innerHeight*dpr),land=innerWidth>innerHeight;
  let s=Math.max(1,Math.floor((land?dh:dw)/180));if(F===2)s=Math.max(2,s-(s%2));PXS=s;W=Math.floor(dw/s);H=Math.floor(dh/s);
  if(land){W=Math.min(W,440);H=Math.min(H,240)}else{W=Math.min(W,240);H=Math.min(H,440)}
  if(cv.width!==W*F||cv.height!==H*F){cv.width=W*F;cv.height=H*F}
  ctx.setTransform(F,0,0,F,0,0);ctx.imageSmoothingEnabled=false}
function fit(){dims();const dpr=window.devicePixelRatio||1;cv.style.width=(W*PXS/dpr)+'px';cv.style.height=(H*PXS/dpr)+'px'}
fit();
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
