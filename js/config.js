// ===== CONFIG =====
let W=320,H=180,PXS=1;const T=10,COLS=18,ROPE_MAX=64,GRAV=900,SEED=20261208,TARGET=220,PFX='amarrados-jv-';
const ZN=['BASE NEVADA','PAREDÃO DE GELO','PICOS DE ESPINHO','CUME ESTRELADO'];
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');
// pixels inteiros: cada pixel do jogo vira um quadradinho do mesmo tamanho na tela (nada borrado)
// deitado: uns 180 de altura e a largura que couber; em pé: uns 180 de largura
function dims(){const dpr=window.devicePixelRatio||1,dw=Math.round(innerWidth*dpr),dh=Math.round(innerHeight*dpr),land=innerWidth>innerHeight;
  const s=Math.max(1,Math.floor((land?dh:dw)/180));PXS=s;W=Math.floor(dw/s);H=Math.floor(dh/s);
  if(land){W=Math.min(W,440);H=Math.min(H,240)}else{W=Math.min(W,240);H=Math.min(H,440)}
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false}}
function fit(){dims();const dpr=window.devicePixelRatio||1;cv.style.width=(W*PXS/dpr)+'px';cv.style.height=(H*PXS/dpr)+'px'}
fit();

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
