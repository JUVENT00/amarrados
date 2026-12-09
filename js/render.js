// ===== RENDER =====
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')+')'};
const STARS=Array.from({length:34},(_,i)=>({x:(i*53)%320,y:(i*97)%200,p:i*.7}));
const SNOW=Array.from({length:40},()=>({x:Math.random()*W,y:Math.random()*H,v:8+Math.random()*14,s:Math.random()<.3?2:1,o:Math.random()*6}));
let tNow=0;
const PEIXE=pxSprite(["....oooo..","oo.oyyyyo.","oyoyyyyyko","oyyyyywyyo","oyoyYYYyyo","oo.oYYYYo.","....oooo.."],{o:'#9a3a14',y:'#ffc23a',Y:'#f08a1c',k:'#1d1634',w:'#ffffff'});
function frameOf(p){const st=p.anch?'grab':(!p.ground&&!p.rg)?(p.vy<0?'jump':'fall'):Math.abs(p.vx)>10?'walk':(p.feliz>0?'happy':'idle');return petAnimFr(st,tNow,p.i)}
function render(dt){
  tNow+=dt;
  const maxCam=ROWS*T-H,prog=Math.max(0,Math.min(1,1-camY/maxCam)),cy=Math.round(camY);
  if(!mt||mt.ww!==W||!skyM||skyM.height!==H*4)fundoMontanha();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(skyM,0,Math.round((skyM.height-H)*(1-prog)),W,H,0,0,W,H);
  if(prog>.3)STARS.forEach(s=>{const a=Math.sin(tNow*2+s.p);if(a>.6){ctx.fillStyle='#ffffff';ctx.fillRect(s.x%W,s.y,1,1)}});
  ctx.drawImage(mt,Math.round((W-mt.width)/2),Math.round(H-150+(camBottom-camY)*.05));
  const ox=Math.round((W-COLS*T)/2);if(PAREDE)ctx.drawImage(PAREDE,0,cy,PAREDE.width,H,ox-PAR_M,0,PAREDE.width,H);ctx.drawImage(lvl,0,cy,COLS*T,H,ox,0,COLS*T,H);
  ctx.save();ctx.translate(ox,0);
  // molas: molinha de metal com almofada rosa
  SPR.forEach(s=>{const x=s.c*T,y=s.r*T-cy;if(y<-12||y>H)return;const k=s.t>0?2:0;
    for(let j=0;j<3-k/2;j++){pRect(ctx,x+2,y-1-j*2,6,1,j%2?CP.g2:CP.g1)}
    pRect(ctx,x+1,y-7+k,8,2,CP.pk2);pRect(ctx,x+1,y-7+k,8,1,CP.pk0);pRect(ctx,x+1,y-5+k,8,1,CP.pk3);pPix(ctx,x+2,y-7+k,'#ffffff')});
  // peixinhos dourados (balançam e brilham)
  FISH.forEach((f,i)=>{if(f.got)return;const x=Math.round(f.x-5),y=Math.round(f.y-cy+Math.sin(tNow*3+f.x)*1.5)-3;if(y<-10||y>H)return;
    ctx.drawImage(PEIXE,x,y);if(Math.floor(tNow*4+i)%6===0){pPix(ctx,x+2,y-2,'#ffffff');pPix(ctx,x+1,y-1,'#ffffff');pPix(ctx,x+3,y-1,'#ffffff')}});
  // bandeirinhas de checkpoint
  CPS.forEach((c,i)=>{if(!i)return;const x=c.x,y=c.y-cy;if(y<-20||y>H+5)return;pRect(ctx,x,y-14,1,14,CP.g1);pPix(ctx,x,y-15,CP.y1);const w=Math.floor(tNow*4)%2;
    const on=i<=cp,fc=on?CP.y1:CP.g2,fd=on?CP.y3:CP.g3;pRect(ctx,x+1,y-14,6,4,fc);pRect(ctx,x+1,y-11,6,1,fd);pRect(ctx,x+7,y-13+w,1,2,fc);if(on)pPix(ctx,x+3,y-13,'#ffffff')});
  {const x=89,y=SUMMIT_Y-cy;if(y>-30&&y<H+5){pRect(ctx,x,y-24,1,24,'#ffffff');pRect(ctx,x+1,y-24,1,24,CP.g1);const w=Math.floor(tNow*4)%2;
    pRect(ctx,x+2,y-23,10,4,CP.blu1);pRect(ctx,x+2,y-19,10+w,4,CP.pk2);pRect(ctx,x+2,y-23,10,1,CP.blu0);pRect(ctx,x+2,y-16,10+w,1,CP.pk3);
    pRect(ctx,x-1,y-27,3,3,CP.y1);pPix(ctx,x,y-28,CP.y1);pPix(ctx,x-2,y-26,CP.y1);pPix(ctx,x+2,y-26,CP.y1)}}
  // corda
  const ax=A.x+4,ay=A.y+1-cy,bx=B.x+4,by=B.y+1-cy,d=Math.hypot(bx-ax,by-ay),sag=Math.max(0,ropeL-d)*.55,mx=(ax+bx)/2,my=(ay+by)/2+sag,n=Math.max(8,Math.ceil(d/1.2+sag));
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=u*u*ax+2*u*t*mx+t*t*bx,y=u*u*ay+2*u*t*my+t*t*by;ctx.fillStyle=cordaSombra(COSP[0].rope);ctx.fillRect(Math.round(x),Math.round(y)+1,1,1);ctx.fillStyle=cordaCor(COSP[0].rope,i);ctx.fillRect(Math.round(x),Math.round(y),1,1)}
  // pinguins
  const me=mode==='host'?0:mode==='guest'?1:mode==='solo'?act:-1;
  PART.forEach(q=>{ctx.globalAlpha=Math.min(1,q.l/q.ml*1.5);ctx.fillStyle=q.c;const s=q.s>1?2:1;ctx.fillRect(Math.round(q.x),Math.round(q.y-cy),s,s)});ctx.globalAlpha=1;
  PL.forEach(p=>{const sq=(p.sq||0)*1.2-(p.st||0),w=Math.round(FW*(1+sq*.4)),h=Math.round(FH*(1-sq*.4)),x=Math.round(p.x+4-w/2),y=Math.round(p.y+p.h-h-cy)+1;ctx.drawImage(SPRITES[p.i][frameOf(p)][p.face>0?0:1],x,y,w,h);
    if(p.i===me&&Math.floor(tNow*3)%2){const ax=x+Math.floor(w/2);ctx.fillStyle='#fff';ctx.fillRect(ax-2,y-1,5,1);ctx.fillRect(ax-1,y,3,1);ctx.fillRect(ax,y+1,1,1)}});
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
