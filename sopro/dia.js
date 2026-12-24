// dia.js — o que os dias no vale têm em comum: etapas, frases, hora do céu, a corrente que leva e as brisas que mostram o caminho.
import { U, limita, chega, suave, mistura } from './comum.js';

export class DiaVale {
  constructor(j) { this.j = j; this.vale = j.vale; this.etapa = ''; this.t = 0; this.f = {}; this.n = 0; this.erros = 0; this.disse = {}; this.fila = []; this.guias = [null, null]; this.gT = 0; this.solto = 0; this.bravo = 0; this.espera = 0; this.vapor = .25; this.claro = 1; this.h = this.hA = 0; this.hV = .2; this.v = []; this.acabou = false; this.tanA = 0; }
  muda(e) { this.etapa = e; this.t = 0; this.f = {}; }
  fala(id, txt, op) { if (this.disse[id]) return false; this.disse[id] = 1; this.j.frases.diz(txt, op); return true; }
  depois(s, fn) { this.fila.push([s, fn]); }

  // hora do mundo: sol, brilho, frio, véu, força do sol, onda grande, onda fina, névoa, raios, calor, nublado, exposição, brisa, lua, altura da lua, estrelas
  aplica() {
    const H = this.HORAS, i = limita(Math.floor(this.h), 0, H.length - 2), f = limita(this.h - i, 0, 1), s = f * f * (3 - 2 * f), A = H[i], B = H[i + 1], v = this.v; for (let k = 0; k < 16; k++) v[k] = mistura(A[k] || 0, B[k] || 0, s);
    const { ceu, nevoa, motor, vento, poeira } = this.j; ceu.definir({ sol: v[0], brilho: v[1], frio: v[2], veu: v[3], solForca: v[4], nublado: v[10], lua: v[13], luaAlt: v[14], estrelas: v[15], azimute: 0 }); U.uMar.value.set(v[5], v[6]); nevoa.densidade = v[7]; motor.pos.raios = v[8]; motor.pos.calor = v[9]; motor.pos.exp = v[11]; this.vale.jardim.brisaF = v[12];
    const noite = limita(1 - (v[0] + 3) / 6, 0, 1); U.uVentoCor.value.set(mistura(1.0, .62, noite), mistura(.94, .78, noite), mistura(.84, 1.0, noite)); vento.brilho = mistura(1.0, .50, noite); vento.ouro = 1 - .9 * noite; poeira.ouro = 1 - noite; poeira.brilho = mistura(.55, .5, noite); this.claro = 1 - noite; this.noite = noite;
    if (Math.abs(this.vale.tan - this.tanA) > .004) { this.tanA = this.vale.tan; this.vale.sombreia(); }
  }
  hora(dt) { if (Math.abs(this.hA - this.h) > 1e-4) { const q = this.hV * dt; this.h += limita(this.hA - this.h, -q, q); this.aplica(); } }

  // sem o dedo, a corrente leva pro lado certo; com o dedo, no máximo sugere
  corrente(dt, alvo, k = 1, sugere = 0) {
    const { vento, controle } = this.j, c = controle.com, p = vento.pos; if (c.toque) this.solto = 0; else this.solto += dt; if (!alvo || (c.toque && !sugere)) return;
    const r = Math.atan2(alvo.x - p.x, -(alvo.z - p.z)), d = Math.atan2(Math.sin(r - vento.rumo), Math.cos(r - vento.rumo)), q = c.toque ? sugere : k * suave(.15, 1.0, this.solto); vento.rumo += limita(d * 1.1, -.9, .9) * q * dt; if (!c.toque) { vento.giro = chega(vento.giro, limita(d * .5, -.4, .4), 1.2, dt); vento.vel = chega(vento.vel, 6.2, .7, dt); }
  }
  // brisas que correm na frente mostrando pra onde, coladas no chão
  guia(dt, a, cada = 2.6) {
    const { vento } = this.j, p = vento.pos, ch = (x, z) => Math.max(0, this.vale.terra.chao(x, z)); this.gT -= dt;
    if (a && this.gT <= 0) { const i = this.guias.findIndex((g) => !g), dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz); if (i >= 0 && d > 9) { const s = Math.sin(vento.rumo), c = Math.cos(vento.rumo), l = (Math.random() - .5) * 5, L = Math.min(d, 46), k = L / d; this.guias[i] = { t: 0, a: [p.x + s * 5 + c * l, p.z - c * 5 + s * l], b: [p.x + s * (5 + L * .45), p.z - c * (5 + L * .45)], c: [p.x + dx * k, p.z + dz * k], y: p.y - ch(p.x, p.z), y1: a.y !== undefined ? a.y - ch(a.x, a.z) : 1.3, dura: L / 17 + .35 }; vento.tr.planta(6 + i, p.x + s * 5 + c * l, p.y, p.z - c * 5 + s * l, 0); this.gT = cada; } }
  }
  sopraGuias(dt) { // as que já saíram terminam o caminho mesmo se a cena mudou
    const { vento } = this.j, ch = (x, z) => Math.max(0, this.vale.terra.chao(x, z)); this.guias.forEach((g, i) => { const e = vento.est[6 + i]; if (!g) { e.z = chega(e.z, 0, 3, dt); return; } g.t += dt; const u = limita(g.t / g.dura, 0, 1), w = 1 - u, q = (n) => w * w * g.a[n] + 2 * w * u * g.b[n] + u * u * g.c[n], x = q(0) + Math.sin(g.t * 5) * .4, z = q(1); vento.tr.cabeca(6 + i, x, ch(x, z) + mistura(g.y, g.y1, u) + .2 + Math.cos(g.t * 4) * .25, z, 1); e.set(.15, .85, 1.7 * suave(0, .2, u) * (1 - suave(.8, 1, u)), 5); if (u >= 1) this.guias[i] = null; });
  }

  comum(dt) { // o que roda em todo quadro, antes da cena de cada dia
    this.t += dt; for (let i = this.fila.length - 1; i >= 0; i--) { const q = this.fila[i]; q[0] -= dt; if (q[0] <= 0) { this.fila.splice(i, 1); q[1](); } } this.hora(dt); this.sopraGuias(dt);
  }
  sai() { const { vento, olhar, motor } = this.j; vento.sobeMax = .30; vento.desceMax = .34; vento.guiado = 0; vento.rapida = 0; vento.calma = 1; olhar.dist = 6.6; olhar.alto = 1.05; olhar.sobe = olhar.nivel = olhar.baixo = 0; olhar.foco = null; olhar.kF = 0; vento.escala = 1; motor.pos.pano = 0; for (const e of vento.est.slice(1)) e.z = 0; }
}
