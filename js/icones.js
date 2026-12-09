// ===== ÍCONES PIXEL (nada de emoji) =====
const ARW=["...#...","..##...",".######","#######",".######","..##...","...#..."];
const ICONS={
  L:ARW,R:ARW.map(r=>r.split('').reverse().join('')),
  up:["...#...","..###..",".#####.","#######","..###..","..###..","..###.."],
  dn:["..###..","..###..","..###..","#######",".#####.","..###..","...#..."],
  bola:["..www..",".wwwwp.","wwwwwwp","wwwwwpp","wwwwwpp",".wwwpp.","..ppp.."],
  fogo:["...o...","..oo...",".ooo.o.",".oodoo.","oodddoo","odd#ddo",".od#do."],
  nota:["...####","...#..#","...#..#","...#..#",".###.##","####.##",".##...."],
  grab:[".....#.....","....#.#....",".....#.....","...#####...",".....#.....",".....#.....","#....#....#","##...#...##",".#...#...#.","..##.#.##..","....###...."],
  sw:[".....#...",".....##..","########.",".....##..",".....#...","...#.....","..##.....",".########","..##.....","...#....."],
  fish:["..ooo..d",".ooooodd","ookooodd",".ooooodd","..ooo..d"],
  pad:["..#########..",".##k#####o##.","##kkk###o#o##","###k#####o###","#############","####.....####",".##.......##."],
  taca:["ooooooo","o.#oo.o",".o#ooo.","..ooo..","...o...","..ooo..",".ddddd."],
  mt:["....w....","...www...","..pwpwp..",".ppppppp.","ppppppppp"]};
const ICOL={'#':'#ffffff',o:'#ffb347',d:'#ff8a2a',k:'#1b1233',w:'#f3f5ff',p:'#a58cf0'};
function icon(n,s){const rows=ICONS[n],h=rows.length,w=rows[0].length;let sh='',fg='';
  rows.forEach((row,y)=>{for(let x=0;x<w;x++){const ch=row[x];if(ch==='.')continue;sh+=`<rect x="${x+1}" y="${y+1}" width="1" height="1" fill="#0b0618"/>`;fg+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${ICOL[ch]}"/>`}});
  return`<svg width="${(w+1)*s}" height="${(h+1)*s}" viewBox="0 0 ${w+1} ${h+1}" shape-rendering="crispEdges">${sh}${fg}</svg>`}
document.querySelectorAll('.ic').forEach(e=>e.innerHTML=icon(e.dataset.i,+e.dataset.s||2));
