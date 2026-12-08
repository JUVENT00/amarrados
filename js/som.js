// ===== SOM =====
let AC=null;
function unlock(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tone(f1,f2,d,type='square',v=.05,dl=0){if(!AC)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}
const SFX={jump:()=>tone(420,760,.09,'square',.035),grip:()=>tone(180,120,.06,'triangle',.08),fish:()=>{tone(880,880,.06);tone(1320,1320,.08,'square',.05,.06)},spring:()=>tone(260,980,.18,'triangle',.09),cp:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.1,'square',.045,i*.08)),hit:()=>tone(300,60,.3,'sawtooth',.06),win:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,f,.16,'square',.05,i*.12))};
function evt(k,i,x){if(SFX[k])SFX[k]();if(mode==='host'||mode==='guest')send({t:'e',k,i,x})}
