// ===== PINGUINS =====
const BASE=["....kkkk....","...kbbbbk...","..kbbbbbbk..","..kbbwwewk..","..kbwwwwook.","..kssssssk..",".kbswwwwbk..",".kbbwwwwbk..",".kbbwwwwbk..","..kbwwwwk...","...kkkkk....","...oo..oo..."];
function frameRows(f){const r=BASE.slice();
  if(f==1)r[11]="..oo....oo..";
  if(f==2)r[11]="....oooo....";
  if(f==3){r[6]="kbbswwwwbbk.";r[11]="....oooo...."}
  if(f==4){r[8]="kbbbwwwwbbk.";r[3]="..kbbwwkwk.."}
  return r}
const PAL=[{b:'#3f74e6',s:'#ffd23f'},{b:'#ff6fae',s:'#5fe3c6'}];
const SPRITES=PAL.map(p=>{const col={k:'#1b1233',b:p.b,w:'#f6f2ff',o:'#ff9a2e',e:'#14102a',s:p.s};
  return[0,1,2,3,4].map(f=>{const rows=frameRows(f);return[0,1].map(fl=>{const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d');
    rows.forEach((row,y)=>{for(let x=0;x<12;x++){const ch=row[fl?11-x:x];if(ch!=='.'){g.fillStyle=col[ch];g.fillRect(x,y,1,1)}}});return c})})});

function mkP(i){return{i,x:0,y:0,vx:0,vy:0,w:8,h:9,face:i?-1:1,ground:false,surf:'.',anch:false,wallL:false,wallR:false,coy:0,jb:0,jh:false,jumping:false,tx:0,ty:0}}
const A=mkP(0),B=mkP(1),PL=[A,B];
let ropeL=ROPE_MAX,taut=false,cp=0,timer=0,won=false,flash=0,camY=0,camBottom=0,shownZone=0,act=0;
let mode='none';

function moveX(p,dx){
  p.x+=dx;const r0=Math.floor(p.y/T),r1=Math.floor((p.y+p.h-.01)/T);
  if(dx>0){const c=Math.floor((p.x+p.w-.01)/T);for(let r=r0;r<=r1;r++)if(SOLID(tileAt(c,r))){p.x=c*T-p.w;p.vx=0;return}}
  else if(dx<0){const c=Math.floor(p.x/T);for(let r=r0;r<=r1;r++)if(SOLID(tileAt(c,r))){p.x=(c+1)*T;p.vx=0;return}}
}
function moveY(p,dy){
  const ob=p.y+p.h;p.y+=dy;const c0=Math.floor(p.x/T),c1=Math.floor((p.x+p.w-.01)/T);
  if(dy>0){const r=Math.floor((p.y+p.h-.01)/T);
    for(let c=c0;c<=c1;c++){const t=tileAt(c,r);if(SOLID(t)||(ONEWAY(t)&&ob<=r*T+.01)){p.y=r*T-p.h;p.vy=0;p.lc=c;p.lr=r;return t}}}
  else if(dy<0){const r=Math.floor(p.y/T);for(let c=c0;c<=c1;c++)if(SOLID(tileAt(c,r))){p.y=(r+1)*T;p.vy=0;return'ceil'}}
  return null;
}
function push(p,dx,dy){const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/3));for(let i=0;i<n;i++){moveX(p,dx/n);moveY(p,dy/n)}}
function contacts(p){
  const b=p.y+p.h,r=Math.floor((b+.5)/T),c0=Math.floor(p.x/T),c1=Math.floor((p.x+p.w-.01)/T);
  p.ground=false;
  if(Math.abs(b-r*T)<.6&&p.vy>=0)for(let c=c0;c<=c1;c++){const t=tileAt(c,r);if(SOLID(t)||ONEWAY(t)){p.ground=true;p.surf=t;break}}
  const r0=Math.floor(p.y/T),r1=Math.floor((p.y+p.h-.01)/T),cl=Math.floor((p.x-.6)/T),cr=Math.floor((p.x+p.w+.6)/T);
  p.wallL=p.wallR=false;for(let r2=r0;r2<=r1;r2++){if(SOLID(tileAt(cl,r2)))p.wallL=true;if(SOLID(tileAt(cr,r2)))p.wallR=true}
}
function stepP(p,inp,hang,dt){
  const pressed=inp.jc!==undefined&&inp.jc!==p.ljc;if(inp.jc!==undefined)p.ljc=inp.jc;
  if(inp.g){if(!p.anch&&(p.ground||p.wallL||p.wallR)){p.anch=true;p.vx=p.vy=0;evt('grip',p.i)}}else p.anch=false;
  if(p.anch){p.jb=0;return}
  const mv=(inp.r?1:0)-(inp.l?1:0),ice=p.ground&&p.surf==='I';
  if(mv){const a=p.ground?(ice?500:2400):(hang?600:900),cap=hang?170:88;p.face=mv;if(p.vx*mv<cap){p.vx+=mv*a*dt;if(p.vx*mv>cap)p.vx=mv*cap}}
  if(p.ground&&!mv){const f=ice?150:2400,s=Math.sign(p.vx);p.vx-=s*f*dt;if(Math.sign(p.vx)!==s)p.vx=0}
  if(!p.ground)p.vx*=1-.5*dt;
  p.coy=p.ground?.09:p.coy-dt;
  if(pressed)p.jb=.12;else p.jb-=dt;
  if(p.jb>0&&p.coy>0){p.vy=-281;p.coy=0;p.jb=0;p.jumping=true;p.jt=0;evt('jump',p.i)}
  p.jt=(p.jt||0)+dt;
  if(!inp.j&&p.jumping&&p.jt>.08&&p.vy<-110)p.vy=-110;
  p.vy=Math.min(340,p.vy+GRAV*dt);
  moveX(p,p.vx*dt);
  const t=moveY(p,p.vy*dt);
  if(t&&t!=='ceil'){p.jumping=false;if(t==='B'){p.vy=-409;const s=SPR.find(s=>s.c===p.lc&&s.r===p.lr);if(s)s.t=.25;evt('spring',p.i,SPR.indexOf(s))}}
}
function solveRope(only){
  taut=false;
  for(let it=0;it<2;it++){
    const ax=A.x+4,ay=A.y+4.5,bx=B.x+4,by=B.y+4.5,dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);
    if(d>=ropeL-1)taut=true;
    if(d<=ropeL||d===0)return;
    const nx=dx/d,ny=dy/d,ex=d-ropeL;
    let wa=A.anch?0:(B.anch?1:.5),wb=B.anch?0:(A.anch?1:.5);
    if(only){if(only!==A)wa=0;if(only!==B)wb=0}
    if(!wa&&!wb)return;
    if(wa)push(A,nx*ex*wa,ny*ex*wa);if(wb)push(B,-nx*ex*wb,-ny*ex*wb);
    const rv=(B.vx-A.vx)*nx+(B.vy-A.vy)*ny;
    if(rv>0){A.vx+=nx*rv*wa;A.vy+=ny*rv*wa;B.vx-=nx*rv*wb;B.vy-=ny*rv*wb}
    if(only)return;
  }
}
const isHang=(p,o)=>!p.ground&&!p.anch&&o.anch&&taut;
function respawn(){const c=CPS[cp];PL.forEach(p=>{p.vx=p.vy=0;p.anch=false;p.jumping=false;p.y=c.y-p.h-.01;if(mode!=='solo')p.has=false});A.x=c.x-11;B.x=c.x+3;A.face=1;B.face=-1;ropeL=ROPE_MAX}
function checks(p){
  const c0=Math.floor(p.x/T),c1=Math.floor((p.x+p.w-.01)/T),r0=Math.floor(p.y/T),r1=Math.floor((p.y+p.h-.01)/T);
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(tileAt(c,r)==='^'&&p.y+p.h>r*T+5){respawn();flash=1;evt('hit',p.i,cp);return}
  const cx=p.x+4,cy=p.y+4.5;
  FISH.forEach((f,i)=>{if(!f.got&&Math.abs(cx-f.x)<7&&Math.abs(cy-f.y)<8){f.got=true;evt('fish',p.i,i)}});
  for(let i=cp+1;i<CPS.length;i++){const c=CPS[i];if(p.ground&&Math.abs(cx-c.x)<16&&Math.abs(p.y+p.h-c.y)<2){cp=i;evt('cp',p.i,i)}}
}
const GRIP={l:0,r:0,j:0,g:1};
let remClimb=false,myClimb=false;
const ME=()=>mode==='guest'?B:A;
function remoteFollow(p,dt){
  if(!p.has)return;
  const age=Math.min(.12,(performance.now()-p.rt)/1000),px=p.tx+p.rvx*age,py=p.ty+(p.rg?0:p.rvy*age);
  if(Math.abs(px-p.x)>40||Math.abs(py-p.y)>40){p.x=px;p.y=py}else{const k=Math.min(1,dt*15);p.x+=(px-p.x)*k;p.y+=(py-p.y)*k}
  p.vx=p.rvx;p.vy=p.rvy;
}
const onTop=p=>Math.abs(p.y+p.h-SUMMIT_Y)<3&&(p.ground||p.rg);
function sim(dt){
  if(won)return;
  timer+=dt;
  const li=localIn();let climb;
  contacts(A);contacts(B);
  if(mode==='solo'){
    const ia=act==0?li:GRIP,ib=act==1?li:GRIP,hA=isHang(A,B),hB=isHang(B,A);
    stepP(A,ia,hA,dt);stepP(B,ib,hB,dt);climb=(hA&&ia.j)||(hB&&ib.j);
  }else{
    const me=ME(),ot=PL[1-me.i];remoteFollow(ot,dt);
    const h=isHang(me,ot);stepP(me,li,h,dt);myClimb=!!(h&&li.j);climb=myClimb||remClimb;
  }
  if(climb)ropeL=Math.max(16,ropeL-55*dt);else ropeL=Math.min(ROPE_MAX,ropeL+40*dt);
  solveRope(mode==='solo'?null:ME());
  if(mode==='solo'){checks(A);checks(B)}else checks(ME());
  SPR.forEach(s=>{if(s.t>0)s.t-=dt});
  contacts(A);contacts(B);
  if(mode!=='guest'&&onTop(A)&&onTop(B)){won=true;evt('win',0,Math.floor(timer));showWin(Math.floor(timer))}
}
function resetGame(){if(window.fxReset)setTimeout(fxReset,0);FISH.forEach(f=>f.got=false);cp=0;timer=0;won=false;flash=0;shownZone=0;act=0;respawn();camY=camBottom}
