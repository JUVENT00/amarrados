// dia2.js — Céu e nuvens. O ar quente sobe, nuvens pequenas nascem, o vento leva umas até as outras,
// o céu pesa, chove pela primeira vez e, onde a água abre espaço, aparece a terra.
import * as THREE from 'three';
import { U, limita, chega, suave, mistura, TRI } from './comum.js';
import { Nuvens, FILHOTE, MAE } from './nuvem.js';
import { Chuva } from './chuva.js';
import { Terra } from './terra.js';

const ALTO = 46, SOLTAS = 3;
// horas do céu: sol, brilho, frio, véu, força do sol, onda grande, onda fina, névoa, raios, calor, temporal, exposição
const HORAS = [
  [3.4, 1.0, 0, 1, 1, .30, .27, .72, .34, 1, 0, 1],        // 0 como o Dia 1 terminou
  [7.2, 1.0, 0, .80, 1, .30, .27, .55, .34, 1, 0, 1],      // 1 lá em cima
  [7.6, .93, .06, .9, 1, .34, .30, .55, .28, .9, .10, 1],  // 2, 3 e 4: cada nuvem que entra pesa um pouco no céu
  [8.0, .86, .14, 1, 1, .38, .34, .60, .20, .8, .25, 1],
  [8.2, .74, .30, 1, .8, .42, .38, .70, .10, .7, .55, 1],
  [5.2, .80, .30, .9, 1, .26, .27, 1.1, .34, .9, .92, 1.18],  // 5 caindo com a chuva, de frente pro sol
  [7.0, .86, .52, .9, 1, .20, .22, 1.0, .10, .7, .95, 1.24], // 6 a chuva afina e a terra aparece
];
let pecas = null;

export class Dia2 {
  // chamado durante o Dia 1: baixa, monta e deixa a placa de vídeo pronta sem travar o jogo
  static async carregar(j, baixa) {
    const nuvens = new Nuvens(j.motor), chuva = new Chuva(j.motor), terra = new Terra(j.motor); nuvens.ligada = false; pecas = { nuvens, chuva, terra };
    await Promise.all([nuvens.carregar(baixa), terra.carregar(baixa), j.som.traz('chuva', baixa), j.som.traz('trovao', baixa)]);
    const cena = new THREE.Scene(), r = j.motor.r; for (const m of [nuvens.mat, nuvens.quad.material, chuva.matS, chuva.matN, chuva.malha.material, chuva.quadA.material, terra.mat]) cena.add(new THREE.Mesh(TRI, m));
    try { await r.compileAsync(cena, j.motor.camera); } catch (e) { /* compila na hora */ }
    for (const t of [nuvens.u.tN, terra.tA && { value: terra.tA }, terra.u.tMapa, { value: terra.luz }, terra.u.tRelva, terra.u.tPedra, terra.u.tPedraN]) if (t && t.value) { r.initTexture(t.value); await new Promise((s) => setTimeout(s, 30)); }
  }

  static descarta() { const p = pecas; pecas = null; if (p) for (const x of Object.values(p)) x.encerra(); }
  constructor(j) { this.j = j; Object.assign(this, pecas); pecas = null; this.etapa = ''; this.t = 0; this.h = this.hA = 0; this.hV = .3; this.n = 0; this.erros = 0; this.v = new Array(12).fill(0); this.disse = {}; this.soltas = []; this.mae = null; this.levada = null; this.guias = [null, null]; this.gT = 0; this.solto = 0; this.bravo = 0; this.espera = 0; this.vapor = .5; this.claro = 1; this.f = {}; }

  comeca(direto) {
    const { vento, som, luzes, olhar } = this.j; this.j.adianta(); vento.livre = true; vento.presente = 1; vento.ouro = 1; vento.teto = 96; vento.calma = 1; this.nuvens.ligada = true; this.muda('sobe');
    for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; } for (let k = 1; k < 8; k++) vento.est[k].z = 0;
    if (direto) { vento.pos.set(0, 1.4, 0); vento.vel = 7; vento.tr.planta(0, 0, 1.4, 0, .5); olhar.corta(); this.j.calado = 0; som.cala = Math.min(som.cala, .3); }
    this.aplica(); this.hA = 1; this.hV = .16; som.afina('ceu');
  }
  muda(e) { this.etapa = e; this.t = 0; this.f = {}; }
  fala(id, txt, op) { if (this.disse[id]) return false; this.disse[id] = 1; this.j.frases.diz(txt, op); return true; }

  aplica() {
    const i = limita(Math.floor(this.h), 0, HORAS.length - 2), f = this.h - i, s = f * f * (3 - 2 * f), A = HORAS[i], B = HORAS[i + 1], v = this.v; for (let k = 0; k < 12; k++) v[k] = mistura(A[k], B[k], s);
    const { ceu, nevoa, motor, vento, poeira } = this.j; ceu.definir({ sol: v[0], brilho: v[1], frio: v[2], veu: v[3], solForca: v[4], nublado: v[10] }); U.uMar.value.set(v[5], v[6]); nevoa.densidade = v[7]; motor.pos.raios = v[8]; motor.pos.calor = v[9]; motor.pos.exp = v[11];
    U.uVentoCor.value.set(1.0, .94, .84); vento.brilho = 1.1; poeira.ouro = 1 - .6 * v[10]; poeira.brilho = 1; this.claro = 1 - .75 * v[10];
  }

  // ---- as nuvens nascem na frente do vento, nunca atrás
  nasce() {
    const { vento } = this.j, r0 = Math.atan2(Math.sin(vento.rumo), Math.cos(vento.rumo)) * .45, X = vento.pos.x + Math.sin(vento.rumo) * 24, Z = vento.pos.z - Math.cos(vento.rumo) * 24;
    const lugar = (d, a) => [X + Math.sin(r0 + a) * d, Z - Math.cos(r0 + a) * d];
    { const [x, z] = lugar(74, .20); this.mae = this.nuvens.cria({ x, y: ALTO + 10, z, bolas: MAE, esc: 1.15, vira: 1, viraY: .012 }); }
    [[20, -.34, 0], [50, -.62, 1.5], [44, .74, -1.5]].forEach(([d, a, y], i) => { const [x, z] = lugar(d, a), n = this.nuvens.cria({ x, y: ALTO - 1 + y, z, bolas: FILHOTE, esc: 1.05, giro: i * 2.1, viraY: .03 }); n.estado = 'solta'; n.falhas = 0; n.bx = x; n.by = n.y; n.bz = z; this.soltas.push(n); });
    for (const n of this.nuvens.lista) for (const b of n.bolas) b.pressa = .75;
  }
  mirar() { // o que o vento devia procurar agora
    const v = this.j.vento.pos; if (this.etapa === 'cai') return { x: v.x, y: 2, z: v.z - 400 }; if (this.etapa === 'terra') return { x: 0, y: 2, z: 400 }; if (!this.mae) return null; if (this.levada || !this.soltas.length) return this.mae;
    let m = null, dm = 1e9; for (const n of this.soltas) { const d = Math.hypot(n.x - v.x, n.z - v.z) + (n.estado === 'rasgada' ? 25 : 0); if (d < dm) { dm = d; m = n; } } return m;
  }

  // ---- uma nuvem pequena: solta, levada pelo sopro, rasgada pela força ou se juntando à grande
  cuida(n, dt) {
    const { vento, som, frases, controle } = this.j, p = vento.pos, dx = n.x - p.x, dy = n.y - p.y, dz = n.z - p.z, d = Math.hypot(dx, dy, dz), perto = d < 9.5 + Math.max(0, this.espera - 7) * 1.5; n.te = (n.te || 0) + dt; // quem custa a achar encontra cada vez mais fácil
    if (n.estado === 'solta') {
      if (this.espera > 7 && d > 7 && this.mirar() === n) { const v = Math.min(18, (this.espera - 7) * 2.6); n.bx -= dx / d * v * dt; n.by -= dy / d * v * dt; n.bz -= dz / d * v * dt; } // demorou? ela também vem
      n.vx = chega(n.vx, (n.bx - n.x) * .25, .8, dt); n.vy = chega(n.vy, (n.by - n.y) * .4, .8, dt); n.vz = chega(n.vz, (n.bz - n.z) * .25, .8, dt);
      if (perto && !this.levada) { if (vento.forca > .74 && n.falhas < 2 && this.erros < 3) { this.bravo += dt * 2; if (this.bravo > .3) this.rasga(n); } else this.pega(n); }
    } else if (n.estado === 'vai') {
      // o sopro empurra por trás: ela anda na frente, meio passo atrasada, como tudo que é leve
      const s = Math.sin(vento.rumo), c = Math.cos(vento.rumo), D = 10.5 + vento.vel * .28, X = p.x + s * D, Y = p.y - .7, Z = p.z - c * D, k = 2.2 * suave(0, 1.2, n.te), a = 2.6, V = vento.velV;
      n.vx += ((X - n.x) * k - (n.vx - V.x) * a) * dt; n.vy += ((Y - n.y) * k - (n.vy - V.y) * a) * dt; n.vz += ((Z - n.z) * k - (n.vz - V.z) * a) * dt;
      const M = this.mae, e = Math.hypot(M.x - n.x, M.y - n.y, M.z - n.z), R = 9 * M.esc * M.cresce;
      // a grande chama a pequena quando já está perto (e vem ao encontro se demorar)
      if (e < R + 17) { const g = 13 * (1 - (e - R) / 17); n.vx += (M.x - n.x) / e * g * dt; n.vy += (M.y - n.y) / e * g * dt; n.vz += (M.z - n.z) / e * g * dt; }
      if (n.te > 7) { const g = Math.min(13, (n.te - 7) * 1.3); M.x += (n.x - M.x) / e * g * dt; M.y += (n.y - M.y) / e * g * dt; M.z += (n.z - M.z) / e * g * dt; }
      // força demais: ela incha e treme antes de rasgar (dá tempo de soltar)
      if (vento.forca > .78 && n.falhas < 2 && this.erros < 3) { this.bravo += dt; if (this.bravo > 1.1) { this.rasga(n); return; } } else this.bravo = Math.max(0, this.bravo - dt * 1.5);
      { const q = Math.min(1, this.bravo); n.esc = 1.05 * (1 + q * .38); n.dens = 1.15 - q * .55; n.dura = 9 - q * 4; if (q > .2) for (const b of n.bolas) { b.vx += (Math.random() - .5) * 26 * q * dt * 8; b.vy += (Math.random() - .5) * 20 * q * dt * 8; b.vz += (Math.random() - .5) * 26 * q * dt * 8; } }
      if (e < R * .78 + 3.6 + Math.max(0, n.te - 9) * 1.2) { this.funde(n); return; } if (d > 70) { n.estado = 'solta'; n.bx = n.x; n.by = n.y; n.bz = n.z; this.levada = null; }
    } else if (n.estado === 'rasgada') {
      n.vx *= Math.exp(-dt); n.vy *= Math.exp(-dt); n.vz *= Math.exp(-dt); n.dura = mistura(.5, 9, suave(1.1, 2.7, n.te)); n.dens = mistura(.45, 1.15, suave(1.2, 3, n.te)); if (n.te > 2.9) { n.estado = 'solta'; n.te = 0; n.bx = n.x; n.by = n.y; n.bz = n.z; }
    }
  }
  pega(n) {
    const { som, vento, nevoa } = this.j; n.estado = 'vai'; n.te = 0; this.levada = n; this.bravo = this.espera = 0; n.brasa = .5; som.incha(293.66, { vol: .20, sobe: .5, desce: 3 }); som.varre(300, 1500, 1.3, .13); this.j.vibra(12); this.j.dica('');
    for (let i = 0; i < 4; i++) nevoa.bafo(n.x + (Math.random() - .5) * 6, n.y + (Math.random() - .5) * 3, n.z + (Math.random() - .5) * 6, vento.velV.x * .5, .6, vento.velV.z * .5, 1.4, .35, 2.4, 1.4, .7);
    this.depois = [.5, () => this.fala('pega', 'O que é leve não se agarra. Se acompanha.', { entra: 1.3, dura: 2.6, sai: 1.4 })];
  }
  rasga(n) {
    const { som, vento } = this.j; n.estado = 'rasgada'; n.te = 0; n.esc = 1.05; n.falhas++; this.erros++; this.bravo = 0; if (this.levada === n) this.levada = null; som.erra(); this.j.vibra(30, 40, 40); this.j.dica('solta');
    for (const b of n.bolas) { const a = Math.random() * 6.28, f = 5 + Math.random() * 6; b.vx += Math.cos(a) * f + vento.velV.x * .7; b.vy += (Math.random() - .4) * f; b.vz += Math.sin(a) * f + vento.velV.z * .7; }
    if (this.erros <= 2) this.depois = [.7, () => this.j.frases.diz(['Nuvem empurrada vira pedaço. Acompanhada, vira chuva.', 'A força chega antes, mas chega sozinha.'][this.erros - 1], { entra: 1.2, dura: 2.8, sai: 1.4, agora: true })];
  }
  funde(n) {
    const { som, nevoa, ritmo } = this.j, M = this.mae; this.n++; this.levada = null; this.soltas.splice(this.soltas.indexOf(n), 1);
    // as bolas da pequena continuam onde estão, mas agora moram na grande
    const cs = Math.cos(M.giro), sn = Math.sin(M.giro), lugar = [[[-7.4, 1.6, 1.2, 3.9], [-3.6, 5.4, -1.2, 3.6], [-7.8, -.6, -2.4, 3.4]], [[7.6, 1.4, 1.4, 3.9], [5.6, 4.6, .6, 3.6], [8.6, -.6, -1.8, 3.3]], [[.4, 6.6, .2, 4.0], [-2.0, 2.6, 4.2, 3.6], [2.6, 2.2, 4.4, 3.4]]][this.n - 1];
    n.bolas.forEach((b, i) => { const q = lugar[i]; if (q) { b.ox = q[0]; b.oy = q[1]; b.oz = q[2]; b.r = q[3]; b.pressa = 1; } else { b.ox = (b.x - M.x) * cs - (b.z - M.z) * sn; b.oz = (b.z - M.z) * cs + (b.x - M.x) * sn; b.ox *= .4; b.oy = 1; b.oz *= .4; b.r = 0; b.pressa = 1.6; } M.bolas.push(b); }); this.nuvens.tira(n);
    M.pulso = 1; M.alvoC = 1 + this.n * .13; M.alvoCarga = [0, .20, .42, .70][this.n]; som.acende(1, [2, 3 / 2, 4 / 3, 1][this.n]); som.toca('trovao', { vol: .16 + this.n * .07, vel: 1.05 - this.n * .1, corta: 420 + this.n * 120 }); som.afina('nuvem' + this.n); this.j.vibra(20, 60, 26 + this.n * 10); ritmo.lento(.6, .9); this.hA = 1 + this.n; this.hV = .34;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; nevoa.bafo(n.x + Math.cos(a) * 3, n.y + Math.sin(a * 2) * 1.5, n.z + Math.sin(a) * 3, Math.cos(a) * 7, 1 + Math.random() * 2, Math.sin(a) * 7, 1.5, .5, 3, 2.4, .9); }
    if (this.n === 1) this.depois = [.9, () => this.fala('junta', 'Sozinha, a nuvem enfeita. Junta, ela promete.', { entra: 1.3, dura: 2.8, sai: 1.4 })];
    if (this.n === SOLTAS) { this.muda('pesa'); this.depois = [.2, () => this.fala('pesa', 'O céu ficou pesado de tanto guardar.', { entra: 1.0, dura: 2.2, sai: 1.0, agora: true })]; }
  }

  // quem se afasta demais não fica perdido: a nuvem se desfaz lá longe e nasce de novo no caminho
  renasce(n, dist, ang) {
    const { vento } = this.j, r = vento.rumo + ang * (Math.random() < .5 ? -1 : 1), X = vento.pos.x + Math.sin(r) * dist, Z = vento.pos.z - Math.cos(r) * dist, dx = X - n.x, dz = Z - n.z; n.x = X; n.z = Z; n.vx = n.vy = n.vz = 0; if (n.estado) { n.bx = X; n.bz = Z; }
    for (const b of n.bolas) { b.x += dx; b.z += dz; b.vx = b.vy = b.vz = 0; b.rr = 0; b.pressa = .9; }
  }

  // ---- brisas que correm na frente mostrando pra onde
  guia(dt, a) {
    const { vento } = this.j, p = vento.pos; this.gT -= dt;
    if (a && this.gT <= 0) { const i = this.guias.findIndex((g) => !g), dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z, d = Math.hypot(dx, dy, dz); if (i >= 0 && d > 18) { const s = Math.sin(vento.rumo), c = Math.cos(vento.rumo), lado = (Math.random() - .5) * 6, L = Math.min(d - 6, 60), k = L / d; const g = this.guias[i] = { t: 0, a: [p.x + s * 7 + c * lado, p.y - .8, p.z - c * 7 + s * lado], b: [p.x + s * (7 + L * .5), p.y + 2.5 + Math.random() * 2, p.z - c * (7 + L * .5)], c: [p.x + dx * k, p.y + dy * k, p.z + dz * k], dura: L / 19 + .4 }; vento.tr.planta(6 + i, ...g.a, 0); this.gT = this.erros ? 2.2 : 2.8; } }
    this.guias.forEach((g, i) => { const e = vento.est[6 + i]; if (!g) { e.z = chega(e.z, 0, 3, dt); return; } g.t += dt; const u = limita(g.t / g.dura, 0, 1), w = 1 - u, q = (n) => w * w * g.a[n] + 2 * w * u * g.b[n] + u * u * g.c[n]; vento.tr.cabeca(6 + i, q(0) + Math.sin(g.t * 5) * .4, q(1) + Math.cos(g.t * 4) * .4, q(2), 1); e.set(.16, .9, 1.9 * suave(0, .2, u) * (1 - suave(.8, 1, u)), 5); if (u >= 1) this.guias[i] = null; });
  }

  // dentro da nuvem ninguém vê o corte: do lado de lá já é o temporal visto de baixo
  troca() {
    const { vento, olhar, agua, motor } = this.j, N = this.nuvens; N.lista.length = 0; N.furos.length = 0; this.mae = null; this.guias = [null, null]; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const L of [-1, 1]) { const B = []; for (let i = 0; i < 16; i++) { const a = (i % 8) / 7, alto = i >= 8; B.push([L * (4 + a * 186) + (r() - .5) * 26, alto ? 40 + r() * 46 * (1 - a * .6) : 4 + r() * 14, (r() - .5) * 60 + (alto ? 26 : 0), (alto ? 48 : 52) + r() * 22]); } const n = N.cria({ x: 0, y: 106, z: 330, bolas: B, carga: .75, dens: .24, grao: 6.5, ero: .15, passos: .55, dura: 2 }); for (const b of n.bolas) b.rr = b.r; }
    N.neblina = 1 / 1100; Object.assign(N.luz, { sol: 1.25, cima: 1.5, baixo: .5, branco: .42 }); N.uZ.value = 1; N.folga = 1.4; // daqui pra frente a nuvem fica atrás da terra e do mar
    vento.pos.set(0, 50, 34); vento.rumo = 0; vento.subida = -.8; vento.giro = 0; vento.vel = 15; vento.tr.planta(0, 0, 50, 34, .5); vento.altura = 2.3; vento.desceMax = .82; vento.guiado = 1; vento.rapida = 16; olhar.dist = 7; olhar.alto = 1.5; olhar.sobe = 1.9; olhar.nivel = .80; olhar.corta(); this.j.frases.some(); agua.aneis.length = 0;
    this.terra.poe(0, 164); this.terra.sobe = 0; this.terra.passo(); this.h = this.hA = 5; this.aplica(); this.chuva.forca = 1; this.j.chuva = .9; this.j.som.afina('chuva');
  }

  passo(dt) {
    const j = this.j, { vento, som, frases, controle, motor, olhar, nevoa, agua, gotas } = j, c = controle.com, p = vento.pos, N = this.nuvens; this.t += dt;
    if (this.depois) { this.depois[0] -= dt; if (this.depois[0] <= 0) { const q = this.depois[1]; this.depois = null; q(); } }
    if (Math.abs(this.hA - this.h) > 1e-4) { const q = this.hV * dt; this.h += limita(this.hA - this.h, -q, q); this.aplica(); }
    j.alto = suave(8, 34, p.y); j.poeira.quantia = 1 - .6 * Math.max(j.alto, this.v[10]); const alvo = this.mirar();
    // sem o dedo, a corrente leva pro lado certo
    if (!c.toque || this.etapa === 'pesa' || this.etapa === 'cai' || this.etapa === 'terra') { this.solto += dt; if (alvo) { const r = Math.atan2(alvo.x - p.x, -(alvo.z - p.z)), d = Math.atan2(Math.sin(r - vento.rumo), Math.cos(r - vento.rumo)), k = this.etapa === 'pesa' && this.t > 2.6 ? 1.5 : this.etapa === 'cai' ? 1.1 : this.etapa === 'terra' && this.t < 5 ? 1.9 : c.toque ? .45 : 1; const vira = limita(d * .9, -.75, .75) * k * suave(.2, 1.2, this.solto); vento.rumo += vira * dt; if (this.etapa === 'terra') vento.inclina = chega(vento.inclina, -vira * .11, 3, dt); if (!c.toque) { vento.giro = chega(vento.giro, limita(d * .5, -.4, .4), 1.2, dt); vento.vel = chega(vento.vel, 6.5, .6, dt); } } } else this.solto = 0;

    // a luz de dentro da nuvem cresce devagar, sem clarão
    if (this.mae) { const M = this.mae; M.cresce = chega(M.cresce, M.alvoC || 1, .9, dt); M.carga = chega(M.carga, M.alvoCarga || 0, .7, dt); M.pulso = Math.max(0, (M.pulso || 0) - dt * .55); { const k = motor.camera.position, d = Math.hypot(M.x - k.x, M.y - k.y, M.z - k.z); M.brasa = chega(M.brasa, 1.15 * suave(0, .8, M.pulso) * suave(8, 24, d), 2.6, dt); } M.vx = Math.sin(U.uTempo.value * .13) * .3; }
    if (this.etapa === 'junta') { const M = this.mae; if (!this.levada) { this.espera += dt; if (alvo !== M && Math.hypot(alvo.x - p.x, alvo.z - p.z) > 72) this.renasce(alvo, 32, .25); } if (Math.hypot(M.x - p.x, M.z - p.z) > 112) this.renasce(M, 58, .32); }
    for (const n of this.soltas.slice()) { n.brasa = Math.max(0, n.brasa - dt * .8); if (this.espera > 2.5 && n === alvo) n.brasa = Math.max(n.brasa, .55 * (.5 - .5 * Math.cos((this.espera - 2.5) * 2.4))); this.cuida(n, dt); } // a próxima pisca de leve, como quem chama
    // atravessar uma nuvem abre um túnel nela
    this.fT = (this.fT || 0) - dt; if (this.fT <= 0 && vento.vel > 2) for (const n of N.lista) if (n !== this.levada && !n.grao && Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z) < 11 * n.esc * n.cresce) { N.furo(p.x + Math.sin(vento.rumo) * 1.5, p.y, p.z - Math.cos(vento.rumo) * 1.5, 1.9 + vento.forca * 1.2); this.fT = 2.2 / Math.max(vento.vel, 4); break; }
    N.fisica(dt, this.etapa === 'junta' ? vento : null); this.guia(dt, this.etapa === 'junta' || this.etapa === 'pesa' ? alvo : null);

    const t = this.t, f = this.f; // lidos só agora: juntar a última nuvem muda a cena no meio do caminho
    switch (this.etapa) {
      case 'sobe': // o ar esquentado pelo primeiro sol sobe, e leva o vento junto
        vento.altura = ALTO; vento.sobeMax = .66 * suave(0, 1.4, t); vento.guiado = .85; vento.rapida = 13; olhar.dist = mistura(6.6, 8.4, suave(1, 5, t)); olhar.alto = mistura(1.05, 1.9, suave(3, 6, t));
        if (!f.a) { f.a = 1; som.varre(200, 1700, 4.5, .20); som.incha(146.83, { vol: .3, sobe: 2.4, desce: 5 }); som.incha(293.66 * 1.5, { vol: .16, sobe: 3.4, desce: 5, pan: .3 }); }
        this.bT = (this.bT || 0) - dt; if (this.bT <= 0 && p.y > 5 && p.y < 34) { this.bT = .16; const s = Math.sin(vento.rumo), k = Math.cos(vento.rumo), l = (Math.random() - .5) * 34; nevoa.bafo(p.x + s * 26 + k * l, p.y + 6 + Math.random() * 10, p.z - k * 26 + s * l, 0, .4, 0, 3.4, .32, 3.6, 1.6, .5); }
        if (p.y > 22 && !f.b) { f.b = 1; this.nasce(); } if (t > 1.8) this.fala('sobe', 'O que esquenta aprende a subir.', { entra: 1.4, dura: 2.4, sai: 1.3, alto: .52 });
        if (f.b && p.y > ALTO - 7) { this.muda('junta'); vento.sobeMax = .30; vento.guiado = .35; vento.rapida = 0; } break;
      case 'junta': vento.altura = alvo ? alvo.y + (this.levada ? .5 : .8) : ALTO; if (t > 4 && !this.levada && this.n === 0 && controle.mexeu < .8) j.dica('arrasta'); break;
      case 'pesa': { // a nuvem está cheia: ela se põe na frente, escurece, e falta só entrar nela
        const M = this.mae, S = Math.sin(vento.rumo), C = Math.cos(vento.rumo), R = 9 * M.esc * M.cresce, k = motor.camera.position, dc = Math.hypot(M.x - k.x, M.y - k.y, M.z - k.z); M.alvoCarga = .95; M.alvoC = 1.62; olhar.sobe = -1.3 * suave(0, 1.6, t); M.dens = 1.15 + suave(0, 3, t) * .6;
        if (t < 2.8) { const g = 1.5 * suave(0, .8, t) * dt; M.x += (p.x + S * 34 - M.x) * g; M.y += (p.y + 5 - M.y) * g; M.z += (p.z - C * 34 - M.z) * g; vento.rapida = 0; } else { vento.rapida = 12.5; vento.guiado = .95; vento.altura = M.y - 1; vento.sobeMax = .5; }
        if (t > .5 && !f.a) { f.a = 1; som.toca('trovao', { vol: .55, vel: .82 }); this.j.vibra(20, 80, 30, 80, 40); }
        if (t > 2.8 && (dc < R * .62 || t > 9)) { this.muda('entra'); som.puxa(.55, 1.15); } break; }
      case 'entra': motor.pos.pano = Math.min(1, motor.pos.pano + dt * 1.7); j.calado = suave(0, .6, t) * .8; if (motor.pos.pano >= 1 && t > .75) { this.troca(); this.muda('cai'); som.solta(.5, .95); som.toca('trovao', { vol: .42, vel: .7 }); } break;
      case 'cai': { // cai junto com a primeira chuva
        motor.pos.pano = 1 - suave(.1, 1.4, t); olhar.sobe = 1.9 * (1 - suave(1.8, 3.8, t)); olhar.nivel = .80 * (1 - suave(3, 4.6, t)); olhar.alto = mistura(1.5, 1.2, suave(2.4, 4, t)); j.calado = chega(j.calado, 0, 2, dt); vento.altura = 2.3; vento.presente = 1;
        this.bT = (this.bT || 0) - dt; if (this.bT <= 0 && p.y > 9) { this.bT = .04; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 1.2 + Math.random() * 3.6; gotas.nasce(p.x + Math.cos(a) * r, p.y - .5 + Math.random() * 3, p.z + Math.sin(a) * r + 2, vento.velV.x * .92, vento.velV.y * (.90 + Math.random() * .08), vento.velV.z * .92, .020 + Math.random() * Math.random() * .085, 0); } }
        if (t > .7) this.fala('chove', 'Chover também é saber soltar.', { entra: 1.1, dura: 2.2, sai: 1.2, alto: -.34 });
        if (p.y < 4.2) { this.muda('terra'); vento.desceMax = .34; vento.sobeMax = .34; vento.guiado = .5; vento.rapida = 0; } break; }
      case 'terra': {
        const T = this.terra; motor.pos.pano = 0; olhar.nivel = 0; T.sobe = suave(-.6, 8.6, t); T.u.uE.value.y = 1 - suave(5.5, 11, t); T.passo(); if (!f.a) { f.a = 1; som.toca('trovao', { vol: .6, vel: .52, corta: 500 }); som.incha(73.4, { vol: .5, sobe: 3, desce: 6 }); this.j.vibra(40, 60, 40, 60, 60, 60, 80); agua.anel(0, 164, 1.0, 13, 22, 21, null, .1); }
        olhar.sobe = 2.7 * suave(2, 6, t); vento.rapida = t < 3.4 ? 9 : 9.5; olhar.dist = 7.2; this.chuva.forca = mistura(1, .42, suave(3, 9, t)); j.chuva = mistura(.9, .42, suave(3, 9, t)); this.chuva.arco = .20 * suave(4.4, 8.4, t); if (this.hA !== 6) { this.hA = 6; this.hV = .30; }
        if (t > 4.8 && !f.b) { f.b = 1; som.afina('terra'); som.amanhece(); } if (t > 5.4) this.fala('terra', 'Onde a água abriu espaço, nasceu o chão.', { entra: 1.5, dura: 3.4, sai: 1.5 });
        // o chão existe: o vento passa por cima dele
        const ch = Math.max(this.terra.chao(p.x, p.z), this.terra.chao(p.x + Math.sin(vento.rumo) * 14, p.z - Math.cos(vento.rumo) * 14)); vento.altura = Math.max(2.0, ch * suave(.5, 1, T.sobe) + 3.4 + 9 * suave(11.5, 16, t)); vento.sobeMax = mistura(.34, .5, suave(10, 13, t)); motor.pos.preto = 1 - suave(14.9, 16.2, t); if (t > 16.4) { this.muda('fim'); this.acabou = true; } break; }
    }
  }

  encerra() { const { vento, olhar, motor, ceu } = this.j; this.nuvens.encerra(); this.chuva.encerra(); this.terra.encerra(); vento.sobeMax = .30; vento.desceMax = .34; vento.guiado = 0; vento.rapida = 0; olhar.dist = 6.6; olhar.alto = 1.05; olhar.sobe = olhar.nivel = 0; motor.pos.pano = 0; motor.pos.exp = 1; ceu.definir({ nublado: 0 }); this.j.poeira.quantia = 1; for (const e of vento.est.slice(1)) e.z = 0; this.j.chuva = this.j.alto = 0; }
}
