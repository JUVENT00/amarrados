// ===== EFEITOS (partículas e animações, usados no 2D e no 3D) =====
// Partículas ficam em coordenadas do mundo (px). Cada visual desenha do seu jeito.
const PART=[],PMAX=110;
function emit(x,y,n,col,spd,up,life,sz){
  for(let i=0;i<n&&PART.length<PMAX;i++){const a=Math.random()*Math.PI*2,s=spd*(.4+Math.random()*.6);
    PART.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.5-up*(.5+Math.random()*.5),l:life*(.6+Math.random()*.4),ml:life,c:col,s:sz||1,z:(Math.random()-.5)*1.4})}
}
const FXS={pg:[true,true],fish:null,cp:0,fl:0};
function fxReset(){PART.length=0;FXS.fish=null;FXS.cp=cp;FXS.pg=[true,true]}
function fxTick(dt){
  if(mode==='none'&&!PART.length)return;
  PL.forEach((p,i)=>{const g=p.ground||p.rg;
    if(g&&!FXS.pg[i]){emit(p.x+4,p.y+p.h,7,'#ffffff',34,12,.45);p.sq=.3}          // poeira de neve ao cair
    if(!g&&FXS.pg[i]&&p.vy<-50){emit(p.x+4,p.y+p.h,4,'#dfe8ff',22,0,.3);p.st=.22} // pulo
    if(g&&Math.abs(p.vx)>40&&Math.random()<dt*9)emit(p.x+4,p.y+p.h,1,'#f3f5ff',12,8,.35); // passinhos
    if(Math.abs(p.vx)>20&&Math.random()<dt*14){const tc=trailCol(i);if(tc)emit(p.x+4,p.y+4,1,tc,14,4,.7,2)} // efeito da lojinha
    FXS.pg[i]=g;p.sq=Math.max(0,(p.sq||0)-dt);p.st=Math.max(0,(p.st||0)-dt)});
  if(!FXS.fish)FXS.fish=FISH.map(f=>f.got);
  FISH.forEach((f,i)=>{if(f.got&&!FXS.fish[i])emit(f.x,f.y,14,'#ffd23f',65,25,.6);FXS.fish[i]=f.got});
  if(cp>FXS.cp){const c=CPS[cp];['#ff6fae','#3f74e6','#ffd23f','#5fe3c6'].forEach(col=>emit(c.x,c.y-14,7,col,75,55,1.2))}
  FXS.cp=cp;
  if(flash>.95&&FXS.fl<=.95)PL.forEach(p=>emit(p.x+4,p.y+4,10,'#ffffff',55,12,.6));
  FXS.fl=flash;
  SPR.forEach(s=>{if(s.t>0&&!s.fx){emit(s.c*T+5,s.r*T,9,'#ff9cc6',55,35,.5);s.fx=1}if(s.t<=0)s.fx=0});
  if(won&&Math.random()<dt*14)emit(90+(Math.random()-.5)*120,SUMMIT_Y-60,1,['#ff6fae','#3f74e6','#ffd23f','#5fe3c6'][Math.random()*4|0],30,0,2.2,2);
  for(let i=PART.length-1;i>=0;i--){const q=PART[i];q.l-=dt;if(q.l<=0){PART.splice(i,1);continue}
    q.vy+=120*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-2*dt}
}
