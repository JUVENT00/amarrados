// ===== PESCA NO GELO (minigame 2D, leve) =====
// Toca PESCAR pra jogar a linha. Quando aparecer o "!", toca rápido pra puxar.
// Sozinho: a dupla é um pinguim do computador. Online: cada um pesca no seu celular e o placar sincroniza.
const FISHES=[{n:'PEIXINHO',p:1,c:'#ffb347',w:70},{n:'PEIXÃO',p:3,c:'#5fd0f0',w:20},{n:'DOURADO',p:5,c:'#ffd23f',w:7},{n:'BOTA VELHA',p:0,c:'#8b5a3c',w:3}];
const PS={on:false,t:60,cd:3,me:null,ot:null,over:false};
const mkFisher=()=>({st:'idle',t:0,score:0,lbl:'',lt:0,lastFish:null,pop:0});
function pickFish(){let r=Math.random()*100;for(const f of FISHES){if((r-=f.w)<0)return f}return FISHES[0]}
function startFish(){
  scene='fish';PS.on=true;PS.t=60;PS.cd=3.2;PS.over=false;PS.me=mkFisher();PS.ot=mkFisher();PS.cpu=1+Math.random();
  ['sHub','sLoja','sFimP'].forEach(hide);$('hctl').style.display='none';$('ctl').style.display='none';$('hud').style.display='none';
  $('fctl').style.display='block';cv.style.display='block';$('g3').style.display='none';
}
function fishTap(){unlock();const f=PS.me;if(!PS.on||PS.cd>0||PS.over)return;
  if(f.st==='idle'){f.st='wait';f.t=1.2+Math.random()*3.3;SFX.grip();fsSend()}
  else if(f.st==='wait'){f.st='idle';f.t=.6;f.lbl='PUXOU CEDO!';f.lt=1;SFX.hit();fsSend()}
  else if(f.st==='bite'){const k=pickFish();f.score+=k.p;f.lastFish=k;f.pop=1;f.lbl=k.n+(k.p?' +'+k.p:'');f.lt=1.3;f.st='got';f.t=1;SFX.fish();fsSend()}
}
function fsSend(){if(mode==='host'||mode==='guest')send({t:'fs',s:PS.me.score,st:PS.me.st,l:PS.me.lbl,f:PS.me.lastFish?FISHES.indexOf(PS.me.lastFish):-1})}
function gotFs(d){const o=PS.ot;if(!o)return;if(d.s>o.score&&d.f>=0){o.lastFish=FISHES[d.f];o.pop=1}o.score=d.s;o.st=d.st;if(d.l){o.lbl=d.l;o.lt=1.3}}
function stepFisher(f,dt,cpu){
  f.lt=Math.max(0,f.lt-dt);f.pop=Math.max(0,f.pop-dt*1.4);
  if(f.st==='wait'){f.t-=dt;if(f.t<=0){f.st='bite';f.t=.85;if(!cpu)SFX.spring()}}
  else if(f.st==='bite'){f.t-=dt;if(cpu&&f.t<.85-PS.cpu*.25){const k=pickFish();f.score+=k.p;f.lastFish=k;f.pop=1;f.lbl=k.n+(k.p?' +'+k.p:'');f.lt=1.3;f.st='got';f.t=1}
    else if(f.t<=0){f.st='idle';f.t=.4;f.lbl='ESCAPOU!';f.lt=1;if(!cpu){SFX.hit();fsSend()}}}
  else if(f.st==='got'||f.st==='idle'){f.t-=dt;if(f.st==='got'&&f.t<=0){f.st='idle';f.t=0;if(!cpu)fsSend()}
    if(cpu&&f.st==='idle'&&f.t<=0&&Math.random()<dt*2){f.st='wait';f.t=1.2+Math.random()*3.3}}
}
function fishTick(dt){
  if(!PS.on)return;tNow+=dt;
  if(PS.cd>0){PS.cd-=dt}else if(!PS.over){PS.t-=dt;stepFisher(PS.me,dt,false);if(mode==='solo')stepFisher(PS.ot,dt,true);else{PS.ot.lt=Math.max(0,PS.ot.lt-dt);PS.ot.pop=Math.max(0,PS.ot.pop-dt*1.4)}
    if(PS.t<=0){PS.t=0;PS.over=true;setTimeout(fishEnd,900)}}
  drawFish();
}
function fishEnd(){if(scene!=='fish')return;const a=PS.me.score,b=PS.ot.score;
  $('fpT').textContent=a>b?'VOCÊ GANHOU!':a<b?'A DUPLA GANHOU!':'EMPATOU!';
  $('fpS').innerHTML='Você: '+a+' pontos<br>Dupla: '+b+' pontos';
  $('fpA').style.display=mode==='guest'?'none':'block';show('sFimP');SFX.win()}

function drawFish(){
  const g=ctx,w=W,h=H,land=w>h;
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#e7a8d8');gr.addColorStop(.35,'#f6dff2');gr.addColorStop(.36,'#dbe9fb');gr.addColorStop(1,'#b8d4f4');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle='#c9b6e8';for(let i=0;i<5;i++){const x=i*w/4-20,b=h*.36;g.beginPath();g.moveTo(x,b);g.lineTo(x+30,b-26-(i%2)*14);g.lineTo(x+60,b);g.fill()}
  g.fillStyle='#ffffff';for(let i=0;i<30;i++){const x=(i*47+tNow*8)%w,y=(i*83+tNow*14)%h;g.fillRect(x|0,y|0,1,1)}
  // dois buracos e os pinguins
  const hy=Math.round(h*(land?.66:.62)),pos=[w*.3,w*.7];
  [PS.me,PS.ot].forEach((f,k)=>{const idx=k===0?myIdx():1-myIdx(),hx=Math.round(pos[k]);
    g.fillStyle='#8fb4dc';g.beginPath();g.ellipse(hx,hy,22,8,0,0,7);g.fill();g.fillStyle='#173352';g.beginPath();g.ellipse(hx,hy,18,6,0,0,7);g.fill();
    g.fillStyle='#2b5a86';g.fillRect(hx-12,hy-1,24,1);
    const px=hx+(k===0?-28:16),py=hy-14;const spr=SPRITES[idx][f.st==='bite'?3:0][k===0?0:1];g.drawImage(spr,px-6+6,py-17+12);
    // vara e linha
    const rx=px+(k===0?14:-2),ry=py-8,tipx=hx+(k===0?-6:6),tipy=hy-26;
    g.strokeStyle='#6a3a1d';g.lineWidth=1;g.beginPath();g.moveTo(rx,ry);g.lineTo(tipx,tipy);g.stroke();
    if(f.st==='wait'||f.st==='bite'){const bob=f.st==='bite'?Math.sin(tNow*30)*2:Math.sin(tNow*3);g.strokeStyle='#ffffffaa';g.beginPath();g.moveTo(tipx,tipy);g.lineTo(hx,hy+bob);g.stroke();
      g.fillStyle='#e8455a';g.fillRect(hx-1,hy-2+bob,3,3);g.fillStyle='#fff';g.fillRect(hx-1,hy-2+bob,3,1)}
    if(f.st==='bite'){g.fillStyle='#ffd23f';g.font='16px "Press Start 2P",monospace';g.textAlign='center';g.fillText('!',hx,hy-34+Math.sin(tNow*20)*2)}
    if(f.pop>0&&f.lastFish){const fy=hy-10-(1-f.pop)*30;g.fillStyle=f.lastFish.c;if(f.lastFish.p){g.fillRect(hx-5,fy,9,4);g.fillRect(hx+4,fy-1,3,6);g.fillStyle='#1b1233';g.fillRect(hx-3,fy+1,1,1)}else{g.fillRect(hx-3,fy-4,5,8);g.fillRect(hx-3,fy+2,9,3)}}
    if(f.lt>0){g.globalAlpha=Math.min(1,f.lt*2);g.fillStyle='#1b1233';g.font='7px "Press Start 2P",monospace';g.textAlign='center';g.fillText(f.lbl,hx,hy+24);g.globalAlpha=1}
    g.fillStyle=k===0?'#1b1233':'#5a3fa0';g.font='7px "Press Start 2P",monospace';g.textAlign='center';g.fillText(k===0?'VOCÊ':'DUPLA',hx,hy+38);
  });
  // placar e tempo
  g.textAlign='center';g.font='10px "Press Start 2P",monospace';
  g.fillStyle='#1b1233';g.fillRect(w/2-36,6,72,18);g.fillStyle='#fff';g.fillText(String(Math.ceil(PS.t)).padStart(2,'0')+'s',w/2,20);
  g.fillStyle='#3f74e6';g.fillText(PS.me.score,w*.3,20);g.fillStyle='#ff5fa0';g.fillText(PS.ot.score,w*.7,20);
  if(PS.cd>0){g.fillStyle='#1b1233cc';g.fillRect(0,h/2-26,w,40);g.fillStyle='#fff';g.font='20px "Press Start 2P",monospace';g.fillText(PS.cd>.6?Math.ceil(PS.cd-.6):'VAI!',w/2,h/2+2)}
  else if(PS.me.st==='idle'&&PS.t>57){g.fillStyle='#1b1233';g.font='7px "Press Start 2P",monospace';g.fillText('TOCA EM PESCAR, ESPERA O ! E TOCA DE NOVO',w/2,h*.3)}
}
$('fBtn').addEventListener('pointerdown',e=>{e.preventDefault();fishTap()});
addEventListener('keydown',e=>{if(scene==='fish'&&(e.code==='Space'||e.code==='ArrowUp')&&!e.repeat)fishTap()});
