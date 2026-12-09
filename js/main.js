// ===== INÍCIO =====
gen();prerender();camBottom=ROWS*T-H;resetGame();applyCosAll();
if(!myCos||!myCos.animal||!BICHOS[myCos.animal])abrirBichos();
function desenhaArte(){const c=$('art'),a=c.getContext('2d');a.imageSmoothingEnabled=false;a.clearRect(0,0,c.width,c.height);
  a.drawImage(SPRITES[0][0][0],4,2);a.drawImage(SPRITES[1][0][1],c.width-FW-4,2);
  for(let x=20;x<c.width-20;x++){const y=Math.round(19+Math.sin((x-20)/(c.width-40)*Math.PI)*5);a.fillStyle='#6b3a1f';a.fillRect(x,y+1,1,1);a.fillStyle=(x%4<2)?'#d9965a':'#b8743d';a.fillRect(x,y,1,1)}}
desenhaArte();
addEventListener('resize',()=>{fit();camBottom=ROWS*T-H});
let last=performance.now(),acc=0,fn=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.1,(now-last)/1000);last=now;
  fn++;
  if(scene==='hub'){hubTick(dt);return}
  if(scene==='fish'){fishTick(dt);return}
  if(scene==='climb'){acc+=dt;while(acc>=1/60){sim(1/60);acc-=1/60}if(mode!=='solo'&&fn%2===0)sendState()}
  fxTick(dt);cam(dt);const hr=render(dt);
  if(scene==='climb'&&fn%6===0){$('hH').textContent=Math.max(0,hr)+"m";$('hT').textContent=fmt(Math.floor(timer));$('hF').textContent=FISH.filter(f=>f.got).length+'/'+FISH.length}
}
requestAnimationFrame(loop);
