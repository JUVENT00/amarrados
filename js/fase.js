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
  MAP=[];for(let r=0;r<ROWS;r++){const row=new Array(COLS).fill('.');MAP.push(row)}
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

// ===== DESENHO DA FASE (pré-desenhada uma vez, leve) =====
let lvl,mt;
function prerender(){
  lvl=document.createElement('canvas');lvl.width=COLS*T;lvl.height=ROWS*T;const g=lvl.getContext('2d');
  const R=rng(777),px=(x,y,c)=>{g.fillStyle=c;g.fillRect(x,y,1,1)},rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const isR=(c,r)=>tileAt(c,r)==='#',plat=t=>t==='='||t==='B';
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const t=MAP[r][c],x=c*T,y=r*T;
    if(t==='#'){
      // pedra lisa com pedrinhas e rachadura (luz de cima-esquerda)
      rect(x,y,T,T,CP.r2);
      for(let k=0;k<2;k++){const px2=x+1+(R()*7|0),py2=y+3+(R()*5|0);rect(px2,py2,2,1,CP.r1);rect(px2,py2+1,2,1,CP.r3)}
      if(R()<.5){let cx2=x+2+(R()*6|0),cy2=y+4;for(let j=0;j<3;j++){px(cx2,cy2+j,CP.r3);cx2+=R()<.5?1:-1}}
      if(isR(c,r-1)&&R()<.3)px(x+(R()*T|0),y+(R()*3|0),CP.r1);
      if(!isR(c-1,r)&&c>0)rect(x,y,1,T,CP.r1);
      if(!isR(c+1,r)&&c<COLS-1)rect(x+T-1,y,1,T,CP.r4);
      if(!isR(c,r+1)&&r<ROWS-1){rect(x,y+T-1,T,1,CP.r4);if((c*7+r)%3===0){rect(x+3,y+T,1,3,CP.i1);px(x+3,y+T+3,CP.i0)}if((c*5+r)%4===1){rect(x+7,y+T,1,2,CP.i1)}}
      if(!isR(c,r-1)){ // neve em cima
        rect(x,y,T,3,CP.s1);rect(x,y,T,1,CP.s0);for(let i=0;i<T;i++){const d=((c*13+i*7)%5===0)?2:((c+i)%3===0?1:0);rect(x+i,y+3,1,d,CP.s2);px(x+i,y+3+d,CP.s3)}
        if(!isR(c-1,r)){px(x,y,CP.s2);rect(x,y+1,1,3,CP.s2)}if(!isR(c+1,r)){rect(x+T-1,y+1,1,3,CP.s3)}
        px(x+(R()*T|0),y,CP.s0)}
    }else if(plat(t)){
      // tábua com pregos e neve fofinha por cima
      const L=!ONEWAY(tileAt(c-1,r)),Rt=!ONEWAY(tileAt(c+1,r));
      rect(x,y+2,T,4,CP.w2);rect(x,y+2,T,1,CP.w0);rect(x,y+3,T,1,CP.w1);rect(x,y+5,T,1,CP.w3);
      rect(x+((c%2)?4:8),y+3,1,2,CP.w3);px(x+((c%2)?2:6),y+3,CP.g1);
      rect(x,y,T,2,CP.s1);for(let i=0;i<T;i++)if((c*3+i)%4!==0)px(x+i,y,CP.s0);if((c+r)%2)px(x+5,y+2,CP.s1);
      if(L){px(x,y,'rgba(0,0,0,0)');g.clearRect(x,y,1,1);rect(x,y+2,1,4,CP.w3);rect(x+1,y+6,1,2,CP.w3);px(x+2,y+8,CP.w3)}
      if(Rt){g.clearRect(x+T-1,y,1,1);rect(x+T-1,y+2,1,4,CP.w3);rect(x+T-2,y+6,1,2,CP.w3);px(x+T-3,y+8,CP.w3)}
    }else if(t==='I'){
      // placa de gelo com brilho e pingentes
      rect(x,y,T,5,CP.i1);rect(x,y,T,1,CP.i0);rect(x,y+4,T,1,CP.i3);rect(x,y+3,T,1,CP.i2);
      px(x+1+(c%4),y+1,CP.i0);px(x+2+(c%4),y+2,CP.i0);px(x+6,y+1,'#ffffff');
      if(!ONEWAY(tileAt(c-1,r)))rect(x,y,1,5,CP.i2);if(!ONEWAY(tileAt(c+1,r)))rect(x+T-1,y,1,5,CP.i3);
      if(c%2){rect(x+4,y+5,1,3,CP.i1);px(x+4,y+8,CP.i0)}if(c%3===0){rect(x+8,y+5,1,2,CP.i2)}
    }else if(t==='^'){
      // cristais de gelo pontudos
      [[1,6],[5,7],[8,5]].forEach(([bx,hh],k)=>{for(let j=0;j<hh;j++){const hw=Math.floor(j/2.4);const yy=y+T-hh+j;
        rect(x+bx-hw,yy,hw*2+1,1,CP.i1);px(x+bx-hw,yy,j<2?'#ffffff':CP.i0);px(x+bx+hw,yy,CP.i3)}px(x+bx,y+T-hh,'#ffffff')});
      rect(x,y+T-1,T,1,CP.i3);
    }
  }
}
// fundo da montanha: serras e pinheiros (feito pra largura da tela; refaz se a tela mudar)
let skyM=null;
function fundoMontanha(){
  mt=document.createElement('canvas');mt.width=W+40;mt.height=170;mt.ww=W;const m=mt.getContext('2d');
  const Rm=rng(11);let xx=-20;while(xx<mt.width+40){const mw=80+Rm()*80,mh=70+Rm()*70;montanha(m,xx+mw/2,140,mw,mh,Math.floor(Rm()*999),'rgba(150,170,240,.25)');xx+=mw*.6}
  for(let x2=2;x2<mt.width;x2+=8+Rm()*12)pinheiro(m,x2,170-Rm()*12,16+Rm()*18,Math.floor(Rm()*9999));
  skyM=ceuMontanha()}
// céu do pé ao topo: dia lá embaixo, pôr do sol no meio, noite estrelada no cume
function ceuMontanha(){const h=H*4,c=document.createElement('canvas');c.width=W;c.height=h;const g=c.getContext('2d');
  pGradV(g,0,0,W,h,[[0,'#06051a'],[.22,'#1a1850'],[.38,'#5a3a96'],[.5,'#c25a98'],[.58,'#ff9a72'],[.66,'#ffd29a'],[.74,'#bfe4ff'],[1,'#4a9cf6']]);
  const R=rng(4);for(let i=0;i<W*h/260;i++){const y=R()*h*.5;if(R()<(1-y/(h*.5)))pPix(g,R()*W,y,R()<.2?'#ffffff':'#b8c0ff')}
  for(let b=0;b<2;b++){const cy=h*.1+b*12,col=['#3df0b0','#8a6cf0'][b];for(let x=0;x<W;x++){const y=Math.round(cy+Math.sin(x*.03+b)*9);for(let j=0;j<10;j++)if(BAYER[(y+j)&3][x&3]<9-j)pPix(g,x,y+j,col)}}
  return c}
