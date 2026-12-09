// ===== PISTA DE DANÇA (minigame de ritmo) =====
// As setas descem no ritmo da música do iglu (saem da própria melodia). Toca o botão da seta quando ela chega na linha.
// PERFEITO = 100, BOM = 50, e o combo soma bônus. Os dois bichos dançam no palco (e tropeçam quando erram).
const DC={notas:[],bg:null,me:null,ot:null,fimPasso:0,luz:[],ult:-1,spr:null};
const DC_INTRO=16,DC_VOLTAS=3,DC_PX=11,DC_COR=['#ff6fae','#3f74e6','#ffd23f','#ff6fae'],DC_ICON=['L','dn','up','R'];
const dcJog=()=>({pts:0,combo:0,max:0,perf:0,bom:0,err:0,tropeca:0,julga:'',jt:0,brilho:[0,0,0,0]});
function dcSetas(){const out=[];for(let l=0;l<4;l++){const rows=ICONS[DC_ICON[l]],cor=DC_COR[l],h=rows.length,w=rows[0].length,[c,g]=mkC(w*2+2,h*2+2),[e,ge]=mkC(w*2+2,h*2+2);
    const ton=rampa(cor);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rows[y][x]==='.')continue;pRect(g,x*2,y*2,4,4,ton.o);pRect(ge,x*2,y*2,4,4,'#1d1634')}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(rows[y][x]==='.')continue;const top=y===0||rows[y-1][x]==='.',lf=x===0||rows[y][x-1]==='.';pRect(g,x*2+1,y*2+1,2,2,top||lf?ton.r[0]:ton.r[2]);pRect(ge,x*2+1,y*2+1,2,2,'#4a3d80')}
    out.push({cheia:c,vazia:e})}return out}
function dcChart(){const s=SONGS.danca,L=s.lead,R=rng(MSEED||5),n=[];
  for(let lp=0;lp<DC_VOLTAS;lp++)for(let k=0;k<L.length;k++){const tk=L[k];if(tk==='.'||tk==='-')continue;if(lp===0&&k%2)continue;
    const f=freqDe(tk),midi=Math.round(69+12*Math.log2(f/440)),l=((midi%4)+4)%4,st=DC_INTRO+lp*L.length+k;n.push({s:st,l,ok:0});
    if(lp>=2&&k%8===0&&R()<.6)n.push({s:st,l:(l+2)%4,ok:0})}
  return n}
function dcStart(){mgStart('dance',60,{cls:'danca'});MJ.cd=0;DC.relogio=0;
  DC.notas=dcChart();DC.me=dcJog();DC.ot=dcJog();DC.ult=-1;DC.fimPasso=DC_INTRO+DC_VOLTAS*SONGS.danca.lead.length+6;DC.vistos=[0,0,0,0];
  if(!DC.spr)DC.spr=dcSetas();MPART.length=0;MTXT.length=0;tocar('danca',true);GIN.sc.forEach((v,i)=>DC.vistos[i]=v);
  if(!AC||AC.state!=='running')DC.relogio=performance.now()}
// tempo da música agora (em passos), descontando o atraso do som do celular.
// Sem som (navegador não liberou o áudio), o jogo anda pelo relógio comum: as setas descem do mesmo jeito.
function dcAgora(){const passo=60/SONGS.danca.bpm/2;
  if(AC&&AC.state==='running'&&MUS.song&&MUS.nome==='danca'&&!DC.relogio){const lat=AC.outputLatency||AC.baseLatency||0;return(AC.currentTime-lat-MUS.t0)/MUS.song.passo}
  if(!DC.relogio)DC.relogio=performance.now();return(performance.now()-DC.relogio)/1000/passo}
function dcJulga(p,j,l){if(j==='perf'){p.combo++;p.perf++;p.pts+=100+Math.min(50,p.combo*2)}else if(j==='bom'){p.combo++;p.bom++;p.pts+=50+Math.min(25,p.combo)}else{p.combo=0;p.err++;p.tropeca=.5}
  p.max=Math.max(p.max,p.combo);p.julga=j;p.jt=.6;if(l!=null&&j!=='erro')p.brilho[l]=.25}
function dcTick(dt){const g=ctx;tNow+=dt;arena();const agora=dcAgora(),me=DC.me,ot=DC.ot,passo=60/SONGS.danca.bpm/2;
  [me,ot].forEach(p=>{p.tropeca=Math.max(0,p.tropeca-dt);p.jt=Math.max(0,p.jt-dt);p.brilho=p.brilho.map(b=>Math.max(0,b-dt))});
  if(!MJ.fim){
    // toques: acha a seta mais perto naquela pista
    for(let l=0;l<4;l++){if(GIN.sc[l]===DC.vistos[l])continue;DC.vistos[l]=GIN.sc[l];if(agora<DC_INTRO-2)continue;
      const tp=agora-(performance.now()-GIN.st[l])/1000/passo;let melhor=null,dm=1e9;
      DC.notas.forEach(n=>{if(n.ok||n.l!==l)return;const d=Math.abs(n.s-tp)*passo;if(d<dm){dm=d;melhor=n}});
      if(melhor&&dm<=.075){melhor.ok=1;dcJulga(me,'perf',l);SFX.perfeito();mPuff(dcPistaX(l),dcLinha(),10,DC_COR[l],60,10,.4)}
      else if(melhor&&dm<=.15){melhor.ok=1;dcJulga(me,'bom',l);mPuff(dcPistaX(l),dcLinha(),6,'#ffffff',45,8,.35)}
      else if(melhor&&dm<=.3){dcJulga(me,'erro',l);SFX.erro();vibra(25)}}
    // setas que passaram direto = erro
    DC.notas.forEach(n=>{if(!n.ok&&(agora-n.s)*passo>.17){n.ok=-1;dcJulga(me,'erro')}});
    // a dupla: computador acerta quase sempre; online vem pela rede
    if(mode==='solo')DC.notas.forEach(n=>{if(n.cpu||agora<n.s)return;n.cpu=1;const r=Math.random();dcJulga(ot,r<.56?'perf':r<.86?'bom':'erro',n.l)});
    if(mode!=='solo'&&fn%15===0)mgSend({k:'p',s:me.pts,c:me.combo,e:me.err});
    MJ.me=me.pts;MJ.ot=ot.pts;MJ.t=Math.max(0,(DC.fimPasso-agora)*passo);
    if(agora>=DC.fimPasso){const a=me.pts,b=ot.pts;mgAcabou(a>b?'VOCÊ GANHOU!':a<b?'A DUPLA GANHOU!':'EMPATOU!',
      'Você: '+a+' pontos · combo '+me.max+'<br>'+me.perf+' perfeitos, '+me.bom+' bons, '+me.err+' erros<br>Dupla: '+b+' pontos',a>=b)}}
  dcDesenha(g,dt,agora)}
function dcNet(d){const o=DC.ot;if(!o||d.k!=='p')return;if(d.e>o.err)o.tropeca=.5;o.pts=d.s;o.combo=d.c;o.err=d.e}

// ---------- desenho ----------
const dcLinha=()=>Math.round(H*.6),dcPistaX=l=>Math.round(W/2-45+l*22+11);
function dcFundo(){const[c,g]=mkC(W,H),R=rng(71),chao=Math.round(H*.72);
  pGradV(g,0,0,W,chao,[[0,'#12082a'],[.6,'#2a1458'],[1,'#3d1d72']]);
  // tijolos de gelo do iglu (por dentro)
  for(let y=6;y<chao-4;y+=9){const off=(y/9)%2?0:12;for(let x=-24+off;x<W;x+=24){pRect(g,x,y,23,8,'#2f1a62');pRect(g,x,y,23,1,'#4a2f8a');pRect(g,x,y,1,8,'#4a2f8a')}}
  pDither(g,0,0,W,40,'#12082a','#2a1458',.4);
  // caixas de som
  [[14,1],[W-30,-1]].forEach(([x])=>{pRect(g,x,chao-44,18,44,'#1d1634');pRect(g,x+1,chao-43,16,42,'#2e2350');[chao-34,chao-14].forEach(cy=>{pOval(g,x+9,cy,6,6,'#120d24');pOval(g,x+9,cy,4,4,'#3a2f6a');pOval(g,x+9,cy,1,1,'#7a6ab8')});pRect(g,x,chao-45,18,1,'#4a3d80')});
  // chão de pista (quadradões)
  for(let y=chao;y<H;y+=8)for(let x=0;x<W;x+=16){const k=((x/16)+(y/8|0))%2;pRect(g,x,y,16,8,k?'#2a1d4e':'#22163f');pRect(g,x,y,16,1,k?'#3d2d70':'#33265e')}
  pRect(g,0,chao,W,1,'#6a4ab8');
  // trilho das setas
  const x0=W/2-48,lin=dcLinha();pRect(g,x0,0,96,H,'#0d0820cc');pRect(g,x0-1,0,1,H,'#4a3d80');pRect(g,x0+96,0,1,H,'#4a3d80');
  for(let l=1;l<4;l++)pRect(g,x0+l*22+3,0,1,H,'#1d1634');
  return c}
function dcDesenha(g,dt,agora){
  if(W<=H){mgVira(g);return}
  if(!DC.bg||DC.bg.width!==W||DC.bg.height!==H)DC.bg=dcFundo();
  g.drawImage(DC.bg,0,0);const batida=Math.floor(agora/2),fase=(agora/2)%1,lin=dcLinha(),chao=Math.round(H*.72),me=DC.me,ot=DC.ot;
  // luzes da pista: a cada batida acendem quadrados diferentes
  if(batida!==DC.ult){DC.ult=batida;const R=rng(batida*7+3);DC.luz=Array.from({length:7},()=>({x:Math.floor(R()*W/16)*16,y:chao+Math.floor(R()*((H-chao)/8))*8,c:['#ff6fae','#3f74e6','#ffd23f','#5fe3c6','#b06cff'][Math.floor(R()*5)]}))}
  g.globalAlpha=Math.max(0,.75-fase*.6);DC.luz.forEach(q=>{pRect(g,q.x+1,q.y+1,14,6,q.c)});g.globalAlpha=1;
  // feixes de luz varrendo
  for(let k=0;k<3;k++){const cx=W/2+Math.sin(tNow*.8+k*2.1)*W*.42,c=['#ff6fae','#5fe3c6','#ffd23f'][k];g.globalAlpha=.16;
    for(let y=14;y<chao;y+=2){const hw=Math.round(2+(y-14)*.12);if(((y>>1)+k)%2)pRect(g,cx-hw+(y-14)*Math.sin(tNow*.8+k*2.1)*.3,y,hw*2,1,c)}g.globalAlpha=1}
  // globo de discoteca
  const gx=W/2,gy=12;pRect(g,gx,0,1,6,'#7a6ab8');pOval(g,gx,gy,6,6,'#8a8ab0');for(let j=-5;j<=5;j+=2)for(let i=-5;i<=5;i+=2)if(i*i+j*j<30&&((i+j+Math.floor(tNow*8))&3)===0)pPix(g,gx+i,gy+j,'#ffffff');
  // bichos dançando (grandões: um pixel do bicho = um pixel da tela)
  const danca=(p,idx,x,off)=>{const b=batida+off,est=p.tropeca>0?'fall':b%4===0?'happy':b%4===1?'walk':b%4===2?'grab':'jump',dir=(b>>1)%2?-1:1;
    const alt=est==='jump'?Math.round(Math.sin(fase*Math.PI)*7):0,dx=est==='walk'?Math.round(Math.sin(fase*Math.PI)*4)*dir:0;
    const fr=petAnimFr(est,tNow*1.4,idx),spr=SPRITES[idx][fr][dir>0?0:1];g.globalAlpha=.35;pOval(g,x,chao+4,14,3,'#000000');g.globalAlpha=1;
    g.drawImage(spr,Math.round(x+dx-FW),chao+4-FH*2+1-alt,FW*2,FH*2);if(p.tropeca>0)mgTonto(g,x,chao-50)};
  const ia=myIdx(),ib=1-ia;if(agora>0){danca(me,ia,Math.round(W/2-96),0);danca(ot,ib,Math.round(W/2+96),1)}
  // alvos (setas vazias na linha) e as setas caindo
  for(let l=0;l<4;l++){const x=dcPistaX(l),s=DC.spr[l],pulse=fase<.15?1:0;g.drawImage(GIN.s[l]?s.cheia:s.vazia,x-8,lin-8-pulse);
    if(me.brilho[l]>0){g.globalAlpha=me.brilho[l]*4;pRect(g,x-9,lin-9,18,18,'#ffffff');g.globalAlpha=1}}
  DC.notas.forEach(n=>{if(n.ok===1)return;const y=Math.round(lin-(n.s-agora)*DC_PX);if(y<26||y>lin+24)return;g.globalAlpha=(n.ok===-1?.35:1)*Math.min(1,(y-26)/14);g.drawImage(DC.spr[n.l].cheia,dcPistaX(n.l)-8,y-8);g.globalAlpha=1});
  mPartes(g,dt);mTextos(g,dt);
  // julgamento e combo
  if(me.jt>0){const t=me.julga==='perf'?'PERFEITO!':me.julga==='bom'?'BOM':'ERROU',c=me.julga==='perf'?'#5fe3c6':me.julga==='bom'?'#ffd84a':'#ff8fb5';
    g.globalAlpha=Math.min(1,me.jt*3);pxTextC(g,t,W/2,lin+14,c,'#1d1634');g.globalAlpha=1}
  if(me.combo>=4){const cx=Math.round(W/2-96),cy=chao-60,z=me.combo>=20?2:1;pxTextC(g,me.combo+' COMBO',cx,cy-(z-1)*5,me.combo>=20?'#ffd84a':'#ffffff','#1d1634',z)}
  mgPlacar(g,me.pts,ot.pts,MJ.t);
  // contagem no ritmo: 3, 2, 1, VAI nas batidas antes da primeira seta
  if(agora<DC_INTRO){const falta=Math.ceil((DC_INTRO-agora)/2);const t=falta>3?'PREPARA':falta>0?String(falta):'VAI!';
    pRect(g,0,H/2-40,W,22,'#1d1634cc');pxTextC(g,t,W/2,H/2-35,falta>0?'#ffffff':'#ffd84a','#1d1634',2);
    const dica='TOCA A SETA QUANDO ELA CHEGAR NA LINHA',dw=pxTextW(dica);pRect(g,W/2-dw/2-4,H/2-14,dw+8,11,'#1d1634cc');pxTextC(g,dica,W/2,H/2-11,'#ffffff')}
}
MINI.dance={start:dcStart,tick:dcTick,net:dcNet};
