// ===== VIDA NA VILA: passarinhos, pegadas na neve, rastro do trenó, efeito da lojinha, estrela cadente e brilhinhos =====
// Tudo leve: poucas coisas, desenhadas com pixel inteiro, e nada disso existe no gráfico LEVE (só as pegadas).
// Posições em coordenada do mundo (x da vila, y em relação ao chão), então girar o celular não bagunça nada.
const PEGADAS=[],AVES=[],ESTCAD={t:6,on:0,x:0,y:0},GLINT=Array.from({length:44},(_,i)=>({x:(i*733+57)%1920,ry:9+((i*37)%31),p:i*1.37}));
// passarinho vermelho (cardeal), olhando pra direita: parado, bicando e voando com a asa pra cima e pra baixo
const AVE_PAL={R:'#ec4a60',D:'#a8283c',B:'#ffb0a8',y:'#ffb347',k:'#1d1634',o:'#3a1020'};
const AVE_FR={
  para:["..RR...",".RRRR..",".RRkRy.","DRRRR..","DDBBR..",".RBBR..","..k.k.."],
  bica:[".......","..RR...",".RRRR..","DRRRkRy","DDBBRR.",".RBBR..","..k.k.."],
  sobe:["D......","DD.....",".DDRR..","DRRRkRy","DRRBRR.","..RBB..","......."],
  desce:[".......","...RR..","..RRkRy","DRRRRR.","DDDBR..","DD.....","D......"]};
const AVE_SPR={};
function aveSpr(k,dir){const c=k+dir;if(AVE_SPR[c])return AVE_SPR[c];const r=AVE_FR[k],G=gGrid(r[0].length+2,r.length+2);gStamp(G,r,1,1);gOutline(G,'o',['k']);
  return AVE_SPR[c]=gCanvas(G,AVE_PAL,dir<0)}
function aveNova(longeDe){const a={ry:12+Math.random()*26,f:Math.random()<.5?1:-1,st:'chao',t:Math.random()*2,z:0,vx:0,vz:0,bica:0,fr:0};
  // nasce longe da câmera (ninguém vê ele aparecendo do nada)
  for(let k=0;k<20;k++){a.x=40+Math.random()*(WW-80);if(longeDe==null||Math.abs(a.x-longeDe)>W*.6+30)break}
  return a}
function vidaTick(dt,cam){
  const LT=laneTop(),centro=cam+W/2;
  // pegadas e trilho do trenó
  HP.forEach((q,i)=>{if(mode!=='solo'&&scene==='hub'&&i!==myIdx()&&!q.has)return;
    if(q.z<=0&&q.mv){const d=Math.abs(q.x-(q.pgx==null?1e9:q.pgx))+Math.abs(q.y-(q.pgy||0));
      if(d>(q.mv===3?3:6)){q.pgx=q.x;q.pgy=q.y;q.pe=(q.pe||0)^1;PEGADAS.push({x:Math.round(q.x+(q.mv===3?-q.face*6:0)),ry:Math.round(q.y-LT)+(q.mv===3?0:q.pe?1:-1),l:q.mv===3?4:8,k:q.mv===3?1:0});if(PEGADAS.length>140)PEGADAS.shift()}}
    // efeito da lojinha (estrelas, corações, aurora...) saindo do bicho quando anda
    if(!LEVE()&&q.mv&&COSP[i]&&TRAIL_COL[COSP[i].trail]&&Math.random()<dt*16){const c=trailCol(i);HPART.push({x:q.x-q.face*5+(Math.random()-.5)*4,y:q.y-6-Math.random()*10-q.z,vx:-q.face*(8+Math.random()*10),vy:-8-Math.random()*10,l:.75,c,s:2})}});
  for(let i=PEGADAS.length-1;i>=0;i--){if((PEGADAS[i].l-=dt)<=0)PEGADAS.splice(i,1)}
  if(LEVE())return;
  // passarinhos: ciscam, pulam e voam quando alguém chega perto
  if(!AVES.length)for(let i=0;i<6;i++){AVES.push(aveNova(centro))}
  AVES.forEach((a,n)=>{a.t-=dt;a.bica=Math.max(0,a.bica-dt);
    if(a.st==='chao'){
      a.vz-=300*dt;a.z=Math.max(0,a.z+a.vz*dt);if(a.z===0)a.vz=0;
      if(a.t<=0){a.t=.6+Math.random()*2.2;const r=Math.random();if(r<.4)a.bica=.35;else if(r<.7){a.vz=55;a.x+=a.f*3}else a.f*=-1}
      const perto=HP.some(q=>Math.abs(q.x-a.x)<30&&Math.abs(q.y-LT-a.ry)<16&&(mode==='solo'||scene!=='hub'||q===HP[myIdx()]||q.has));
      if(perto){a.st='voa';const q=HP.reduce((m,q)=>Math.abs(q.x-a.x)<Math.abs(m.x-a.x)?q:m);a.f=a.x>=q.x?1:-1;a.vx=a.f*(70+Math.random()*40);a.vz=70+Math.random()*40;if(Math.abs(a.x-centro)<W/2)SFX.pio&&SFX.pio()}}
    else if(a.st==='voa'){a.x+=a.vx*dt;a.z+=a.vz*dt;a.vz=Math.max(26,a.vz-40*dt);a.fr+=dt*14;
      if(a.z>LT+20||a.x<-20||a.x>WW+20||Math.abs(a.x-centro)>W/2+40){a.st='fora';a.t=5+Math.random()*9}}
    else if(a.t<=0)Object.assign(a,aveNova(centro))});
  // estrela cadente de vez em quando (só de noite)
  if(MW.ck==='noite'){ESTCAD.t-=dt;if(ESTCAD.t<=0&&!ESTCAD.on){ESTCAD.on=1;ESTCAD.k=0;ESTCAD.x=W*(.25+Math.random()*.7);ESTCAD.y=6+Math.random()*30;ESTCAD.t=7+Math.random()*9}
    if(ESTCAD.on){ESTCAD.k+=dt;ESTCAD.x-=120*dt;ESTCAD.y+=55*dt;if(ESTCAD.k>.7)ESTCAD.on=0}}}
// chão: pegadas e brilhinhos na neve (antes dos bichos)
function vidaChao(g,cam){const LT=laneTop();
  PEGADAS.forEach(p=>{const x=p.x-cam;if(x<-2||x>W+2)return;g.globalAlpha=Math.min(1,p.l/2)*(p.k?.5:.75);
    if(p.k){pRect(g,x-2,LT+p.ry-2,3,1,CP.s3);pRect(g,x-2,LT+p.ry+2,3,1,CP.s3)}else{pPix(g,x,LT+p.ry,CP.s3);pPix(g,x+1,LT+p.ry,CP.s2)}});
  g.globalAlpha=1;if(LEVE())return;
  GLINT.forEach(s=>{const x=s.x-cam;if(x<0||x>W)return;const a=Math.sin(tNow*1.7+s.p);if(a>.93){const y=LT+s.ry;pPix(g,x,y,'#ffffff');if(a>.98){pPix(g,x-1,y,'#ffffffaa');pPix(g,x+1,y,'#ffffffaa');pPix(g,x,y-1,'#ffffffaa');pPix(g,x,y+1,'#ffffffaa')}}})}
// passarinhos que estão atrás (y menor) ou na frente dos bichos: quem desenha é a lista de profundidade do renderMundo
function aveDesenha(g,a,cam){const LT=laneTop(),x=Math.round(a.x-cam),y=Math.round(LT+a.ry-a.z);if(x<-10||x>W+10)return;
  if(a.z<30){g.globalAlpha=.22;pRect(g,x-2,LT+a.ry,5,1,'#1d1634');g.globalAlpha=1}
  const k=a.st==='voa'?(Math.floor(a.fr)%2?'sobe':'desce'):a.bica>0?'bica':'para',s=aveSpr(k,a.f);g.drawImage(s,x-4,y-s.height+1)}
function estrelaCadente(g){if(!ESTCAD.on)return;const x=Math.round(ESTCAD.x),y=Math.round(ESTCAD.y),a=1-ESTCAD.k/.7;
  for(let i=0;i<8;i++){g.globalAlpha=a*(1-i/8);pPix(g,x+i*2,y-Math.round(i*.9),i<2?'#ffffff':'#c8d4ff')}g.globalAlpha=1}
