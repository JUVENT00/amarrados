// ===== BICHOS EM PIXEL ART =====
// 4 bichos: pinguim (azul), pinguina (rosa), gato e coelho. Todos de lado, olhando pra direita (espelha pra esquerda).
// Cada quadro tem 22x26 pixels, pé no chão na última linha. Corpo feito de ovais + detalhes desenhados à mão.
const FW=22,FH=26;
const BICHOS={
  pinguim:{nome:'PINGUIM',cor:'#3b6fe0'},pinguina:{nome:'PINGUINA',cor:'#ff6fae'},
  gato:{nome:'GATO',cor:'#ff9a3c'},coelho:{nome:'COELHO',cor:'#f4efff'}};
const PET_OUT='#1d1634';
// cores de cada bicho: base (corpo), barriga, detalhes
const PET_PAL={
  pinguim:{D:'#243f9a',B:'#3b6fe0',L:'#78a6ff',w:'#ffffff',g:'#cbd5f4',y:'#ffbe3d',Y:'#e8741e',p:'#ff8fb3'},
  pinguina:{D:'#c23c82',B:'#ff6fae',L:'#ffb0d6',w:'#ffffff',g:'#f1d0e6',y:'#ffbe3d',Y:'#e8741e',p:'#ff5f9a',r:'#7a2bd6',R:'#b26bff'},
  gato:{D:'#d2601c',B:'#ff9a3c',L:'#ffc77d',w:'#fff4e2',g:'#f2d2ae',y:'#ff8fb3',Y:'#e26a93',p:'#ff7fa6',t:'#c2501a'},
  coelho:{D:'#b9aee0',B:'#f4efff',L:'#ffffff',w:'#ffffff',g:'#e4dcf6',y:'#ff8fb3',Y:'#e26a93',p:'#ffa3c4',i:'#ffb3cf'}};
// formas: oval do corpo e da cabeça (centro x,y e raios), onde começa a barriga
const PET_FORM={
  pinguim:{body:[10,18.5,6.6,5.6],head:[10.5,12,6.3,5.6],belly:[13.2,18.5,4.6,5.4],face:[13.6,12.6,3.6,3.4],eye:[12,10],nose:'bico',neck:15},
  pinguina:{body:[10,18.5,6.6,5.6],head:[10.5,12,6.3,5.6],belly:[13.2,18.5,4.6,5.4],face:[13.6,12.6,3.6,3.4],eye:[12,10],nose:'bico',neck:15,laco:1},
  gato:{body:[10,19.5,5.4,4.6],head:[10.8,12,6.6,5.4],belly:[12.4,20,3.4,3.8],face:[14.2,13.6,3.2,2.4],eye:[12,10],nose:'gato',neck:16,orelha:'gato',rabo:'gato'},
  coelho:{body:[10,19.5,5.4,4.6],head:[10.8,12.4,6.4,5.2],belly:[12.4,20,3.4,3.8],face:[14.4,14,3,2.2],eye:[12,11],nose:'coelho',neck:16,orelha:'coelho',rabo:'coelho'}};

const inOval=(x,y,o)=>{const dx=(x+.5-o[0])/o[2],dy=(y+.5-o[1])/o[3];return dx*dx+dy*dy<=1};

// pés: 4 posições (parado, passo A, passo B, encolhido)
const PES={
  st:["....oyyo.oyyyo..","....oYYo.oYYYo.."],
  a:["...oyyo...oyyyo.","...oYYo...oYYYo."],
  b:["......oyyyo.....","......oYYYo....."],
  tk:[".....oyyoyyo....","................"]};
// patas (bichos de pelo): mesma ideia, cor do corpo
const PATAS={
  st:["....oBBo.oBBBo..","....oDDo.oDDDo.."],
  a:["...oBBo...oBBBo.","...oDDo...oDDDo."],
  b:["......oBBBo.....","......oDDDo....."],
  tk:[".....oBBoBBo....","................"]};
// braço/asa do lado de cá: 4 poses
const ASA={
  dn:{r:[".oo.","oDDo","oDBo","oDBo",".oDo","..o."],x:6,y:15},  // parada, junto do corpo
  out:{r:["...oo","..oDo",".oDDo","oDDo.","oo..."],x:3,y:15},   // pra trás (andando)
  up:{r:["oo...","oDo..","oDDo.",".oDDo","..ooo"],x:3,y:11},    // pra cima (pulando)
  gr:{r:[".oo.","oDDo","oDBo","oDBo",".oDo","..o."],x:10,y:16}}; // segurando (pra frente)
const BRACO={
  dn:{r:[".oo.","oBBo","oBBo","oLLo",".oo."],x:7,y:17},
  out:{r:["..oo",".oBo","oBBo","oLo.",".o.."],x:5,y:17},
  up:{r:[".oo.","oBBo","oBBo",".oo."],x:6,y:14},
  gr:{r:[".oo.","oBBo","oBBo","oLLo",".oo."],x:12,y:18}};

function petBase(type){
  const F=PET_FORM[type],G=gGrid(FW,FH),pelo=type==='gato'||type==='coelho';
  // corpo e cabeça
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
    const b=inOval(x,y,F.body),h=inOval(x,y,F.head);if(!b&&!h)continue;
    let c='B';
    if(inOval(x,y,F.belly)&&b&&!(h&&y<F.neck-1))c='w';
    if(h&&inOval(x,y,F.face))c='w';
    G[y][x]=c}
  // luz de cima-esquerda e sombra de baixo
  const S=G.map(r=>r.slice());
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const c=S[y][x];if(c==='.')continue;
    const up=gGet(S,x,y-1)==='.',lf=gGet(S,x-1,y)==='.',dn=gGet(S,x,y+1)==='.',dn2=gGet(S,x,y+2)==='.',rt=gGet(S,x+1,y)==='.';
    if(c==='B'){if((up||lf)&&y<F.neck&&x<F.head[0]+1)G[y][x]='L';else if(dn||(lf&&y>=F.neck))G[y][x]='D';else if(dn2&&x<F.body[0])G[y][x]='D'}
    if(c==='w'){if(dn||rt&&y>=F.neck)G[y][x]='g'}}
  // orelhas
  if(F.orelha==='gato'){gStamp(G,["..o......o...","..ooo...oBo..",".oBio...oBBo.",".oBBo...oBBo."].map(r=>r.replace(/i/g,'y')),4,4)}
  if(F.orelha==='coelho'){gStamp(G,["..oo.....oo..",".oBBo...oLBo.",".oBio...oBio.",".oBio...oBio.",".oBio...oBio.",".oBBo...oBBo.","..oBo...oBo.."],3,0)}
  // rabo
  if(F.rabo==='gato')gStamp(G,[".LB....","LBB....","BB.....","BB.....","BD.....",".BD....","..DDB..","...DBBB"],1,13); // 1px pra dentro: ganha contorno dos dois lados
  if(F.rabo==='coelho')gStamp(G,[".oo.","oLLo","oBBo",".oo."],2,18);
  // contorno
  gOutline(G,'o');
  // olho grande com brilho
  const [ex,ey]=F.eye;gStamp(G,["ek","kk","kk"],ex,ey);
  // bico / nariz / boca
  if(F.nose==='bico')gStamp(G,["oyyo","oYo."],15,12);
  if(F.nose==='gato')gStamp(G,["yo"],16,13);
  if(F.nose==='coelho')gStamp(G,["y"],16,14);
  // bochecha
  gStamp(G,["pp"],ex+2,ey+3);
  // listras do gato e cílio da pinguina
  if(type==='gato'){gStamp(G,["t.t"],8,7);gStamp(G,["t","t"],6,9);gStamp(G,["t.","tt"],6,19);gStamp(G,["t"],1,16)}
  if(F.laco){gStamp(G,["k"],ex+2,ey-1)}
  // topete do pinguim azul
  if(type==='pinguim')gStamp(G,["o.o",".oo"],9,5);
  return G}

// monta um quadro: pose dos pés, pose da asa/braço, corpo subindo 1px, olho piscando, cachecol
const PET_FR=[ // [pés, braço, sobe, pisca, feliz]
  ['st','dn',0,0], // 0 parado
  ['a','out',1,0], // 1 andando A
  ['b','dn',0,0],  // 2 andando B
  ['tk','up',1,0], // 3 pulando
  ['st','gr',-1,0],// 4 segurando (agachadinho)
  ['tk','out',0,0],// 5 caindo
  ['st','dn',0,1], // 6 piscando
  ['a','dn',1,0],  // 7 andando C
  ['b','out',0,0], // 8 andando D
  ['tk','up',1,0,1],// 9 comemorando (pulinho, olho fechado de feliz)
  ['st','up',0,0,1]];// 10 comemorando B
function petFrameGrid(type,f){
  const [pe,br,up,pis,fel]=PET_FR[f],F=PET_FORM[type],pelo=type==='gato'||type==='coelho';
  const B=petBase(type),G=gGrid(FW,FH),dy=-up;
  // cachecol (linhas do pescoço)
  const ny=F.neck;
  // (no gato o cachecol não pinta o rabo, que passa do lado do pescoço)
  for(let x=type==='gato'?5:0;x<FW;x++){if(B[ny][x]!=='.'&&B[ny][x]!=='o'){B[ny][x]=x%3===0?'S':'s'}if(B[ny+1][x]!=='.'&&B[ny+1][x]!=='o'){B[ny+1][x]='S'}}
  // pontinha do cachecol voando pra trás
  const lx=B[ny].findIndex(c=>c!=='.');if(!F.rabo||type==='coelho')gStamp(B,["oSs","ss."],lx-2,ny+1);
  gStamp(G,B.slice(0,FH-2),0,dy);
  // braço / asa
  const A=(pelo?BRACO:ASA)[br];gStamp(G,A.r,A.x,A.y+dy);
  // pés
  const P=(pelo?PATAS:PES)[pe];gStamp(G,P,3,FH-2);
  // pisca: olho vira tracinho
  if(pis){const [ex,ey]=F.eye;for(let j=0;j<3;j++)for(let i=0;i<2;i++)gSet(G,ex+i,ey+j+dy,F.face?'w':'B');gStamp(G,["kk"],ex,ey+2+dy)}
  // feliz: olho vira um arquinho
  if(fel){const [ex,ey]=F.eye;for(let j=0;j<3;j++)for(let i=0;i<2;i++)gSet(G,ex+i,ey+j+dy,F.face?'w':'B');gStamp(G,[".k.","k.k"],ex,ey+1+dy)}
  if(F.laco)gStamp(G,[".oo.oo.","oqqoqqo","oqQoQqo",".oo.oo."],10,4+dy);
  return G}

// chapéus e acessórios em pixel (por cima da cabeça), desenhados olhando pra direita
// b = qual linha do chapéu encosta na cabeça (a aba/faixa). Cada bicho tem a linha onde o chapéu apoia (HAT_BASE).
const HATPX={
  gorro:{r:["....w.....","...wrr....","..rrrrr...",".rrRrrRr..",".wwwwwwww."],b:4},
  cartola:{r:["...kkkkk..","...kKKkk..","...kkkkk..","...rrrrr..",".kkkkkkkkk"],b:4},
  coroa:{r:[".y..y..y..",".yy.yy.yy.",".yyyyyyyy.",".yryyRyry."],b:3},
  chifres:{r:["I........I","iI.gggg.Ii",".iggwgggi.","hhhhhhhhhh"],b:3},
  bone:{r:["...GGGG....","..GGGGGG...","..GHGGGGGGG"],b:2},
  flor:{r:["..p.....y..",".pyp...yry.","..pG.G.Gy..","...GGGGG..."],b:3},
  aureola:{r:["..yyyyyy..",".y......y.","..yyyyyy.."],b:5},
  gato:{r:[".k......k.","kpk....kpk","kkk....kkk"],b:2},
  // presentes (códigos): coroa de gelo e chapéu de mago
  coroagelo:{r:["....w.....","...waz....",".w.aAz.w..",".az.aAzaz.",".aAaAAaAz.","zAzAzzAzAz"],b:5},
  mago:{r:["kk.........","kVvk.......",".kVvvk.....",".kVvyvk....",".kVyyyvk...",".kppyppvk..","kvvvvvvvvvk"],b:6}};
const HAT_BASE={pinguim:6,pinguina:6,gato:7,coelho:7};
// acessórios: ref = onde encaixa (olho, peito, nariz ou costas)
const ACCPX={
  oculos:{r:["...OOOO.","OOOc..wO","..Oc..cO","..Oc..cO","...OOOO."],ref:'olho',dx:-4,dy:-1},
  gravata:{r:["RR","rr","rR","rR","rR",".R"],ref:'peito',dx:2,dy:-1},
  bigode:{r:[".bbbb.","b....b"],ref:'nariz',dx:-3,dy:1},
  mochila:{r:[".oo.","oMMo","omMo","oMMo","oMMo",".oo."],ref:'costas',dx:0,dy:0},
  // presente: asinhas brancas saindo das costas (ficam atrás do corpo)
  asas:{r:["oo....","oWo...","oWWo..","oXWWo.",".oXWWo","..oXWo","...oo."],ref:'costas',dx:-1,dy:-8,atras:1,pos:{gato:[-1,5],coelho:[-1,7]}}};
const NARIZ={pinguim:[16,13],pinguina:[16,13],gato:[16,13],coelho:[16,14]};
function accPos(type,a){const F=PET_FORM[type],[ex,ey]=F.eye;
  if(a.ref==='olho')return[ex+a.dx,ey+a.dy];if(a.ref==='peito')return[ex+a.dx,F.neck+2+a.dy];
  if(a.ref==='nariz')return[NARIZ[type][0]+a.dx,NARIZ[type][1]+a.dy];return[Math.round(F.body[0]-F.body[2])-2+a.dx,F.neck+1+a.dy]}
// mochila usa as cores do bicho por baixo
Object.assign(PET_PAL.pinguim,{M:'#8b5a3c',m:'#c98a4b'});Object.assign(PET_PAL.pinguina,{M:'#8b5a3c',m:'#c98a4b'});Object.assign(PET_PAL.gato,{M:'#6b4a2c',m:'#a8763f'});Object.assign(PET_PAL.coelho,{M:'#8b5a3c',m:'#c98a4b'});
const HAT_COL={a:'#c8f4ff',A:'#62c6f4',z:'#2a7cc0',v:'#5b34b0',V:'#8f63e6',b:'#4a2a18',O:'#4a3d78',c:'rgba(170,225,255,.55)',w:'#ffffff',r:'#e8455a',R:'#b8283e',k:'#1d1634',K:'#3a2f5c',y:'#ffd23f',g:'#aab4c8',h:'#6a7090',i:'#fff2d6',I:'#d8c49a',G:'#2fb37a',H:'#7fe0a8',p:'#ff8fc8',M:'#8b5a3c',m:'#c98a4b'};

// imagem final de um quadro, com as cores do cachecol e o que estiver vestindo
// (chapéu e acessório vão numa camada própria, com cores próprias)
function petFrame(type,f,cos,flip){
  const G=petFrameGrid(type,f),F=PET_FORM[type],dy=-PET_FR[f][2],H=gGrid(FW,FH);
  const st=tons(cos.scarf||'#ffd23f');
  const pal={...PET_PAL[type],o:PET_OUT,k:PET_OUT,e:'#ffffff',S:st.d,s:st.m,q:'#ff4f6d',Q:'#c22a48',W:'#ffffff',X:'#c9d6f2'};
  const ac=ACCPX[cos.acc];if(ac){const[ax,ay]=ac.pos&&ac.pos[type]||accPos(type,ac);if(ac.atras)gStampAtras(G,ac.r,ax,ay+dy);else gStamp(cos.acc==='mochila'?G:H,ac.r,ax,ay+dy)}
  const hp=HATPX[cos.hat];if(hp){
    if(F.laco)for(let y=0;y<9+dy;y++)for(let x=9;x<FW;x++)if('qQ'.includes(G[y][x])||(G[y][x]==='o'&&!'BLDo'.includes(gGet(G,x,y+1))))G[y][x]='.';
    gStamp(H,hp.r,Math.round(F.head[0]-5),HAT_BASE[type]-hp.b+dy)}
  const c=gCanvas(G,pal,flip);c.getContext('2d').drawImage(gCanvas(H,HAT_COL,flip),0,0);return c}

// todos os quadros de um jogador: SPR[quadro][0=direita,1=esquerda]
const PET_NF=PET_FR.length;
// qual quadro mostrar em cada estado: idle (pisca de vez em quando), walk, jump, fall, grab, happy
function petAnimFr(st,t,s){t=Math.abs(t+(s||0)*1.7);switch(st){
  case'walk':return[1,7,2,8][Math.floor(t*10)%4];case'jump':return 3;case'fall':return 5;case'grab':return 4;
  case'happy':return Math.floor(t*6)%2?10:9;
  default:return(t%3.4)<.14?6:0}}
function petSprites(cos){const t=BICHOS[cos.animal]?cos.animal:'pinguim';return Array.from({length:PET_NF},(_,f)=>[petFrame(t,f,cos,0),petFrame(t,f,cos,1)])}

// ---- bicho de FRENTE e de COSTAS (pro jogo em primeira pessoa), mesmo estilo dos de lado ----
// quadros: 0 parado, 1 andando A, 2 andando B, 3 tonto (levou ursinhada), 4 jogando (braços pra cima)
const FRENTE_FORM={
  pinguim:{body:[10.5,18.6,6.6,6.2],head:[10.5,11.4,6.0,5.4],neck:15},
  pinguina:{body:[10.5,18.6,6.6,6.2],head:[10.5,11.4,6.0,5.4],neck:15},
  gato:{body:[10.5,20.2,5.6,4.8],head:[10.5,11.8,6.8,5.4],neck:16},
  coelho:{body:[10.5,20.2,5.6,4.8],head:[10.5,12.6,6.4,5.2],neck:16}};
function petFrenteGrid(type,f,costas){
  const F=FRENTE_FORM[type],G=gGrid(FW,FH),pelo=type==='gato'||type==='coelho',up=(f===1||f===2)?1:0;
  const B=[F.body[0],F.body[1]-up,F.body[2],F.body[3]],Hd=[F.head[0],F.head[1]-up,F.head[2],F.head[3]];
  for(let y=0;y<FH-2;y++)for(let x=0;x<FW;x++){const b=inOval(x,y,B),h=inOval(x,y,Hd);if(!b&&!h)continue;let c='B';
    if(!costas){
      if(!pelo){if(b&&y>=F.neck-up&&inOval(x,y,[10.5,19.2-up,4.6,5.0]))c='w';
        if(h&&inOval(x,y,[10.5,12.6-up,4.7,3.8]))c='w'}
      else{if(b&&inOval(x,y,[10.5,20.8-up,3.4,3.6]))c='w';if(h&&inOval(x,y,[10.5,14.4-up+(type==='coelho'?.6:0),3.0,1.8]))c='w'}}
    G[y][x]=c}
  // luz de cima-esquerda, sombra embaixo e na direita
  const S=G.map(r=>r.slice());
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const c=S[y][x];if(c==='.')continue;const upE=gGet(S,x,y-1)==='.',lf=gGet(S,x-1,y)==='.',dn=gGet(S,x,y+1)==='.',rt=gGet(S,x+1,y)==='.';
    if(c==='B'){if((upE||lf)&&x<11)G[y][x]='L';else if(dn||rt)G[y][x]='D'}if(c==='w'&&(dn||rt))G[y][x]='g'}
  // orelhas
  if(type==='gato'){gStamp(G,["o...","oBo.","oyBo","oBBBo"],4,3-up);gStamp(G,["...o",".oBo","oByo","oBBBo"].map(r=>r.padStart(5,'.')),13,3-up)}
  if(type==='coelho'){[[5,0],[12,0]].forEach(([ex])=>gStamp(G,[".oo.","oBBo",costas?"oBBo":"oBio",costas?"oBBo":"oBio",costas?"oBBo":"oBio","oBBo",".oBo"],ex,0-up))}
  gOutline(G,'o');
  // pés (andando: um pé sobe)
  const pe=pelo?['oBBo','oDDo']:['oyyyo','oYYYo'],ly=FH-2-(f===1?1:0),ry=FH-2-(f===2?1:0);
  gStamp(G,pe,pelo?6:5,ly);gStamp(G,pe,pelo?12:12,ry);
  // braços / asinhas dos lados
  const asaE=f===4?["oo.","oDo","oDDo",".oDo"]:f===3?["..o","oDDo","oDDo",".oo."]:["..oo",".oDo","oDDo","oDo.","oo.."];
  const asaD=asaE.map(r=>r.split('').reverse().join(''));
  const ay=f===4?F.neck-5-up:F.neck+1-up;
  gStamp(G,asaE,pelo?3:1,ay);gStamp(G,asaD,pelo?15:17,ay);
  if(!costas){
    // olhos (tonto = olho fechado de tontura), bico ou nariz, bochecha
    const ey=(pelo?10:10)-up+(type==='coelho'?1:0);
    const ex1=pelo?7:7,ex2=pelo?13:13;if(f===3){gStamp(G,["k.k",".k.","k.k"],ex1-1+(pelo?0:1),ey);gStamp(G,["k.k",".k.","k.k"],ex2-1+(pelo?0:-1),ey)}else{gStamp(G,["ek","kk","kk"],pelo?ex1:8,ey);gStamp(G,["ek","kk","kk"],pelo?ex2:12,ey)}
    if(!pelo)gStamp(G,["oyyo",".oo."],9,13-up);
    if(type==='gato'){gStamp(G,["yy"],10,13-up);gStamp(G,["k..k",".kk."],9,15-up);gStamp(G,["t.t"],9,7-up);gStamp(G,["t"],10,6-up)}
    if(type==='coelho'){gStamp(G,["yy"],10,15-up)}
    gStamp(G,["p"],pelo?5:6,ey+3);gStamp(G,["p"],pelo?16:15,ey+3);
    if(type==='pinguina'){gStamp(G,["k"],7,ey-1);gStamp(G,["k"],14,ey-1)}
  }else{
    if(type==='gato')gStamp(G,["..oo",".oBBo",".oBo.",".oBo.","oBo..","oDo..","oDo.."],9,F.neck-2-up);
    if(type==='coelho')gStamp(G,[".oo.","oLLo","oBBo",".oo."],9,19-up);
    if(type==='gato'){gStamp(G,["t.t","...","t.t"],8,7-up)}
  }
  if(type==='pinguim')gStamp(G,["o..o",".oo."],9,4-up);
  if(type==='pinguina')gStamp(G,[".oo.oo.","oqqoqqo","oqQoQqo",".oo.oo."],costas?4:11,3-up);
  // cachecol no pescoço
  const ny=F.neck-up;for(let x=0;x<FW;x++){if(G[ny][x]!=='.'&&G[ny][x]!=='o')G[ny][x]=x%3===0?'S':'s';if(G[ny+1][x]!=='.'&&G[ny+1][x]!=='o')G[ny+1][x]='S'}
  gStamp(G,["sS","sS",".s"],costas?5:15,ny+2);
  return G}
function petFrente(type,f,cos,costas){const G=petFrenteGrid(type,f,costas),st=tons(cos.scarf||'#ffd23f'),H=gGrid(FW,FH),F=FRENTE_FORM[type],up=(f===1||f===2)?1:0;
  const pal={...PET_PAL[type],o:PET_OUT,k:PET_OUT,e:'#ffffff',S:st.d,s:st.m,q:'#ff4f6d',Q:'#c22a48'};
  const hp=HATPX[cos.hat];if(hp){const base={pinguim:6,pinguina:6,gato:7,coelho:8}[type];gStamp(H,hp.r,Math.round(F.head[0]-5),base-hp.b-up)}
  const c=gCanvas(G,pal,false);c.getContext('2d').drawImage(gCanvas(H,HAT_COL,false),0,0);return c}
// todas as vistas de um bicho: FRENTE[quadro], COSTAS[quadro]
function petVistas(cos){const t=BICHOS[cos.animal]?cos.animal:'pinguim';return{frente:[0,1,2,3,4].map(f=>petFrente(t,f,cos,false)),costas:[0,1,2,3,4].map(f=>petFrente(t,f,cos,true))}}

// ícone pro botão de escolher bicho
function bichoIcon(t){return petFrame(t,0,{scarf:t==='pinguina'?'#5fe3c6':'#ffd23f'},0)}

function abrirBichos(depois){
  const atual=getMyCos().animal;
  $('bcList').innerHTML=Object.keys(BICHOS).map(t=>`<button class="ljIt px ${t===atual?'pYel':'pDark'}" data-t="${t}"><canvas width="${FW}" height="${FH}"></canvas><span class="ljN">${BICHOS[t].nome}</span></button>`).join('');
  $('bcList').querySelectorAll('button').forEach(b=>{const t=b.dataset.t;b.querySelector('canvas').getContext('2d').drawImage(bichoIcon(t),0,0);
    b.onclick=()=>{myCos={...getMyCos(),animal:t};try{localStorage.setItem('amarrados-cos',JSON.stringify(myCos))}catch(e){}SFX.fish();syncCos();hide('sBicho');if(depois)depois()}});
  show('sBicho')}
