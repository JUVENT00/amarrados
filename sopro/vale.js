// vale.js — o lugar onde a semana acontece do terceiro dia em diante: terra, capim, árvores. Os dias dividem o mesmo vale;
// ele fica montado enquanto se joga ali e sai da memória quando se volta pro mar.
import * as THREE from 'three';
import { U, TRI, limita, chega } from './comum.js';
import { Terra, abreImagem } from './terra.js';
import { Jardim } from './jardim.js';
import { Arvores } from './arvore.js';
import { Gruta } from './gruta.js';
import { Bambu } from './bambu.js';

export const MEIO = [-3, -8], RAIO = 41; // o campo aberto no centro do vale
export const CARVALHO = [15, -4];        // a árvore grande do meio

export class Vale {
  // devolve o vale montado (o mesmo pra todos os dias)
  static pega(j, baixa) { if (!j.vale) { const v = new Vale(j); j.vale = v; v.pronto = (j.valeSolto || Promise.resolve()).then(() => v.carregar(baixa)).catch((e) => { if (j.vale === v) j.vale = null; throw e; }); } const v = j.vale; return v.pronto.then(() => v); }

  constructor(j) { this.j = j; this.terra = new Terra(j.motor); this.arvores = new Arvores(j.motor); this.gruta = new Gruta(j.motor, this.terra); this.bambu = new Bambu(j.motor, this); this.ligado = false; this.ondaR = 0; }

  async carregar(baixa) {
    const { motor, vento } = this.j, r = motor.r; await this.terra.carregar(baixa); this.jardim = new Jardim(motor, this.terra, vento); this.jardim.uF.uQ.value = 1; await Promise.all([this.arvores.carregar((n) => abreImagem(baixa, n)), this.gruta.carregar(baixa), ...['bambu', 'toques', 'caverna'].map((n) => this.j.som.traz(n, baixa))]); this.planta(); this.bambu.monta();
    const cena = new THREE.Scene(); for (const m of [this.terra.mat, ...this.jardim.tapetes.map((t) => t.malha.material), this.jardim.matB, this.jardim.matC, this.jardim.matR, this.jardim.folhas.material, ...this.arvores.mats, this.arvores.matL, this.arvores.matS, ...this.gruta.materiais(), ...this.bambu.materiais()]) cena.add(new THREE.Mesh(TRI, m));
    try { await r.compileAsync(cena, motor.camera); } catch (e) { /* compila na hora */ }
    for (const t of [this.terra.tA, this.terra.luz, ...['tMapa', 'tRelva', 'tPedra', 'tPedraN'].map((n) => this.terra.u[n].value), this.arvores.u.tFolha.value, this.arvores.u.tCasca.value]) { r.initTexture(t); await new Promise((s) => setTimeout(s, 20)); }
  }

  inclina(x, z) { const t = this.terra, a = 1.6; return Math.hypot(t.chao(x + a, z) - t.chao(x - a, z), t.chao(x, z + a) - t.chao(x, z - a)) / (2 * a); }

  // a floresta fica em volta; o lado do mar e do sol continua aberto
  planta() {
    let s = 90210; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, A = this.arvores, T = this.terra, alvo = { baixo: 78, medio: 112, alto: 150 }[this.j.motor.q.nome]; A.lista.length = 0;
    this.carvalho = A.nova(CARVALHO[0], T.chao(...CARVALHO), CARVALHO[1], 1.05, .6, 0); const P = [[CARVALHO[0], CARVALHO[1]]];
    for (let i = 0; i < 6000 && A.lista.length < alvo; i++) {
      const a = r() * 6.2832, d = 26 + 46 * Math.sqrt(r()), x = MEIO[0] + Math.cos(a) * d * 1.12, z = MEIO[1] + 4 + Math.sin(a) * d * .9, h = T.chao(x, z), inc = this.inclina(x, z); if (h < 1.6 || inc > .62 || (z < -16 && Math.abs(x + 1) < 17) || Math.hypot((x - MEIO[0]) / 36, (z - MEIO[1]) / 27) < 1) continue;
      const den = limita((Math.hypot((x - MEIO[0]) / 36, (z - MEIO[1]) / 27) - 1) * 2.2, .25, 1); if (r() > den) continue; const esp = h > 13 || r() < .16 ? 2 : r() < .56 ? 0 : 1, esc = (esp === 2 ? .8 : .74) + r() * .5, gap = 3.2 + 2.2 * esc; if (P.some((p) => Math.hypot(p[0] - x, p[1] - z) < gap)) continue; P.push([x, z]); A.nova(x, h, z, esc, r() * 6.28, esp);
    }
    A.lista = A.lista.filter((a) => !this.gruta.ocupa(a.x, a.z, 3.2 * a.esc)); // ninguém nasce dentro da pedra
  }

  // modo: 'nu' (só terra), 'verde' (tudo crescido), 'broto' (cinza com brotos)
  arruma(modo) {
    const J = this.jardim, A = this.arvores; J.limpa(); J.passaMapa(0); for (const a of A.lista) { a.g = modo === 'nu' ? 0 : 1.3; a.q = a.f = 0; } for (const b of this.bambu.lista) b.g = modo === 'nu' ? 0 : 1.3;
    if (modo !== 'nu') { let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) J.semeia(MEIO[0] + (r() - .5) * 128, MEIO[1] + 4 + (r() - .5) * 112, 9 + r() * 5, { ja: true, flor: r() < .62 ? .5 + r() * .5 : 0 }); }
    this.sombreia(); this.modo = modo;
  }
  get tan() { return Math.max(.09, U.uSolDir.value.y / Math.hypot(U.uSolDir.value.x, U.uSolDir.value.z)); }
  sombreia() { this.arvores.sombras(this.jardim.sm, this.tan, this.bambu.vultos); this.gruta.sombra(this.jardim.sm, this.tan); this.j.nevoa.u.uVn.value.z = this.tan; }

  entra() {
    const { vento, nevoa, motor, nuvens } = this.j; if (!this.ligado) { this.ligado = true; this.terra.sobe = 1; this.terra.poe(0, 0); this.terra.sobe = 1; this.terra.passo(); this.jardim.poe(); this.arvores.poe(); this.gruta.poe(); this.bambu.poe(); }
    vento.chao = (x, z) => this.gruta.chao(x, z, vento.pos.y); vento.teto = 27; U.uViva.value.w = 1; nevoa.noVale(true); U.uTerra.value.w = 1; this.terra.u.uE.value.y = 0;
    if (!this._passo) { this._passo = (dt, cam) => { this.arvores.passo(cam); this.gruta.passo(dt, vento, this.j.lugar); this.bambu.passo(dt, cam, vento, this.j.som); this.galhos(dt, vento, this.j.som); }; motor.antes.push(this._passo); }
  }
  // o vento que se afasta demais do vale é trazido de volta pelas encostas
  margem(dt, raio = RAIO) { const v = this.j.vento, dx = MEIO[0] - v.pos.x, dz = MEIO[1] - v.pos.z, d = Math.hypot(dx, dz); if (d < raio) return 0; const r = Math.atan2(dx, -dz), e = Math.atan2(Math.sin(r - v.rumo), Math.cos(r - v.rumo)), k = limita((d - raio) / 14, 0, 1); v.rumo += limita(e, -1, 1) * k * 2.6 * dt; return k; }

  // desvia das copas: empurra o rumo pro lado livre e abaixa a câmera quando ela passa por baixo dos galhos
  desvia(dt, forca = 1) {
    const { vento: v, olhar, motor } = this.j, p = v.pos, c = motor.camera.position, s = Math.sin(v.rumo), k = Math.cos(v.rumo); let baixa = 0;
    for (const a of this.arvores.lista) { if (a.g < .3) continue; const R = 3.6 * a.esc, dx = a.x - p.x, dz = a.z - p.z, fr = dx * s - dz * k, la = dx * k + dz * s, y = p.y - a.y; if (fr > -1 && fr < 13 && Math.abs(la) < R + .6 && y > 1 && y < 10.5 * a.esc) v.rumo -= (la >= 0 ? 1 : -1) * (1 - Math.abs(la) / (R + .6)) * (1 - fr / 14) * 2.6 * forca * dt; const h = Math.hypot(a.x - c.x, a.z - c.z); if (h < R + 1.5) baixa = Math.max(baixa, 1 - Math.max(0, h - R + .5) / 2); }
    this.sob = chega(this.sob || 0, baixa, 2.4, dt); olhar.baixo = this.sob * .75;
  }

  // roçar numa copa faz os galhos baterem de leve: é a percussão do vale
  galhos(dt, v, som) {
    this.gT = (this.gT || 0) - dt; if (this.gT > 0 || !som.pronto || v.vel < 2.5 || v.presente < .4) return; const p = v.pos; let m = null, dm = 1.6;
    for (const a of this.arvores.lista) { if (a.g < .6) continue; const d = Math.hypot(a.x - p.x, a.z - p.z) - 3.4 * a.esc, y = p.y - a.y; if (d < dm && y > 1.6 && y < 11 * a.esc) { dm = d; m = a; } } if (!m) { this.gT = .08; return; }
    const c = Math.cos(v.rumo), s = Math.sin(v.rumo), k = 1 - Math.max(0, dm) / 1.6, pan = limita(((m.x - p.x) * c + (m.z - p.z) * s) / 6, -.8, .8); som.toque(Math.floor(Math.random() * 8), (.035 + .06 * k) * Math.min(1, v.vel / 8), pan, .75 + Math.random() * .6); this.gT = (.16 + Math.random() * .34) * (1.5 - Math.min(1, v.vel / 12) * .7);
  }

  // quem ainda está sendo montado espera ficar pronto pra ser desmontado; o próximo vale só começa depois
  solta() { const j = this.j; if (this.ligado) { this.encerra(); return; } j.vale = null; j.valeSolto = this.pronto.catch(() => {}).then(() => this.encerra()).catch(() => {}); }
  encerra() { const { vento, nevoa, motor } = this.j; if (this._passo) motor.antes.splice(motor.antes.indexOf(this._passo), 1); this._passo = null; if (this.jardim) this.jardim.encerra(); if (this.arvores.matL) this.arvores.encerra(); if (this.gruta.mat) this.gruta.encerra(); this.bambu.encerra(); this.terra.encerra(); if (this.ligado) { vento.chao = null; vento.teto = 26; nevoa.noVale(false); } if (this.j.vale === this) this.j.vale = null; }
}
