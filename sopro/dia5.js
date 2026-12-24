// dia5.js — Animais. Amanhece, e na ponta do galho que o raio deixou um filhote tenta voar. Há uma corrente no ar: quem a sente e
// fica por perto leva o pequeno junto. Quem empurra derruba, e aí é esperar ele tentar de novo.
import * as THREE from 'three';
import { limita, suave, chega, mistura, TRI } from './comum.js';
import { Vale } from './vale.js';
import { DiaVale } from './dia.js';
import { Passaros } from './passaro.js';

const V3 = THREE.Vector3; let pecas = null;
// o caminho da corrente: x, z e altura sobre o chão. Passa entre os bambus, dá a volta na árvore grande e sai pro mar por dentro da pedra furada
const CAMINHO = [[4, -9, 1.9], [-8, -17, 2.6], [-20, -14, 3.2], [-25, -3, 3.8], [-17, 8, 4.4], [-4, 10, 4.8], [9, 8, 5.2], [21, 3, 5.6], [25, -9, 5.8], [16, -20, 5.0], [3, -24.5, 4.0], [-9, -27, 3.4], [-16, -32.5, 3.0], [-19.6, -43.4, 2.9], [-22.6, -54, 3.4], [-21.5, -66, 6.5], [-15, -90, 14], [-7, -122, 21], [-2, -176, 31]];

export class Dia5 extends DiaVale {
  static async carregar(j, baixa) {
    const v = await Vale.pega(j, baixa); await Promise.all(['folhas', 'toques', 'bambu', 'passaros', 'ave'].map((n) => j.som.traz(n, baixa))); const a = new Passaros(j.motor, v), c = new THREE.Scene(); for (const m of a.materiais()) c.add(new THREE.Mesh(TRI, m)); try { await j.motor.r.compileAsync(c, j.motor.camera); } catch (e) { /* compila na hora */ } pecas = a;
  }
  static descarta() { const p = pecas; pecas = null; if (p) for (const x of p.encerra ? [p] : Object.values(p)) x.encerra(); }
  constructor(j) {
    super(j); this.a = pecas; pecas = null; this.HORAS = [
      [-4.2, 1.05, .45, .95, 0, .18, .20, 1.25, .06, .5, .0, 1.2, .35, .16, 9, .5],
      [1.6, 1.0, .08, .95, 1, .20, .22, 1.35, .34, .95, 0, 1.06, .35, 0, 0, 0],
      [5.6, 1.0, 0, .90, 1, .20, .22, 1.0, .40, 1, 0, 1.0, .50, 0, 0, 0],
      [8.2, 1.0, 0, .85, 1, .22, .24, .85, .36, 1, 0, 1.0, .55, 0, 0, 0]];
    const T = this.vale.terra, p = this.a.poleiro, pts = [p.clone(), new V3(p.x - 1.6, p.y + .15, p.z - .8)]; for (const [x, z, h] of CAMINHO) pts.push(new V3(x, Math.max(0, T.chao(x, z)) + h, z)); this.curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.comp = this.curva.getLength(); this.curva.arcLengthDivisions = 400; this.curva.updateArcLengths();
  }

  comeca(direto) {
    const { vento, som, luzes, olhar, motor } = this.j, V = this.vale, T = V.terra; V.entra(); this.arvore = V.carvalho;
    if (direto) { V.arruma('verde'); V.jardim.passaMapa(0); const x = -9, z = -22; vento.pos.set(x, T.chao(x, z) + 3, z); vento.rumo = 2.0; vento.vel = 5; vento.tr.planta(0, x, vento.pos.y, z, .5); olhar.corta(); this.j.calado = 0; som.cala = Math.min(som.cala, .3); }
    vento.livre = true; vento.presente = 1; vento.calma = 1; vento.rapida = 0; for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } for (let k = 1; k < 8; k++) vento.est[k].z = 0; V.jardim.uF.uQ.value = 1; motor.pos.preto = direto ? 0 : 1; this.direto = direto;
    this.h = this.hA = 0; this.aplica(); this.hA = 1; this.hV = .20; som.afina('manha'); this.a.poe(); const p = this.a.poleiro; this.f1 = this.a.nova({ p: p.clone(), dir: new V3(-.8, 0, .6), esc: 1.05 }); this.ave = 'pousado'; this.s = 0; this.v0 = 0; this.leva = .4; this.vel = new V3(); this.off = new V3(); this.bando = []; this.vapor = .2; this.muda('amanhece'); this.j.adianta(); this.piT = 1.5;
    this.fios = [0, 1, 2, 3].map((i) => ({ s: -1, t: i * .6, k: i }));
  }

  ponto(s, alvo) { return this.curva.getPointAt(limita(s / this.comp, 0, 1), alvo); }
  pia(i, vol, vel = 1) { const { som, vento, motor } = this.j, p = this.f1.p, c = motor.camera.position, d = p.distanceTo(c), pan = limita(((p.x - c.x) * Math.cos(vento.rumo) + (p.z - c.z) * Math.sin(vento.rumo)) / 9, -.7, .7); som.toca('ave', { vol: vol / (1 + d * .06), vel, pan, de: (i % 4) * .6 + .004, dura: .56 }); }
  asa(vol) { const { som, motor } = this.j, d = this.f1.p.distanceTo(motor.camera.position); som.toca('ave', { vol: vol / (1 + d * .12), vel: .9 + Math.random() * .25, de: (4 + Math.floor(Math.random() * 2)) * .6 + .004, dura: .5 }); }
  mirar() { const f = this.f1.p, d = this.f1.dir; if (this.etapa === 'bando') return { x: this.f1.p.x, z: this.f1.p.z - 40, y: this.f1.p.y }; return this.ave === 'voando' ? { x: f.x - d.x * 1.5, z: f.z - d.z * 1.5, y: f.y } : { x: f.x, z: f.z, y: f.y }; }

  // a corrente é visível: fios que correm à frente do filhote mostrando por onde o ar vai
  corre(dt, liga) {
    const { vento } = this.j, q = this._q || (this._q = new V3()); this.fios.forEach((f, i) => { const e = vento.est[i + 1]; f.t -= dt; if (f.s < 0 && f.t <= 0 && liga) { f.s = this.s + 1 + i * .8; f.s0 = f.s; f.g = Math.random() * 6.28; f.r = .5 + Math.random() * .9; this.ponto(f.s, q); vento.tr.planta(i + 1, q.x, q.y, q.z, 0); }
      if (f.s < 0) { e.z = chega(e.z, 0, 4, dt); return; } f.s += dt * 13; const u = (f.s - f.s0) / 34; this.ponto(f.s, q); const g = f.g + f.s * .22; vento.tr.cabeca(i + 1, q.x + Math.cos(g) * f.r, q.y + Math.sin(g) * f.r * .7, q.z + Math.sin(g * .7) * f.r * .5, 1); e.set(.13, 1.15, 1.35 * suave(0, .15, u) * (1 - suave(.75, 1, u)), 4); if (u >= 1 || f.s > this.comp) { f.s = -1; f.t = .25 + Math.random() * .5; } });
  }

  // ---- o filhote
  cuida(dt) {
    const { vento, som, nevoa, controle } = this.j, A = this.f1, p = vento.pos, T = this.vale.terra, dx = A.p.x - p.x, dy = A.p.y - p.y, dz = A.p.z - p.z, d = Math.hypot(dx, dy, dz), manso = vento.forca < .72, perto = d < 6.2; this.dist = d; const t = this.t2 = (this.t2 || 0) + dt, q = this._p || (this._p = new V3()), g = this._g || (this._g = new V3());
    A.cabeca = chega(A.cabeca, this.ave === 'pousado' ? .25 * Math.sin(t * 1.3) + (Math.sin(t * .7) > .5 ? .25 : 0) : 0, 5, dt); this.piT -= dt;
    if (this.ave === 'pousado') { // olha em volta, abre e fecha a asa, espera
      A.abre = chega(A.abre, d < 9 && manso ? .55 + .25 * Math.sin(t * 9) : .02, 5, dt); A.bate = A.abre * (.35 + .5 * Math.sin(t * 22)) * .8; if (this.piT <= 0) { this.piT = 1.6 + Math.random() * 1.6; this.pia(Math.floor(Math.random() * 4), .24, 1.05); }
      this.perto = d < 6.6 && manso && this.etapa !== 'amanhece' && this.t > 2.0 ? (this.perto || 0) + dt : Math.max(0, (this.perto || 0) - dt); if (this.perto > .55 || (this.t > 7 && this.etapa === 'ninho')) { this.ave = 'voando'; this.leva = .7; this.vs = 2; this.pia(1, .34); som.varre(400, 1900, 1.2, .13); this.j.vibra(12, 30, 12); this.saiu = t; }
    } else if (this.ave === 'voando') {
      // quem fica perto, sem forçar, dá sustento; longe, ele vai perdendo altura
      const alvo = perto && manso ? 1 : d < 9 && manso ? .55 : 0; this.leva = Math.max(chega(this.leva, alvo, alvo > this.leva ? 1.5 : .28, dt), this.erros > 2 ? .78 : 0, this.etapa === 'voa' ? .9 * suave(32, 46, this.t) : 0); // de tanto tentar, uma hora ele aprende sozinho
      this.vs = chega(this.vs, 3.4 + 3.6 * this.leva, 1.2, dt); this.s = Math.min(this.comp, this.s + this.vs * dt); const novo = t - this.saiu, cai = (1 - this.leva) * 1.7 + 1.1 * Math.sin(Math.min(1, novo / 1.7) * 3.14159) * (this.s < 9 ? 1 : 0);
      this.ponto(this.s, q); this.ponto(this.s + 1.4, g); q.y -= cai; q.x += Math.sin(t * 1.3) * .22; q.y += Math.sin(t * 1.9) * .14; q.y = Math.max(q.y, T.chao(q.x, q.z) + .75); const ax = A.p.x, ay = A.p.y, az = A.p.z; A.p.lerp(q, 1 - Math.exp(-dt * 6)); const rx = g.x - q.x, rz = g.z - q.z, gir = Math.atan2(rx, rz), at = Math.atan2(A.dir.x, A.dir.z), dg = Math.atan2(Math.sin(gir - at), Math.cos(gir - at)); A.dir.x = Math.sin(at + dg * Math.min(1, dt * 5)); A.dir.z = Math.cos(at + dg * Math.min(1, dt * 5)); A.dir.y = chega(A.dir.y, limita((A.p.y - ay) / Math.max(dt, .001) / 9, -.5, .6) + .06, 4, dt); A.rola = chega(A.rola, limita(-dg * 2.2, -.7, .7), 3, dt);
      // bate mais quando sente falta de ar; plana quando está bem levado
      const plana = this.leva > .8 && Math.sin(t * .9 + 1) > .1 ? 1 : 0; this.plana = chega(this.plana || 0, plana, 4, dt); this.fase = (this.fase || 0) + dt * mistura(30, 17, this.leva) * (1 - this.plana * .85); const am = mistura(.95, .62, this.leva) * (1 - this.plana * .88); A.bate = Math.sin(this.fase) * am + .10 + this.plana * .12; A.abre = chega(A.abre, 1, 7, dt); const ciclo = Math.floor(this.fase / 6.2832); if (ciclo !== this.cic) { this.cic = ciclo; if (d < 12 && this.plana < .4) this.asa(.16); }
      if (this.piT <= 0) { this.piT = 2.2 + Math.random() * 2.4; this.pia(Math.floor(Math.random() * 4), .22, this.leva > .6 ? 1.1 : .96); }
      // força demais em cima dele: rodopia e cai no capim
      if (vento.forca > .78 && d < 7 && this.etapa === 'voa' && this.erros < 3) { this.bravo += dt; if (this.bravo > .55) this.derruba(); } else this.bravo = Math.max(0, this.bravo - dt); if (this.leva < .06) { this.longe = (this.longe || 0) + dt; if (this.longe > 2.2) this.desce(); } else this.longe = 0;
    } else if (this.ave === 'caindo') { this.vel.y -= 5.2 * dt; this.vel.multiplyScalar(Math.exp(-dt * .9)); A.p.addScaledVector(this.vel, dt); A.rola += this.gira * dt; A.bate = Math.sin(t * 34) * .8; const ch = T.chao(A.p.x, A.p.z) + .55; if (A.p.y < ch) { A.p.y = ch; this.ave = 'chao'; this.cT = 0; A.rola = 0; A.dir.y = 0; this.pia(2, .3, .9); for (let i = 0; i < 2; i++) nevoa.bafo(A.p.x, ch, A.p.z, (Math.random() - .5) * 2, .8, (Math.random() - .5) * 2, .5, .2, 1.4, 1, .5); som.toque(1, .12); } }
    else if (this.ave === 'chao') { // recupera o fôlego, dá pulinhos e espera o ar chegar de leve
      this.cT += dt; const ch = T.chao(A.p.x, A.p.z) + .62, h = Math.abs(Math.sin(t * 4.2)); A.p.y = chega(A.p.y, ch + h * .30 * suave(.6, 1.2, this.cT), 12, dt); A.rola = chega(A.rola, Math.sin(t * 5) * .08, 6, dt); A.abre = chega(A.abre, .35 + .45 * h, 6, dt); A.bate = .25 + .5 * Math.sin(t * 26) * h; if (this.piT <= 0) { this.piT = .9 + Math.random(); this.pia(Math.floor(Math.random() * 4), .26, .95); }
      this.perto = d < 5.4 && manso ? (this.perto || 0) + dt : Math.max(0, (this.perto || 0) - dt); if (this.cT > .9 && (this.perto > .6 || this.cT > 7)) { // volta pro ponto mais próximo da corrente
        let m = 0, dm = 1e9; for (let s = Math.max(9, this.s - 14); s < Math.min(this.comp, this.s + 16); s += 1) { this.ponto(s, q); const e = Math.hypot(q.x - A.p.x, q.z - A.p.z); if (e < dm) { dm = e; m = s; } } this.s = m; this.ave = 'voando'; this.leva = .75; this.vs = 1.5; this.saiu = t - 9; this.pia(3, .34, 1.1); som.varre(400, 1700, 1.0, .11); this.j.dica(''); this.j.vibra(12); if (this.erros === 1) this.fala('denovo', 'Quem cai uma vez já conhece o chão.', { entra: 1.2, dura: 2.6, sai: 1.3 }); } }
  }
  derruba() { const { som, vento } = this.j, A = this.f1; this.erros++; this.bravo = 0; this.ave = 'caindo'; this.vel.set(vento.velV.x * .55, 1.6, vento.velV.z * .55); this.gira = (Math.random() < .5 ? -1 : 1) * 7; som.erra(); this.pia(0, .4, 1.15); this.j.vibra(30, 40, 40); this.j.dica('solta'); if (this.erros <= 2) this.depois(.7, () => this.j.frases.diz(['Empurrado, ele não aprende o caminho.', 'Asa forçada desaprende o ar.'][this.erros - 1], { entra: 1.1, dura: 2.6, sai: 1.3, agora: true })); }
  desce() { this.longe = 0; this.ave = 'caindo'; this.vel.set(this.f1.dir.x * 3, .2, this.f1.dir.z * 3); this.gira = .6; } // ficou sozinho: pousa e espera

  passo(dt) {
    const j = this.j, { vento, som, olhar, motor, controle } = j, p = vento.pos, V = this.vale, A = this.f1; this.comum(dt); const t = this.t, f = this.f; j.mato = .8; j.chuva = 0; j.poeira.quantia = .6; j.lugar.passaros = chega(j.lugar.passaros || 0, .55 * limita(this.h * 1.2, 0, 1), .6, dt);
    // a câmera olha pros dois: o vento e o pequeno
    olhar.foco = A.p; olhar.kF = chega(olhar.kF, this.etapa === 'voa' ? .82 * (1 - suave(9, 22, this.dist || 9)) : this.etapa === 'ninho' ? .72 * (1 - suave(8, 20, this.dist || 20)) : this.etapa === 'bando' ? .55 * (1 - suave(1, 7, t)) : 0, 1.4, dt); const jt = this.etapa === 'voa' || this.etapa === 'ninho' ? 1 : 0; vento.escala = chega(vento.escala, jt ? .62 : 1, 1.2, dt); vento.brilho = chega(vento.brilho, jt ? .55 : 1, 1.2, dt);
    if (this.etapa !== 'bando') V.desvia(dt, .8); this.cuida(dt); const M = this.mirar(), d = this.dist;
    switch (this.etapa) {
      case 'amanhece': // a noite vira manhã e o vento procura quem está cantando
        if (this.direto) motor.pos.preto = suave(0, 1.4, t); vento.altura = 2.6; vento.sobeMax = .36; olhar.dist = 6.2; olhar.alto = 1.2; vento.rapida = 5.5; if (this.h >= .98 && this.hA === 1) { this.hA = 2; this.hV = .07; }
        this.corrente(dt, Math.hypot(M.x - p.x, M.z - p.z) < 13 && t < 5 ? { x: -14, z: -6 } : M, 1.5, .6); this.guia(dt, t > 2 ? M : null, 2.4); if (t > 1.2) this.fala('medo', 'Todo voo começa com medo.', { entra: 1.3, dura: 2.6, sai: 1.3 }); if (t > 5.2) { this.muda('ninho'); som.afina('voo'); } break;
      case 'ninho': { // a câmera chega perto um instante, pra gente se conhecer
        if (!olhar.roteiro) { const q = this.a.poleiro; olhar.roteiro = { p: new V3(q.x - 1.15, q.y + .34, q.z + 2.5), a: new V3(q.x + .35, q.y + .12, q.z - .1), fov: 36, k: 0 }; } olhar.roteiro.k = suave(0, 1.5, t); const D = Math.hypot(M.x - p.x, M.z - p.z); vento.altura = Math.max(2.2, M.y - V.terra.chao(M.x, M.z) - .4); vento.calma = chega(vento.calma, vento.forca > .7 ? 1 : .42 + .58 * suave(6, 16, D), 2, dt); vento.rapida = 0; this.corrente(dt, M, 1.7, .55); this.guia(dt, M, 2.2); if (this.ave !== 'pousado') { this.muda('voa'); this.solta = 1; this.guias = [null, null]; } break; }
      case 'voa': { // perto o bastante pra sustentar, leve o bastante pra não derrubar
        if (olhar.roteiro) { this.solta = Math.max(0, this.solta - dt / 1.5); olhar.roteiro.k = suave(0, 1, this.solta); olhar.roteiro.a.lerp(A.p, 1 - Math.exp(-dt * 5)); if (this.solta <= 0) olhar.roteiro = null; }
        const falta = this.comp - this.s, gap = (A.p.x - p.x) * A.dir.x + (A.p.z - p.z) * A.dir.z; vento.altura = Math.max(1.5, A.p.y - V.terra.chao(p.x, p.z) - .35); vento.guiado = .8; vento.sobeMax = .42; const ritmo = this.ave === 'voando' ? limita((this.vs + (gap - 2.6) * 1.2) / Math.max(4, controle.com.toque ? mistura(7.4, 16, vento.forca) : 6.2), .22, 1.15) : limita(d / 9, .25, 1); vento.calma = chega(vento.calma, vento.forca > .74 ? 1 : ritmo, 3, dt); if (!controle.com.toque) { vento.rapida = 6.2; } else vento.rapida = 0;
        this.corrente(dt, M, 2.4, .85); this.guia(dt, d > 13 ? M : null, 2); olhar.dist = 4.3; olhar.alto = .95; this.corre(dt, this.ave === 'voando');
        if (t > 3.6) this.fala('perto', 'Não segure. Só fique por perto.', { entra: 1.2, dura: 2.6, sai: 1.3 }); if (this.hA < 3 && this.s > this.comp * .3) { this.hA = 3; this.hV = .05; } if (this.s > 60 && !f.b) { f.b = 1; som.flauta(2, .20, .3); this.depois(1.4, () => som.flauta(2.5, .18, 0)); }
        if (falta < 118) { this.muda('bando'); this.chama(); } break; }
      case 'bando': { // no alto, os outros esperam por ele
        vento.altura = 6.5 + 3 * suave(0, 5, t); vento.guiado = .9; vento.calma = chega(vento.calma, 1 - .5 * suave(3, 7, t), 1.5, dt); vento.rapida = 6.5; this.corrente(dt, M, 1.4, .9); olhar.dist = 6.2; olhar.alto = .7; olhar.sobe = 1.6 * suave(0, 4, t); this.leva = Math.max(this.leva, .9); this.corre(dt, t < 5); this.revoa(dt);
        if (t > 3.4) this.fala('atras', 'Cuidar é aprender a ficar para trás.', { entra: 1.4, dura: 3.2, sai: 1.5 }); motor.pos.preto = 1 - suave(10.2, 12, t); if (t > 12.1) { this.muda('fim'); this.acabou = true; } break; }
    }
  }

  chama() { // o bando chega pelos lados e o filhote encaixa no lugar que falta
    const { som } = this.j, p = this.f1.p; som.afina('voo'); som.amanhece(); som.flauta(3, .22, .2); this.j.vibra(14, 60, 20, 60, 26); for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1, b = this.a.nova({ p: new V3(p.x + l * (16 + k * 5), p.y + 5 + Math.random() * 4, p.z + 6 + k * 3), esc: 1.05, abre: 1, dir: new V3(0, 0, -1) }); b.ox = l * k * 1.9; b.oz = k * 1.6 - 1.4; b.oy = Math.sin(i * 2.1) * .5; b.f = Math.random() * 6; b.v = 11 + Math.random() * 2; this.bando.push(b); }
  }
  revoa(dt) {
    const A = this.f1, t = this.t2; this.vs = chega(this.vs, 9.5 + 3 * suave(4, 9, this.t), .8, dt); for (const b of this.bando) { const k = suave(0, 5.5, this.t), X = A.p.x + b.ox, Y = A.p.y + b.oy + .4, Z = A.p.z + b.oz, ax = b.p.x, ay = b.p.y, az = b.p.z; b.p.x = chega(b.p.x, X, .35 + 1.5 * k, dt); b.p.y = chega(b.p.y, Y, .35 + 1.5 * k, dt); b.p.z = chega(b.p.z, Z, .6 + 1.7 * k, dt); const vx = (b.p.x - ax) / dt, vy = (b.p.y - ay) / dt, vz = (b.p.z - az) / dt - 2; b.dir.x = chega(b.dir.x, vx, 3, dt); b.dir.y = chega(b.dir.y, vy * .5, 3, dt); b.dir.z = chega(b.dir.z, Math.min(vz, -3), 3, dt); b.rola = chega(b.rola, limita(-vx * .06, -.6, .6), 3, dt); b.f += dt * 15; const pl = Math.sin(t * .8 + b.s) > .35 ? .15 : 1; b.am = chega(b.am || 1, pl, 3, dt); b.bate = Math.sin(b.f) * .62 * b.am + .12; }
  }

  // os corpos só são mandados pra placa de vídeo depois que todos se mexeram
  encerra() { this.sai(); this.j.olhar.roteiro = null; this.a.encerra(); this.j.mato = 0; this.j.lugar = {}; this.j.poeira.quantia = 1; }
}
{ const p0 = Dia5.prototype.passo; Dia5.prototype.passo = function (dt) { p0.call(this, dt); this.a.passo(); }; }
