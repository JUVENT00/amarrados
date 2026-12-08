// ===== FASE =====
let MAP,ROWS,FISH,CPS,SPR,SUMMIT_H,SUMMIT_Y;
function gen(){
  const R=rng(SEED),ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const P=[];let cur={h:0,x0:1,x1:16,spL:0,spR:0},lastDir=1,lastCp=0,sprN=false,h=0;
  while(true){
    const z=Math.min(3,Math.floor(h/TARGET*4));
    const step=sprN?ri(4,5):(R()<.45?2:3),nh=h+step;
    if(nh>TARGET)break;
    const isCp=nh-lastCp>=38&&nh<TARGET-6;
    const w=isCp?6:(z==3?ri(3,4):ri(4,6)),gap=ri(1,sprN?3:4);
    let dir=-lastDir,x0=-1,x1=-1;
    for(let k=0;k<2;k++){
      const room=dir>0?16-cur.x1:cur.x0-1;
      let g=Math.min(gap,Math.max(1,room-3));
      if((dir>0&&cur.spR)||(dir<0&&cur.spL))g=1;
      const ww=Math.min(w,room-g);
      if(ww>=3){if(dir>0){x0=cur.x1+g;x1=x0+ww-1}else{x1=cur.x0-g;x0=x1-ww+1}break}
      dir=-dir;
    }
    if(x0<0){x0=cur.x0<8?11:2;x1=x0+3;dir=x0>cur.x0?1:-1}
    if(cur.wantSpr){cur.spr=x0>cur.x1?cur.x1:cur.x0;if(cur.fish===cur.spr)cur.fish=-1}
    const type=isCp?'#':z==0?(R()<.8?'=':'#'):z==1?(R()<.65?'I':'='):z==2?(R()<.7?'=':'#'):(R()<.4?'I':(R()<.5?'#':'='));
    const pl={h:nh,x0,x1,type,sp:[],spr:-1,fish:-1,cp:isCp,cpx:(x0+x1)>>1,spL:0,spR:0};
    sprN=false;
    const far=dir>0?x1:x0,fd=dir>0?-1:1;
    if(!isCp){
      if(z>=2&&x1-x0>=4&&R()<.45){pl.sp.push(far);if(R()<.5)pl.sp.push(far+fd);if(dir>0)pl.spR=1;else pl.spL=1}
      else if(z>=1&&R()<.22&&nh<TARGET-10){pl.wantSpr=true;sprN=true}
      if(R()<.38){const c=[];for(let x=x0;x<=x1;x++)if(!pl.sp.includes(x))c.push(x);pl.fish=c[ri(0,c.length-1)]}
    }else lastCp=nh;
    P.push(pl);cur=pl;lastDir=dir;h=nh;
  }
  SUMMIT_H=h+3;ROWS=SUMMIT_H+12;
  MAP=[];for(let r=0;r<ROWS;r++){const row=new Array(COLS).fill('.');row[0]=row[COLS-1]='#';MAP.push(row)}
  MAP[ROWS-1].fill('#');
  const set=(hh,x,c)=>{MAP[ROWS-1-hh][x]=c};
  FISH=[];CPS=[{x:5*T,y:(ROWS-1)*T}];SPR=[];
  for(const p of P){
    for(let x=p.x0;x<=p.x1;x++)set(p.h,x,p.type);
    for(const x of p.sp)set(p.h+1,x,'^');
    if(p.spr>=0){set(p.h,p.spr,'B');SPR.push({c:p.spr,r:ROWS-1-p.h,t:0})}
    if(p.fish>=0)FISH.push({x:p.fish*T+5,y:(ROWS-1-p.h)*T-6,got:false});
    if(p.cp)CPS.push({x:p.cpx*T+5,y:(ROWS-1-p.h)*T});
  }
  for(let x=1;x<=16;x++)set(SUMMIT_H,x,'=');
  SUMMIT_Y=(ROWS-1-SUMMIT_H)*T;
}
function tileAt(c,r){if(c<0||c>=COLS)return'#';if(r<0)return'.';if(r>=ROWS)return'#';return MAP[r][c]}
const SOLID=t=>t==='#',ONEWAY=t=>t==='='||t==='I'||t==='B';

// ===== DESENHO DA FASE (pré-renderizada, leve) =====
let lvl,mt;
function prerender(){
  lvl=document.createElement('canvas');lvl.width=COLS*T;lvl.height=ROWS*T;const g=lvl.getContext('2d');
  const R=rng(777),px=(x,y,c)=>{g.fillStyle=c;g.fillRect(x,y,1,1)},rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const t=MAP[r][c],x=c*T,y=r*T;
    if(t==='#'){
      rect(x,y,T,T,'#3a2050');
      for(let i=0;i<7;i++)px(x+(R()*T|0),y+(R()*T|0),'#53306c');
      for(let i=0;i<4;i++)px(x+(R()*T|0),y+(R()*T|0),'#26123a');
      if(tileAt(c-1,r)!=='#')rect(x,y,1,T,'#5d3a7a');
      if(tileAt(c+1,r)!=='#')rect(x+T-1,y,1,T,'#22102f');
      if(tileAt(c,r+1)!=='#'&&r<ROWS-1){rect(x,y+T-1,T,1,'#22102f');if((c+r)%3==0){px(x+4,y+T,'#cfe4ff');px(x+4,y+T+1,'#cfe4ff')}}
      if(tileAt(c,r-1)!=='#'){rect(x,y,T,3,'#f3f5ff');rect(x,y+3,T,1,'#b9c4f2');for(let i=0;i<T;i+=3)px(x+i+((c+r)%2),y+3,'#f3f5ff');px(x+(R()*T|0),y,'#ffffff')}
    }else if(t==='='||t==='B'){
      rect(x,y,T,5,'#8f522c');rect(x,y,T,1,'#c27b45');rect(x,y+4,T,1,'#5a2f17');rect(x+(c%2?3:7),y+1,1,3,'#6a3a1d');
      for(let i=0;i<3;i++)px(x+(R()*T|0),y,'#f3f5ff');
      if(!ONEWAY(tileAt(c-1,r))){rect(x,y,1,5,'#5a2f17');rect(x+1,y+5,1,2,'#6a3a1d')}
      if(!ONEWAY(tileAt(c+1,r))){rect(x+T-1,y,1,5,'#5a2f17');rect(x+T-2,y+5,1,2,'#6a3a1d')}
    }else if(t==='I'){
      rect(x,y,T,6,'#86d3ff');rect(x,y,T,1,'#e9fbff');rect(x,y+5,T,1,'#4b9fd6');
      px(x+2+(c%5),y+2,'#fff');px(x+3+(c%5),y+3,'#fff');
      if(c%2){rect(x+5,y+6,1,2,'#86d3ff');px(x+5,y+8,'#cfefff')}
    }else if(t==='^'){
      for(let k=0;k<2;k++){const bx=x+k*5;for(let j=0;j<6;j++){const hw=j>>1;rect(bx+2-hw,y+4+j,1+hw*2,1,j<1?'#ffffff':'#d6e2ff');px(bx+2+hw,y+4+j,'#8fa6d9')}}
    }
  }
  mt=document.createElement('canvas');mt.width=320;mt.height=170;const m=mt.getContext('2d');
  const layer=(col,snow,base,amp,n,seed)=>{
    const Rm=rng(seed),pts=[];
    for(let i=0;i<=n*2;i++)pts.push([i*320/(n*2),i%2?base-amp*(.55+.45*Rm()):base-amp*.18*Rm()]);
    m.fillStyle=col;m.beginPath();m.moveTo(0,170);pts.forEach(p=>m.lineTo(p[0],p[1]));m.lineTo(320,170);m.fill();
    m.fillStyle=snow;
    for(let i=1;i<pts.length-1;i+=2){const[a,b]=pts[i],[lx,ly]=pts[i-1],[rx,ry]=pts[i+1],f=.3;
      m.beginPath();m.moveTo(a,b);m.lineTo(a+(rx-a)*f,b+(ry-b)*f);m.lineTo(a+(rx-a)*f*.4,b+(ry-b)*f*.75);m.lineTo(a,b+(ry-b)*f*.95);m.lineTo(a+(lx-a)*f*.5,b+(ly-b)*f*.7);m.lineTo(a+(lx-a)*f,b+(ly-b)*f);m.fill()}
  };
  layer('#7c5ec8','#efe4ff',110,85,3,11);layer('#51399a','#d2c4ff',140,70,4,23);layer('#2f2168','#a99be8',168,38,5,37);
}
