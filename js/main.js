// ===== INÍCIO =====
gen();prerender();camBottom=ROWS*T-H;resetGame();applyCosAll();tocar('menu');
if(!myCos||!myCos.animal||!BICHOS[myCos.animal])abrirBichos();
netInicio();
// o paredão da montanha é feito com calma ainda no menu (assim entrar na montanha é na hora)
setTimeout(()=>{if(scene==='menu'&&!PAREDE)paredao()},2500);
addEventListener('resize',()=>{fit();camBottom=ROWS*T-H});
let last=performance.now(),acc=0,fn=0,acc30=0;
function loop(now){
  requestAnimationFrame(loop);
  let dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
  // gráfico LEVE: desenha 30 vezes por segundo (metade do trabalho)
  if(LEVE()){acc30+=dt;if(acc30<1/32)return;dt=Math.min(.1,acc30);acc30=0}
  fn++;
  if(scene==='menu'){menuTick(dt);return}
  if(scene==='hub'){hubTick(dt);return}
  if(scene==='fish'){fishTick(dt);return}
  if(MINI[scene]){MINI[scene].tick(dt);return}
  if(scene==='climb'){acc+=dt;while(acc>=1/60){sim(1/60);acc-=1/60}if(mode!=='solo'&&fn%2===0)sendState()}
  PL.forEach(p=>{if(p.feliz>0)p.feliz-=dt});
  fxTick(dt);cam(dt);const hr=render(dt);
  if(scene==='climb'&&fn%6===0){$('hH').textContent=Math.max(0,hr)+"m";$('hT').textContent=fmt(Math.floor(timer));$('hF').textContent=FISH.filter(f=>f.got).length+'/'+FISH.length}
}
requestAnimationFrame(loop);
