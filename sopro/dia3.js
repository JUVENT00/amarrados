// dia3.js — Plantas. Depois da chuva, uma flor sozinha no barro. O sopro leva as sementes; onde elas caem nasce capim, flor e, no fim, floresta.
import * as THREE from 'three';
import { U, limita, suave, TRI } from './comum.js';
import { Vale, MEIO } from './vale.js';
import { DiaVale } from './dia.js';
import { Sementes } from './sementes.js';

const PRIMEIRA = [-2, -8];
let pecas = null;

export class Dia3 extends DiaVale {
  static async carregar(j, baixa) {
    await Promise.all([Vale.pega(j, baixa), ...['folhas', 'toques', 'bambu'].map((n) => j.som.traz(n, baixa))]); const s = new Sementes(j.motor, j.vale.terra), c = new THREE.Scene(); c.add(new THREE.Mesh(TRI, s.mat), new THREE.Mesh(TRI, s.matP)); try { await j.motor.r.compileAsync(c, j.motor.camera); } catch (e) { /* compila na hora */ } pecas = s;
  }
  static descarta() { const p = pecas; pecas = null; if (p) for (const x of p.encerra ? [p] : Object.values(p)) x.encerra(); }
  constructor(j) {
    super(j); this.s = pecas; pecas = null; this.pT = 0; this.cob = 0; this.cT = 0; this.onda = 0; this.plantados = 0;
    this.HORAS = [
      [8.3, .92, .22, .9, .85, .20, .22, 1.25, .26, .85, .62, 1.14, .30],
      [8.4, 1.0, .04, .85, 1, .20, .22, .85, .34, 1, .10, 1.0, .48],
      [7.4, 1.0, 0, .92, 1, .20, .22, 1.05, .42, 1, 0, 1.0, .62],
      [4.6, .98, 0, 1.0, 1, .20, .22, 1.2, .46, 1, 0, 1.0, .5]];
  }

  comeca(direto) {
    const { vento, som, luzes, olhar, motor } = this.j, V = this.vale, T = V.terra; V.entra(); V.arruma('nu'); this.s.poe(); this.s.aoPousar = (x, z, q) => this.brota(x, z, q); this.h = this.hA = 0; this.aplica(); this.hA = 1; this.hV = .10;
    vento.livre = true; vento.presente = 1; vento.ouro = 1; vento.calma = 1; for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } for (let k = 1; k < 8; k++) vento.est[k].z = 0;
    const x = 3, z = 23; vento.pos.set(x, T.chao(x, z) + 2.6, z); vento.rumo = -.12; vento.subida = 0; vento.giro = 0; vento.vel = 6; vento.altura = 1.5; vento.tr.planta(0, x, vento.pos.y, z, .5); olhar.dist = 5.6; olhar.alto = .95; olhar.corta(); motor.pos.preto = 0; this.j.calado = direto ? 0 : this.j.calado; if (direto) som.cala = Math.min(som.cala, .3);
    this.primeira = this.s.flor(...PRIMEIRA, 74, 1.12, true); T.u.uE.value.set(.9, 0, 1 / 330, 0); som.afina('brota0'); this.muda('chega'); this.j.adianta();
  }

  // ---- uma semente encostou no chão
  brota(x, z, q) {
    const { som, nevoa, vento } = this.j; this.plantados++; this.n = this.plantados; this.vale.jardim.semeia(x, z, 6.4 + Math.random() * 2.2, { dura: 2.8, flor: Math.random() < .7 ? .5 + Math.random() * .5 : .15 });
    const c = Math.cos(vento.rumo), s = Math.sin(vento.rumo), pan = limita(((x - vento.pos.x) * c + (z - vento.pos.z) * s) / 9, -.7, .7), E = this.cob < .3 ? [0, 2, 4, 1] : [2, 4, 5, 7, 1, 6]; som.toque(E[this.plantados % E.length], .13 + Math.random() * .06, pan); if (this.plantados % 3 === 1) this.j.vibra(7);
    nevoa.bafo(x, this.vale.terra.chao(x, z) + .3, z, 0, .5, 0, .5, .22, 1.4, 1.1, .5);
    if (this.plantados === 1) this.depois(.5, () => this.fala('planta', 'Soltar também é um jeito de plantar.', { entra: 1.3, dura: 2.8, sai: 1.4 }));
  }
  colhe(f) {
    const { som, vento } = this.j, n = this.s.colhe(f, vento, 999); if (!n) return; som.varre(500, 2600, 1.1, .16); som.incha(293.66, { vol: .20, sobe: .5, desce: 3 }); som.flauta(this.colhidas ? 3 : 2, .20, .1); this.colhidas = (this.colhidas || 0) + 1; this.j.vibra(10, 30, 14); this.espera = 0; f.colhida = true;
  }

  // chão nu mais próximo, de preferência na frente
  procura() {
    const J = this.vale.jardim, p = this.j.vento.pos, r0 = this.j.vento.rumo; let m = null, dm = 1e9;
    for (let x = MEIO[0] - 34; x <= MEIO[0] + 34; x += 4.5) for (let z = MEIO[1] - 27; z <= MEIO[1] + 29; z += 4.5) { if (Math.hypot((x - MEIO[0]) / 34, (z - MEIO[1]) / 28) > 1 || J.verdeEm(x, z) > .3) continue; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, -dz) - r0), Math.cos(Math.atan2(dx, -dz) - r0))), s = Math.abs(d - 13) + a * 9; if (s < dm) { dm = s; m = { x, z }; } } return m;
  }
  mirar() {
    if (this.etapa === 'chega') return { x: PRIMEIRA[0], z: PRIMEIRA[1] }; if (this.etapa === 'floresta') return this.volta ? { x: MEIO[0], z: -90 } : { x: MEIO[0] + 2, z: 30 }; const p = this.j.vento.pos;
    if (this.s.levadas < 9) { let m = null, dm = 1e9; for (const f of this.s.plantas) if (f.n > 0) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < dm) { dm = d; m = f; } } if (m) return { x: m.x, z: m.z }; } return this.alvo;
  }
  // quando as sementes vão acabando, outra flor abre um pouco adiante
  outra() {
    const { vento } = this.j, p = vento.pos, T = this.vale.terra; let m = null, dm = 1e9; for (let i = 0; i < 26; i++) { const a = vento.rumo + (Math.random() - .5) * 1.7, d = 13 + Math.random() * 10, x = p.x + Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (Math.hypot((x - MEIO[0]) / 33, (z - MEIO[1]) / 27) > 1 || T.chao(x, z) < 1.5) continue; const s = Math.abs(a - vento.rumo) * 4 + this.vale.jardim.verdeEm(x, z) * 2 + Math.random(); if (s < dm) { dm = s; m = [x, z]; } }
    if (!m) m = [MEIO[0] + (Math.random() - .5) * 26, MEIO[1] + (Math.random() - .5) * 22]; this.s.flor(...m, 46, .95 + Math.random() * .15); this.vale.jardim.semeia(...m, 3.2, { dura: 2.2, flor: .2 });
  }

  passo(dt) {
    const j = this.j, { vento, som, olhar, motor, controle } = j, p = vento.pos, V = this.vale, J = V.jardim; this.comum(dt); const t = this.t, f = this.f;
    this.s.passo(dt, vento); if (this.etapa === 'floresta') V.desvia(dt); j.mato = limita(this.cob * 2.4, 0, 1) * .8; j.chuva = 0; j.poeira.quantia = .55; J.uF.uQ.value = limita(this.cob * 5, 0, 1); V.terra.u.uE.value.x = .9 - .55 * suave(0, .5, this.cob);
    this.cT -= dt; if (this.cT <= 0) { this.cT = .4; this.cob = J.coberto(MEIO, 33); this.alvo = this.procura(); }
    switch (this.etapa) {
      case 'chega': { // um mundo inteiro de barro e uma flor
        motor.pos.preto = suave(.1, 1.9, t); j.calado = Math.max(0, .8 - t); vento.altura = 1.35; vento.calma = mistura2(.85, 1, t); const d = Math.hypot(PRIMEIRA[0] - p.x, PRIMEIRA[1] - p.z); this.corrente(dt, this.mirar(), 1.3, .5); if (t > 5) this.guia(dt, this.mirar()); V.margem(dt, 34);
        if (t > .9) this.fala('uma', 'Um mundo inteiro de chão, e uma flor esperando.', { entra: 1.3, dura: 2.2, sai: 1.2, alto: .40 });
        if (d < 2.9 + Math.max(0, t - 9) * 3.2) { this.colhe(this.primeira); this.muda('semeia'); this.pT = 1.0; som.afina('brota1'); olhar.dist = 6.4; olhar.alto = 1.3; } break; }
      case 'semeia': {
        vento.altura = 1.9; const L = this.s.levadas; this.corrente(dt, this.mirar(), 1.25); V.margem(dt, 33); this.guia(dt, L < 9 || controle.parado > 2 ? this.mirar() : null, 2.8); if (t > 5 && this.plantados < 4 && controle.mexeu < .8) j.dica('arrasta');
        for (const q of this.s.plantas) if (q.n > 0 && q.g > .6 && Math.hypot(q.x - p.x, q.z - p.z) < 2.7 + Math.max(0, this.espera - 5) * .8) this.colhe(q);
        // elas caem à frente, pra gente ver o chão acordar
        this.pT -= dt * (1 + Math.max(0, t - 24) * .05); if (this.pT <= 0 && L) { const c = Math.cos(vento.rumo), s = Math.sin(vento.rumo); let m = null, dm = .45; for (let i = 0; i < 9; i++) { const D = 6 + vento.vel * .8 + Math.random() * 6, l = (Math.random() - .5) * 9.5, x = p.x + s * D + c * l, z = p.z - c * D + s * l, h = V.terra.chao(x, z); if (h < 1 || V.inclina(x, z) > .5 || Math.hypot((x - MEIO[0]) / 42, (z - MEIO[1]) / 35) > 1) continue; const g = J.verdeEm(x, z) + Math.abs(l) * .012; if (g < dm) { dm = g; m = [x, z]; } } if (m && this.s.larga(...m)) this.pT = .30; else this.pT = .12; }
        if (L < 9) { this.espera += dt; if (!this.s.plantas.some((q) => q.n > 0)) this.outra(); else if (this.espera > 7 && !f.perto) { const q = this.s.plantas.find((k) => k.n > 0); if (Math.hypot(q.x - p.x, q.z - p.z) > 20) { f.perto = 1; this.depois(4, () => { this.f.perto = 0; }); this.outra(); } } } else this.espera = 0;
        // força demais: a semente vai parar longe, onde não nasce nada
        if (vento.forca > .78 && L > 5 && this.erros < 4) { this.bravo += dt; if (this.bravo > .75) { this.bravo = -1.6; this.erros++; this.s.espalha(vento, .5); som.erra(); j.vibra(30, 40, 40); j.dica('solta'); if (this.erros <= 2) this.depois(.5, () => j.frases.diz(['Semente apressada cai na pedra.', 'O chão não ouve grito.'][this.erros - 1], { entra: 1.1, dura: 2.6, sai: 1.3, agora: true })); } } else this.bravo = Math.max(Math.min(0, this.bravo + dt), this.bravo - dt);
        if (this.cob > .22) { if (!f.b) { f.b = 1; som.afina('brota2'); this.fala('raiz', 'Ninguém vê a raiz, e ela segura tudo.', { entra: 1.3, dura: 2.8, sai: 1.4 }); } }
        if (this.cob > .50 || t > 44) { this.muda('floresta'); this.centro = [p.x, p.z]; this.onda = 0; } break; }
      case 'floresta': { // o que era semente vira mata, numa onda só
        if (!f.a) { f.a = 1; j.dica(''); som.afina('floresta'); som.amanhece(); j.ritmo.lento(.7, .8); this.hA = 2; this.hV = .22; j.vibra(20, 60, 30, 60, 40, 60, 60); this.mudas = []; let s = 71; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 110; i++) this.mudas.push([MEIO[0] + (r() - .5) * 126, MEIO[1] + 4 + (r() - .5) * 110, 8 + r() * 5, r()]); som.flauta(2, .26, -.3); this.depois(1.5, () => som.flauta(3, .24, .3)); this.depois(3.2, () => som.flauta(2.5, .24, 0)); }
        this.onda += dt * (9 + t * 2.2); const [cx, cz] = this.centro; this.mudas = this.mudas.filter((m) => { if (Math.hypot(m[0] - cx, m[1] - cz) > this.onda) return true; J.semeia(m[0], m[1], m[2], { dura: 3.4, flor: m[3] < .7 ? .4 + m[3] * .8 : 0 }); return false; });
        let cresceu = 0; for (const a of V.arvores.lista) { const d = Math.hypot(a.x - cx, a.z - cz); if (d < this.onda && a.g < 1.3) { if (a.g === 0 && cresceu < 2 && Math.random() < .25) som.toque(Math.floor(Math.random() * 10), .10, (Math.random() - .5) * 1.2, .5 + Math.random() * .3); a.g = Math.min(1.3, a.g + dt / (2.3 + a.esc)); cresceu++; } } this.sT = (this.sT || 0) - dt; if (cresceu && this.sT <= 0) { this.sT = .09; V.sombreia(); }
        vento.altura = 3.4 + 8.4 * suave(.5, 5, t); vento.sobeMax = .42; vento.guiado = .8; vento.rapida = 9.5 * suave(0, 2, t) * (this.volta ? 1 - suave(0, 3, t - f.v) : 1); vento.calma = this.volta ? 1 - .42 * suave(1, 5, t - f.v) : 1; olhar.dist = 6.4 + 2.2 * suave(1, 5, t); if (!this.volta && (p.z > 19 || t > 7.5)) { this.volta = true; f.v = t; } this.corrente(dt, this.mirar(), 1.5, .95); if (!this.volta) V.margem(dt, 40);
        if (t > 1.6) this.fala('floresta', 'Toda floresta já coube num sopro.', { entra: 1.4, dura: 3.4, sai: 1.5 }); if (t > 10 && this.hA < 3) { this.hA = 3; this.hV = .16; } if (t > 15.5) { this.muda('fim'); this.acabou = true; } break; }
    }
  }

  encerra() { this.sai(); this.s.encerra(); for (const a of this.vale.arvores.lista) a.g = Math.max(a.g, this.acabou ? 1.3 : a.g); this.j.mato = 0; this.j.poeira.quantia = 1; this.j.motor.pos.exp = 1; }
}
const mistura2 = (a, b, t) => a + (b - a) * suave(2, 5, t);
