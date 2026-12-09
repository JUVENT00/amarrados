// ===== JOGOS: atalho da vila pra qualquer jogo =====
// Botão JOGOS no canto → cartinhas de cada jogo com uma foto tirada da própria vila (mesmas camadas, mesmo clima).
// Toca numa e o bicho vai de trenó até a casinha (viajar() em mundo.js). Cada cartinha mostra quantas vezes tu ganhou.
const JG_W=128,JG_H=84,JG_DX={fish:-18},JG_DY={fps:3}; // empurra a foto pro lado/pra baixo quando a placa fica fora do centro
let REC={};try{REC=JSON.parse(localStorage.getItem('amarrados-rec')||'{}')||{}}catch(e){}
function ganhou(c){if(!c)return;REC[c]=(REC[c]||0)+1;try{localStorage.setItem('amarrados-rec',JSON.stringify(REC))}catch(e){}}
// foto da vila em volta da casinha: céu, serras, morros, vila e efeitos (bandeiras, luzes, globo), sem os bichos
function fotoEstacao(s,cw,ch){const LT=laneTop(),[c,g]=mkC(cw,ch),cam=Math.round(s.x-W/2),ox=Math.round(W/2-cw/2+(JG_DX[s.id]||0)),oy=Math.round(LT+7-ch+(JG_DY[s.id]||0));
  g.translate(-ox,-oy);
  g.drawImage(MW.ceu,0,0);g.drawImage(MW.longe,-Math.round(cam*.22),0);g.drawImage(MW.meio,-Math.round(cam*.5),0);g.drawImage(MW.vila,-cam,0);
  fxMundo(g,cam);return c}
function abrirJogos(){if(scene!=='hub'||RIDE.on)return;SFX.abre();
  if(!MW||MW.W!==W||MW.H!==H||MW.ck!==climaAgora())buildMundo();
  const L=$('jgList'),lst=STATIONS.filter(s=>s.ok&&s.id!=='loja');
  if(!L.children.length)L.innerHTML=lst.map(s=>`<button class="jg px pDark" data-id="${s.id}"><canvas width="${JG_W}" height="${JG_H}"></canvas><span>${s.nome}</span><small></small></button>`).join('');
  // tamanho da foto: o maior que couber, sempre em pixels inteiros na tela do celular
  const land=innerWidth>innerHeight,cols=land?4:2,rows=Math.ceil(lst.length/cols),dpr=devicePixelRatio||1;
  const aw=Math.min(innerWidth*.96,land?860:420)/cols-24,ah=(innerHeight-(land?86:150))/rows-(land?40:48);
  const z=Math.max(1,Math.floor(Math.min(aw/JG_W,ah/JG_H,2.5)*dpr))/dpr;
  L.style.setProperty('--jw',Math.round(JG_W*z)+'px');L.style.setProperty('--jh',Math.round(JG_H*z)+'px');
  const p=HP[myIdx()];
  [...L.children].forEach(b=>{const s=STATIONS.find(t=>t.id===b.dataset.id),c=b.querySelector('canvas'),g=c.getContext('2d');
    g.imageSmoothingEnabled=false;g.clearRect(0,0,JG_W,JG_H);g.drawImage(fotoEstacao(s,JG_W,JG_H),0,0);
    const n=REC[s.id]||0,aqui=Math.abs(p.x-s.x)<30;b.classList.toggle('aqui',aqui);
    b.querySelector('small').innerHTML=aqui?'TU TÁ AQUI':n?icon('taca',1)+n+(n>1?' VITÓRIAS':' VITÓRIA'):'&nbsp;'});
  show('sJogos')}
$('hJogos').onclick=abrirJogos;
$('jgBack').onclick=()=>{hide('sJogos');SFX.volta()};
$('jgList').addEventListener('click',e=>{const b=e.target.closest('.jg');if(!b)return;hide('sJogos');viajar(b.dataset.id)});
addEventListener('keydown',e=>{if(scene==='hub'&&e.code==='KeyJ'&&!e.repeat){if($('sJogos').classList.contains('show'))hide('sJogos');else abrirJogos()}});
