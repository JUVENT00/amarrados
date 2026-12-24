// som.js — não existe música gravada aqui. Cada corda é um timbre desenhado em frequência na hora de carregar, como numa harpa eólica,
// e vira um laço pronto. Com o jogo rodando o aparelho só mistura laços: é o que deixa o som liso no celular.
// Gravações reais (Freesound, CC0): respiração, vento, água, gotas, chuva, trovão, folhas, fogo, pássaros, grilos, passos.
import { limita, chega, suave } from './comum.js';

const LACO = { vento: [.25, 13.64], assobio: [.25, 4.05], agua: [.25, 11.2], mar: [.25, 11.04], chuva: [.25, 11.2], folhas: [.25, 11.2], fogo: [.25, 11.2], passaros: [.25, 16], grilos: [.25, 11.2], caverna: [.25, 11.2] };
const NIVEL = .60, D = 146.83; // ré: tudo é proporção exata em cima dele
// as cordas: [proporção, lado, peso no ouvido]
const CORDAS = {
  D2: [1 / 2, 0, 1.25], A2: [3 / 4, -.2, 1.0], D3: [1, .2, .95], G3: [4 / 3, -.3, .72], A3: [3 / 2, .35, .72], B3: [5 / 3, -.35, .62], C4: [16 / 9, .3, .60], D4: [2, -.45, .55],
  E4: [9 / 4, .5, .50], F4: [5 / 2, -.25, .48], G4: [8 / 3, .45, .44], A4: [3, -.55, .40], E5: [9 / 2, .6, .26], F5: [5, -.6, .24],
};
// que cordas o mundo deixa soar em cada momento (F é fá sustenido: só existe depois do sol)
const TONS = {
  vazio: ['D2 A2 D3', 0], luz1: ['D2 A2 D3 E4', 1], luz2: ['D2 A2 D3 A3 E4', 1], luz3: ['D2 A2 D3 G3 A3 C4 G4', 2],
  sol: ['D2 A2 D3 A3 B3 F4 A4', 3], ouro: ['D2 A2 D3 A3 D4 F4 A4 E5', 3],
  ceu: ['A2 D3 A3 D4 E4 F4 A4 F5', 3], nuvem1: ['D2 A2 D3 A3 E4 F4 A4', 3], nuvem2: ['D2 A2 D3 G3 A3 D4 E4', 1], nuvem3: ['D2 A2 D3 G3 C4 E4 G4', 2],
  chuva: ['D2 A2 D3 A3 C4 E4 G4', 2], terra: ['D2 A2 D3 A3 D4 F4 A4 E5 F5', 3], nada: ['', 0],
  brota0: ['A2 D3 A3 E4', 1], brota1: ['D2 A2 D3 A3 E4 A4', 1], brota2: ['D2 A2 D3 A3 B3 E4 F4 A4', 3], floresta: ['D2 A2 D3 A3 B3 D4 F4 A4 E5 F5', 3],
  noite: ['D2 A2 D3 E4', 1], fogo: ['D2 A2 D3 G3 C4 G4', 2], cinza: ['D2 A2 D3 A3 E4', 1], manha: ['A2 D3 A3 E4 F4 A4', 3], voo: ['D2 A2 D3 A3 D4 E4 F4 A4 E5 F5', 3],
  sono: ['D2 A2 D3 G3 B3 D4', 3], dorme: ['D2 A2 D3 A3', 0], barro: ['D2 A2', 0], adao: ['D2 A2 D3 A3 D4 F4 A4 E5', 3],
};
const ESCALA = [
  [1, 3 / 2, 2, 9 / 4, 3], [1, 9 / 8, 3 / 2, 2, 9 / 4, 3], [1, 9 / 8, 4 / 3, 3 / 2, 16 / 9, 2, 9 / 4, 8 / 3, 3], [3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4],
];

// transformada rápida no lugar (n é potência de 2)
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  const cs = new Float64Array(n / 2), sn = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { cs[i] = Math.cos(6.283185307179586 * i / n); sn[i] = Math.sin(6.283185307179586 * i / n); }
  for (let L = 2; L <= n; L <<= 1) { const m = L >> 1, p = n / L; for (let i = 0; i < n; i += L) for (let k = 0, w = 0; k < m; k++, w += p) { const a = i + k, b = a + m, xr = re[b] * cs[w] - im[b] * sn[w], xi = re[b] * sn[w] + im[b] * cs[w]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
}

export class Som {
  constructor() { this.b = {}; this.pronto = false; this.mudo = false; this.solto = 0; this.nota = 2; this.virou = 0; this.subiu = 0; this.mov = 0; this.cala = 0; this.azedo = 0; this.gotasSoltas = 0; this.corda = {}; this.vol = 1; this.tom = TONS.vazio; }

  abre() {
    if (this.c) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    // reserva de um décimo de segundo: num jogo calmo ninguém percebe o atraso, e um engasgo do aparelho não vira buraco no som
    try { this.c = new A({ latencyHint: .1 }); } catch (e) { this.c = new A(); }
  }

  async carregar(baixa) {
    this.abre(); if (!this.c) return; const c = this.c;
    const nomes = ['vento', 'assobio', 'agua', 'mar', 'puxa', 'solta', 'gotas', 'mergulho'];
    await Promise.all(nomes.map((n) => this.traz(n, baixa)));
    for (const n in CORDAS) { const f = D * CORDAS[n][0]; this.corda[n] = { f, b: this.timbre(c, f, f < 100 ? 1.05 : f < 190 ? 1.35 : f < 360 ? 1.8 : 2.3, f < 190 ? 12 : f < 360 ? 7 : 4, .05), lado: CORDAS[n][1], peso: CORDAS[n][2], nivel: 0, quieta: 0, incha: 0 }; await new Promise((r) => setTimeout(r, 0)); }
    this.bCanto = this.timbre(c, D * 2, 2.1, 4, .16, .5);
  }
  async traz(n, baixa) { if (this.b[n] || !this.c) return; try { const d = await baixa(n + '.mp3', 'arrayBuffer'); this.b[n] = await new Promise((ok, erro) => { const p = this.c.decodeAudioData(d, ok, erro); if (p && p.catch) p.catch(erro); }); } catch (e) { /* sem esse som, o resto continua */ } }

  // uma corda soprada: linhas finas que respiram em volta de cada harmônico + um fio de ar. Sai em estéreo e emenda perfeito
  timbre(c, f, queda, harm, ar, fino = 1) {
    const n = 1 << 18, sr = c.sampleRate / 2, df = sr / n, re = new Float32Array(n), im = new Float32Array(n);
    const g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283185 * Math.random());
    const faixa = (fh, s, a) => { const k0 = Math.max(1, Math.floor((fh - 3.5 * s) / df)), k1 = Math.min(n / 2 - 1, Math.ceil((fh + 3.5 * s) / df)), e = a * Math.sqrt(df / s); for (let k = k0; k <= k1; k++) { const u = (k * df - fh) / s, w = e * Math.exp(-.5 * u * u); re[k] += w * g(); im[k] += w * g(); re[n - k] += w * g(); im[n - k] += w * g(); } };
    for (let h = 1; h <= harm; h++) { const fh = f * h * (1 + .00012 * h * h), a = Math.pow(h, -queda) * (h > 1 ? .75 + .5 * Math.random() : 1) * (fh < 130 ? .42 : fh < 200 ? .74 : 1); // o alto-falante do celular não faz grave: quem conta a nota são os harmônicos
      if (fh > sr * .42) break;
      const k = Math.round(fh / df), q = a * .95; re[k] += q * g(); im[k] += q * g(); re[n - k] += q * g(); im[n - k] += q * g(); faixa(fh, (.22 + .10 * h) * fino, a * .85); faixa(fh, (1.1 + .5 * h) * fino, a * .30); }
    faixa(f, f * .045, ar); faixa(f * 2, f * .09, ar * .5);
    fft(re, im); let s = 0; for (let i = 0; i < n; i += 7) s += re[i] * re[i] + im[i] * im[i]; const k = .1 / Math.sqrt(s / (n / 7) / 2);
    const b = c.createBuffer(2, n, sr), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < n; i++) { l[i] = re[i] * k; r[i] = im[i] * k; } return b;
  }

  // precisa ser chamado dentro do primeiro toque (regra dos navegadores)
  acorda() { this.abre(); if (!this.c) return; if (!this.saida) this.monta(); this.c.resume(); }

  monta() {
    const c = this.c, g = this.g = (v, para) => { const n = c.createGain(); n.gain.value = v; if (para) n.connect(para); return n; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -11; lim.knee.value = 9; lim.ratio.value = 7; lim.attack.value = .005; lim.release.value = .3; lim.connect(c.destination); this.saida = g(NIVEL * (this.mudo ? 0 : this.vol), lim);
    this.pan = (v, para) => { if (!v || !c.createStereoPanner) return para; const p = c.createStereoPanner(); p.pan.value = v; p.connect(para); return p; };
    this.filtro = (tipo, f, q, para) => { const n = c.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; try { n.frequency.automationRate = 'k-rate'; } catch (e) { /* segue */ } if (para) n.connect(para); return n; };
    // vento: gravação filtrada pela velocidade; por cima, o ar que assobia
    this.vG = g(0, this.saida); this.vF = this.filtro('lowpass', 300, .4, this.vG); this.laco('vento', this.vF);
    this.aG = g(0, this.saida); this.aF = this.filtro('bandpass', 900, .7, this.aG); this.laco('assobio', this.aF);
    this.wG = g(0, this.saida); this.laco('agua', this.wG); this.mG = g(0, this.saida); this.laco('mar', this.mG); this.cG = g(0, this.saida); if (this.b.chuva) this.temChuva = this.laco('chuva', this.cG);
    this.lugar = {}; // sons do lugar (folhas, fogo, pássaros, grilos): entram quando existem
    // harpa eólica
    this.mus = this.filtro('lowpass', 2400, .3, g(1, this.saida));
    // canto: uma corda só que escorrega de nota em nota quando o vento vira
    const S = this.solo = { f: D * 4, g: g(0, this.saida) }; if (this.bCanto) { S.s = this.gira(this.bCanto, S.g); S.s.playbackRate.value = 2; }
    this.pronto = true;
  }
  gira(b, para) { const s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(para); s.start(0, Math.random() * b.duration * .95); return s; }
  laco(nome, para) { const b = this.b[nome]; if (!b) return null; const s = this.c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = LACO[nome][0]; s.loopEnd = LACO[nome][0] + LACO[nome][1]; s.connect(para); s.start(0, LACO[nome][0] + Math.random() * LACO[nome][1] * .9); return s; }

  rampa(p, v, tau) { if (p._u !== undefined && Math.abs(v - p._u) <= Math.abs(p._u) * .01 + 2e-4) return; p._u = v; p.setTargetAtTime(v, this.c.currentTime, tau); }
  afina(tom) { this.tom = TONS[tom] || TONS.vazio; }
  escala() { return ESCALA[this.tom[1]]; } // as notas que cabem no momento

  // e: {vel 0..1, forca, giro, rente, sobe, mar, chuva, calado 0..1, presente, alto}
  passo(dt, e) {
    if (!this.pronto) return; const r = this.rampa.bind(this);
    this.solto += dt; if (this.solto < .08) return; dt = this.solto; this.solto = 0;
    const alvo = Math.max(e.musica || 0, limita(e.vel * .62 + Math.min(1, Math.abs(e.giro) * .8) * .28 + Math.max(e.rente, e.mato || 0) * e.vel * .45, 0, 1.15));
    this.mov = chega(this.mov, alvo, alvo > this.mov ? 1.5 : .42, dt);
    this.cala = chega(this.cala, e.calado || 0, 2.2, dt); this.azedo = Math.max(0, this.azedo - dt * .55);
    const vivo = 1 - this.cala, m = this.mov, v = e.vel, pr = e.presente ?? 1, alto = e.alto || 0;
    r(this.vF.frequency, 320 + 2300 * Math.pow(v, 1.4) + 900 * e.forca + 500 * alto, .3); r(this.vG.gain, pr * (.07 + .40 * v + .40 * e.forca) * (1 + .35 * alto) * (.25 + .75 * vivo), .35);
    r(this.aF.frequency, 620 + 900 * v + 700 * e.forca + 260 * Math.abs(e.giro), .3); r(this.aG.gain, pr * (.05 * v * v + .16 * e.forca * e.forca + .05 * Math.min(1, Math.abs(e.giro)) * v) * vivo, .3);
    r(this.wG.gain, .72 * Math.pow(e.rente, 1.5) * Math.min(1, v * 1.5) * (.35 + .65 * v) * vivo * pr, .25); r(this.mG.gain, .26 * (e.mar || 0) * (.35 + .65 * vivo), .8);
    if (e.chuva > .001 && !this.temChuva && this.b.chuva) this.temChuva = this.laco('chuva', this.cG); if (this.temChuva) r(this.cG.gain, .62 * (e.chuva || 0), .5);
    this.doLugar('folhas', (e.mato || 0) * (.10 + .95 * v) * vivo * pr, .22); if (e.lugar) for (const n in e.lugar) this.doLugar(n, e.lugar[n] * (.4 + .6 * vivo), n === 'caverna' ? .2 : .7);
    // harpa: quanto mais movimento, mais cordas e mais brilho
    const t = this.c.currentTime; r(this.mus.frequency, (1000 + 4200 * m + 900 * (this.tom[1] === 3)) * (1 - .72 * this.azedo), .35);
    const torto = this.azedo * 34, tons = this.tom[0]; let i = 0;
    for (const n in this.corda) { const z = this.corda[n]; i++; const dentro = tons.includes(n), grave = z.f < 160;
      z.incha = Math.max(0, z.incha - dt * .16); const onda = .60 + .40 * Math.sin(t * (.30 + (i % 5) * .11) + i * 2.4 + Math.sin(t * .11 + i) * 1.3);
      z.nivel = z.peso * ((dentro ? (grave ? .30 : .13) + .78 * m : 0) * onda + z.incha) * vivo;
      if (z.nivel > .003) { z.quieta = 0; if (!z.s) { z.g = this.g(0, this.pan(z.lado * .6, this.mus)); z.s = this.gira(z.b, z.g); } r(z.g.gain, z.nivel * .92, dentro ? .7 : 1.4); if (torto > .5 || z.torta) { z.torta = torto > .5; r(z.s.playbackRate, Math.pow(2, -(torto * (1 + (i * 7 % 5) * .2)) / 1200), .12); } }
      else if (z.s) { r(z.g.gain, 0, 1); z.quieta += dt; if (z.quieta > 6) { z.s.stop(); z.g.disconnect(); z.s = z.g = null; } } // corda calada não ocupa o aparelho
    }
    // canto: virar ou subir muda a nota
    const E = ESCALA[this.tom[1]], S = this.solo; this.virou += e.giro * dt; this.subiu += (e.sobe || 0) * dt;
    if (Math.abs(this.virou) > .30 || Math.abs(this.subiu) > 1.6) { this.nota += Math.sign(Math.abs(this.virou) > .30 ? this.virou : this.subiu); this.virou = this.subiu = 0; }
    if (this.nota >= E.length) this.nota = E.length - 2; if (this.nota < 0) this.nota = 1;
    if (S.s) { r(S.s.playbackRate, E[this.nota], .085); const canta = vivo * pr * (1 - this.azedo) * suave(.12, .6, v) * (.12 + .88 * Math.max(Math.pow(e.rente, 1.2), alto * .55, (e.mato || 0) * .55)) * (1 - .55 * e.forca) * (.55 + .45 * Math.min(1, Math.abs(e.giro) * 2.2 + .25)); r(S.g.gain, canta * .52 / Math.sqrt(E[this.nota]), canta > (S.u || 0) ? .3 : .7); S.u = canta; }
  }

  doLugar(n, vol, tau) { let z = this.lugar[n]; if (!z) { if (vol < .004 || !this.b[n]) return; z = this.lugar[n] = { g: this.g(0, this.saida), q: 0 }; z.s = this.laco(n, z.g); } this.rampa(z.g.gain, vol, tau); z.q = vol < .004 ? z.q + 1 : 0; if (z.q > 60) { z.s.stop(); z.g.disconnect(); delete this.lugar[n]; } }
  // percussão leve: galho, bambu, semente que bate no chão
  toque(i = 0, vol = .2, pan = 0, vel = 1) { this.toca('toques', { vol, pan, vel, de: (i % 10) * .9 + .004, dura: .86 }); }
  // o vento na boca do bambu
  flauta(nota = 2, vol = .3, pan = 0) { this.toca('bambu', { vol, pan, vel: nota / 2 }); }

  toca(nome, { vol = 1, vel = 1, pan = 0, quando = 0, de = 0, dura, corta } = {}) {
    if (!this.pronto || !this.b[nome]) return null; const c = this.c, s = c.createBufferSource(); s.buffer = this.b[nome]; s.playbackRate.value = vel;
    const a = this.g(vol, this.pan(pan, this.saida)); s.connect(corta ? this.filtro('lowpass', corta, .4, a) : a); s.start(c.currentTime + quando, de, dura); s.onended = () => a.disconnect(); return a;
  }
  puxa(vol = 1, vel = 1, quando = 0) { return this.toca('puxa', { vol, vel, quando }); }
  solta(vol = 1, vel = 1, quando = 0) { return this.toca('solta', { vol, vel, quando }); }

  // um tom soprado que incha e some: a corda mais próxima, na altura pedida
  incha(f, { vol = .3, sobe = 1.2, desce = 4, pan = 0 } = {}) {
    if (!this.pronto) return; let z = null; for (const n in this.corda) { const q = this.corda[n]; if (!z || Math.abs(Math.log(f / q.f)) < Math.abs(Math.log(f / z.f))) z = q; } if (!z) return;
    const c = this.c, t = c.currentTime, a = this.g(0, this.pan(pan, this.saida)), s = this.gira(z.b, a); s.playbackRate.value = f / z.f; vol *= 2.6;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + sobe); a.gain.setTargetAtTime(0, t + sobe, desce / 3.2); s.stop(t + sobe + desce * 1.7); s.onended = () => a.disconnect();
  }
  // varrida de ar
  varre(de, ate, dura, vol = .3, pan = 0) {
    if (!this.pronto || !this.b.assobio) return; const c = this.c, t = c.currentTime, a = this.g(0, this.pan(pan, this.saida)), f = this.filtro('bandpass', de, 1.2, a), s = this.laco('assobio', f); vol *= 1.6;
    f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dura); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol, t + dura * .55); a.gain.linearRampToValueAtTime(0, t + dura); s.stop(t + dura + .05); s.onended = () => a.disconnect();
  }

  // a primeira onda: o mundo inteiro responde como um vaso enorme
  primeiraOnda() { this.toca('mergulho', { vol: .6, vel: .62, corta: 1300 }); this.incha(D / 2, { vol: .55, sobe: .3, desce: 6 }); this.incha(D * 3 / 4, { vol: .34, sobe: .9, desce: 6, pan: -.3 }); this.incha(D * 2, { vol: .13, sobe: 1.4, desce: 5, pan: .35 }); }
  // algo acorda: a corda dele entra na harpa e fica
  acende(n, nota = 2) { if (!this.pronto) return; this.varre(280, 2600, 2.2, .14); this.incha(D * nota, { vol: .24, sobe: .7, desce: 4 }); this.toca('mergulho', { vol: .26, vel: 1.05, corta: 2600 }); }
  // força demais: a harpa desafina por um instante
  erra() { this.azedo = 1; this.toca('mergulho', { vol: .5, vel: .8, corta: 1800 }); this.varre(1500, 260, 1.3, .24); }
  // o sol: a nota que faltava (fá sustenido) finalmente entra
  amanhece() { this.incha(D / 2, { vol: .55, sobe: 2.6, desce: 8 }); this.incha(D * 5 / 2, { vol: .26, sobe: 3.2, desce: 8, pan: .2 }); this.incha(D * 3 / 2, { vol: .3, sobe: 2.8, desce: 8, pan: -.3 }); this.varre(180, 3000, 6, .22); }
  gota(pan, tam) {
    if (!this.pronto || !this.b.gotas) return; const t = this.c.currentTime; if (t < this.gotasSoltas) return; this.gotasSoltas = t + .22 + Math.random() * .5;
    const i = Math.floor(Math.random() * 8), k = limita(1.35 - tam * 24, .55, 1.4) * (.9 + Math.random() * .2); this.toca('gotas', { vol: .03 + tam * 1.5, corta: 2800, vel: k, pan, de: i * 1.5 + .01, dura: 1.45 });
  }
  volume(v, tau = .4) { this.vol = v; if (this.pronto) this.rampa(this.saida.gain, this.mudo ? 0 : v * NIVEL, tau); }
  cale(sim) { this.mudo = sim; this.volume(this.vol, .1); }
  pausa(sim) { if (!this.c || !this.saida) return; if (sim) this.c.suspend(); else this.c.resume(); }
}
