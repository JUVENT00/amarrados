// dia1.js — Luz e água. O espelho parado, a primeira onda, as luzes que só existem no reflexo e o primeiro amanhecer.
import { U, limita, chega, suave, mistura } from './comum.js';

// horas do mundo: sol, brilho, frio (1 = sem cor), véu, força do sol, onda grande, onda fina, névoa, raios, calor
const HORAS = [
  [-13, .72, 1, .9, 0, 0, 0, .55, 0, 0],            // 0 o vazio
  [-10.6, .76, .80, 1, 0, .035, .030, .60, 0, 0],    // 1..5 cada luz acordada devolve um pouco de cor
  [-9.0, .80, .60, 1, 0, .050, .040, .64, 0, .1],
  [-7.8, .84, .40, 1, 0, .070, .055, .68, 0, .2],
  [-6.6, .87, .20, 1, 0, .090, .070, .72, 0, .3],
  [-5.2, .90, .05, 1, 0, .110, .085, .76, 0, .4],
  [-2.6, .60, 0, 1, 0, .050, .040, .80, 0, .6],      // 6 o mundo prende o ar
  [.9, .95, 0, 1, 1, .20, .18, .95, .34, 1],         // 7 o sol sai da água
  [3.4, 1.0, 0, 1, 1, .30, .27, .72, .34, 1],        // 8 dourado
];

const LUZES = 3, HORA = [0, 1.8, 3.4, 5]; // quantas luzes dormem na água e que hora do mundo cada uma devolve

export class Dia1 {
  constructor(j) { this.j = j; this.etapa = ''; this.t = 0; this.h = 0; this.hA = 0; this.hV = .3; this.n = 0; this.alvo = null; this.erros = 0; this.guias = [null, null]; this.gT = 0; this.disse = {}; this.mira = 0; this.solto = 0; this.v = new Array(10).fill(0); }

  static async carregar() { /* o Dia 1 usa só o que o motor já trouxe */ }

  comeca() {
    const { vento, luzes, som } = this.j; this.muda('espera'); this.h = this.hA = 0; this.n = 0; this.aplica();
    vento.livre = false; vento.presente = 1; vento.ouro = 0; vento.altura = 1.35; vento.teto = 26; vento.calma = 1;
    for (const l of luzes.l) { l.forca = 0; l.acesa = 0; l.estado = ''; l.medo = 0; } som.afina('vazio'); this.j.calado = .92; som.cala = Math.max(som.cala, .9); this.j.adianta();
  }
  muda(e) { this.etapa = e; this.t = 0; }
  fala(id, txt, op) { if (this.disse[id]) return false; this.disse[id] = 1; this.j.frases.diz(txt, op); return true; }

  aplica() {
    const i = limita(Math.floor(this.h), 0, HORAS.length - 2), f = this.h - i, s = f * f * (3 - 2 * f), A = HORAS[i], B = HORAS[i + 1], v = this.v; for (let k = 0; k < 10; k++) v[k] = mistura(A[k], B[k], s);
    const { ceu, nevoa, motor, vento, poeira } = this.j; ceu.definir({ sol: v[0], brilho: v[1], frio: v[2], veu: v[3], solForca: v[4] }); U.uMar.value.set(v[5], v[6]); nevoa.densidade = v[7]; motor.pos.raios = v[8]; motor.pos.calor = v[9];
    const q = suave(.5, 7.5, this.h); U.uVentoCor.value.set(mistura(.74, 1.0, q), mistura(.86, .93, q), mistura(1.0, .80, q)); vento.brilho = mistura(1, 1.15, suave(6, 8, this.h)); poeira.ouro = q; poeira.brilho = 1;
    this.vapor = mistura(1, .42, suave(5.5, 7.5, this.h)); this.claro = suave(5.6, 7.4, this.h);
  }

  // ---- luzes que dormem no reflexo
  poeLuz(k) {
    const { vento, luzes } = this.j, l = luzes.l[k], D = [30, 36, 40][k]; let r;
    if (k === 0) r = Math.atan2(Math.sin(vento.rumo), Math.cos(vento.rumo)) * .55 + .12; else { r = Math.atan2(Math.sin(vento.rumo), Math.cos(vento.rumo)) * .42 + [0, .50, -.62][k]; }
    this.mira = r; l.x = vento.pos.x + Math.sin(r) * D; l.z = vento.pos.z - Math.cos(r) * D; l.y = .1; l.fundo = 2.7; l.raio = 1.15; l.acesa = 0; l.medo = 0; l.forca = 0; l.alvoF = 2.1; l.estado = 'dorme'; l.t = 0; l.falhas = 0; l.calma = 0; this.alvo = l; this.gT = .5;
  }

  cuidaLuz(l, k, dt) {
    const { vento, agua, gotas, som, luzes } = this.j; l.t += dt; l.forca = chega(l.forca, l.alvoF, l.alvoF > l.forca ? .9 : 1.6, dt);
    if (l.estado === 'dorme') {
      if (l.susto > 0) { l.susto -= dt; l.medo = chega(l.medo, 1, 6, dt); } else l.medo = chega(l.medo, 0, .75, dt);
      const dx = l.x - vento.pos.x, dz = l.z - vento.pos.z, d = Math.hypot(dx, dz);
      // chegou perto: de leve ela acorda (já na sua frente); forçando, ela foge pro fundo
      const zona = Math.min(34, 11.5 + (l.falhas || 0) * 4); // quem erra muito encontra a luz cada vez mais perto
      if (d < zona && vento.pos.y < 9 && !(l.susto > 0) && l.medo < .28) {
const cede = (l.falhas || 0) >= 2 || this.erros >= 4 || l.t > 18; // errar ensina, mas não prende ninguém aqui
        if (vento.forca < .56 || cede) { l.calma = (l.calma || 0) + dt; if (l.calma > .28 || d < 5) { this.acorda(l, k); if (cede && vento.forca >= .56) this.depois = [1.2, () => this.fala('esperou', 'Você correu. A luz esperou.', { entra: 1.2, dura: 2.4, sai: 1.3 })]; } } else { l.calma = 0; if (d < 4.8) this.assusta(l); }
      } else l.calma = 0;
      // demorou? a luz vem vindo por baixo da água até ficar no caminho
      if (l.t > 7 && d > 8 && !(l.susto > 0)) { const v = Math.min(11, (l.t - 7) * 1.8), X = vento.pos.x + Math.sin(vento.rumo) * 7, Z = vento.pos.z - Math.cos(vento.rumo) * 7, e = Math.hypot(X - l.x, Z - l.z) + .01; l.x += (X - l.x) / e * v * dt; l.z += (Z - l.z) / e * v * dt; if (Math.random() < dt * 5) agua.gota(l.x, l.z, .5, -.18); }
      if (d > 80 && l.t > 5) { const n = l.falhas; this.poeLuz(k); l.falhas = n; return; } // perdeu de vista: a luz reaparece no caminho
      l.dAnt = d;
    } else if (l.estado === 'sobe') {
      // o reflexo vem à tona, rompe a água e só então a luz existe
      l.alvoF = 1.1; if (l.t < .85) l.fundo = 2.7 * (1 - suave(0, .85, l.t)) + .05;
      else { if (!l.rompeu) { l.rompeu = 1; l.acesa = 1; agua.anel(l.x, l.z, .20, 3.4, 3.6, 7.5, [.85, .52, .22], .30); agua.gota(l.x, l.z, 1.3, -.9); gotas.coroa(l.x, l.z, 34, .75, 2.5); som.acende(this.n, [2, 9 / 4, 3, 8 / 3][this.n]); som.afina('luz' + this.n); this.j.vibra(14); this.hA = HORA[this.n]; this.hV = .75; this.j.ritmo.lento(.6, 1.0); }
        const a = suave(.85, 2.6, l.t); l.y = .1 + 2.7 * a; l.raio = mistura(1.0, .46, suave(.85, 1.7, l.t)); }
      if (l.t > 1.9) { l.estado = 'junta'; l.t = 0; l.x0 = l.x; l.y0 = l.y; l.z0 = l.z; }
    } else if (l.estado === 'junta' || l.estado === 'segue') {
      const p = this._p || (this._p = vento.pos.clone()), t = U.uTempo.value; vento.tr.le(0, .16 + k * .17, p); const a = t * (1.5 + k * .19) + k * 1.31, r = .62 + k * .13;
      const X = p.x + Math.cos(a) * r, Y = p.y + .25 + Math.sin(a * 1.3) * r * .55, Z = p.z + Math.sin(a) * r;
      if (l.estado === 'junta') { const s = suave(0, 1.7, l.t); l.x = mistura(l.x0, X, s); l.y = mistura(l.y0, Math.max(.4, Y), s) + Math.sin(s * Math.PI) * .7; l.z = mistura(l.z0, Z, s); l.raio = mistura(.46, .13, s); l.alvoF = .85; if (l.t > 1.7) l.estado = 'segue'; vento.ouro = Math.max(vento.ouro, (this.n - 1 + s) / LUZES); }
      else { l.x = X; l.y = Math.max(.35, Y); l.z = Z; }
    } else if (l.estado === 'vai') { // voam pro horizonte acordar o sol
      l.vz = Math.min(75, (l.vz || vento.vel) + dt * 34); l.x += l.vx * dt; l.z -= l.vz * dt; l.y = chega(l.y, .9 + .3 * Math.sin(l.t * 5 + k), 1.6, dt); l.raio = mistura(.13, .42, suave(0, 2.5, l.t));
      if (l.t < 3 && Math.random() < dt * 14) agua.gota(l.x, l.z, .5, -.35); if (l.t > 3.2) l.alvoF = 0; if (l.t > 6) l.estado = '';
    } else l.alvoF = 0;
    const T = vento.tr; T.cabeca(k + 1, l.x, l.y, l.z, 1); vento.est[k + 1].set(.05 + l.raio * .12, l.estado === 'vai' ? 1.5 : .95, l.acesa * l.forca * (l.estado === 'sobe' ? 0 : l.estado === 'junta' ? 1.1 * suave(.5, 1.6, l.t) : 1.1), 4);
  }

  acorda(l, k) {
    this.n = k + 1; l.estado = 'sobe'; l.t = 0; l.rompeu = 0; l.susto = 0; this.alvo = null; this.guias = [null, null]; this.espera = 2.3;
    if (this.n === 1) this.depois = [1.6, () => this.fala('l1', 'O espelho guardava uma luz que o céu ainda não tinha.', { entra: 1.5, dura: 3.2, sai: 1.6 })];
    if (this.n === 3) this.depois = [1.2, () => this.fala('l3', 'Ninguém manda na maré. Quem escuta, chega.', { entra: 1.3, dura: 2.4, sai: 1.4 })];
  }

  // soprou forte demais: a água bate, o reflexo se quebra e a luz afunda por um tempo
  assusta(l) {
    const { agua, som, gotas, vento } = this.j; l.susto = 3.4; l.dAnt = 99; l.falhas = (l.falhas || 0) + 1; this.erros++; agua.sopro.batida = 6; agua.gota(l.x, l.z, 2.2, 1.6); agua.anel(l.x, l.z, .12, 2.2, 3, 5); gotas.coroa(l.x, l.z, 26, 1.5, 3.2); som.erra(); this.j.vibra(34, 40, 46);
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = Math.random() * 4; agua.gota(l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, .5, (Math.random() - .5) * 2.2); }
    const f = ['Água batida não guarda reflexo.', 'A pressa passa por cima do que procura.', 'Solte. O que é leve chega antes.'][Math.min(2, this.erros - 1)]; if (this.erros <= 3) this.depois = [.9, () => this.j.frases.diz(f, { dura: 3.4, agora: true })];
    if (this.erros >= 2) this.j.dica('solta');
  }

  // ---- guias: brisas pequenas que correm na frente mostrando a corrente
  cuidaGuias(dt) {
    const { vento, agua } = this.j, a = this.alvo; this.gT -= dt;
    if (a && a.estado === 'dorme' && this.gT <= 0) {
      const dx = a.x - vento.pos.x, dz = a.z - vento.pos.z, d = Math.hypot(dx, dz), livre = this.guias.findIndex((g) => !g);
      if (d > 17 && livre >= 0) { const s = Math.sin(vento.rumo), c = Math.cos(vento.rumo), lado = (Math.random() - .5) * 5, x0 = vento.pos.x + s * 7 + c * lado, z0 = vento.pos.z - c * 7 + s * lado; const L = Math.min(d - 6, 56), k = L / d;
        const g = this.guias[livre] = { t: 0, x0, z0, x1: vento.pos.x + s * (7 + L * .45), z1: vento.pos.z - c * (7 + L * .45), x2: vento.pos.x + dx * k, z2: vento.pos.z + dz * k, dura: L / 15 + .5, f: Math.random() * 6, g: 0 }; vento.tr.planta(6 + livre, g.x0, .5, g.z0, 0); this.gT = this.erros || this.n > 1 ? 3.4 : 2.6; }
    }
    for (let i = 0; i < 2; i++) { const g = this.guias[i], e = vento.est[6 + i]; if (!g) { e.z = chega(e.z, 0, 3, dt); continue; }
      g.t += dt; const u = limita(g.t / g.dura, 0, 1), q = u * (1.15 - .15 * u), w = 1 - q, x = w * w * g.x0 + 2 * w * q * g.x1 + q * q * g.x2 + Math.sin(g.t * 3 + g.f) * .5, z = w * w * g.z0 + 2 * w * q * g.z1 + q * q * g.z2 + Math.cos(g.t * 2.6 + g.f) * .5, y = .42 + .16 * Math.sin(g.t * 4 + g.f);
      vento.tr.cabeca(6 + i, x, y, z, 1); e.set(.10, .95, 1.7 * suave(0, .22, u) * (1 - suave(.80, 1, u)), 5); g.g -= dt; if (g.g <= 0 && u < .96) { g.g = .055; agua.gota(x, z, .34, -.20); } if (u >= 1) this.guias[i] = null; }
  }

  passo(dt) {
    const j = this.j, { vento, agua, som, frases, controle, motor } = j, c = controle.com; this.t += dt; const t = this.t;
    if (this.depois) { this.depois[0] -= dt; if (this.depois[0] <= 0) { const f = this.depois[1]; this.depois = null; f(); } }
    if (Math.abs(this.hA - this.h) > 1e-4) { const p = this.hV * dt; this.h += limita(this.hA - this.h, -p, p); this.aplica(); }
    j.luzes.l.forEach((l, k) => { if (k < LUZES && l.estado) this.cuidaLuz(l, k, dt); else if (k < LUZES) { l.forca = chega(l.forca, 0, 2, dt); vento.est[k + 1].z = 0; } });
    this.cuidaGuias(dt);
    // soltar é ouvir: sem o dedo, a corrente vira o vento devagar pro lado certo
    vento.corrente.set(0, 0, 0);
    if (vento.livre && !c.toque) { this.solto += dt; const a = this.alvo; let r = null; if (a && a.estado === 'dorme') r = Math.atan2(a.x - vento.pos.x, -(a.z - vento.pos.z));
      if (r !== null) { const d = Math.atan2(Math.sin(r - vento.rumo), Math.cos(r - vento.rumo)); vento.rumo += limita(d * .7, -.55, .55) * suave(.3, 1.6, this.solto) * dt; vento.giro = chega(vento.giro, limita(d * .5, -.4, .4), 1.2, dt); vento.vel = chega(vento.vel, 5, .5, dt); } } else this.solto = 0;

    switch (this.etapa) {
      case 'espera': // tudo parado. Só o jogador pode quebrar o silêncio
        if (t > 1.2 && !c.toque) j.dica('arrasta');
        if (c.toque && t > .2) { vento.livre = true; vento.vel = Math.max(vento.vel, 2.4); this.muda('desce'); j.calado = .75; }
        break;
      case 'desce':
        if (controle.mexeu < .4 && t > 4) j.dica('arrasta'); else if (controle.mexeu >= .4) j.dica('');
        vento.altura = 1.05; vento.subida = Math.min(vento.subida, -.34 * suave(0, .8, t) * suave(1.6, 3.6, vento.pos.y));
        if (vento.pos.y < 1.85 && vento.vel > 2) { this.muda('onda'); const p = vento.pos; j.calado = 0; som.primeiraOnda(); j.vibra(26, 60, 14); agua.anel(p.x, p.z, .55, 9, 9, 12, [.50, .62, .85], .16); agua.anel(p.x, p.z, .16, 3.2, 5, 8, [.16, .20, .28], .3); agua.gota(p.x, p.z, 1.6, -1.3); j.gotas.coroa(p.x, p.z, 26, .8, 2.0); j.ritmo.lento(.42, 1.7); this.hA = .7; this.hV = .3;
          this.depois = [.8, () => this.fala('onda', 'Você passou, e a água soube que existia.', { entra: 1.4, dura: 2.8, sai: 1.5 })]; }
        break;
      case 'onda':
        vento.altura = 1.25; if (t > 3.4) { this.muda('luzes'); this.poeLuz(0); }
        break;
      case 'luzes':
        if (!this.alvo) { this.espera -= dt; if (this.espera <= 0) { if (this.n < LUZES) this.poeLuz(this.n); else { this.muda('amanhecer'); this.f = {}; this.hA = 6; this.hV = .8; j.luzes.l.forEach((l, k) => { if (k < LUZES && l.estado) l.saida = .1 + k * .3; }); } } }
        else if (this.n >= 1 && controle.segurou < .6 && t > 9) { const a = this.alvo; if (Math.hypot(a.x - vento.pos.x, a.z - vento.pos.z) > 26) j.dica('segura'); }
        if (controle.segurou >= .6 && j.dicaAtual === 'segura') j.dica('');
        break;
      case 'amanhecer': {
        const f = this.f; j.dica(''); j.luzes.l.forEach((l, k) => { if (k < LUZES && l.saida > 0) { l.saida -= dt; if (l.saida <= 0) { l.estado = 'vai'; l.t = 0; l.vx = (k - 1) * 1.1; l.vz = 0; l.alvoF = 1.5; som.varre(500, 1900, .9, .10, (k - 1) * .4); if (k === 0) agua.anel(vento.pos.x, vento.pos.z, .10, 3, 4, 9); } } });
        // as luzes puxam o olhar pro horizonte: ninguém perde o primeiro sol
        const d = Math.atan2(Math.sin(-vento.rumo), Math.cos(-vento.rumo)), q = suave(0, 1, t) * (1 - suave(7, 9.5, t)); vento.rumo += limita(d * 1.5, -1.1, 1.1) * q * dt; vento.giro *= 1 - .6 * q * Math.min(1, dt * 4);
        vento.calma = mistura(1, .62, suave(.6, 2, t) * (1 - suave(5, 8, t))); if (t > 1.2) j.calado = t < 3.4 ? .9 : 0;
        if (t > 1.5 && !f.a) { f.a = 1; som.puxa(.62, 1.15); }
        if (t > 3.6 && !f.b) { f.b = 1; som.amanhece(); som.solta(.42, .9); j.vibra(20, 90, 30, 90, 44); som.afina('sol'); this.hA = 7; this.hV = .36; agua.anel(vento.pos.x, vento.pos.z - 135, 1.1, 17, 20, 17, [2.6, 1.5, .55], .05); this.depois = [1.9, () => this.fala('sol', 'A luz não chegou. Ela acordou.', { entra: 1.5, dura: 2.8, sai: 1.5 })]; }
        if (this.h >= 6.999 && this.hA === 7) { this.hA = 8; this.hV = .22; som.afina('ouro'); }
        vento.ouro = 1; if (t > 13.2) { this.muda('fim'); this.acabou = true; } break; }
    }
  }
}
