// abertura.js — tela preta, silêncio, uma respiração funda… e o sopro varre um mundo vazio.
import * as THREE from 'three';
import { U, limita, suave, mistura } from './comum.js';

// curva que passa por todos os pontos no tempo marcado: [t, ...valores]
export function curva(k, t, saida) {
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[Math.max(0, i - 1)], b = k[i], c = k[i + 1], d = k[Math.min(k.length - 1, i + 2)], h = c[0] - b[0], x = limita((t - b[0]) / h, 0, 1), x2 = x * x, x3 = x2 * x;
  for (let n = 1; n < b.length; n++) {
    const m1 = a === b ? 0 : (c[n] - a[n]) / (c[0] - a[0]) * h, m2 = c === d ? 0 : (d[n] - b[n]) / (d[0] - b[0]) * h;
    saida[n - 1] = (2 * x3 - 3 * x2 + 1) * b[n] + (x3 - 2 * x2 + x) * m1 + (-2 * x3 + 3 * x2) * c[n] + (x3 - x2) * m2;
  }
  return saida;
}

const VENTO = [
  [5.1, 3.4, 5.4, 246], [6.2, 1.6, 4.1, 227], [7.6, -4, 3.3, 205], [9.2, -8, 2.7, 178], [11, 3, 3.3, 148], [13, 12, 6.2, 118], [15, 2, 10.5, 93],
  [17, -11, 13.5, 74], [19, -7, 12.2, 52], [21, 5, 9.2, 32], [23, 5, 6.7, 14.5], [25, 1.4, 5.5, 3.6], [26.8, 0, 5.2, 0]];
const CAMERA = [ // t, posição, abertura da lente
  [0, 0, 3.1, 236, 44], [6.4, 0, 3.0, 234, 45], [9, -2.5, 2.4, 211, 52], [11.6, 1, 1.7, 169, 58], [14, 15, 3.4, 134, 56], [17, 15, 21, 108, 52],
  [20, 3, 25, 78, 52], [23, -5, 13.5, 41, 51], [25.4, -1.4, 7.6, 15, 50], [27.6, 0, 6.5, 6.7, 50]];
export const FIM = 27.6;
// o roteiro corre mais rápido no meio do voo: o silêncio e a chegada ficam no tempo, a travessia não se arrasta
const pressa = (t) => 1 + (1.05 + .55 * suave(15, 18, t)) * suave(6.6, 9, t) * (1 - suave(22.5, 27, t));

export class Abertura {
  constructor(j) {
    this.j = j; this.t = 0; this.fez = {}; this.r = { p: new THREE.Vector3(), a: new THREE.Vector3(), k: 1, fov: 44, rola: 0 }; this.o = [0, 0, 0, 0]; this.acabou = false;
    this.mira = new THREE.Vector3(0, 3.6, 190);
  }
  uma(nome, quando, f) { if (this.t >= quando && !this.fez[nome]) { this.fez[nome] = 1; f(); } }

  comeca() {
    const { vento, olhar, luzes, motor, som } = this.j;
    this.t = .8; vento.livre = false; vento.presente = 0; vento.pos.set(3.4, 5.4, 246); vento.ant.copy(vento.pos); vento.vel = 14; vento.tr.planta(0, 3.4, 5.4, 246, 0);
    for (const l of luzes.l) l.forca = 0; olhar.roteiro = this.r; motor.pos.preto = 0; som.cala = 1; this.j.calado = 1; som.afina('vazio'); this.move(0); this.j.adianta(); // o Dia 2 já vem vindo enquanto a tela está preta
  }

  move(dt) {
    const { vento, olhar } = this.j, t = this.t, o = this.o;
    const x = vento.pos.x, z = vento.pos.z;
    curva(VENTO, Math.max(5.1, t), o);
    if (dt > 0) {
      const vx = (o[0] - x) / dt, vz = (o[2] - z) / dt, v = Math.hypot(vx, vz), rumo = v > .3 ? Math.atan2(vx, -vz) : vento.rumo;
      vento.ant.copy(vento.pos); vento.vel = v; vento.giro = limita((rumo - vento.rumo) / Math.max(dt, .004), -2, 2) * .5 + vento.giro * .5; vento.rumo = rumo;
    }
    vento.pos.set(o[0], o[1], o[2]);
    if (t > 23) vento.rumo *= 1 - suave(23.5, 26.8, t) * .12;
    curva(CAMERA, t, o); this.r.p.set(o[0], o[1], o[2]); this.r.fov = o[3];
    const segue = suave(5.8, 8.6, t); this.r.a.lerpVectors(this.mira, vento.pos, segue); this.r.a.y += mistura(0, .9, segue) - suave(15, 18.5, t) * (1 - suave(20, 24, t)) * 1.6;
    this.r.a.z -= suave(22.5, 27, t) * 6.5; this.r.k = 1 - suave(26.2, FIM, t);
  }

  passo(dt) {
    const j = this.j, { vento, motor, ceu, som, frases, nevoa, poeira } = j; this.t += dt * pressa(this.t); const t = this.t;
    this.move(dt);
    this.uma('puxa', 1.7, () => som.puxa(1.0));
    this.uma('solta', 5.25, () => { som.solta(1.15); j.calado = .55; });
    this.uma('frase', 10.4, () => frases.diz('Antes do primeiro nome, um sopro.', { entra: 1.5, dura: 2.6, sai: 1.8, alto: .40 }));
    this.uma('cala', 24.2, () => { j.calado = 1; });
    vento.presente = suave(5.1, 6.6, t); motor.pos.preto = suave(5.1, 7.8, t);
    const luz = suave(5.2, 14, t); ceu.definir({ sol: -13.6 + 0.6 * luz, brilho: .12 + .60 * luz, frio: 1, veu: .9, solForca: 0 });
    U.uMar.value.set(0, 0); nevoa.densidade = .55 * luz; motor.pos.exp = 1; motor.pos.raios = 0; motor.pos.calor = 0; poeira.brilho = .25 + .75 * luz; 
    vento.escala = mistura(2.2, 1, suave(17.5, 25.4, t)); vento.brilho = mistura(.62, 1, suave(10, 24, t)); vento.u.uPerto.value = mistura(2.1, 1, suave(7.6, 10.5, t)); // rente à lente a fita viraria tábua: ela só aparece adiante
    // o fôlego: nuvens enormes que se abrem sobre o espelho e vão se juntando até virar você
    this.bT = (this.bT ?? 0) - dt * pressa(t); const E = 1 - suave(8, 18.5, t);
    if (t > 5.05 && t < 24 && this.bT <= 0) { this.bT = mistura(.30, .46, 1 - E); const v = vento.velV, a = (k) => (Math.random() - .5) * k; nevoa.bafo(vento.pos.x + a(2.4 * E + .3), Math.max(.8, vento.pos.y + a(1.6 * E + .2)), vento.pos.z + a(2.4 * E + .3), v.x * .30 + a(1.5), v.y * .15 + a(.6) + .15, v.z * .30 + a(1.5), mistura(.55, 1.7, E), mistura(.06, .95, E), mistura(3.6, 7.6, E), mistura(.45, 1.7, E), mistura(1, 3.6, E)); }
    if (t >= FIM) this.termina();
  }

  // pular: leva direto ao momento em que o jogador assume
  pula() { if (this.t > 1 && this.t < FIM - 1.2) { this.t = FIM - 1.2; this.fez = { puxa: 1, solta: 1, frase: 1 }; this.j.frases.some(); this.j.vento.tr.planta(0, 0, 5.2, 0, 0); } }
  termina() {
    const { vento, olhar, motor, ceu, nevoa } = this.j; vento.pos.set(0, 5.2, 0); vento.rumo = 0; vento.vel = 0; vento.giro = 0; vento.presente = 1; vento.escala = 1; vento.u.uPerto.value = 1; olhar.roteiro = null; olhar.corta();
    motor.pos.preto = 1; ceu.definir({ sol: -13, brilho: .72, frio: 1, veu: .9 }); nevoa.densidade = .55; this.acabou = true;
  }
}
