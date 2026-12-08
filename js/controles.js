// ===== CONTROLES =====
const keys={};
let jc=0;
addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='ArrowUp'||e.code==='KeyW'||e.code==='Space'))jc++;keys[e.code]=1;unlock();if((e.code==='KeyQ'||e.code==='Tab')&&mode==='solo'){act^=1;A.ljc=B.ljc=jc;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=0});
const touch={l:0,r:0,j:0,g:0};
const dpad=$('dpad'),dptr=new Map();
function dupd(){touch.l=touch.r=0;const rc=dpad.getBoundingClientRect();for(const x of dptr.values()){if(x<rc.left+rc.width/2)touch.l=1;else touch.r=1}$('dl').classList.toggle('on',!!touch.l);$('dr').classList.toggle('on',!!touch.r)}
dpad.addEventListener('pointerdown',e=>{e.preventDefault();unlock();dpad.setPointerCapture(e.pointerId);dptr.set(e.pointerId,e.clientX);dupd()});
dpad.addEventListener('pointermove',e=>{if(dptr.has(e.pointerId)){dptr.set(e.pointerId,e.clientX);dupd()}});
['pointerup','pointercancel'].forEach(ev=>dpad.addEventListener(ev,e=>{dptr.delete(e.pointerId);dupd()}));
function hold(id,k){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();unlock();el.setPointerCapture(e.pointerId);if(k==='j')jc++;touch[k]=1;el.classList.add('on')});
  ['pointerup','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>{touch[k]=0;el.classList.remove('on')}))}
hold('bJ','j');hold('bG','g');
$('bSw').addEventListener('pointerdown',e=>{e.preventDefault();act^=1;A.ljc=B.ljc=jc;SFX.grip()});
function localIn(){return{l:touch.l||keys.ArrowLeft||keys.KeyA?1:0,r:touch.r||keys.ArrowRight||keys.KeyD?1:0,j:touch.j||keys.ArrowUp||keys.KeyW||keys.Space?1:0,g:touch.g||keys.ArrowDown||keys.KeyS||keys.ShiftLeft?1:0,jc}}
addEventListener('contextmenu',e=>e.preventDefault());
