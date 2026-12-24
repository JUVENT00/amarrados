// controle.js — toque e arraste guia; segurar sopra mais forte; soltar deixa o vento planar. Mouse e teclado fazem o mesmo.
import { limita, chega } from './comum.js';

export class Controle {
  constructor(palco) {
    this.palco = palco; this.girado = false; this.larg = 1; this.alt = 1;
    this.com = { x: 0, y: 0, forca: 0, toque: false };
    this.tocou = 0; this.mexeu = 0; this.segurou = 0; this.parado = 0; // o que o jogador já descobriu sozinho
    this.p = null; this.dedos = new Map(); this.teclas = {}; this.rapido = 0; this.aoTocar = null; this.aoAtivar = null;
    palco.addEventListener('pointerdown', (e) => this.desce(e)); addEventListener('pointermove', (e) => this.move(e), { passive: true });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.sobe(e));
    for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) palco.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', (e) => { if (e.repeat) return; this.teclas[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (this.aoAtivar) this.aoAtivar(); });
    addEventListener('keyup', (e) => { delete this.teclas[e.code]; }); addEventListener('blur', () => { this.teclas = {}; this.dedos.clear(); this.p = null; });
  }
  // com a tela em pé o palco é desenhado de lado; aqui a posição do dedo vira junto
  ponto(e) { return this.girado ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; }
  desce(e) { const [x, y] = this.ponto(e); this.dedos.set(e.pointerId, [x, y]); if (!this.p) this.p = { id: e.pointerId, x, y, ax: x, ay: y, x0: x, y0: y, t: 0, ux: x, uy: y }; this.tocou++; if (this.aoTocar) this.aoTocar(x, y); if (e.pointerType === 'mouse' && this.aoAtivar) this.aoAtivar(); }
  move(e) { if (!this.dedos.has(e.pointerId)) return; const [x, y] = this.ponto(e); this.dedos.set(e.pointerId, [x, y]); if (this.p && this.p.id === e.pointerId) { this.p.x = x; this.p.y = y; } }
  sobe(e) { if (e.type === 'pointerup' && e.pointerType !== 'mouse' && this.aoAtivar && this.dedos.has(e.pointerId)) this.aoAtivar(); // som e tela cheia só são liberados quando o dedo solta
    this.dedos.delete(e.pointerId); if (this.p && this.p.id === e.pointerId) { this.p = null; const k = this.dedos.entries().next(); if (!k.done) { const [id, [x, y]] = k.value; this.p = { id, x, y, ax: x, ay: y, x0: x, y0: y, t: .5, ux: x, uy: y }; } } }

  passo(dt) {
    const c = this.com, T = this.teclas, raio = Math.min(this.larg, this.alt * 1.9) * .115; let x = 0, y = 0, toque = false, forca = 0, tf = 1.4;
    if (this.p) {
      const p = this.p; toque = true; p.t += dt;
      const v = Math.hypot(p.x - p.ux, p.y - p.uy) / Math.max(dt, .004); p.ux = p.x; p.uy = p.y; this.rapido = chega(this.rapido, v / raio, 9, dt);
      p.ax = chega(p.ax, p.x, 1.15, dt); p.ay = chega(p.ay, p.y, 1.15, dt); // a âncora segue o dedo: arrastar vira, parar endireita
      x = (p.x - p.ax) / raio + limita((p.x - p.x0) / (raio * 3.2), -1, 1) * .30; y = -((p.y - p.ay) / raio + limita((p.y - p.y0) / (raio * 3.2), -1, 1) * .30);
      const quieto = this.rapido < 1.6; forca = this.dedos.size > 1 ? 1 : p.t > .42 && quieto ? 1 : .28; tf = forca > c.forca ? (this.dedos.size > 1 ? 2.2 : .85) : 1.5;
      if (Math.hypot(p.x - p.x0, p.y - p.y0) > raio * .5) this.mexeu += dt; if (p.t > .8 && quieto) this.segurou += dt;
    } else this.rapido = 0;
    const kx = (T.ArrowRight || T.KeyD ? 1 : 0) - (T.ArrowLeft || T.KeyA ? 1 : 0), ky = (T.ArrowUp || T.KeyW ? 1 : 0) - (T.ArrowDown || T.KeyS ? 1 : 0), ks = T.Space || T.ShiftLeft || T.ShiftRight;
    if (kx || ky || ks) { toque = true; x += kx * .8; y += ky * .8; if (kx || ky) this.mexeu += dt; if (ks) { forca = 1; tf = 1.1; this.segurou += dt; } else forca = Math.max(forca, .22); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    c.x = chega(c.x, x, 9, dt); c.y = chega(c.y, y, 9, dt); c.forca = chega(c.forca, forca, tf, dt); c.toque = toque; this.parado = toque ? 0 : this.parado + dt; return c;
  }
}
