// ===== RENDER =====
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')+')'};
const STARS=Array.from({length:34},(_,i)=>({x:(i*53)%320,y:(i*97)%200,p:i*.7}));
const SNOW=Array.from({length:40},()=>({x:Math.random()*W,y:Math.random()*H,v:8+Math.random()*14,s:Math.random()<.3?2:1,o:Math.random()*6}));
let tNow=0;
function frameOf(p){if(p.anch)return 4;if(!p.ground)return 3;if(Math.abs(p.vx)>10)return(Math.floor(tNow*8)%2)?1:2;return 0}
function render(dt){
  tNow+=dt;
  const maxCam=ROWS*T-H,prog=Math.max(0,Math.min(1,1-camY/maxCam)),cy=Math.round(camY);
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,mix('#3a2370','#06041a',prog));g.addColorStop(1,mix('#f39ac8','#3a2a80',prog));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const sa=Math.max(0,Math.min(1,(prog-.25)*1.6));
  if(sa>0){STARS.forEach(s=>{ctx.globalAlpha=sa*(.5+.5*Math.sin(tNow*2+s.p));ctx.fillStyle='#fff';ctx.fillRect(s.x-(320-W)/2,s.y,1,1)});
    ctx.globalAlpha=sa;ctx.fillStyle='#fff3d6';ctx.beginPath();ctx.arc(140,52,9,0,7);ctx.fill();ctx.fillStyle=mix('#3a2370','#06041a',prog);ctx.beginPath();ctx.arc(144,49,8,0,7);ctx.fill();ctx.globalAlpha=1}
  ctx.drawImage(mt,Math.round((W-320)/2),Math.round(H-170+(camBottom-camY)*.05));
  const ox=Math.round((W-COLS*T)/2);ctx.drawImage(lvl,0,cy,COLS*T,H,ox,0,COLS*T,H);
  ctx.save();ctx.translate(ox,0);
  // molas
  SPR.forEach(s=>{const x=s.c*T,y=s.r*T-cy;if(y<-10||y>H)return;const k=s.t>0?2:0;
    ctx.fillStyle='#ffe1c4';ctx.fillRect(x+3,y-2+k,4,3);ctx.fillStyle='#ff4f8b';ctx.fillRect(x+1,y-5+k,8,3);ctx.fillRect(x+2,y-6+k,6,1);ctx.fillStyle='#fff';ctx.fillRect(x+3,y-5+k,1,1);ctx.fillRect(x+6,y-4+k,1,1)});
  // peixes
  FISH.forEach(f=>{if(f.got)return;const x=Math.round(f.x-4),y=Math.round(f.y-cy+Math.sin(tNow*3+f.x)*1.5)-2;if(y<-10||y>H)return;
    ctx.fillStyle='#ffb347';ctx.fillRect(x+1,y,5,3);ctx.fillRect(x,y+1,1,1);ctx.fillStyle='#ff8a2a';ctx.fillRect(x+6,y-1,2,1);ctx.fillRect(x+6,y+3,2,1);ctx.fillRect(x+6,y+1,1,1);ctx.fillStyle='#1b1233';ctx.fillRect(x+2,y+1,1,1)});
  // bandeiras
  CPS.forEach((c,i)=>{if(!i)return;const x=c.x,y=c.y-cy;if(y<-20||y>H+5)return;ctx.fillStyle='#e8e2ff';ctx.fillRect(x,y-13,1,13);const w=Math.floor(tNow*4)%2;ctx.fillStyle=i<=cp?'#ffd23f':'#8b84a8';ctx.fillRect(x+1,y-13,5,3);ctx.fillRect(x+1,y-10,3+w,1)});
  {const x=89,y=SUMMIT_Y-cy;if(y>-30&&y<H+5){ctx.fillStyle='#fff';ctx.fillRect(x,y-22,1,22);const w=Math.floor(tNow*4)%2;ctx.fillStyle='#3f74e6';ctx.fillRect(x+1,y-22,8,3);ctx.fillStyle='#ff6fae';ctx.fillRect(x+1,y-19,8+w,3);ctx.fillStyle='#ffd23f';ctx.fillRect(x-1,y-24,3,2)}}
  // corda
  const ax=A.x+4,ay=A.y+6-cy,bx=B.x+4,by=B.y+6-cy,d=Math.hypot(bx-ax,by-ay),sag=Math.max(0,ropeL-d)*.55,mx=(ax+bx)/2,my=(ay+by)/2+sag,n=Math.max(8,Math.ceil(d/1.2+sag));
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=u*u*ax+2*u*t*mx+t*t*bx,y=u*u*ay+2*u*t*my+t*t*by;ctx.fillStyle='#6b3a1f';ctx.fillRect(Math.round(x),Math.round(y)+1,1,1);ctx.fillStyle=COSP[0].rope;ctx.globalAlpha=(i%4<2)?1:.8;ctx.fillRect(Math.round(x),Math.round(y),1,1);ctx.globalAlpha=1}
  // pinguins
  const me=mode==='host'?0:mode==='guest'?1:mode==='solo'?act:-1;
  PART.forEach(q=>{ctx.globalAlpha=Math.min(1,q.l/q.ml*1.5);ctx.fillStyle=q.c;const s=q.s>1?2:1;ctx.fillRect(Math.round(q.x),Math.round(q.y-cy),s,s)});ctx.globalAlpha=1;
  PL.forEach(p=>{const sq=(p.sq||0)*1.2-(p.st||0),w=Math.round(12*(1+sq*.5)),h=Math.round(17*(1-sq*.5)),x=Math.round(p.x+4-w/2),y=Math.round(p.y+p.h-h-cy);ctx.drawImage(SPRITES[p.i][frameOf(p)][p.face>0?0:1],x,y,w,h);
    if(p.i===me&&Math.floor(tNow*3)%2){ctx.fillStyle='#fff';ctx.fillRect(x+4,y-5,5,1);ctx.fillRect(x+5,y-4,3,1);ctx.fillRect(x+6,y-3,1,1)}});
  ctx.restore();
  // neve
  SNOW.forEach(s=>{s.y+=s.v*dt;s.x+=Math.sin(tNow+s.o)*6*dt;if(s.y>H){s.y=-2;s.x=Math.random()*W}ctx.fillStyle='#ffffffcc';ctx.fillRect(Math.round(s.x),Math.round(s.y),s.s,s.s)});
  return zoneTick(dt);
}
function zoneTick(dt){
  if(flash>0){flash=Math.max(0,flash-dt*2.5)}$('flash').style.opacity=flash*.8;
  const hRows=Math.floor(((ROWS-1)*T-Math.max(A.y+A.h,B.y+B.h)*.5-Math.min(A.y+A.h,B.y+B.h)*.5)/T);
  const z=Math.min(3,Math.floor(Math.max(0,hRows)/TARGET*4));
  if(mode!=='none'&&z>shownZone){shownZone=z;banner(ZN[z],'ZONA '+(z+1))}
  return hRows;
}
let bTO;function banner(t,s){const b=$('banner');b.innerHTML='<small>'+s+'</small>'+t;b.style.opacity=1;clearTimeout(bTO);bTO=setTimeout(()=>b.style.opacity=0,2200)}
function cam(dt){const mid=(A.y+B.y)/2+4;let ty=mid-H*.42;ty=Math.max(0,Math.min(ROWS*T-H,ty));camY+=(ty-camY)*Math.min(1,dt*5)}
