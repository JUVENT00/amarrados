// dia6.js — Descanso. O sol desce, um bando de cervos pasta, e a única tarefa é balançar o capim devagar até todos dormirem.
import * as THREE from 'three';
import { limita, suave, chega, mistura, TRI } from './comum.js';
import { Vale } from './vale.js';
import { DiaVale } from './dia.js';
import { Cervos } from './cervo.js';

const RODA = [-3, -12]; let pecas = null;

export class Dia6 extends DiaVale {
  static async carregar(j, baixa) {
    const v = await Vale.pega(j, baixa), c = new Cervos(j.motor, v); await Promise.all([c.carregar(baixa), ...['folhas', 'toques', 'bambu', 'grilos'].map((n) => j.som.traz(n, baixa))]); const s = new THREE.Scene(); for (const m of c.materiais()) s.add(new THREE.Mesh(TRI, m)); try { await j.motor.r.compileAsync(s, j.motor.camera); } catch (e) { /* compila na hora */ } pecas = c;
  }
  static descarta() { const p = pecas; pecas = null; if (p) for (const x of p.encerra ? [p] : Object.values(p)) x.encerra(); }
  constructor(j) {
    super(j); this.c = pecas; pecas = null; this.HORAS = [
      [6.4, 1.0, 0, .95, 1, .20, .22, 1.0, .42, 1, 0, 1.0, .45, 0, 0, 0],
      [3.2, 1.0, 0, 1.0, 1, .18, .20, 1.25, .46, 1, 0, 1.03, .40, 0, 0, 0],
      [-1.4, 1.0, .12, 1.0, 1, .16, .18, 1.15, .18, .8, 0, 1.16, .32, 0, 0, .12],
      [-6.0, 1.10, .62, .9, 0, .14, .16, 1.0, 0, .35, 0, 1.28, .24, 0, 0, .8],
      [-7.4, 1.0, .76, .9, 0, .12, .14, 1.0, .08, .2, 0, 1.28, .15, .5, 21, 1]];
  }

  comeca(direto) {
    const { vento, som, luzes, olhar, motor } = this.j, V = this.vale, T = V.terra; V.entra(); if (direto) { V.arruma('verde'); V.jardim.passaMapa(0); this.j.calado = 0; som.cala = Math.min(som.cala, .3); }
    const x = -17, z = 11; vento.pos.set(x, T.chao(x, z) + 2.4, z); vento.rumo = .50; vento.subida = vento.giro = 0; vento.vel = 5; vento.tr.planta(0, x, vento.pos.y, z, .5); vento.livre = true; vento.presente = 1; vento.calma = .7; vento.rapida = 0; olhar.dist = 6.2; olhar.alto = 1.4; olhar.sobe = 0; olhar.corta(); for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } for (let k = 1; k < 8; k++) vento.est[k].z = 0; V.jardim.uF.uQ.value = .8; motor.pos.preto = 0;
    this.h = this.hA = 0; this.aplica(); this.hA = 1; this.hV = .12; som.afina('sono'); const C = this.c; C.poe(); C.uL.uC.value.set(RODA[0], RODA[1], 15); C.uL.uQ.value = 0;
    this.bando = [{ x: -5.6, z: -14.2, rumo: 1.9, macho: 1, esc: 1.42, tom: .1, lado: 1 }, { x: -1.6, z: -15.6, rumo: 2.6, esc: 1.34, tom: .6, lado: -1 }, { x: 2.2, z: -12.4, rumo: -1.9, esc: 1.30, tom: .9, lado: -1 }, { x: -7.2, z: -9.6, rumo: 1.2, esc: 1.34, tom: .4, lado: -1 }, { x: -2.8, z: -11.6, rumo: 1.4, filhote: 1, esc: .90, tom: .5, lado: 1 }, { x: .7, z: -9.2, rumo: -2.4, filhote: 1, esc: .82, tom: .8, lado: 1 }].map((q) => C.nova(q)); this.vapor = .2; this.muda('chega'); this.j.adianta();
  }

  get media() { let s = 0; for (const c of this.bando) s += Math.min(1, c.sono); return s / this.bando.length; }
  mirar() { // uma volta lenta em torno do bando
    if (this.etapa === 'descansa') return { x: RODA[0], z: -80 };
    const p = this.j.vento.pos, dx = p.x - RODA[0], dz = p.z - RODA[1], a = Math.atan2(dz, dx); if (Math.hypot(dx, dz) > 13) return { x: RODA[0], z: RODA[1] }; let m = null, dm = 1e9; for (const c of this.bando) if (c.sono < .97) { const d = c.sono * 6 + Math.hypot(c.x - p.x, c.z - p.z) * .15; if (d < dm) { dm = d; m = c; } } const R = 5.4; return { x: mistura(RODA[0], m ? m.x : RODA[0], .45) + Math.cos(a + .7) * R, z: mistura(RODA[1], m ? m.z : RODA[1], .45) + Math.sin(a + .7) * R };
  }

  // cada um tem o seu sono: o balanço perto acalma, a pressa acorda
  cuida(dt) {
    const { vento, som } = this.j, p = vento.pos, T = this.vale.terra, baixo = 1 - suave(4, 8, p.y - T.chao(p.x, p.z)), cansa = this.erros >= 3 || this.t > 36, manso = Math.max(cansa ? .75 : 0, 1 - suave(.55, .74, vento.forca)), bravo = cansa ? 0 : suave(.76, .9, vento.forca); /* depois de uns sustos eles se acostumam: ninguém fica preso aqui */ let susto = 0;
    for (const c of this.bando) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), perto = Math.exp(-(d * d) / 85) * baixo; c.susto = Math.max(0, c.susto - dt * .35);
      if (this.etapa === 'embala') { c.sono = Math.min(1.05, c.sono + dt * (.155 * perto * manso * (c.filhote ? 1.25 : 1) + .05 * suave(26, 40, this.t))); if (bravo > 0 && d < 10) { c.sono = Math.max(0, c.sono - dt * .34 * bravo); c.susto = Math.min(1, c.susto + dt * 2.4 * bravo); susto = Math.max(susto, bravo); } }
      const quer = c.sono > .40 && c.susto < .5 ? 1 : c.sono < .22 ? 0 : c.deita > .5 ? 1 : 0; const antes = c.deita; c.deita = limita(c.deita + limita(quer - c.deita, -dt / 2.2, dt / 3.2), 0, 1); if (antes < .5 && c.deita >= .5) { this.n++; som.toque([0, 1, 0, 2, 4, 5][this.n % 6], .10, limita(-dx / 12, -.6, .6), .8); som.incha([146.83, 220, 196, 293.66, 244.7, 330.4][this.n % 6], { vol: .15, sobe: 1.4, desce: 4 }); if (this.n === 1) this.fala('deita', 'O corpo só deita onde confia.', { entra: 1.3, dura: 2.8, sai: 1.4 }); }
      c.dorme = chega(c.dorme, c.sono > .80 && c.susto < .3 && c.deita > .95 ? 1 : 0, c.susto > .3 ? 3 : .75, dt); const t = this.c.t + c.s; c.pasta = chega(c.pasta, c.susto < .2 && c.sono < .34 && Math.sin(t * .33) > -.45 && d > 3.4 ? 1 : 0, 1.1, dt);
      const e = Math.atan2(dx, dz) - c.rumo, y = Math.atan2(Math.sin(e), Math.cos(e)), ve = d < 9 && Math.abs(y) < 1.9 ? 1 : 0; c.olhaY = chega(c.olhaY, ve * limita(y, -1.1, 1.1) * (.55 + .45 * c.susto) + (1 - ve) * .5 * Math.sin(t * .27), 1.6, dt); c.olhaP = chega(c.olhaP, -.35 * c.susto + (1 - c.susto) * (.22 * c.sono + .1 * Math.sin(t * .4)), 1.5, dt); c.or = chega(c.or, c.susto, 4, dt);
    } return susto;
  }

  passo(dt) {
    const j = this.j, { vento, som, olhar, motor, controle } = j, p = vento.pos, V = this.vale; this.comum(dt); const t = this.t, f = this.f, S = this.cuida(dt), med = this.media; this.c.passo(dt); j.mato = .95; j.chuva = 0; j.poeira.quantia = .5; j.lugar.grilos = chega(j.lugar.grilos || 0, .42 * limita((this.h - .8) / 1.6, 0, 1), .5, dt);
    this.c.uL.uQ.value = chega(this.c.uL.uQ.value, limita((this.h - 1.4) / 1.5, 0, 1) * (.35 + .65 * med), .6, dt); olhar.foco = this._f || (this._f = new THREE.Vector3()); { let x = 0, z = 0, w = 0; for (const c of this.bando) { const d = Math.hypot(c.x - p.x, c.z - p.z), k = 1 / (3 + d); x += c.x * k; z += c.z * k; w += k; } x /= w; z /= w; olhar.foco.set(x, V.terra.chao(x, z) + 1.0, z); } const dc = Math.hypot(p.x - RODA[0], p.z - RODA[1]);
    switch (this.etapa) {
      case 'chega': // chegar já é metade
        motor.pos.preto = suave(0, 2, t); vento.altura = 1.6; vento.calma = .72; this.corrente(dt, { x: RODA[0], z: RODA[1] }, 1.4, .7); olhar.kF = .30 * suave(1, 4, t); if (t > 1) this.fala('parar', 'Quando tudo está feito, falta aprender a parar.', { entra: 1.4, dura: 2.8, sai: 1.4 }); if (dc < 11 || t > 7) this.muda('embala'); break;
      case 'embala': {
        vento.altura = 1.25; vento.calma = chega(vento.calma, vento.forca > .72 ? 1 : .50 + .3 * suave(12, 24, dc), 1.6, dt); vento.rapida = 0; this.corrente(dt, this.mirar(), 1.8, dc > 15 ? .8 : .22); this.guia(dt, dc > 12 ? { x: RODA[0], z: RODA[1] } : null, 2.4); V.desvia(dt, .7); olhar.dist = 4.9; olhar.alto = 1.15; olhar.kF = chega(olhar.kF, .74 * (1 - suave(12, 22, dc)), 1, dt); vento.escala = chega(vento.escala, .7, 1, dt); vento.brilho = chega(vento.brilho, .6, 1, dt); if (t > 5 && med < .08 && controle.mexeu < .8) j.dica('arrasta');
        this.hA = Math.max(this.hA, 1 + 2 * limita(med * 1.15, 0, 1)); this.hV = .16; if (med > .45 && !f.a) { f.a = 1; som.afina('dorme'); som.flauta(2, .14, -.3); this.depois(2.2, () => som.flauta(1.5, .14, .3)); }
        this.bravo = S > .3 ? this.bravo + dt : Math.max(0, this.bravo - dt); if (this.bravo > .7 && t - (this.eT || -9) > 5) { this.eT = t; this.erros++; som.erra(); j.vibra(30, 40, 40); j.dica('solta'); if (this.erros <= 2) this.depois(.5, () => j.frases.diz(['O sono não aceita empurrão.', 'A pressa acorda tudo.'][this.erros - 1], { entra: 1.1, dura: 2.6, sai: 1.3, agora: true })); }
        if (med >= .985 && this.bando.every((c) => c.deita > .9)) { this.muda('descansa'); j.dica(''); } break; }
      case 'descansa': { // agora é a vez do vento
        if (!f.a) { f.a = 1; this.hA = 4; this.hV = .30; som.incha(73.4, { vol: .4, sobe: 3, desce: 9 }); som.incha(220, { vol: .16, sobe: 4, desce: 8, pan: -.3 }); som.incha(293.66, { vol: .10, sobe: 5, desce: 7, pan: .3 }); } vento.altura = 1.4; vento.calma = chega(vento.calma, .16, .5, dt); vento.presente = mistura(1, .35, suave(2, 7, t)); this.corrente(dt, this.mirar(), 1.3, 1.2); olhar.kF = .62 * (1 - suave(2.5, 7, t)); olhar.sobe = 2.6 * suave(3, 9, t); olhar.alto = 1.45 + 1.1 * suave(1, 8, t); j.calado = .45 * suave(4, 10, t);
        if (t > 2.4) this.fala('descansar', 'Descansar também é criar.', { entra: 1.6, dura: 3.4, sai: 1.8 }); motor.pos.preto = 1 - suave(9.4, 12, t); if (t > 12.2) { this.muda('fim'); this.acabou = true; } break; }
    }
  }
  encerra() { this.sai(); this.c.encerra(); this.j.mato = 0; this.j.lugar = {}; this.j.poeira.quantia = 1; }
}
