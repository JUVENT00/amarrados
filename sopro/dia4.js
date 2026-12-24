// dia4.js — O fogo. A noite chega, um raio cai longe na árvore grande e o capim pega. Sopro manso apaga; sopro forte espalha.
// Quando tudo se cala vem a chuva fina, a lua, e a cinza brota.
import * as THREE from 'three';
import { limita, suave, chega, TRI } from './comum.js';
import { Vale, CARVALHO, MEIO } from './vale.js';
import { DiaVale } from './dia.js';
import { Fogo } from './fogo.js';
import { Chuva } from './chuva.js';

let pecas = null;

export class Dia4 extends DiaVale {
  static async carregar(j, baixa) {
    await Promise.all([Vale.pega(j, baixa), ...['folhas', 'toques', 'bambu', 'fogo', 'chuva', 'trovao'].map((n) => j.som.traz(n, baixa))]); const fogo = new Fogo(j.motor, j.vale), chuva = new Chuva(j.motor), c = new THREE.Scene(); for (const m of [...fogo.materiais(), chuva.matS, chuva.matN, chuva.malha.material]) c.add(new THREE.Mesh(TRI, m)); try { await j.motor.r.compileAsync(c, j.motor.camera); } catch (e) { /* compila na hora */ } pecas = { fogo, chuva };
  }
  static descarta() { const p = pecas; pecas = null; if (p) for (const x of p.encerra ? [p] : Object.values(p)) x.encerra(); }
  constructor(j) {
    super(j); Object.assign(this, pecas); pecas = null; this.HORAS = [
      [4.6, .98, 0, 1.0, 1, .20, .22, 1.2, .46, 1, 0, 1.0, .50, 0, 0, 0],
      [-.8, 1.0, .10, 1.0, 1, .20, .22, 1.0, .24, .9, .20, 1.15, .40, 0, 0, .05],
      [-5.8, 1.0, .70, .9, 0, .20, .22, .75, 0, .35, .45, 1.22, .32, 0, 0, .6],
      [-7.2, 1.0, .78, .9, 0, .18, .20, 1.05, .10, .15, .12, 1.25, .40, .52, 17, 1],
      [-4.2, 1.05, .45, .95, 0, .18, .20, 1.25, .06, .5, .0, 1.2, .35, .16, 9, .5]];
  }

  comeca(direto) {
    const { vento, som, luzes, olhar, motor } = this.j, V = this.vale, T = V.terra; V.entra(); this.arvore = V.carvalho; this.fogo.arvore = this.arvore;
    if (direto) { V.arruma('verde'); V.jardim.passaMapa(0); const x = -10, z = 9; vento.pos.set(x, T.chao(x, z) + 3, z); vento.rumo = -1.1; vento.vel = 6; vento.tr.planta(0, x, vento.pos.y, z, .5); olhar.corta(); this.j.calado = 0; som.cala = Math.min(som.cala, .3); }
    vento.livre = true; vento.presente = 1; vento.calma = 1; vento.rapida = 0; for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } for (let k = 1; k < 8; k++) vento.est[k].z = 0; V.jardim.uF.uQ.value = 1; motor.pos.preto = direto ? 0 : 1; this.direto = direto;
    this.h = 0; this.hA = 0; this.aplica(); this.hA = 1; this.hV = .34; som.afina('noite'); this.fogo.poe(); this.fogo.apagou = (x, z, a) => this.apagou(x, z, a); this.fogo.alastra = (q) => { this.forte = (this.forte || 0) + q * .05; }; this.vapor = .15; this.muda('anoitece'); this.j.adianta();
  }

  apagou(x, z, antes) {
    const { nevoa, som, vento } = this.j, y = this.vale.terra.chao(x, z); if (!antes) return; this.n++; if (this.n % 2) nevoa.bafo(x, y + .7, z, 0, 1.1, 0, .9, .38, 2.6, 1.3, .6); const d = Math.hypot(x - vento.pos.x, z - vento.pos.z), c = Math.cos(vento.rumo), s = Math.sin(vento.rumo);
    this.chT = this.chT || 0; if (d < 14 && this.t - this.chT > .22) { this.chT = this.t; som.varre(3200, 900, .75, .055, limita(((x - vento.pos.x) * c + (z - vento.pos.z) * s) / 9, -.7, .7)); if (this.n % 3 === 0) som.toque([0, 2, 4, 1][this.n / 3 % 4], .10); } if (this.n % 3 === 1) this.j.vibra(8);
  }

  mirar() {
    const p = this.j.vento.pos, a = this.arvore; if (this.etapa === 'anoitece') { if (!this.longe && this.t > 4.4 && (this.t > 9 || Math.hypot(-21 - p.x, 4 - p.z) < 12)) this.longe = true; return this.longe ? { x: a.x, z: a.z } : { x: -21, z: 4 }; } if (this.etapa === 'cinza') { let m = null, dm = 1e9; if (this.q0) for (let c = 0; c < 4096; c++) if (this.q0[c] > .25 && !this.r0[c]) { const [x, z] = this.fogo.onde(c % 64, (c / 64) | 0), d = Math.hypot(x - p.x, z - p.z), e = Math.atan2(x - p.x, -(z - p.z)) - this.j.vento.rumo, s = d + Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) * 6; if (s < dm) { dm = s; m = { x, z }; } } return m || { x: MEIO[0], z: -70 }; }
    return this.fogo.perto(p, this.j.vento.rumo) || { x: a.x, z: a.z };
  }

  passo(dt) {
    const j = this.j, { vento, som, olhar, motor, controle, ceu, nevoa } = j, p = vento.pos, V = this.vale, F = this.fogo, A = this.arvore; this.comum(dt); const t = this.t, f = this.f, dA = Math.hypot(A.x - p.x, A.z - p.z);
    F.passo(dt, vento); V.desvia(dt, this.etapa === 'fogo' ? .5 : 1); j.mato = .75; j.poeira.quantia = .4; const L = F.calor + (F.copa > .05 ? F.copa * 1.6 / (1 + dA * dA / 160) : 0); j.lugar.fogo = chega(j.lugar.fogo || 0, limita(L * .20, 0, .95), 2, dt);
    // clarão do raio e a cor quente que o fogo dá no céu baixo
    const cl = F.clarao || 0; if (cl > 0 || this.tinha) { this.tinha = cl > 0; ceu.definir({ brilho: this.v[1] * (1 + 1.5 * cl) }); } else if (this.rel > 0) { this.rel = Math.max(0, this.rel - dt * 1.3); ceu.definir({ brilho: this.v[1] * (1 + .5 * Math.sin(this.rel * 3.14)) }); }
    switch (this.etapa) {
      case 'anoitece': { // o sol vai embora; quem planou até aqui continua planando
        if (this.direto) motor.pos.preto = suave(0, 1.4, t); vento.altura = 2.4; vento.sobeMax = .4; vento.guiado = .5; vento.rapida = 7.5; this.corrente(dt, this.mirar(), 1.3, .8); V.margem(dt, 40); olhar.dist = 7.2; olhar.alto = 1.5; if (this.h >= .98 && this.hA === 1) { this.hA = 2; this.hV = .40; }
        if (t > .5) this.fala('noite', 'Toda luz descansa. A noite também é obra.', { entra: 1.2, dura: 1.9, sai: 1.1 });
        if (t > 3.4 && !f.a) { f.a = 1; this.rel = 1; som.toca('trovao', { vol: .20, vel: .8, corta: 380 }); } if (t > 4.8 && !f.b) { f.b = 1; this.rel = 1; som.toca('trovao', { vol: .28, vel: .72, corta: 460, pan: .3 }); }
        // só cai quando a árvore está à vista, longe o bastante pra ser bonito e não susto
        { const e = Math.atan2(A.x - p.x, -(A.z - p.z)), d = Math.abs(Math.atan2(Math.sin(e - vento.rumo), Math.cos(e - vento.rumo))); if ((t > 5.2 && this.longe && dA > 19 && dA < 42 && d < .32) || (t > 13 && dA > 12)) { this.muda('raio'); F.raio(A.x + .3, A.z, A.y + 9.2 * A.esc); this.depois(.42, () => { som.toca('trovao', { vol: .62, vel: .9, corta: 1100 }); j.vibra(30, 70, 50, 90, 40); }); j.ritmo.lento(.45, .7); } } break; }
      case 'raio': vento.altura = 2.2; vento.rapida = 0; vento.calma = chega(vento.calma, .55, 1.5, dt); this.corrente(dt, this.mirar(), 1.1, .6); F.copa = suave(.25, 2.4, t); if (t > .7 && !f.a) { f.a = 1; som.afina('fogo'); F.pega = 5.4; for (const [x, z] of [[0, 0], [2.4, 1.5], [-2.4, 1], [1, -2.6], [-3, -3], [4.2, -1]]) F.acende(A.x + x, A.z + z, .25); }
        if (t > 1.2) this.fala('fogo', 'Nem toda luz chega mansa.', { entra: 1.1, dura: 2.0, sai: 1.1 }); if (t > 2.6) { this.muda('fogo'); vento.sobeMax = .30; vento.guiado = .3; } break;
      case 'fogo': {
        vento.altura = 1.7; vento.rapida = 0; olhar.dist = 6.4; olhar.alto = 1.3; const n = F.vivas.length, alvo = this.mirar(); vento.calma = chega(vento.calma, vento.forca > .6 ? 1 : .56 + .44 * suave(5, 15, alvo.d || dA), 2.2, dt); this.corrente(dt, alvo, 1.7, .4); V.margem(dt, 46); this.guia(dt, controle.parado > 1.5 || t < 5 || this.espera > 6 ? alvo : null, 2.6); this.espera = alvo.d > 11 ? this.espera + dt : 0;
        F.pega = t < 5 ? 5.4 : 1.4; F.teto = t < 13 ? 42 : 18; F.solto = t < 24; if (t > 3.4) this.fala('manso', 'O fogo só escuta quem chega manso.', { entra: 1.2, dura: 2.6, sai: 1.3 }); if (t > 6 && this.n < 2 && controle.mexeu < .8) j.dica('arrasta');
        // a copa também se acalma: com o chão apagado em volta, ou com um sopro leve por perto
        let em = 0; for (const c of F.vivas) { const [x, z] = F.onde(c % 64, (c / 64) | 0); if (Math.hypot(x - A.x, z - A.z) < 5) em++; } if (dA < 7 && vento.forca < .6) F.copa = Math.max(0, F.copa - dt * .42); else if (!em && t > 6) F.copa = Math.max(0, F.copa - dt * .16); else if (vento.forca > .8 && dA < 8) F.copa = Math.min(1, F.copa + dt * .5); A.f = F.copa; A.q = Math.min(.86, A.q + dt * .085 * F.copa);
        // força demais: ele cresce pra onde o vento foi
        this.forte = Math.max(0, (this.forte || 0) - dt * .10); if (this.forte > .55 && this.erros < 4 && t - (this.eT || -9) > 5) { this.eT = t; this.forte = 0; this.erros++; som.erra(); j.vibra(30, 40, 40); j.dica('solta'); if (this.erros <= 2) this.depois(.6, () => j.frases.diz(['Força demais também queima.', 'Vento bravo não apaga. Espalha.'][this.erros - 1], { entra: 1.1, dura: 2.6, sai: 1.3, agora: true })); }
        // demorou? a chuva vem ajudar
        const aj = suave(32, 42, t); if (aj > 0) { this.chuva.forca = aj * .55; j.chuva = aj * .5; if (Math.random() < dt * (2 + aj * 9) && n) F.umid[F.vivas[Math.floor(Math.random() * n)]] = 1; F.copa = Math.max(0, F.copa - dt * .1 * aj); }
        if (n === 0 && F.copa < .06 && t > 4) { this.muda('cinza'); F.copa = 0; A.f = 0; } break; }
      case 'cinza': { // silêncio, chuva fina, lua; o preto vira verde
        vento.calma = chega(vento.calma, 1, 1, dt);
        if (!f.a) { f.a = 1; j.dica(''); som.afina('cinza'); som.incha(146.83, { vol: .34, sobe: 2, desce: 7 }); som.incha(220, { vol: .2, sobe: 3, desce: 7, pan: -.3 }); this.hA = 3; this.hV = .34; } A.f = 0; vento.altura = 1.8; vento.rapida = 0; this.corrente(dt, this.mirar(), 1.4, .35); V.margem(dt, 40); olhar.dist = 6.6;
        const ch = suave(.8, 2.4, t) * (1 - suave(7, 10, t)); this.chuva.forca = Math.max(ch * .42, this.chuva.forca - dt * .2); j.chuva = Math.max(ch * .38, j.chuva - dt * .2); if (t > 1.4) this.fala('cinza', 'Até a cinza sabe ser chão.', { entra: 1.4, dura: 3.0, sai: 1.5 });
        // a cinza brota por onde o vento passa
        if (!this.q0) { this.q0 = F.queim.slice(); this.r0 = new Float32Array(4096); } if (t > 1.2) for (let c = 0; c < 4096; c++) { const q = this.q0[c]; if (q <= 0) continue; if (!this.r0[c]) { const [x, z] = F.onde(c % 64, (c / 64) | 0); if (Math.hypot(x - p.x, z - p.z) < 5.2 || t > 7.5 + (c * 7919 % 100) / 40) { this.r0[c] = t; if (q > .3 && (this.bT || 0) < t) { this.bT = t + .28; som.toque([0, 2, 4, 5, 7, 1][this.brotos = ((this.brotos || 0) + 1) % 6], .10, (Math.random() - .5) * .8); } } } else { const u = (t - this.r0[c]) / 3.4; F.queim[c] = q * (1 - suave(.1, 1, u)); F.broto[c] = Math.min(1, q * 2) * suave(0, .45, u) * (1 - suave(.75, 1.35, u)); } }
        if (dA < 7 && t > 1.5 && !this.aT) this.aT = t; if (t > 7 && !this.aT) this.aT = t; if (this.aT) A.q = Math.min(A.q, .86 * (1 - suave(0, 4, t - this.aT)));
        if (t > 3 && !f.b) { f.b = 1; som.flauta(2, .20, -.2); this.depois(3.6, () => som.flauta(3, .18, .25)); }
        if (t > 10 && this.hA < 4) { this.hA = 4; this.hV = .25; } if (t > 13.5) { this.muda('fim'); this.acabou = true; } break; }
    }
    V.terra.u.uE.value.x = .35 + .5 * limita(j.chuva * 1.6, 0, 1);
  }

  encerra() { this.sai(); this.fogo.encerra(); this.chuva.encerra(); const J = this.vale.jardim; J.fogoD.fill(0); J.fogo.needsUpdate = true; this.arvore.f = 0; this.arvore.q = 0; this.j.mato = 0; this.j.chuva = 0; this.j.lugar = {}; this.j.poeira.quantia = 1; }
}
