// ===== CONFIG =====
const W=180,H=320,T=10,COLS=18,ROPE_MAX=64,GRAV=900,SEED=20261208,TARGET=220,PFX='amarrados-jv-';
const ZN=['BASE NEVADA','PAREDÃO DE GELO','PICOS DE ESPINHO','CUME ESTRELADO'];
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');cv.width=W;cv.height=H;
function fit(){const s=Math.min(innerWidth/W,innerHeight/H);for(const c of [cv,$('g3')]){c.style.width=W*s+'px';c.style.height=H*s+'px'}}
addEventListener('resize',fit);fit();
let lite=false;try{lite=localStorage.getItem('amarrados-lite')==='1'}catch(e){}

function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
