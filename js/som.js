// ===== SOM: efeitos e músicas (tudo gerado na hora pelo WebAudio, sem arquivo de áudio) =====
// Volume em 3 partes: GERAL (tudo), MÚSICA e EFEITOS. Os valores ficam em OPC (config.js).
let AC=null,MG=null,MUSG=null,SFXG=null,PULSO=null,PULSO8=null,RUIDO=null;
function unlock(){
  if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    MG=AC.createGain();MUSG=AC.createGain();SFXG=AC.createGain();MUSG.connect(MG);SFXG.connect(MG);MG.connect(AC.destination);aplicaVolume();
    // onda de pulso 25% e 12,5% (o som de videogame antigo) e um pedaço de ruído pra bateria
    const pw=d=>{const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++){re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI);im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI)}return AC.createPeriodicWave(re,im)};
    PULSO=pw(.25);PULSO8=pw(.125);
    RUIDO=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=RUIDO.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    if(MUS.nome)MUS.next=AC.currentTime+.08}
  if(AC.state==='suspended')AC.resume()}
function aplicaVolume(){if(!MG)return;const t=AC.currentTime;MG.gain.setTargetAtTime(OPC.vol,t,.03);MUSG.gain.setTargetAtTime(OPC.mus*.55,t,.03);SFXG.gain.setTargetAtTime(OPC.sfx,t,.03)}
// celular bloqueado ou app em segundo plano: para o som (economiza bateria)
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else{AC.resume();MUS.next=Math.max(MUS.next,AC.currentTime+.06)}});

function tone(f1,f2,d,type='square',v=.05,dl=0){if(!AC)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();
  if(type==='pulso')o.setPeriodicWave(PULSO);else o.type=type;
  o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(SFXG);o.start(t);o.stop(t+d+.02)}
function chiado(d,f,v,dl=0,alvo){if(!AC)return;const t=AC.currentTime+dl,s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=RUIDO;fl.type='highpass';fl.frequency.value=f;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(alvo||SFXG);s.start(t,Math.random()*.3);s.stop(t+d+.02)}
const SFX={
  jump:()=>tone(420,760,.09,'pulso',.05),grip:()=>tone(180,120,.06,'triangle',.08),
  fish:()=>{tone(880,880,.06,'pulso');tone(1320,1320,.08,'pulso',.05,.06)},spring:()=>tone(260,980,.18,'triangle',.09),
  cp:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.1,'pulso',.05,i*.08)),hit:()=>{tone(300,60,.3,'sawtooth',.05);chiado(.15,800,.08)},
  win:()=>[523,659,784,1046,1318].forEach((f,i)=>tone(f,f,.16,'pulso',.06,i*.12)),
  click:()=>tone(1200,900,.035,'pulso',.035),abre:()=>{tone(500,900,.07,'pulso',.04);tone(900,1300,.07,'pulso',.03,.05)},volta:()=>tone(700,380,.08,'pulso',.04),
  joga:()=>{chiado(.12,2500,.07);tone(500,250,.1,'triangle',.06)},neve:()=>{chiado(.18,900,.14);tone(160,70,.14,'triangle',.1)},
  moeda:()=>{tone(988,988,.05,'pulso',.05);tone(1319,1319,.12,'pulso',.05,.05)},bate:()=>{chiado(.3,300,.18);tone(140,40,.3,'square',.06)},
  turbo:()=>tone(200,900,.25,'pulso',.05),tick:()=>tone(660,660,.07,'pulso',.05),vai:()=>tone(990,990,.25,'pulso',.06),
  perfeito:()=>{tone(1046,1046,.05,'pulso',.04);tone(1568,1568,.07,'pulso',.035,.04)},erro:()=>tone(200,140,.12,'square',.04),
  treno:d=>{chiado(d,1400,.05);tone(260,520,.14,'triangle',.05)},pio:()=>{tone(2600,3300,.04,'pulso',.012);tone(2900,3600,.04,'pulso',.01,.07)},freia:()=>{chiado(.32,500,.12);tone(300,150,.18,'triangle',.05)}};
function evt(k,i,x){if(SFX[k])SFX[k]();if(mode==='host'||mode==='guest')send({t:'e',k,i,x})}

// ===== MÚSICAS =====
// Cada música: bpm e canais. Cada canal é uma lista de passos (colcheias). Nota tipo "E5" ou "A#4", "." segura a nota de antes, "-" silêncio.
// Bateria: k = bumbo, s = caixa, h = chimbal (pode juntar: "ks").
const SONGS={
  menu:{nome:'TEMA DO PENGU',bpm:100,
    lead:'E5 . G5 . C6 . B5 A5 G5 . E5 . A5 . . G5 F5 . A5 . C6 . D6 C6 B5 . G5 . D5 . . . E5 G5 C6 E6 D6 . C6 . A5 . G5 E5 G5 . A5 . F5 . E5 F5 A5 . G5 F5 E5 . D5 . C5 . - -',
    bass:'C3 . C4 . C3 . G3 . A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . G2 . G3 . G2 . D3 . C3 . C4 . C3 . G3 . A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . G2 . G3 . C3 . - -',
    arp:'- C5 E5 G5 - C5 E5 G5 - A4 C5 E5 - A4 C5 E5 - F4 A4 C5 - F4 A4 C5 - G4 B4 D5 - G4 B4 D5',
    bat:'k . h . s . h . k . h . s . h h k . h . s . h . k . h k s . h h'},
  vila:{nome:'VILA NEVADA',bpm:124,
    lead:'E5 . A5 C6 B5 A5 G5 . F5 . A5 . G5 F5 E5 . E5 G5 C6 . B5 G5 E5 . D5 . G5 B5 A5 G5 F5 . E5 A5 C6 E6 D6 C6 B5 A5 A5 . F5 . A5 C6 B5 A5 G5 . D5 . B4 . D5 G5 B5 A5 G5 . E5 . - -',
    bass:'A2 . A3 . A2 . A3 . F2 . F3 . F2 . C3 . C3 . C4 . C3 . G3 . G2 . G3 . G2 . D3 . A2 . A3 . A2 A3 A2 E3 F2 . F3 . F2 . A2 . G2 . G3 . G2 . B2 . G2 G3 G2 . D3 . G2 B2',
    arp:'A4 C5 E5 C5 A4 C5 E5 C5 F4 A4 C5 A4 F4 A4 C5 A4 C4 E4 G4 E4 C4 E4 G4 E4 G4 B4 D5 B4 G4 B4 D5 B4 A4 C5 E5 A5 E5 C5 E5 A4 F4 A4 C5 F5 C5 A4 C5 F4 G4 B4 D5 G5 D5 B4 D5 G4 G4 . B4 . D5 . G5 .',
    bat:'k . s . k . s h k . s . k . s h k h s h k h s h k h s h k h s h k . s . k k s . k . s . k . s h k h s h k h s s k . s s s s s s'},
  montanha:{nome:'SUBIDA',bpm:132,
    lead:'A4 . C5 . E5 . A5 . F5 . E5 . C5 . A4 . G4 . C5 . E5 . G5 . D5 . . . B4 . . . A4 C5 E5 A5 G5 . E5 . F5 . A5 . C6 . A5 . G5 . E5 . C5 . E5 . D5 . B4 . G4 . . .',
    bass:'A2 A2 A3 A2 A2 A2 A3 A2 F2 F2 F3 F2 F2 F2 F3 F2 C3 C3 C4 C3 C3 C3 C4 C3 G2 G2 G3 G2 G2 G2 G3 G2',
    bat:'k h s h k k s h k h s h k k s h k h s h k k s h k h s h k s s s'},
  pesca:{nome:'LAGO CALMO',bpm:84,
    lead:'B4 . . D5 G5 . . . E5 . . G5 B5 . . . C5 . E5 . G5 . E5 . F#5 . . . D5 . . . B4 . D5 . G5 . A5 . B5 . A5 . G5 . E5 . C5 . D5 . E5 . G5 . A5 . . . G5 . . .',
    bass:'G2 . . . D3 . . . E2 . . . B2 . . . C3 . . . G2 . . . D3 . . . A2 . . .',
    bat:'k . . . h . . . k . . . h . . h'},
  neve:{nome:'GUERRA DE NEVE',bpm:144,
    lead:'D5 . F5 D5 A5 . F5 . A#4 . D5 A#4 F5 . D5 . C5 . E5 C5 G5 . E5 . A4 . C#5 . E5 . A5 . D6 . C6 A5 F5 . A5 . A#5 . A5 F5 D5 . F5 . G5 . F5 E5 C5 . E5 . A5 . G5 . E5 . C#5 .',
    bass:'D2 D3 D2 D3 D2 D3 D2 D3 A#1 A#2 A#1 A#2 A#1 A#2 A#1 A#2 C2 C3 C2 C3 C2 C3 C2 C3 A1 A2 A1 A2 A1 A2 A1 A2',
    bat:'k h s h k k s h k h s h k k s s'},
  gelo:{nome:'PISTA DE GELO',bpm:152,
    lead:'E5 G5 B5 G5 E5 G5 B5 E6 C5 E5 G5 E5 C5 E5 G5 C6 B4 D5 G5 D5 B4 D5 G5 B5 A4 D5 F#5 D5 A4 D5 F#5 A5 E6 . D6 . B5 . G5 . E5 . G5 . C6 . B5 . D6 . B5 . G5 . D5 . F#5 . A5 . D6 . . .',
    bass:'E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 C2 C3 C2 C3 G2 G3 G2 G3 G2 G3 G2 G3 D2 D3 D2 D3 D2 D3 D2 D3',
    bat:'k h s h k h s s'},
  danca:{nome:'IGLU DISCO',bpm:118,
    lead:'A4 . C5 A4 E5 . D5 C5 D5 . F5 D5 A5 . G5 F5 G5 . B5 G5 D5 . B4 G4 C5 . E5 G5 C6 . B5 A5 E5 E5 . E5 D5 . C5 . F5 F5 . F5 E5 . D5 . D5 D5 . G5 F5 . E5 D5 E5 . G5 . C6 . - -',
    bass:'A2 A3 A2 A3 A2 A3 A2 A3 D2 D3 D2 D3 D2 D3 D2 D3 G2 G3 G2 G3 G2 G3 G2 G3 C3 C4 C3 C4 C3 C4 C3 C4',
    arp:'- - E5 - - - E5 - - - F5 - - - F5 - - - D5 - - - D5 - - - E5 - - - E5 -',
    bat:'k h ks h k h ks h'},
  ursinho:{nome:'GUERRA DE URSINHO',bpm:156,
    lead:'E5 . E5 G5 . E5 D5 . C5 . D5 E5 . G5 . . A5 . A5 C6 . A5 G5 . E5 . G5 A5 . E5 . . F5 . F5 A5 . F5 E5 . D5 . E5 F5 . A5 . . G5 . E5 . C5 . D5 . E5 . D5 . C5 . - -',
    bass:'C3 . C3 . G2 . G2 . A2 . A2 . E2 . E2 . F2 . F2 . C3 . C3 . G2 . G2 . C3 . G2 .',
    arp:'- E5 - G5 - E5 - G5 - C5 - E5 - C5 - E5 - A4 - C5 - A4 - C5 - B4 - D5 - B4 - D5',
    bat:'k h s h k h s s'},
  kart:{nome:'CIRCUITO GELADO',bpm:152,
    lead:'G5 . D5 . G5 A5 B5 . A5 . G5 . E5 . D5 . C5 . E5 . G5 . C6 . B5 . A5 . F#5 . . . G5 . B5 . D6 . B5 . C6 . B5 . G5 . E5 . E5 . G5 . A5 . C6 . B5 . A5 . G5 . - -',
    bass:'G2 . G3 . G2 . G3 . E2 . E3 . E2 . E3 . C2 . C3 . C2 . C3 . D2 . D3 . D2 . D3 .',
    arp:'- B4 D5 G5 - B4 D5 G5 - G4 B4 E5 - G4 B4 E5 - E4 G4 C5 - E4 G4 C5 - F#4 A4 D5 - F#4 A4 D5',
    bat:'k h s h k k s h'},
  carro:{nome:'ACELERA!',bpm:140,
    lead:'G5 . G5 . A#5 . C6 . A#5 . F5 . D5 . F5 . F5 . A5 . C6 . A5 . G5 . B5 . D6 . . . C6 . A#5 . G5 . E5 . F5 . G5 . A#5 . A5 . A5 . G5 . F5 . A5 . G5 . F5 . D5 . B4 .',
    bass:'C2 C2 C3 C2 C2 C2 A#2 C3 A#1 A#1 A#2 A#1 A#1 A#1 G#2 A#2 F2 F2 F3 F2 F2 F2 D#3 F3 G2 G2 G3 G2 G2 G2 F3 G3',
    bat:'k h s h k k s h k h s h k k s s'}};
const NOTA={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function freqDe(n){const m=n.match(/^([A-G])(#?)(\d)$/);if(!m)return 0;return 440*Math.pow(2,((+m[3]+1)*12+NOTA[m[1]]+(m[2]?1:0)-69)/12)}
for(const k in SONGS){const s=SONGS[k];['lead','bass','arp','bat'].forEach(c=>{if(s[c])s[c]=s[c].trim().split(/\s+/)});s.passo=60/s.bpm/2;s.len=s.lead.length}
const MUS={nome:null,song:null,step:0,next:0,t0:0};
// toca uma música (troca no próximo passo). forcar = começa do início mesmo se já estiver tocando
function tocar(nome,forcar){if(!SONGS[nome])return;if(MUS.nome===nome&&!forcar)return;MUS.nome=nome;MUS.song=SONGS[nome];MUS.step=0;
  if(AC){MUS.next=AC.currentTime+.08;MUS.t0=MUS.next}}
function pararMusica(){MUS.nome=null;MUS.song=null}
function nota(f,t,dur,canal){const o=AC.createOscillator(),g=AC.createGain();
  if(canal==='lead'){o.setPeriodicWave(PULSO);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.075,t+.006);g.gain.setTargetAtTime(.05,t+.02,.08);g.gain.setTargetAtTime(0,t+dur-.02,.02)}
  else if(canal==='arp'){o.setPeriodicWave(PULSO8);g.gain.setValueAtTime(.03,t);g.gain.exponentialRampToValueAtTime(.001,t+Math.min(dur,.16))}
  else{o.type='triangle';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.006);g.gain.setTargetAtTime(0,t+dur-.03,.025)}
  o.frequency.setValueAtTime(f,t);o.connect(g).connect(MUSG);o.start(t);o.stop(t+dur+.12)}
function bateria(c,t){
  if(c.includes('k')){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(MUSG);o.start(t);o.stop(t+.18)}
  if(c.includes('s')){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=RUIDO;f.type='highpass';f.frequency.value=1400;g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);s.connect(f).connect(g).connect(MUSG);s.start(t,Math.random()*.3);s.stop(t+.15)}
  if(c.includes('h')){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=RUIDO;f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(.07,t);g.gain.exponentialRampToValueAtTime(.001,t+.035);s.connect(f).connect(g).connect(MUSG);s.start(t,Math.random()*.3);s.stop(t+.05)}}
function tocaPasso(s,i,t){
  ['lead','bass','arp'].forEach(c=>{const L=s[c];if(!L)return;const k=i%L.length,tk=L[k];if(tk==='.'||tk==='-')return;
    let n=1;while(n<8&&L[(k+n)%L.length]==='.')n++;const f=freqDe(tk);if(f)nota(f,t,n*s.passo,c)});
  if(s.bat){const b=s.bat[i%s.bat.length];if(b!=='.'&&b!=='-')bateria(b,t)}}
// agenda as notas um pouquinho à frente (não engasga mesmo se o jogo der uma travada)
setInterval(()=>{if(!AC||!MUS.song||AC.state!=='running'||OPC.vol<=0||OPC.mus<=0)return;const s=MUS.song;
  if(MUS.next<AC.currentTime-.3){const pulou=Math.ceil((AC.currentTime-MUS.next)/s.passo);MUS.step+=pulou;MUS.next+=pulou*s.passo}
  while(MUS.next<AC.currentTime+.16){tocaPasso(s,MUS.step,MUS.next);MUS.step++;MUS.next+=s.passo}},45);
// tempo da música agora, em passos (pro jogo de dança acertar o ritmo)
function passoAgora(){if(!AC||!MUS.song)return 0;return(AC.currentTime-MUS.t0)/MUS.song.passo}
