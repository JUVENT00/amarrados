// dia7.js — O último sopro. O vento encontra um homem de barro na relva e entra pelas narinas dele. Escuro. Alguém puxa o primeiro ar.
// Depois disso não há mais o que jogar: são os olhos dele, as mãos, alguns passos e o mundo inteiro na frente.
import * as THREE from 'three';
import { U, limita, suave, chega, mistura, TRI } from './comum.js';
import { Vale } from './vale.js';
import { DiaVale } from './dia.js';
import { Adao } from './adao.js';
import { Cervos } from './cervo.js';
import { Passaros } from './passaro.js';

const V3 = THREE.Vector3, LEITO = [-3.2, 13.5]; let pecas = null;
// valor no tempo: [quando, quanto], ligado por curvas macias
const curva = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mistura(K[i - 1][1], K[i][1], suave(K[i - 1][0], K[i][0], t)); return K[K.length - 1][1]; };
const ALTURA = [[0, .27], [3.4, .30], [5.8, 1.02], [16.4, 1.04], [18.6, 1.90]], RECUO = [[0, 14.35], [3.4, 14.3], [5.8, 13.1], [16.4, 13.0], [18.6, 12.5]], OLHA = [[0, 60], [3.2, 57], [5.8, 5], [7.0, -15], [15.6, -17], [17.2, -8], [19.0, 1.5], [25.5, 0], [29, -.5]], VIRA = [[0, -6], [3.4, 5], [5.8, -2], [16.5, 0], [19, 7], [22, -5], [25.4, -13], [33, 9], [40, 3]];
const PALPEBRA = [[.2, 0], [.95, .34], [1.35, .03], [1.75, .03], [2.9, 1], [9.0, 1], [9.09, .05], [9.26, 1], [20.4, 1], [20.49, .05], [20.66, 1], [36.8, 1], [40.4, 1]], TURVO = [[0, .92], [1.6, .80], [4.4, .10]], CLARAO = [[0, 2.3], [2.2, 1.9], [4.6, 1]];
const SOBE = [[5.8, -.66], [7.3, -.205], [16.2, -.205], [17.6, -.70]], GIRA = [[9.2, 0], [10.6, 3.14], [11.5, 3.14], [12.7, 0]], FECHA = [[7.2, .30], [8.4, .10], [12.7, .12], [13.7, 1.0], [14.3, 1.0], [15.0, .08], [15.35, .12], [15.9, .9], [16.4, .25]], CROSTA = [[7.4, 1.0], [9.2, .74], [12.6, .56], [13.7, .40], [14.35, .10], [14.8, 0]];

export class Dia7 extends DiaVale {
  static async carregar(j, baixa) {
    const v = await Vale.pega(j, baixa), adao = new Adao(j.motor, v), cervos = new Cervos(j.motor, v), aves = new Passaros(j.motor, v); await Promise.all([adao.carregar(baixa), cervos.carregar(baixa), ...['folhas', 'toques', 'bambu', 'passaros', 'passos', 'coracao', 'ave'].map((n) => j.som.traz(n, baixa))]);
    const s = new THREE.Scene(); for (const m of [...adao.materiais(), ...cervos.materiais(), ...aves.materiais()]) s.add(new THREE.Mesh(TRI, m)); try { await j.motor.r.compileAsync(s, j.motor.camera); } catch (e) { /* compila na hora */ } pecas = { adao, cervos, aves };
  }
  static descarta() { const p = pecas; pecas = null; if (p) for (const x of p.encerra ? [p] : Object.values(p)) x.encerra(); }
  constructor(j) {
    super(j); Object.assign(this, pecas); pecas = null; this.HORAS = [
      [-3.4, 1.05, .35, .95, 0, .16, .18, 1.45, .05, .55, 0, 1.2, .22, 0, 0, .35],
      [1.6, 1.0, .05, .95, 1, .18, .20, 1.5, .36, .95, 0, 1.06, .28, 0, 0, 0],
      [4.8, 1.0, 0, .95, 1, .20, .22, 1.2, .44, 1, 0, 1.02, .40, 0, 0, 0],
      [7.2, 1.0, 0, .90, 1, .20, .22, 1.0, .40, 1, 0, 1.0, .52, 0, 0, 0]];
  }

  comeca(direto) {
    const { vento, som, luzes, olhar, motor } = this.j, V = this.vale, T = V.terra; V.entra(); if (direto) { V.arruma('verde'); V.jardim.passaMapa(0); this.j.calado = 0; som.cala = Math.min(som.cala, .3); }
    const x = -11, z = -13; vento.pos.set(x, T.chao(x, z) + 2.4, z); vento.rumo = 2.82; vento.subida = vento.giro = 0; vento.vel = 4.5; vento.tr.planta(0, x, vento.pos.y, z, .5); vento.livre = true; vento.presente = 1; vento.escala = 1; vento.calma = .8; vento.rapida = 0; olhar.dist = 6; olhar.alto = 1.2; olhar.sobe = 0; olhar.roteiro = null; olhar.corta(); for (let k = 1; k < 8; k++) vento.est[k].z = 0; V.jardim.uF.uQ.value = .8; motor.pos.preto = 0; motor.pos.palpebra = 1;
    this.adao.poe(); this.adao.deita(LEITO[0], LEITO[1], 0); this.R = this.adao.rosto; this.aves.malhaN.visible = false; this.h = this.hA = 0; this.aplica(); this.hA = 1; this.hV = .13; som.afina('barro'); this.j.calado = Math.min(this.j.calado, .2);
    // as três primeiras luzes do mundo vieram ver
    luzes.l.forEach((l, i) => { l.forca = l.acesa = i < 3 ? .001 : 0; l.estado = ''; }); this.vapor = .3; this.muda('aurora');
  }
  mirar() { return { x: this.R.x, z: this.R.z - .6, y: this.R.y + .5 }; }

  lumes(dt, forca, junto) { const { luzes } = this.j, R = this.R, t = U.uTempo.value; for (let i = 0; i < 3; i++) { const l = luzes.l[i], a = t * .5 + i * 2.094, r = mistura(.95, .02, junto); l.x = R.x + Math.cos(a) * r; l.z = R.z - .35 * (1 - junto) + Math.sin(a) * r; l.y = R.y + mistura(1.05 + .16 * Math.sin(t * .9 + i * 2), .02, junto); l.forca = l.acesa = chega(l.forca, forca, 1.6, dt); } }

  passo(dt) {
    const j = this.j, { vento, som, olhar, motor, luzes } = j, p = vento.pos, V = this.vale, R = this.R; this.comum(dt); const t = this.t, f = this.f; j.chuva = 0; j.poeira.quantia = .6;
    switch (this.etapa) {
      case 'aurora': { // só mais um lugar pra onde ir
        motor.pos.preto = suave(0, 2.2, t); const d = Math.hypot(R.x - p.x, R.z - p.z); vento.altura = mistura(1.0, 1.9, suave(4, 12, d)); vento.calma = mistura(.42, .85, suave(3, 14, d)); this.corrente(dt, this.mirar(), 1.8, .9); this.guia(dt, t > 1 ? this.mirar() : null, 2.2); this.lumes(dt, .55 * suave(.5, 3, t), 0); j.mato = .8; j.lugar.passaros = chega(j.lugar.passaros || 0, .22, .4, dt); olhar.foco = R; olhar.kF = .6 * (1 - suave(6, 16, d)); olhar.dist = mistura(3.6, 6, suave(4, 12, d));
        if (t > 1.2) this.fala('falta', 'Faltava alguém que perguntasse.', { entra: 1.4, dura: 3.0, sai: 1.5 }); if ((d < 3.6 && t > 4) || t > 15) { this.muda('entra'); vento.livre = false; this.de = p.clone(); const c = motor.camera; this.c0 = c.position.clone(); olhar.roteiro = { p: new V3(R.x - .66, R.y + .17, R.z - .46), a: new V3(R.x + .03, R.y - .02, R.z + .02), fov: 34, k: 0 }; olhar.solta = true; som.afina('nada'); som.varre(300, 1500, 3.4, .22); } break; }
      case 'entra': { // o sopro se enrola em cima do rosto e entra
        const k = suave(0, 1.7, t), pe = suave(1.6, 4.3, t), T = olhar.roteiro, N = this.narina || (this.narina = R.clone().addScaledVector(this.adao.Z, -.013).addScaledVector(this.adao.Y, -.007)); T.k = k; olhar.kF = .6 * (1 - k); T.p.set(R.x - mistura(.66, .31, pe), R.y + mistura(.17, .085, pe), R.z - mistura(.46, .21, pe)); T.a.set(R.x + .03, R.y + mistura(-.02, .012, pe), R.z + .02); T.fov = mistura(34, 28, pe); vento.u.uPerto.value = mistura(1, .03, suave(0, 1.2, t));
        const desce = suave(1.3, 3.5, t), g = t * 4.2, r = .30 * (1 - desce) * suave(0, .8, t), x = mistura(this.de.x, N.x, suave(0, 1.5, t)) + Math.cos(g) * r, z = mistura(this.de.z, N.z, suave(0, 1.5, t)) + Math.sin(g) * r, y = mistura(this.de.y, N.y + .30 * (1 - desce) ** 1.4, suave(0, 1.4, t)); p.set(x, y, z); vento.escala = mistura(.6, .022, suave(0, 2.3, t)); vento.vel = 6; vento.brilho = mistura(.8, 1.0, desce);
        // fios de ar descem em funil até as narinas
        for (let i = 1; i < 6; i++) {
          const e = vento.est[i], F = (this.funil || (this.funil = {}))[i] || (this.funil[i] = {}), s = t * 1.05 + i * .2, u = s % 1, vez = Math.floor(s), w = 1 - Math.min(1, u / .66), c = i * 1.26 + vez * 2.1 + Math.min(u, .66) * 3.6, R1 = .26 * w ** 1.3, X = N.x + Math.cos(c) * R1 + (i % 2 ? .005 : -.005), Y = N.y + .34 * w ** 1.2, Z2 = N.z + Math.sin(c) * R1 * .8;
          if (F.vez !== vez) { F.viva = F.vez !== undefined && t > .4 && t < 3.85; F.vez = vez; if (F.viva) vento.tr.planta(i, X, Y, Z2, 0); } // a ponta chega à narina e fica: o resto do fio entra atrás dela
          if (!F.viva) { e.z = 0; continue; } vento.tr.cabeca(i, X, Y, Z2, 1); e.set(.016 * w + .0011, .56, 1.2 * suave(0, .16, u) * (1 - suave(.90, 1, u)), 5);
        }
        this.lumes(dt, .55 * (1 - suave(3.0, 3.8, t)), suave(1.0, 3.3, t)); this.adao.vida.value = suave(2.4, 4.2, t) * .95; vento.presente = 1 - suave(3.5, 3.9, t); V.jardim.uF.uQ.value = .8 * (1 - suave(1.2, 2.2, t));
        j.calado = suave(1.6, 3.9, t); j.mato = .8 * (1 - suave(1, 3, t)); j.lugar.passaros = chega(j.lugar.passaros || 0, 0, 1.4, dt); if (t > 3.3 && !f.a) { f.a = 1; j.vibra(20, 60, 30); som.incha(73.4, { vol: .35, sobe: .9, desce: 1.2 }); } motor.pos.preto = 1 - suave(4.15, 4.6, t); if (t > 4.7) { this.muda('escuro'); motor.pos.preto = 0; vento.presente = 0; for (const e of vento.est.slice(1)) e.z = 0; for (const l of luzes.l) l.forca = l.acesa = 0; this.adao.corpo.visible = false; this.arruma(); } break; }
      case 'escuro': // o primeiro ar de todos
        motor.pos.preto = 0; j.calado = 1; if (t > 1.15 && !f.a) { f.a = 1; som.puxa(1.25, .94); som.toca('mergulho', { vol: .25, vel: .5, corta: 600 }); this.depois(.25, () => j.vibra(180, 40, 120, 30, 60)); } if (t > 2.5) { this.muda('acorda'); this.batida = .15; } break;
      case 'acorda': this.acorda(dt, t, f); break;
      case 'fim': motor.pos.preto = 0; break;
    }
  }

  // enquanto está escuro, o mundo se arruma pra ser visto
  arruma() {
    const { olhar, vento, motor } = this.j, V = this.vale; olhar.roteiro = { p: new V3(), a: new V3(), fov: 62, rola: 0, k: 1 }; olhar.solta = true; olhar.foco = null; olhar.kF = 0; this.h = this.hA = 2; this.aplica(); V.jardim.fogoD.fill(0); V.jardim.fogo.needsUpdate = true; V.jardim.corpo = { x: LEITO[0], z: 14, vx: 0, vz: 0, f: 0 }; V.jardim.uF.uQ.value = 0; this.cervos.poe(); this.cervos.uL.uQ.value = 0; this.aves.poe(); this.aves.malhaN.visible = false;
    this.bando = [{ x: -9.5, z: -5.5, rumo: 1.9, macho: 1, esc: 1.42, tom: .2, pasta: 0 }, { x: -6.2, z: -8.4, rumo: 2.6, esc: 1.34, tom: .6, pasta: 1 }, { x: 1.6, z: -6.0, rumo: -1.5, esc: 1.32, tom: .9, pasta: 1 }, { x: 4.4, z: -11.5, rumo: -2.2, esc: 1.34, tom: .4, pasta: 0 }, { x: -.4, z: -4.2, rumo: -.9, filhote: 1, esc: .88, tom: .5, pasta: 0 }].map((q) => this.cervos.nova(q));
    for (let i = 0; i < 9; i++) { const l = i % 2 ? 1 : -1, k = Math.ceil(i / 2); this.aves.nova({ p: new V3(-46 - k * 1.9, 24 + Math.random(), -46 + l * k * 1.7), dir: new V3(1, .02, .12), esc: 1.15, abre: 1 }); } vento.pos.set(LEITO[0], 8, 13); vento.livre = false; vento.vel = 0; vento.est[0].z = 0; this.xo = LEITO[0]; this.zo = 14.3; this.passada = 0; this.cam = motor.camera;
  }

  acorda(dt, t, f) {
    const { motor, som, olhar, vento, frases } = this.j, j = this.j, V = this.vale, T = V.terra, r = olhar.roteiro, A = this.adao, P = motor.pos;
    P.preto = 1 - suave(37.4, 41.2, t); P.palpebra = curva(PALPEBRA, t); P.brilho = curva(TURVO, t); P.exp = this.v[11] * curva(CLARAO, t); if (t > 24 && this.hA < 3) { this.hA = 3; this.hV = .06; }
    // ---- o corpo: deitado, sentado, de pé, andando
    const anda = suave(18.9, 20.2, t) * (1 - suave(24.0, 25.6, t)), v = 1.02 * anda; let z = curva(RECUO, t); if (t > 18.8) { this.andou = (this.andou || 0) + v * dt; z -= this.andou; this.passada += v * dt * 4.45; } const x = LEITO[0] + .10 * Math.sin(this.passada * .5) + .05 * Math.sin(t * .4), h = curva(ALTURA, t) + .010 * Math.sin(t * 1.75) * (1 + 1.2 * (1 - suave(4, 10, t))) + .036 * anda * Math.abs(Math.sin(this.passada * .5)), y = T.chao(x, z) * suave(0, 1, 1) + h; const pt = (curva(OLHA, t) + .7 * Math.sin(t * .7) + 1.1 * anda * Math.sin(this.passada)) * Math.PI / 180, yw = (curva(VIRA, t) + 1.1 * Math.sin(t * .43)) * Math.PI / 180;
    r.p.set(x, y, z); r.a.set(x + Math.sin(yw) * Math.cos(pt) * 10, y + Math.sin(pt) * 10, z - Math.cos(yw) * Math.cos(pt) * 10); r.fov = mistura(66, 58, suave(18, 30, t)); r.rola = (mistura(.09, 0, suave(3, 6, t)) + .012 * Math.sin(this.passada * .5) * anda); olhar.p.copy(r.p); olhar.a.copy(r.a); const C = V.jardim.corpo; C.x = x; C.z = z - .1; C.vx = 0; C.vz = -v; C.f = .30 * (1 - suave(3.5, 6, t)) + 1.15 * anda; vento.pos.set(x, y, z); vento.ant.copy(vento.pos);
    // passos na relva
    const pas = Math.floor(this.passada / Math.PI + .5); if (pas !== this.pas) { this.pas = pas; if (anda > .15) { som.toca('passos', { vol: .30 + .12 * Math.random(), vel: .92 + Math.random() * .16, pan: pas % 2 ? .22 : -.22, de: (pas % 4) * .9 + .004, dura: .86 }); j.vibra(8); } }
    // ---- as mãos, pela primeira vez
    const vis = t > 5.6 && t < 17.8; A.maos.visible = vis; if (vis) {
      const s = curva(SOBE, t), g = curva(GIRA, t), fe = curva(FECHA, t), treme = .004 * Math.sin(t * 9) * (1 - suave(9, 13, t)); [0, 1].forEach((e) => { const m = A.mao[e], a = e ? .18 : 0, q = 1 - e * 2; m.p.set(-.142 + .012 * Math.sin(t * .8 + e), s + .012 * Math.sin(t * 1.75) + treme * q - (e ? .010 : 0), -.405 + .035 * fe); m.f.set(.17 + .05 * Math.sin(g), .92, -.38 + .10 * fe); m.gira = curva(GIRA, t - a); m.punho = -.10 * fe + .05 * Math.sin(t * .9 + e); m.abre = 1 - fe * .8; for (let d = 0; d < 5; d++) { const at = [.16, 0, .05, .10, .15][d], fd = curva(FECHA, t - (d === 0 ? .22 : .16 - at)); m.fecha[d] = fd + (fe < .5 ? .10 * Math.sin(t * 2.3 + d * 1.1 + e * 2) * suave(7.2, 8.2, t) * (1 - suave(12, 12.7, t)) + [.02, .0, .02, .05, .09][d] : 0); } });
      A.uB.value = curva(CROSTA, t); A.vida.value = .30 * (1 - suave(8, 12.5, t)) * (.6 + .4 * Math.sin(t * 5.7)); this.lT = (this.lT || 0) - dt; const solta = (t > 7.6 && t < 12.6 ? 5 : 0) + (t > 13.1 && t < 14.9 ? 26 : 0) + (t > 15.5 && t < 16.2 ? 4 : 0); if (solta && this.lT <= 0) { this.lT = 1 / solta; A.soltaLasca(Math.random() < .5 ? 0 : 1, 1, .5); }
      if (t > 13.25 && !f.m) { f.m = 1; j.vibra(30, 25, 45, 25, 70); som.toca('passos', { vol: .34, vel: 1.55, de: .004, dura: .8 }); som.toque(1, .12, -.2, .7); } if (t > 14.35 && !f.n) { f.n = 1; som.toca('passos', { vol: .22, vel: 1.9, de: .904, dura: .8, pan: .2 }); } if (t > 15.6 && !f.o) { f.o = 1; j.vibra(25, 20, 50); som.toca('passos', { vol: .22, vel: 1.7, de: 1.804, dura: .8, pan: -.2 }); }
    } A.passo(dt, motor.camera);
    // ---- som: o peito primeiro, depois o mundo
    this.batida -= dt; if (this.batida <= 0 && t < 24) { this.batida = mistura(.86, 1.12, suave(0, 14, t)); som.toca('coracao', { vol: .95 * (1 - suave(12, 23, t)) * (.45 + .55 * (1 - suave(3, 9, t))) }); if (t < 9) j.vibra(14, 90, 10); } if (t > 1.5 && !f.a) { f.a = 1; som.solta(.60, .95); } if (t > 5.0 && !f.b) { f.b = 1; som.puxa(.42, 1.05); } if (t > 7.0 && !f.c) { f.c = 1; som.solta(.34, 1.02); som.afina('adao'); }
    j.calado = 1 - suave(3.5, 12, t) * .9; j.musica = .10 + .34 * suave(17, 26, t); j.mato = 0; const L = j.lugar; L.passaros = chega(L.passaros || 0, .55 * suave(1.6, 6, t), .8, dt); L.folhas2 = 0; if (t > 24.6 && !f.v) { f.v = 1; som.amanhece(); som.flauta(2, .16, .3); this.depois(3.2, () => som.flauta(3, .13, -.3)); }
    // ---- a vista: bichos que levantam a cabeça, um bando no céu
    for (const c of this.bando) { const q = this.cervos.t + c.s, e = Math.atan2(x - c.x, z - c.z) - c.rumo, w = Math.atan2(Math.sin(e), Math.cos(e)), viu = suave(23, 25, t) * (c.macho || c.filhote ? 1 : suave(30, 31, t)); c.pasta = chega(c.pasta, viu > .5 ? 0 : Math.sin(q * .33) > -.2 ? 1 : 0, 1, dt); c.olhaY = chega(c.olhaY, viu * limita(w, -1.2, 1.2) + (1 - viu) * .4 * Math.sin(q * .3), 1.4, dt); c.or = viu; } this.cervos.passo(dt);
    for (const b of this.aves.l) { const va = t > 22 ? 6.4 : 0; b.p.x += va * dt; b.p.z += .7 * va / 6.4 * dt; b.p.y += Math.sin(t * .7 + b.s) * .1 * dt; b.f = (b.f || b.s) + dt * 13; const pl = Math.sin(t * .7 + b.s) > .3 ? .12 : 1; b.am = chega(b.am || 1, pl, 3, dt); b.bate = Math.sin(b.f) * .6 * b.am + .12; } this.aves.passo();
    if (t > 27.6) this.fala('penso', 'Penso, logo existo.', { entra: 2.8, dura: 4.4, sai: 2.6, alto: .34 }); if (t > 33) j.calado = suave(34, 41, t); if (t > 41.6) { this.muda('fim'); this.acabou = true; }
  }

  encerra() { const { olhar, motor, vento, luzes } = this.j; this.sai(); vento.u.uPerto.value = 1; olhar.roteiro = null; olhar.solta = false; motor.pos.palpebra = 1; motor.pos.brilho = .10; motor.pos.exp = 1; this.vale.jardim.corpo = null; this.j.musica = 0; this.j.lugar = {}; this.j.mato = 0; this.adao.encerra(); this.cervos.encerra(); this.aves.encerra(); vento.livre = false; for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } }
}
