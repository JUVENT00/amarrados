// ===== GUERRA DE URSINHO (primeira pessoa com raios: parece 3D, mas é 2D) =====
// Cada coluna da tela lança um "raio" no mapa (grade 24x24) e desenha a parede na altura certa; o chão é esticado
// linha por linha (igual o kart). Bichos, ursinhos e enfeites são figurinhas que respeitam a parede da frente.
// Tu vê só as mãozinhas do teu bicho segurando o ursinho. Joystick anda, arrastar na direita mira, ATIRA taca.
// TROCA alterna entre URSINHO (vai reto e longe) e BOLA DE NEVE (faz curva, recarrega rápido).
// Sozinho: tu contra os outros 3 bichos (cada um por si). Online: tu e a dupla. 90 segundos, quem acertar mais ganha.
const FP={ps:[],tiros:[],puffs:[],mapa:null,tex:null,bg:null,off:null,zb:null,spr:{},eu:null,flash:0,hit:0,shake:0};
const FPN=24,FP_TEX=32,FP_PLANO=.66,FP_COR={pinguim:'#3f74e6',pinguina:'#ff6fae',gato:'#ff9a3c',coelho:'#c8b8f0'};
const FPIN={jx:0,jy:0,giro:0};

// ---------- mapa: forte de gelo, cabana, cerca de pinheiro, loja de brinquedo, lago no meio ----------
// paredes: 1 tijolo de neve (borda), 2 bloco de gelo, 3 tronco, 4 tronco com janela, 5 cerca de pinheiro, 6 loja de brinquedo
// chão: 0 neve, 1 trilha batida, 2 gelo do lago
function fpMapa(){const N=FPN,m=new Uint8Array(N*N),chao=new Uint8Array(N*N),deco=[],set=(x,y,t)=>{m[y*N+x]=t};
  for(let i=0;i<N;i++){set(i,0,1);set(i,N-1,1);set(0,i,1);set(N-1,i,1)}
  [[3,3],[4,3],[5,3],[7,3],[3,4],[3,5],[3,7],[3,8],[5,5]].forEach(([x,y])=>set(x,y,2));
  for(let x=15;x<=20;x++){set(x,3,3);set(x,7,3)}for(let y=3;y<=7;y++){set(15,y,3);set(20,y,3)}
  set(17,3,4);set(18,3,4);set(15,5,4);set(20,5,4);set(17,7,0);set(18,7,0);
  [[3,15],[3,16],[3,17],[3,18],[3,19],[4,19],[5,19],[6,17],[7,17],[8,17],[8,18],[8,20],[8,21],[5,21],[6,21]].forEach(([x,y])=>set(x,y,5));
  for(let x=15;x<=20;x++){set(x,16,6);set(x,20,6)}for(let y=16;y<=20;y++){set(15,y,6);set(20,y,6)}set(17,16,0);set(18,16,0);set(15,18,0);
  [[9,9],[14,9],[9,14],[14,14],[11,6],[12,17],[6,11],[17,12]].forEach(([x,y])=>set(x,y,2));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(Math.hypot(x+.5-12,y+.5-12)<3.3)chao[y*N+x]=2}
  for(let k=1;k<11;k++)[[k,k],[N-1-k,k],[k,N-1-k],[N-1-k,N-1-k]].forEach(([x,y])=>{if(!m[y*N+x]&&chao[y*N+x]!==2){chao[y*N+x]=1;if(x+1<N-1&&!m[y*N+x+1])chao[y*N+x+1]=chao[y*N+x+1]||1}});
  [[6.5,6.5],[17.5,10.5],[10.5,4.5],[13.5,20.5],[20.5,13.5],[4.5,12.5],[10.5,20.5],[21,9.5],[2.5,21.5],[21.5,2.5]].forEach(([x,y])=>deco.push({x,y,k:'pinho',r:.28}));
  deco.push({x:12,y:12,k:'boneco',r:.3},{x:6.5,y:4.5,k:'boneco',r:.3},{x:17.5,y:18,k:'urso',r:.32},{x:17.5,y:5,k:'presente',r:.2});
  return{m,chao,deco}}
const fpParede=(x,y)=>{const xi=x|0,yi=y|0;if(xi<0||yi<0||xi>=FPN||yi>=FPN)return 1;return FP.mapa.m[yi*FPN+xi]};

// ---------- texturas (32x32) das paredes e (16x16) do chão ----------
function fpTexturas(){const T=FP_TEX,paredes=[null];
  const mk=fn=>{const[c,g]=mkC(T,T);fn(g,rng(paredes.length*7+3));return c};
  const neveTopo=(g,R)=>{pRect(g,0,0,T,3,'#ffffff');pRect(g,0,3,T,1,'#e8eefc');for(let x=0;x<T;x+=3+Math.floor(R()*4)){const h=1+Math.floor(R()*3);pRect(g,x,3,2,h,'#ffffff')}};
  paredes.push(mk((g,R)=>{pRect(g,0,0,T,T,'#dfe6f8');for(let r=0;r<4;r++){const y=r*8,off=r%2?8:0;pRect(g,0,y+7,T,1,'#a9b5d6');pRect(g,0,y,T,1,'#f4f7ff');for(let x=off;x<T+16;x+=16){pRect(g,(x%T)-1,y,1,7,'#a9b5d6');pRect(g,(x%T),y+1,1,5,'#f4f7ff')}}
    for(let i=0;i<20;i++)pPix(g,R()*T,R()*T,'#cfd8ef');neveTopo(g,R)}));                                   // 1 tijolo de neve
  paredes.push(mk((g,R)=>{pRect(g,0,0,T,T,'#a9dcf6');pDither(g,0,0,T,T,'#a9dcf6','#bfe8ff',.45);pRect(g,0,15,T,1,'#78b6dc');pRect(g,15,0,1,15,'#78b6dc');pRect(g,7,16,1,16,'#78b6dc');pRect(g,23,16,1,16,'#78b6dc');
    for(let i=0;i<4;i++){const x=R()*T|0,y=R()*T|0;pLine(g,x,y,x+3+R()*5,y+2+R()*4,'#8ccbee')}[[2,2],[18,2],[10,19],[26,19]].forEach(([x,y])=>{pRect(g,x,y,5,1,'#ffffff');pRect(g,x,y,1,4,'#e8f8ff')})})); // 2 gelo
  const troncos=(g,R)=>{for(let r=0;r<4;r++){const y=r*8;pRect(g,0,y,T,8,'#8b5a3c');pRect(g,0,y,T,2,'#a8703f');pRect(g,0,y+6,T,2,'#5a3a24');for(let k=0;k<2;k++){const x=R()*T|0;pOval(g,x,y+4,2,1,'#6b4228')}}neveTopo(g,R)};
  paredes.push(mk(troncos));                                                                                   // 3 tronco
  paredes.push(mk((g,R)=>{troncos(g,R);pRect(g,8,9,16,14,'#3a2414');pRect(g,9,10,14,12,'#ffd23f');pRect(g,9,10,14,3,'#fff2a6');pRect(g,15,10,2,12,'#3a2414');pRect(g,9,15,14,2,'#3a2414');pRect(g,7,22,18,2,'#ffffff')})); // 4 janela
  paredes.push(mk((g,R)=>{pRect(g,0,0,T,T,'#2f7a4a');for(let i=0;i<120;i++){const x=R()*T|0,y=R()*T|0;pRect(g,x,y,2,1,R()<.5?'#3d9a5c':'#1e5a36')}
    for(let i=0;i<10;i++){const x=R()*T|0,y=R()*T*.8|0;pRect(g,x,y,3,2,'#ffffff');pPix(g,x+1,y+2,'#dfe8ff')}neveTopo(g,R)}));                   // 5 cerca de pinheiro
  paredes.push(mk((g,R)=>{for(let x=0;x<T;x+=8){pRect(g,x,0,8,T,(x/8)%2?'#ff8fb5':'#ff7aa6');pRect(g,x,0,1,T,'#ffc2d8');pRect(g,x+7,0,1,T,'#d85a88')}
    const cx=16,cy=17;[[cx-6,cy-6],[cx+6,cy-6]].forEach(([x,y])=>{pOval(g,x,y,3,3,'#5a3018');pOval(g,x,y,2,2,'#a0642f')});pOval(g,cx,cy,8,7,'#5a3018');pOval(g,cx,cy,7,6,'#a0642f');pOval(g,cx,cy+3,3,2,'#ecc58f');
    pRect(g,cx-4,cy-2,2,2,'#1d1634');pRect(g,cx+3,cy-2,2,2,'#1d1634');pRect(g,cx-1,cy+2,3,1,'#1d1634');neveTopo(g,R)}));                       // 6 loja de brinquedo
  const u32=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
  const escura=c=>{const[d,g]=mkC(c.width,c.height);g.drawImage(c,0,0);g.globalCompositeOperation='multiply';pRect(g,0,0,c.width,c.height,'#b4b8d8');return d};
  FP.tex=paredes.map(c=>c?{a:u32(c),b:u32(escura(c))}:null);
  // chão (16x16): neve, trilha batida, gelo; e uma versão um tiquinho mais escura (quadriculado leve ajuda a sentir o movimento)
  const chao=[(g,R)=>{pRect(g,0,0,16,16,'#eef3ff');for(let i=0;i<14;i++)pPix(g,R()*16,R()*16,R()<.6?'#dce4f6':'#ffffff')},
    (g,R)=>{pRect(g,0,0,16,16,'#d9e0f1');for(let i=0;i<16;i++)pPix(g,R()*16,R()*16,R()<.6?'#c6cfe6':'#e8edf9');pRect(g,4,5,2,3,'#c2cbe3');pRect(g,10,10,2,3,'#c2cbe3')},
    (g,R)=>{pRect(g,0,0,16,16,'#c4ecff');pRect(g,1,3,6,1,'#e8f8ff');pRect(g,8,11,7,1,'#e8f8ff');pRect(g,3,8,3,1,'#a8dcf6');pPix(g,12,4,'#ffffff')}];
  FP.chao=chao.map((fn,i)=>{const[c,g]=mkC(16,16);fn(g,rng(i+50));const[d,g2]=mkC(16,16);g2.drawImage(c,0,0);g2.globalAlpha=.06;pRect(g2,0,0,16,16,'#3a4a8a');return[u32(c),u32(d)]});
  const nv=hexRGB('#dcecff');FP.nevoa=(255<<24)|(nv[2]<<16)|(nv[1]<<8)|nv[0]}

// ---------- figurinhas: ursinho, bola, pinheiro, boneco, presente, mãozinhas ----------
function fpUrso(){const[c,g]=mkC(26,28),o='#3a2010',b='#a0642f',l='#c8874a',d='#7a4a22',m='#ecc58f';
  [[6,5],[19,5]].forEach(([x,y])=>{pOval(g,x,y,4,4,o);pOval(g,x,y,3,3,b);pOval(g,x,y,1,1,m)});
  pOval(g,13,21,8,6,o);pOval(g,13,21,7,5,b);pOval(g,13,22,4,3,m);
  [[5,20],[21,20]].forEach(([x,y])=>{pOval(g,x,y,3,4,o);pOval(g,x,y,2,3,d)});[[8,26],[18,26]].forEach(([x,y])=>{pOval(g,x,y,3,2,o);pOval(g,x,y,2,1,m)});
  pOval(g,13,10,8,7,o);pOval(g,13,10,7,6,b);pOval(g,11,7,3,2,l);pOval(g,13,13,3,2,m);pRect(g,12,12,3,1,o);pRect(g,13,14,1,1,d);
  pRect(g,9,9,2,2,o);pRect(g,16,9,2,2,o);pPix(g,9,9,'#ffffff');pPix(g,16,9,'#ffffff');
  pRect(g,8,16,4,3,o);pRect(g,15,16,4,3,o);pRect(g,9,16,3,2,'#e8455a');pRect(g,15,16,3,2,'#e8455a');pRect(g,12,16,3,3,'#b8283e');return c}
function fpBola(){const[c,g]=mkC(12,12);pOval(g,6,6,5,5,'#8a96c8');pOval(g,6,6,4,4,'#ffffff');pOval(g,7,7,3,3,'#e4ecfb');pRect(g,3,3,2,2,'#ffffff');pPix(g,8,8,'#c4d0f0');return c}
// bola de neve na mão: maior que a que voa, com brilho e sombra pontilhada
function fpBolaMao(){const[c,g]=mkC(18,18);pOval(g,9,9,8,8,'#6e7ab0');pOval(g,9,9,7,7,'#c4d0f0');pOval(g,8,8,6,6,'#e8eefc');pOval(g,7,7,4,4,'#ffffff');pRect(g,5,4,2,2,'#ffffff');for(let y=10;y<16;y++)for(let x=4;x<15;x++)if((x+y)%3===0&&Math.hypot(x-9,y-9)<6.5&&Math.hypot(x-9,y-9)>3.5)pPix(g,x,y,'#a8b6e0');return c}
function fpPuff(){const[c,g]=mkC(11,11);[[5,1],[5,9],[1,5],[9,5],[2,2],[8,8],[2,8],[8,2]].forEach(([x,y])=>pRect(g,x,y,1,1,'#ffffff'));pOval(g,5,5,2,2,'#ffffff');return c}
// patinha (gato e coelho) e asa (pinguim e pinguina) desenhadas pixel por pixel: braço entra pela beirada de baixo
const FP_PATA=[".............oooooo.........................","............ohwwwggo........................","...........ohwwwwggGo.......................","....ooooo..owwwwwggGo..ooooo................","...ohwwggo.owwwwwggGo.ohwwggo...............","..ohwwwwgGoowwwwwggGoohwwwggGo..............","..owwwwwgGGowwwwgggGGowwwwgggGo.............","..owwwwggGGGowwwwggGowwwwgggGGo.............","..owwwwggggggGggggggGgggggggGGo.............","..owwwwgggggggggggggggggggggGGo.............","..owwwgggggggggggggggggggggGGGo.............","..owwggggggggggggggggggggggGGGo.............","..owggggggggggggggggggggggGGGGo.............","..ogggggggggggggggggggggggGGGGo.............","..oGggggggggggggggggggggggGGGo..............","...oGgggggggggggggggggggggGGGo..............","...oGGgggggggggggggggggggGGGo...............","....oGGGgggggggggggggggGGGGo................","....oGGGGGgggggggggGGGGGGGo.................","....ogGoGGGGGGGGGGGGGGoGGo..................","....oLoBoGGoGGGGoGGGoBoBDo..................","....oLBBBoBoGGoBoGoBBBBBDo..................","....oLBBBBBBoBBBBoBBBBBBDDo.................","....oLLBBBBBBBBBBBBBBBBBDDo.................",".....oLBBttBBBBBBBttBBBBDDDo................",".....oLBBBBttttttttBBBBBDDDo................","......oLLBBBBBBttttBBBBBBBDDDo..............","......oLBBBBBBBBBBBBBBBBBDDDo...............","......oLBBBBBBBBBBBBBBBBBBDDDo..............",".......oLLBBBttBBBBBBBttBBBBDDDo............",".......oLBBBBBttttttttBBBBBDDDo.............",".......oLBBBBBBBttttBBBBBBBDDDo.............","........oLLBBBBBBBBBBBBBBBBBBBDDDo..........","........oLBBBBBBBBBBBBBBBBBBBDDDo...........","........oLBBBttBBBBBBBttBBBBBDDDo...........",".........oLLBBBBBttttttttBBBBBBDDDo.........",".........oLBBBBBBBBttttBBBBBBBBDDDo.........",".........oLBBBBBBBBBBBBBBBBBBBBDDDo.........","..........oLLBBBBBBBBBBBBBBBBBBBBDDDo.......","..........oLBBBBttBBBBBBBttBBBBBDDDo........","..........oLBBBBBBttttttttBBBBBBDDDo........","...........oLLBBBBBBBBttttBBBBBBBBDDDo......","...........oLBBBBBBBBBBBBBBBBBBBBDDDo.......","...........oLBBBBBBBBBBBBBBBBBBBBDDDo.......","............oLLBBBBttBBBBBBBttBBBBBDDDo.....","............oLBBBBBBttttttttBBBBBBDDDo......","............oLBBBBBBBBttttBBBBBBBBDDDo......",".............oLLBBBBBBBBBBBBBBBBBBBBDDDo....",".............oLBBBBBBBBBBBBBBBBBBBBDDDo.....",".............oLBBBBttBBBBBBBttBBBBBDDDo.....","..............oLLBBBBBBttttttttBBBBBBDDDo...","..............oLBBBBBBBBttttBBBBBBBBDDDo....","..............oLBBBBBBBBBBBBBBBBBBBBDDDo....","...............oLLBBBBBBBBBBBBBBBBBBBBDDDo..","...............oLBBBBttBBBBBBBttBBBBBDDDo...","...............oLBBBBBBttttttttBBBBBBDDDo...","................oLLBBBBBBBBttttBBBBBBBBDDDo.","................oLBBBBBBBBBBBBBBBBBBBBDDDo..","................oLBBBBBBBBBBBBBBBBBBBBDDDo..",".................oLLBBBBttBBBBBBBttBBBBBDDDo",".................oLBBBBBBttttttttBBBBBBDDDo.",".................oLBBBBBBBBttttBBBBBBBBDDDo.","..................oLLBBBBBBBBBBBBBBBBBBBBDDD","..................oLBBBBBBBBBBBBBBBBBBBBDDDo"];
const FP_ASA=["..........ooooo.............................","........ooLLLBBoo...........................",".......oLhLLBBBBDo..........................","......oLhLLBBBBBBDo.........................",".....oLLLLBBBBBBBBDwo.......................","....oLLLBBBfBBBBBBBDwgo.....................","....oLLBBBBBBBfBBBBBDwgo....................","...oLLBBBfBBBBBBBBBBBDwwgo..................","...oLBBBBBBBfBBBBBBBBBDwwgo.................","...oLBBfBBBBBBBBfBBBBBBDwwgo................","...oLBBBBBfBBBBBBBBBBBBDDwwgo...............","....oLBBBBBBBBfBBBBBBBBBDwwgo...............","....oLBBfBBBBBBBBBfBBBBBDDwgo...............",".....oLBBBBBfBBBBBBBBBBBDwwgo...............",".....oLBBBBBBBBBfBBBBBBBDwgo................","......oLBBfBBBBBBBBBBBBBDwgo................","......oLBBBBBBBfBBBBBBBDDwgo................",".......oLBBBBBBBBBBBBBBBDwgo................",".......oLLBBBBfBBBBBBBBBDwgo................","........oLBBBBBBBBBBBBBBDDwgo...............","........oLBBBBBBBBBfBBBBBDwgo...............","........oLBBBBfBBBBBBBBBBDwgo...............",".........oLBBBBBBBBBBBBBBBDwgo..............",".........oLBBBBBBBBBBBBBBBDwgo..............",".........oLLBBBBBBBBBBfBBBDwgo..............","..........oLBBBBBBBBBBBBBBBDwgo.............","..........oLBBBBBBBBBBBBBBBDwgo.............","..........oLBBBBBBBBBfBBBBBDwgo.............","...........oLLBBBBBBBBBBBBBBDwgo............","...........oLBBBBBBBBBBBBBBBDwgo............","...........oLBBBfBBBBBBBBBBBDwgo............","............oLBBBBBBBBBBBBBBBDwgo...........","............oLLBBBBBBBBBBBBBBDwgo...........","............oLBBBBBBfBBBBBBBBDwgo...........",".............oLBBBBBBBBBBBBBBBDwgo..........",".............oLBBBBBBBBBBBBBBBDwgo..........",".............oLLBBBBBBBBBBfBBBDwgo..........","..............oLBBBBBBBBBBBBBBBDwgo.........","..............oLBBBBBBBBBBBBBBBDwgo.........","..............oLBBBBBBBBfBBBBBBDwgo.........","...............oLLBBBBBBBBBBBBBBDwgo........","...............oLBBBBBBBBBBBBBBBDwgo........","...............oLBBBBBBBBBBBfBBBDwgo........","................oLBBBBBBBBBBBBBBBDwgo.......","................oLLBBBBBBBBBBBBBBDwgo.......","................oLBBBBBBBBBBfBBBBDwgo.......",".................oLBBBBBBBBBBBBBBBDwgo......",".................oLBBBBBBBBBBBBBBBDwgo......",".................oLLBBfBBBBBBBBBBBDwgo......","..................oLBBBBBBBBBBBBBBBDwgo.....","..................oLBBBBBBBBBBBBBBBDwgo.....","..................oLBBBBBBBBBBfBBBBDwgo.....","...................oLLBBBBBBBBBBBBBBDwgo....","...................oLBBBBBBBBBBBBBBBDwgo....","...................oLBfBBBBBBBBBBBBBDwgo....","....................oLBBBBBBBBBBBBBBBDwgo...","....................oLLBBBBBBBBBBBBBBDwgo...","....................oLBBBBBBBBfBBBBBBDwgo...",".....................oLBBBBBBBBBBBBBBBDwgo..",".....................oLBBBBBBBBBBBBBBBDwgo..",".....................oLLBBBBBfBBBBBBBBDwgo..","......................oLBBBBBBBBBBBBBBBDwgo.","......................oLBBBBBBBBBBBBBBBDwgo.","......................oLBBBBBBBBBfBBBBBDwgo."];
// cores de cada bicho na mesma grade (a âncora ax = meio da ponta da mão, onde o ursinho fica)
function fpBraco(animal){const pal=PET_PAL[animal],o=PET_OUT,pin=animal==='pinguim'||animal==='pinguina';
  const cor=pin?{o,L:pal.L,B:pal.B,D:pal.D,f:cMix(pal.B,pal.D,.55),w:'#ffffff',g:pal.g,h:'#ffffff'}
    :animal==='gato'?{o,L:pal.L,B:pal.B,D:pal.D,t:pal.t,w:'#fffdf6',g:pal.w,G:pal.g,h:'#ffffff'}
    :{o,L:'#ffffff',B:'#ebe5fa',D:pal.D,t:'#ebe5fa',w:'#ffffff',g:pal.B,G:'#d9d0f0',h:'#ffffff'};
  const c=pxSprite(pin?FP_ASA:FP_PATA,cor);c.ax=pin?12:16;return c}
function fpSprites(){if(FP.spr.urso)return;FP.spr.urso=fpUrso();FP.spr.bola=fpBola();FP.spr.puff=fpPuff();
  FP.spr.pinho=(()=>{const[c,g]=mkC(26,40);pinheiro(g,13,39,38,77);return c})();FP.spr.boneco=(()=>{const[c,g]=mkC(18,26);boneco(g,9,25);return c})();
  FP.spr.presente=(()=>{const[c,g]=mkC(12,12);pRect(g,0,2,12,10,'#1d1634');pRect(g,1,3,10,8,'#e8455a');pRect(g,5,3,2,8,'#ffd23f');pRect(g,1,6,10,2,'#ffd23f');pRect(g,3,0,2,3,'#ffd23f');pRect(g,7,0,2,3,'#ffd23f');return c})()}

// ---------- céu (gira junto com a câmera) ----------
function fpCeu(){const h=Math.ceil(H/2)+24,bw=1024,[c,g]=mkC(bw,h),R=rng(19);
  pGradV(g,0,0,bw,h,[[0,'#3a86ec'],[.6,'#86c4ff'],[1,'#dcecff']]);
  [[60,10],[300,22],[560,8],[820,18]].forEach(([x,y])=>{const S=shp(36,12);sOval(S,10,8,9,4,6);sOval(S,20,6,10,5,6);sOval(S,28,8,7,4,6);g.drawImage(sBake(S),x,y)});
  const[s2,g2]=mkC(bw,h);let x=-60;while(x<bw+60){const mw=80+R()*90,mh=16+R()*22;montanha(g2,x+mw/2,h,mw,mh,Math.floor(R()*999),'rgba(160,190,240,.3)');x+=mw*.55}
  for(let x2=0;x2<bw;x2+=4+R()*7)pinheiro(g2,x2,h,5+R()*7,Math.floor(R()*9999));
  g.drawImage(s2,0,0);g.drawImage(s2,-bw,0);g.drawImage(s2,bw,0);return c}

// ---------- começo ----------
const FP_SPAWN=[[1.5,1.5,0],[22.5,1.5,Math.PI/2],[1.5,22.5,-Math.PI/2],[22.5,22.5,Math.PI]];
function fpStart(){mgStart('fps',90,{cls:'fps',a:['ATIRA',''],b:['TROCA','ursinho']});
  if(!FP.mapa)FP.mapa=fpMapa();if(!FP.tex)fpTexturas();fpSprites();FP.tiros=[];FP.puffs=[];FP.flash=0;FP.hit=0;MTXT.length=0;FPIN.giro=0;
  const meuA=getMyCos().animal,me=myIdx();
  const mk=(idx,cos,sp,cpu,eu)=>{const s=FP_SPAWN[sp];return{idx,animal:cos.animal,cos,x:s[0],y:s[1],a:s[2],cpu,eu,pts:0,tonto:0,cd:0,jt:9,mun:'urso',ando:0,fase:0,
    lado:idx<10?SPRITES[idx]:petSprites(cos),vis:petVistas(cos),tx:s[0],ty:s[1],has:!!cpu||eu,path:[],alvo:null,pensa:0,str:1,trv:0,lx:s[0],ly:s[1]}};
  FP.ps=[];
  if(mode==='solo'){FP.ps.push(mk(0,getMyCos(),0,false,true));Object.keys(BICHOS).filter(a=>a!==meuA).forEach((a,k)=>FP.ps.push(mk(10+k,{animal:a,scarf:['#ffd23f','#5fe3c6','#e8455a'][k],hat:'nada'},k+1,true,false)))}
  else{[0,1].forEach(i=>{const c=i===me?getMyCos():COSP[i];FP.ps.push(mk(i,c,i===0?0:3,false,i===me))})}
  FP.eu=FP.ps.find(p=>p.eu);$('gB').querySelector('small').textContent='ursinho'}
// ---------- andar com parede (escorrega na parede) ----------
function fpLivre(x,y,r){r=r||.22;if(fpParede(x-r,y-r)||fpParede(x+r,y-r)||fpParede(x-r,y+r)||fpParede(x+r,y+r))return false;
  for(const d of FP.mapa.deco)if((x-d.x)**2+(y-d.y)**2<(r+d.r)**2)return false;return true}
function fpMove(p,dx,dy){if(fpLivre(p.x+dx,p.y))p.x+=dx;if(fpLivre(p.x,p.y+dy))p.y+=dy}
function fpVe(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/.15);for(let i=1;i<n;i++){const t=i/n;if(fpParede(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false}return true}
// ---------- tacar ----------
function fpJoga(p){if(p.cd>0||p.tonto>0)return;let a=p.a;
  // mirinha ajuda: se tem bicho bem perto da mira, puxa pra ele
  if(!p.cpu){let best=null,bd=.13;FP.ps.forEach(q=>{if(q===p)return;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d>11)return;const df=Math.abs(angN(Math.atan2(q.y-p.y,q.x-p.x)-p.a));if(df<bd&&fpVe(p,q)){bd=df;best=q}});if(best)a=Math.atan2(best.y-p.y,best.x-p.x)}
  const urso=p.mun==='urso',v=urso?8.5:9.5;
  const t={x:p.x+Math.cos(a)*.3,y:p.y+Math.sin(a)*.3,dx:Math.cos(a)*v,dy:Math.sin(a)*v,z:.42,vz:urso?.55:1.15,gz:urso?1.5:3.2,dono:p,tp:p.mun,giro:0};FP.tiros.push(t);
  p.cd=urso?.6:.38;p.jt=0;if(p.eu){SFX.joga();mgSend({k:'b',x:+t.x.toFixed(2),y:+t.y.toFixed(2),dx:+t.dx.toFixed(2),dy:+t.dy.toFixed(2),tp:t.tp})}else if(Math.hypot(p.x-FP.eu.x,p.y-FP.eu.y)<7)SFX.joga()}
function fpAcertou(t,q){const p=t.dono;q.tonto=1;q.jt=9;FP.puffs.push({x:q.x,y:q.y,z:.35,t:.4});
  if(q.eu){FP.flash=1;FP.shake=.5;vibra(60);SFX.neve();mgSend({k:'ai'});if(p&&mode==='solo')p.pts++;else if(p&&!p.eu)p.pts++;mTexto(W/2,H*.38,'AI!','#ff8fb5')}
  else if(p&&p.eu){if(mode==='solo')p.pts++;FP.hit=.35;SFX.moeda();mTexto(W/2,H/2-14,'+1','#ffd84a')}
  else if(p&&mode==='solo')p.pts++}
// ---------- computador: anda pelo mapa (caminho mais curto), mira em quem tá vendo, joga e fica de ladinho ----------
function fpCaminho(p,gx,gy){const N=FPN,prev=new Int16Array(N*N).fill(-1),q=[(p.y|0)*N+(p.x|0)],ini=q[0],fim=gy*N+gx;prev[ini]=ini;
  for(let h=0;h<q.length;h++){const c=q[h];if(c===fim)break;const cx=c%N,cy=(c/N)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const nx=cx+dx,ny=cy+dy,n=ny*N+nx;if(nx<0||ny<0||nx>=N||ny>=N||prev[n]!==-1||FP.mapa.m[n])return;prev[n]=c;q.push(n)})}
  if(prev[fim]===-1)return[];const out=[];let c=fim;while(c!==ini){out.unshift([c%N+.5,((c/N)|0)+.5]);c=prev[c]}return out}
function fpCpu(p,dt){if(p.tonto>0){p.ando=0;return}
  p.pensa-=dt;if(p.pensa<=0){p.pensa=.3+Math.random()*.2;p.alvo=null;let bd=9.5;FP.ps.forEach(q=>{if(q===p||q.tonto>0)return;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd&&fpVe(p,q)){bd=d;p.alvo=q}});if(Math.random()<.02)p.str*=-1}
  let mx=0,my=0;
  if(p.alvo){const q=p.alvo,want=Math.atan2(q.y-p.y,q.x-p.x)+(p.erro||0),df=angN(want-p.a);p.a=angN(p.a+Math.max(-3*dt,Math.min(3*dt,df)));
    const d=Math.hypot(q.x-p.x,q.y-p.y),fw=d>6?1:d<3?-1:0;mx=Math.cos(p.a)*fw*2.2-Math.sin(p.a)*p.str*1.8;my=Math.sin(p.a)*fw*2.2+Math.cos(p.a)*p.str*1.8;
    if(Math.abs(df)<.2&&p.cd<=0){p.erro=(Math.random()-.5)*.22;p.mun=Math.random()<.3?'bola':'urso';fpJoga(p);p.cd+=.5+Math.random()*.9}}
  else{if(!p.path.length){for(let k=0;k<20;k++){const gx=1+Math.floor(Math.random()*(FPN-2)),gy=1+Math.floor(Math.random()*(FPN-2));if(!FP.mapa.m[gy*FPN+gx]){p.path=fpCaminho(p,gx,gy);if(p.path.length)break}}}
    if(p.path.length){const [tx,ty]=p.path[0],dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d<.25)p.path.shift();else{p.a=angN(p.a+Math.max(-4*dt,Math.min(4*dt,angN(Math.atan2(dy,dx)-p.a))));mx=dx/d*2.4;my=dy/d*2.4}}}
  const ox=p.x,oy=p.y;fpMove(p,mx*dt,my*dt);const mov=Math.hypot(p.x-ox,p.y-oy);p.ando=mov>.001?1:0;
  p.trv=mov<.002&&(mx||my)?p.trv+dt:0;if(p.trv>1){p.path=[];p.str*=-1;p.trv=0}}

function fpTick(dt){const st=mgTempo(dt),g=ctx;tNow+=dt;
  if(st==='vira'){mgVira(g);return}
  const eu=FP.eu,jogo=st==='jogo';if(!eu)return;
  FP.flash=Math.max(0,FP.flash-dt*1.6);FP.hit=Math.max(0,FP.hit-dt);FP.shake=Math.max(0,FP.shake-dt);
  FP.ps.forEach(p=>{p.tonto=Math.max(0,p.tonto-dt);p.cd=Math.max(0,p.cd-dt);p.jt+=dt});
  // eu: girar (arrastando o dedo ou setas), andar (joystick ou WASD), tacar (ATIRA ou espaço), trocar (TROCA ou X)
  let giro=FPIN.giro;FPIN.giro=0;if(keys.ArrowLeft)giro-=2.6*dt;if(keys.ArrowRight)giro+=2.6*dt;eu.a=angN(eu.a+giro);FP.sway=(FP.sway||0)+(Math.max(-1,Math.min(1,giro/Math.max(dt,.001)/5))-(FP.sway||0))*Math.min(1,dt*9);
  if(jogo&&eu.tonto<=0){let f=-FPIN.jy,s=FPIN.jx;if(keys.KeyW||keys.ArrowUp)f=1;if(keys.KeyS||keys.ArrowDown)f=-1;if(keys.KeyA)s=-1;if(keys.KeyD)s=1;
    const m=Math.hypot(f,s);if(m>1){f/=m;s/=m}const ca=Math.cos(eu.a),sa=Math.sin(eu.a),vx=(ca*f*3-sa*s*2.6)*dt,vy=(sa*f*3+ca*s*2.6)*dt;
    const ox=eu.x,oy=eu.y;fpMove(eu,vx,vy);eu.ando=Math.hypot(eu.x-ox,eu.y-oy)>.0005?1:0;if(eu.ando)eu.fase+=dt*9;
    if(GIN.ac!==eu.lac){eu.lac=GIN.ac;fpJoga(eu)}
    if(GIN.bc!==eu.lbc){eu.lbc=GIN.bc;eu.mun=eu.mun==='urso'?'bola':'urso';$('gB').querySelector('small').textContent=eu.mun==='urso'?'ursinho':'bola de neve';SFX.click()}}
  else{eu.lac=GIN.ac;eu.lbc=GIN.bc;eu.ando=0}
  // os outros
  FP.ps.forEach(p=>{if(p.eu)return;if(p.cpu){if(jogo)fpCpu(p,dt);else p.ando=0}else{const k=Math.min(1,dt*12),ox=p.x,oy=p.y;p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.a+=angN(p.ta-p.a)*k;p.ando=Math.hypot(p.x-ox,p.y-oy)>.0008?1:0}if(p.ando)p.fase+=dt*9});
  if(mode!=='solo'&&fn%4===0&&MJ.cd<=.4)mgSend({k:'p',x:+eu.x.toFixed(2),y:+eu.y.toFixed(2),a:+eu.a.toFixed(3),w:eu.ando,t:eu.tonto>0?1:0,j:eu.jt<.3?1:0});
  // ursinhos e bolas voando
  for(let i=FP.tiros.length-1;i>=0;i--){const t=FP.tiros[i];let fim=false;const n=2;
    for(let s=0;s<n&&!fim;s++){const h=dt/n;t.x+=t.dx*h;t.y+=t.dy*h;t.vz-=t.gz*h;t.z+=t.vz*h;t.giro+=h*14;
      if(fpParede(t.x,t.y)){fim=true;break}if(t.z<=0){fim=true;break}
      for(const d of FP.mapa.deco)if((t.x-d.x)**2+(t.y-d.y)**2<(d.r+.06)**2){fim=true;break}
      if(fim)break;
      for(const q of FP.ps){if(q===t.dono||q.tonto>0)continue;if((t.x-q.x)**2+(t.y-q.y)**2<.33**2&&t.z<.66){fim=true;
        if(q.eu||mode==='solo')fpAcertou(t,q);else FP.puffs.push({x:q.x,y:q.y,z:.35,t:.4});break}}}
    if(fim){FP.puffs.push({x:t.x-t.dx*.02,y:t.y-t.dy*.02,z:Math.max(.05,t.z),t:.3});FP.tiros.splice(i,1)}}
  FP.puffs=FP.puffs.filter(p=>(p.t-=dt)>0);
  MJ.me=eu.pts;if(st==='fim')fpFim();
  fpDesenha(g,dt)}
function fpFim(){const ord=FP.ps.slice().sort((a,b)=>b.pts-a.pts),pos=ord.indexOf(FP.eu)+1,nome=p=>p.eu?'Você':p.cpu?BICHOS[p.animal].nome.toLowerCase():'Dupla';
  mgAcabou(pos===1&&(ord[1]?ord[1].pts<FP.eu.pts:true)?'VOCÊ GANHOU!':pos===1?'EMPATOU!':(mode==='solo'?pos+'º LUGAR':'A DUPLA GANHOU!'),ord.map((p,i)=>(i+1)+'º '+nome(p)+' · '+p.pts+' ursinhadas').join('<br>'),pos===1)}
function fpNet(d){const o=FP.ps.find(p=>!p.eu);if(!o)return;
  if(d.k==='p'){o.tx=d.x;o.ty=d.y;o.ta=d.a;if(!o.has){o.x=d.x;o.y=d.y;o.a=d.a;o.has=true}if(d.t&&o.tonto<=0)o.tonto=.8;if(d.j&&o.jt>.4)o.jt=0}
  else if(d.k==='b'){FP.tiros.push({x:d.x,y:d.y,dx:d.dx,dy:d.dy,z:.42,vz:d.tp==='urso'?.55:1.15,gz:d.tp==='urso'?1.5:3.2,dono:o,tp:d.tp,giro:0});SFX.joga()}
  else if(d.k==='ai'){FP.eu.pts++;FP.hit=.35;SFX.moeda();mTexto(W/2,H/2-14,'+1','#ffd84a')}}

// ---------- desenho: céu, paredes e chão (pixel a pixel), figurinhas, mãozinhas, placar ----------
function fpDesenha(g,dt){
  const eu=FP.eu,hor=Math.round(H/2+(FP.shake>0?Math.sin(tNow*40)*2:0)+(eu.ando?Math.abs(Math.sin(eu.fase))*1.2:0)),ca=Math.cos(eu.a),sa=Math.sin(eu.a),plx=-sa*FP_PLANO,ply=ca*FP_PLANO;
  if(!FP.bg||FP.bg.height!==Math.ceil(H/2)+24)FP.bg=fpCeu();
  const bw=FP.bg.width;let ox=-(((eu.a/(Math.PI*2))*bw)%bw);if(ox>0)ox-=bw;for(let x=ox;x<W;x+=bw)g.drawImage(FP.bg,Math.round(x),hor-FP.bg.height+4);
  if(!FP.off||FP.off.width!==W||FP.off.height!==H){const[c,g2]=mkC(W,H);FP.off=c;FP.offG=g2;FP.img=g2.createImageData(W,H);FP.buf=new Uint32Array(FP.img.data.buffer);FP.zb=new Float32Array(W)}
  const buf=FP.buf,zb=FP.zb,N=FPN,M=FP.mapa.m,C=FP.mapa.chao,step=LEVE()?2:1,K=H;buf.fill(0);
  // chão: cada linha abaixo do horizonte, esticada pela distância
  const r0x=ca-plx,r0y=sa-ply,r1x=ca+plx,r1y=sa+ply;
  for(let y=hor+1;y<H;y++){const dist=K*.5/(y-hor),sx=dist*(r1x-r0x)/W*step,sy=dist*(r1y-r0y)/W*step;let fx=eu.x+dist*r0x,fy=eu.y+dist*r0y;const row=y*W,nev=dist>9?Math.min(14,(dist-9)*2):0;
    for(let x=0;x<W;x+=step){const cx=fx|0,cy=fy|0;let c;if(cx<0||cy<0||cx>=N||cy>=N)c=FP.chao[0][0][((fy*16)&15)*16+((fx*16)&15)];else{const tp=C[cy*N+cx],tx=((fx-cx)*16)|0,ty=((fy-cy)*16)|0;c=FP.chao[tp][(cx+cy)&1][ty*16+tx]}
      if(nev&&BAYER[y&3][x&3]<nev)c=FP.nevoa;buf[row+x]=c;if(step===2)buf[row+x+1]=c;fx+=sx;fy+=sy}}
  // paredes: um raio por coluna
  for(let x=0;x<W;x+=step){const cam=2*x/W-1,rx=ca+plx*cam,ry=sa+ply*cam;let mx=eu.x|0,my=eu.y|0;const ddx=Math.abs(1/rx),ddy=Math.abs(1/ry);
    let stx,sty,sdx,sdy;if(rx<0){stx=-1;sdx=(eu.x-mx)*ddx}else{stx=1;sdx=(mx+1-eu.x)*ddx}if(ry<0){sty=-1;sdy=(eu.y-my)*ddy}else{sty=1;sdy=(my+1-eu.y)*ddy}
    let lado=0,tp=0;for(let k=0;k<64;k++){if(sdx<sdy){sdx+=ddx;mx+=stx;lado=0}else{sdy+=ddy;my+=sty;lado=1}if(mx<0||my<0||mx>=N||my>=N){tp=1;break}tp=M[my*N+mx];if(tp)break}
    const perp=Math.max(.05,lado===0?sdx-ddx:sdy-ddy);zb[x]=perp;if(step===2)zb[x+1]=perp;
    const lh=K/perp,y0=Math.round(hor-lh/2),y1=Math.round(hor+lh/2);let wx=lado===0?eu.y+perp*ry:eu.x+perp*rx;wx-=Math.floor(wx);let tx=(wx*FP_TEX)|0;if((lado===0&&rx>0)||(lado===1&&ry<0))tx=FP_TEX-1-tx;
    const tex=lado?FP.tex[tp].b:FP.tex[tp].a,ya=Math.max(0,y0),yb=Math.min(H-1,y1),dv=FP_TEX/(y1-y0||1);let v=(ya-y0)*dv;
    for(let y=ya;y<=yb;y++){const c=tex[((v|0)&31)*FP_TEX+tx];buf[y*W+x]=c;if(step===2)buf[y*W+x+1]=c;v+=dv}}
  FP.offG.putImageData(FP.img,0,0);g.drawImage(FP.off,0,0);
  // figurinhas (longe primeiro), cortadas onde tem parede na frente
  const inv=1/(plx*sa-ca*ply),L=[];
  const add=(wx,wy,img,hw,z,extra)=>{const sx=wx-eu.x,sy=wy-eu.y,trX=inv*(sa*sx-ca*sy),trY=inv*(-ply*sx+plx*sy);if(trY<.12)return;
    const cx=W/2*(1+trX/trY),h=K*hw/trY,w=h*img.width/img.height,chaoY=hor+K*(.5-(z||0))/trY;if(cx+w<0||cx-w>W)return;L.push({img,d:trY,x:cx-w/2,y:chaoY-h,w,h,extra})};
  FP.mapa.deco.forEach(d=>{const im=FP.spr[d.k];add(d.x,d.y,im,d.k==='pinho'?1.25:d.k==='boneco'?.72:d.k==='urso'?.95:.28,0)});
  FP.ps.forEach(p=>{if(p.eu||!p.has)return;const toCam=Math.atan2(eu.y-p.y,eu.x-p.x),df=angN(p.a-toCam),af=Math.abs(df);let img;
    const f=p.tonto>0?3:p.jt<.25?4:p.ando?(Math.floor(p.fase/Math.PI)%2?1:2):0;
    if(af<.8)img=p.vis.frente[f];else if(af>2.35)img=p.vis.costas[f];else{const dirTela=Math.cos(p.a)*plx+Math.sin(p.a)*ply>0?0:1,fr=p.tonto>0?5:p.jt<.25?3:p.ando?[1,7,2,8][Math.floor(p.fase*.7)%4]:0;img=(p.lado[fr]||p.lado[0])[dirTela]}
    add(p.x,p.y,img,.62,0,{bicho:p})});
  FP.tiros.forEach(t=>add(t.x,t.y,t.tp==='urso'?FP.spr.urso:FP.spr.bola,t.tp==='urso'?.2:.12,t.z-.1,{tiro:t}));
  FP.puffs.forEach(p=>{const d=Math.hypot(p.x-eu.x,p.y-eu.y);if(d>.6)add(p.x,p.y,FP.spr.puff,.25*(1.4-p.t),p.z-.1)});
  L.sort((a,b)=>b.d-a.d).forEach(o=>{const x0=Math.max(0,Math.floor(o.x)),x1=Math.min(W-1,Math.floor(o.x+o.w)),iw=o.img.width,ih=o.img.height;let ini=-1;
    if(o.extra&&o.extra.bicho){g.globalAlpha=.25;pOval(g,o.x+o.w/2,o.y+o.h,Math.max(1,o.w*.35),Math.max(1,o.w*.08),'#1d1634');g.globalAlpha=1}
    const desenha=(a,b)=>{const s0=(a-o.x)/o.w*iw,s1=(b+1-o.x)/o.w*iw;g.drawImage(o.img,Math.max(0,s0),0,Math.max(.01,Math.min(iw,s1)-Math.max(0,s0)),ih,a,Math.round(o.y),b-a+1,Math.round(o.h))};
    for(let x=x0;x<=x1+1;x++){const vis=x<=x1&&o.d<zb[x];if(vis&&ini<0)ini=x;if(!vis&&ini>=0){desenha(ini,x-1);ini=-1}}
    if(o.extra&&o.extra.bicho&&o.extra.bicho.tonto>0)mgTonto(g,Math.round(o.x+o.w/2),Math.round(o.y-2))});
  fpMaos(g);
  // mira (fica rosa quando tem bicho nela) e marquinha de acerto
  let naMira=false;FP.ps.forEach(q=>{if(q.eu||!q.has)return;const d=Math.hypot(q.x-eu.x,q.y-eu.y);if(d<11&&Math.abs(angN(Math.atan2(q.y-eu.y,q.x-eu.x)-eu.a))<.13&&fpVe(eu,q))naMira=true});
  const cx=Math.round(W/2),cy=Math.round(H/2),mc=naMira?'#ff6fae':'#ffffff';[[-4,0,3,1],[2,0,3,1],[0,-4,1,3],[0,2,1,3]].forEach(([x,y,w,h])=>{pRect(g,cx+x-1,cy+y-1,w+2,h+2,'#1d1634')});[[-4,0,3,1],[2,0,3,1],[0,-4,1,3],[0,2,1,3]].forEach(([x,y,w,h])=>pRect(g,cx+x,cy+y,w,h,mc));
  if(FP.hit>0)[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([dx,dy])=>{for(let k=3;k<6;k++)pPix(g,cx+dx*k,cy+dy*k,'#ffd84a')});
  if(FP.flash>0){g.globalAlpha=FP.flash*.45;pRect(g,0,0,W,H,'#ff6fae');g.globalAlpha=1;for(let i=0;i<4;i++){const a=tNow*5+i*1.6;pRect(g,cx+Math.cos(a)*22,cy-30+Math.sin(a)*6,2,2,CP.y1)}}
  mTextos(g,dt);
  // placar: todo mundo em ordem, tempo no meio, mapinha
  const ord=FP.ps.slice().sort((a,b)=>b.pts-a.pts);pRect(g,4,4,68,4+ord.length*9,'#1d1634cc');
  ord.forEach((p,i)=>{const y=7+i*9;pRect(g,7,y,5,5,'#1d1634');pRect(g,8,y+1,3,3,FP_COR[p.animal]);pxText(g,(p.eu?'VOCÊ':p.cpu?BICHOS[p.animal].nome:rotDupla()),15,y,p.eu?'#ffd84a':'#ffffff');pxText(g,String(p.pts),62,y,'#ffffff')});
  const tt=String(Math.ceil(MJ.t)).padStart(2,'0');pRect(g,W/2-16,4,32,14,'#1d1634');pxTextC(g,tt,W/2,8,MJ.t<=10&&Math.floor(MJ.t*4)%2?CP.red0:'#ffffff');
  {const s=2,mx0=W-FPN*s-6,my0=34;g.globalAlpha=.85;pRect(g,mx0-2,my0-2,FPN*s+4,FPN*s+4,'#1d1634');g.globalAlpha=1;
    for(let y=0;y<FPN;y++)for(let x=0;x<FPN;x++){const t=M[y*FPN+x];if(t)pRect(g,mx0+x*s,my0+y*s,s,s,t===1?'#8a86a0':t===2?'#7ac8f0':t===5?'#2f7a4a':t===6?'#ff7aa6':'#8b5a3c')}
    FP.ps.forEach(p=>{if(!p.has)return;pRect(g,mx0+p.x*s-1,my0+p.y*s-1,3,3,p.eu?'#ffffff':FP_COR[p.animal])});pPix(g,mx0+eu.x*s+Math.cos(eu.a)*3,my0+eu.y*s+Math.sin(eu.a)*3,'#ffffff')}
  mgContagem(g,'ARRASTA NA DIREITA PRA MIRAR · ATIRA TACA');
}
// mãozinhas do teu bicho segurando o ursinho (ou a bola de neve), com a animação de tacar
function fpMaos(g){const eu=FP.eu,key='b'+eu.animal;if(!FP.spr[key])FP.spr[key]=fpBraco(eu.animal);const br=FP.spr[key];
  const cdTot=eu.mun==='urso'?.6:.38,t=eu.jt;let dx=0,dy=0,segura=true;
  if(t<.08){dx=7;dy=8}else if(t<.2){dx=-22;dy=-14;segura=false}else if(t<.36){dy=46;segura=false}else if(t<cdTot){dy=Math.round(46*(1-(t-.36)/(cdTot-.36)))}
  const bob=eu.ando?Math.abs(Math.sin(eu.fase))*3:Math.sin(tNow*2)*1;dy+=Math.round(bob);dx+=eu.ando?Math.round(Math.sin(eu.fase)*2):0;
  dx-=Math.round((FP.sway||0)*12); // girando a câmera, as mãos ficam um tiquinho pra trás
  if(eu.tonto>0){dy+=44;dx+=Math.round(Math.sin(tNow*20)*3)}
  const bx=Math.round(W*.63)+dx,topo=H-46+dy; // meio da ponta da mão da direita
  // mão esquerda, descansando lá embaixo
  const lx=Math.round(W*.27)-Math.round(dx/3),lt=H-24+Math.round(bob)+(eu.tonto>0?30:0)+(t<.2?0:Math.round(Math.max(0,dy)/4));
  g.save();g.translate(lx,0);g.scale(-1,1);g.drawImage(br,-br.ax,lt);g.restore();
  // o que tá segurando: em cima da ponta da mão, encostando nos dedinhos
  if(segura){if(!FP.spr.bolaMao)FP.spr.bolaMao=fpBolaMao();const it=eu.mun==='urso'?FP.spr.urso:FP.spr.bolaMao;g.drawImage(it,Math.round(bx-it.width/2),Math.round(topo+(eu.mun==='urso'?6:4)-it.height))}
  g.drawImage(br,bx-br.ax,topo)}

// joystick (andar) e arrastar na direita (girar a câmera)
{const base=$('gJoy'),knob=$('gJoyK');let pid=null;
  const upd=e=>{const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;let dx=(e.clientX-cx)/R,dy=(e.clientY-cy)/R;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}FPIN.jx=dx;FPIN.jy=dy;knob.style.transform=`translate(${dx*R*.6}px,${dy*R*.6}px)`};
  base.addEventListener('pointerdown',e=>{e.preventDefault();unlock();pid=e.pointerId;base.setPointerCapture(pid);upd(e)});
  base.addEventListener('pointermove',e=>{if(e.pointerId===pid)upd(e)});
  ['pointerup','pointercancel'].forEach(ev=>base.addEventListener(ev,e=>{if(e.pointerId===pid){pid=null;FPIN.jx=FPIN.jy=0;knob.style.transform=''}}));
  const olha=$('gLook');let lp=null,lx=0;
  olha.addEventListener('pointerdown',e=>{e.preventDefault();lp=e.pointerId;lx=e.clientX;olha.setPointerCapture(lp)});
  olha.addEventListener('pointermove',e=>{if(e.pointerId!==lp)return;FPIN.giro+=(e.clientX-lx)*.0085;lx=e.clientX});
  ['pointerup','pointercancel'].forEach(ev=>olha.addEventListener(ev,e=>{if(e.pointerId===lp)lp=null}))}
MINI.fps={start:fpStart,tick:fpTick,net:fpNet};
