// ===== INÍCIO =====
gen();prerender();setVisual();camBottom=ROWS*T-H;resetGame();
{const a=$('art').getContext('2d');a.drawImage(SPRITES[0][0][0],10,8);a.drawImage(SPRITES[1][0][1],42,8);for(let x=20;x<44;x++){const y=Math.round(15+Math.sin((x-20)/24*Math.PI)*4);a.fillStyle='#6b3a1f';a.fillRect(x,y+1,1,1);a.fillStyle=(x%4<2)?'#d9965a':'#b8743d';a.fillRect(x,y,1,1)}}
addEventListener('resize',()=>{fit();camBottom=ROWS*T-H;resize3d()});
let last=performance.now(),acc=0,fn=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(mode!=='none'){acc+=dt;while(acc>=1/60){sim(1/60);acc-=1/60}if(mode!=='solo'&&fn%2===0)sendState()}fn++;
  fxTick(dt);cam(dt);const hr=use3d?render3d(dt):render(dt);
  if(mode!=='none'&&fn%6===0){$('hH').textContent=Math.max(0,hr)+"m";$('hT').textContent=fmt(Math.floor(timer));$('hF').textContent=FISH.filter(f=>f.got).length+'/'+FISH.length}
}
requestAnimationFrame(loop);
