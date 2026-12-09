// ===== CONFIG =====
let W=180,H=320;const T=10,COLS=18,ROPE_MAX=64,GRAV=900,SEED=20261208,TARGET=220,PFX='amarrados-jv-';
const ZN=['BASE NEVADA','PAREDÃO DE GELO','PICOS DE ESPINHO','CUME ESTRELADO'];
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');
// tela deitada (paisagem) = 320x180, em pé = 180x320
function dims(){const l=innerWidth>innerHeight;W=l?320:180;H=l?180:320;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}}
function fit(){dims();const s=Math.min(innerWidth/W,innerHeight/H);for(const c of [cv,$('g3')]){c.style.width=W*s+'px';c.style.height=H*s+'px'}}
fit();
let vis=0,lite=false;try{const v=localStorage.getItem('amarrados-vis');vis=v!==null?(+v||0):(localStorage.getItem('amarrados-lite')==='1'?2:0)}catch(e){}

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
