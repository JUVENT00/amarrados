// fogo.js — o incêndio: uma grade que esquenta, gasta e apaga; em cima dela, chamas, fagulhas, fumaça e um raio.
// Sopro manso tira calor. Sopro forte leva a brasa pra frente.
import * as THREE from 'three';
import { U, material, GLSL_RUIDO, limita, chega, suave } from './comum.js';
import { GLSL_VALE, LUZES, usaVale, VIVA } from './jardim.js';

const N = 64, CEL = VIVA[2] / N;

export class Fogo {
  constructor(motor, vale) {
    this.m = motor; this.v = vale; this.q = new Float32Array(N * N); this.comb = new Float32Array(N * N); this.queim = new Float32Array(N * N); this.umid = new Float32Array(N * N); this.ign = new Float32Array(N * N); this.broto = new Float32Array(N * N); this.vivas = []; this.t = 0; this.passoT = 0; this.teto = 24; this.solto = true; this.pega = 1.1; this.apagou = null; this.alastra = null; this.copa = 0; this.calor = 0;
    this.nC = { baixo: 46, medio: 80, alto: 112 }[motor.q.nome]; this.nF = { baixo: 40, medio: 72, alto: 110 }[motor.q.nome]; this.nM = { baixo: 10, medio: 16, alto: 22 }[motor.q.nome];
    this.u = { ...usaVale(), uBr: { value: 1 / 330 } }; const quad = (y0, y1) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, y0, 0, 1, y0, 0, 1, y1, 0, -1, y1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
    const atr = (g, n, nome, k = 4) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a); return a; }, soma = { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    // chamas: uma lâmina virada pra câmera, com o corpo roído por ruído que sobe
    const gC = this.gC = quad(0, 1); this.cA = atr(gC, this.nC, 'iA'); this.cB = atr(gC, this.nC, 'iB'); // x,y,z,tamanho | força, semente, inclinação x, z
    this.matC = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix; out vec2 vQ; out vec3 vS; void main(){ vec3 b=iA.xyz, V=uCam-b; float d=length(V.xz); vec2 s=vec2(V.z,-V.x)/max(d,1e-3); float H=iA.w, W=H*.42; vec2 w=sopra(b.xz)*.42+iB.zw; vec3 p=b; p.xz+=s*position.x*W+w*position.y*position.y*H*.7; p.y+=position.y*H-.08; p+=normalize(V)*.25; vQ=vec2(position.x,position.y); vS=vec3(iB.x,iB.y,H); p.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      GLSL_RUIDO + `in vec2 vQ; in vec3 vS; out vec4 o; uniform float uTempo; void main(){ float s=vS.y, t=uTempo*(1.05+.35*fract(s*7.)), y=vQ.y, x=vQ.x; vec2 p=vec2(x*1.25+s*13.,y*vS.z*.75-t*1.55+s*31.);
        float n=ruido2(p*1.5)*.46+ruido2(p*3.3+vec2(4.,-t*.8))*.32+ruido2(p*7.3+vec2(9.,-t*1.7))*.22; x+=(ruido2(vec2(s*9.,y*1.9-t*1.35))-.5)*1.5*y+(ruido2(vec2(s*5.+3.,y*5.-t*2.6))-.5)*.55*y; float larg=mix(.62,.13,pow(y,.7)); float a=(1.-abs(x)/larg)*.95+(n-.50)*3.1-y*.95+.12; a=clamp(a*vS.x,0.,1.); a*=smoothstep(0.,.16,y)*smoothstep(1.,.72,y)*smoothstep(1.,.75,abs(vQ.x)); float a2=a*a;
        vec3 c=vec3(1.25,.17,.012)*a+vec3(1.5,.52,.06)*a2+vec3(.75,.55,.22)*a2*a2; o=vec4(c,a*.40); }`, this.u, { ...soma });
    // fagulhas
    const gF = this.gF = quad(-1, 1); this.fA = atr(gF, this.nF, 'iA'); this.fB = atr(gF, this.nF, 'iB'); this.fag = Array.from({ length: this.nF }, () => ({ v: 0, t: 1 })); this.fI = 0;
    this.matF = material(LUZES + `in vec3 position; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix; out vec2 vQ; out float vL; void main(){ vec4 c=viewMatrix*vec4(iA.x,iA.y*uEspelhoY,iA.z,1.); float px=-c.z/(projectionMatrix[1][1]*uRes.y*.5), R=max(iA.w*2.2,px*1.6); vL=iB.x*min(1.,iA.w*2.2/R+.25); vQ=position.xy; c.xy+=position.xy*R; gl_Position=projectionMatrix*c; }`,
      `in vec2 vQ; in float vL; out vec4 o; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; float a=exp(-r*5.); o=vec4((vec3(5.,1.5,.22)*a+vec3(3.,2.4,1.2)*a*a*a)*vL,0.); }`, this.u, { ...soma });
    // fumaça: panos macios que sobem, claros da lua por cima e do fogo por baixo
    const gM = this.gM = quad(-1, 1); this.mA = atr(gM, this.nM, 'iA'); this.mB = atr(gM, this.nM, 'iB'); this.fum = Array.from({ length: this.nM }, () => ({ v: 0, t: 1 })); this.mI = 0;
    this.matM = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix; out vec2 vQ; out vec4 vS; out vec3 vL; void main(){ vec3 w=iA.xyz; float gl=textureLod(tFogo,noVale(w.xz),3.).r*exp(-max(0.,w.y-chao(w.xz))*.14); vL=uAmbiente*.75+uSolCor*.10+uHorizonte*.12+vec3(2.6,.72,.10)*gl*(.75-.35*position.y); vec4 c=viewMatrix*vec4(w.x,w.y*uEspelhoY,w.z,1.); c.xy+=position.xy*iA.w; vQ=position.xy; vS=iB*vec4(smoothstep(1.,4.5,-c.z),1.,1.,1.); gl_Position=projectionMatrix*c; }`,
      GLSL_RUIDO + `in vec2 vQ; in vec4 vS; in vec3 vL; out vec4 o; uniform float uTempo; void main(){ float r=length(vQ); if(r>1.) discard; vec2 q=vQ*1.7+vS.y*20.+vec2(0.,-uTempo*.12); float n=ruido2(q)*.6+ruido2(q*2.4+3.)*.4; float a=smoothstep(1.,.15,r+(n-.5)*.9); a*=a*vS.x*(.55+.75*n); o=vec4(vL*(.7+.6*n)*a,a); }`, this.u, { ...soma });
    // raio: um risco ramificado, visível por meio segundo
    this.gR = new THREE.InstancedBufferGeometry(); this.gR.setAttribute('position', gC.attributes.position); this.gR.setIndex(gC.index); this.rA = atr(this.gR, 160, 'iA'); this.rB = atr(this.gR, 160, 'iB'); this.gR.instanceCount = 0; this.uR = { ...this.u, uForca: { value: 0 } }; this.raioT = -1;
    this.matR = material(LUZES + `in vec3 position; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix; out vec3 vQ; void main(){ vec4 a=viewMatrix*vec4(iA.xyz,1.), b=viewMatrix*vec4(iB.xyz,1.); vec2 pa=a.xy/-a.z, pb=b.xy/-b.z, d=normalize(pb-pa+1e-6), n=vec2(-d.y,d.x); vec4 c=mix(a,b,position.y); float W=iA.w*-c.z*.015; c.xy+=n*position.x*W+d*(position.y*2.-1.)*W*.35; vQ=vec3(position.x,position.y,iB.w); gl_Position=projectionMatrix*c; }`,
      `in vec3 vQ; out vec4 o; uniform float uForca; void main(){ float x=abs(vQ.x); float a=exp(-x*x*mix(28.,190.,clamp(vQ.z*1.6-.6,0.,1.)))*3.0+exp(-x*x*9.)*.20*(1.-x); o=vec4(vec3(.72,.80,1.)*a*vQ.z*uForca,0.); }`, this.uR, { ...soma, depthTest: true });
    this.malhas = [[gC, this.matC, 7], [gF, this.matF, 8], [gM, this.matM, 6.5], [this.gR, this.matR, 5]].map(([g, m, o]) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = o; x.visible = false; return x; });
  }
  materiais() { return [this.matC, this.matF, this.matM, this.matR]; }
  poe() { this.m.ar.add(...this.malhas); this.pasto(); }
  encerra() { this.m.ar.remove(...this.malhas); for (const m of this.materiais()) m.dispose(); for (const g of [this.gC, this.gF, this.gM, this.gR]) g.dispose(); }

  // onde há capim, há o que queimar
  pasto() { const J = this.v.jardim, T = this.v.terra; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [x, z] = this.onde(i, j); this.comb[j * N + i] = J.verdeEm(x, z) > .5 && T.chao(x, z) > 1.2 ? .75 + .25 * Math.sin(i * 12.9 + j * 78.2) : 0; } }
  onde(i, j) { return [VIVA[0] + (i + .5) * CEL - VIVA[2] / 2, VIVA[1] + (j + .5) * CEL - VIVA[2] / 2]; }
  indice(x, z) { const i = Math.floor((x - VIVA[0]) / CEL + N / 2), j = Math.floor((z - VIVA[1]) / CEL + N / 2); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i; }
  acende(x, z, q = .3) { const c = this.indice(x, z); if (c < 0 || this.comb[c] < .15 || this.queim[c] > .5) return false; if (this.q[c] <= 0) this.vivas.push(c); this.q[c] = Math.max(this.q[c], q); this.umid[c] = 0; return true; }
  perto(p, rumo) { let m = null, dm = 1e9; for (const c of this.vivas) { const [x, z] = this.onde(c % N, (c / N) | 0), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), a = rumo === undefined ? 0 : Math.abs(Math.atan2(Math.sin(Math.atan2(dx, -dz) - rumo), Math.cos(Math.atan2(dx, -dz) - rumo))), s = d + a * (d < 7 ? 9 : 4); if (s < dm) { dm = s; m = { x, z, d }; } } return m; }

  raio(x, z, y) { // do céu até (x, y, z)
    const A = this.rA.array, B = this.rB.array; let n = 0; const poe = (a, b, w, l) => { if (n >= 160) return; A.set([a.x, a.y, a.z, w], n * 4); B.set([b.x, b.y, b.z, l], n * 4); n++; };
    const risca = (a, b, passos, larg, luz, galhos) => { let p = a.clone(); const L = a.distanceTo(b); for (let i = 1; i <= passos; i++) { const f = i / passos, q = a.clone().lerp(b, f), k = L * .045 * Math.sin(Math.min(1, (1 - f) * 3) * 1.57); if (i < passos) q.add(new THREE.Vector3((Math.random() - .5) * 2 * k, (Math.random() - .5) * k, (Math.random() - .5) * 2 * k)); poe(p, q, larg * (1 - .3 * f), luz * (1 - (galhos ? 0 : f * .8))); if (galhos && i > 4 && Math.random() < .26) { const s = q.clone().sub(p).normalize().multiplyScalar(L * (.10 + .16 * Math.random())); s.x += (Math.random() - .5) * L * .22; s.z += (Math.random() - .5) * L * .22; risca(q, q.clone().add(s), 6, larg * .45, luz * .42, false); } p = q; } };
    risca(new THREE.Vector3(x + 14, 118, z - 22), new THREE.Vector3(x, y, z), 44, 1, 1, true); this.gR.instanceCount = n; this.rA.needsUpdate = this.rB.needsUpdate = true; this.raioT = 0;
  }

  fagulha(x, y, z, vx, vy, vz, vida = 2.4, tam = .02) { const f = this.fag[this.fI++ % this.nF]; Object.assign(f, { x, y, z, vx, vy, vz, v: vida, t: 0, tam: tam * (.6 + Math.random() * .9), s: Math.random() * 60 }); }
  fumo(x, y, z, r, dens, vida = 5) { const f = this.fum[this.mI++ % this.nM]; Object.assign(f, { x, y, z, r, dens, v: vida, t: 0, s: Math.random() * 9, vx: 0, vz: 0 }); }

  passo(dt, vento) {
    this.t += dt; const Q = this.q, W = this.vivas, T = this.v.terra, p = vento.pos, sn = Math.sin(vento.rumo), cn = Math.cos(vento.rumo), h = p.y - T.chao(p.x, p.z); this.passoT += dt;
    // ---- a grade, vinte vezes por segundo
    while (this.passoT >= .05) {
      const d = .05; this.passoT -= d; const f = vento.forca, manso = 1 - suave(.45, .72, f), bravo = suave(.74, .9, f), alc = Math.exp(-Math.max(0, h - 3) / 2.2) * vento.presente * suave(1, 4, vento.vel); this.calor = 0; let mais = 0;
      for (let k = W.length - 1; k >= 0; k--) {
        const c = W[k], i = c % N, j = (c / N) | 0, [x, z] = this.onde(i, j), dx = x - p.x, dz = z - p.z, fr = dx * sn - dz * cn, r = Math.hypot(dx, dz); let alvo = this.comb[c] > .02 ? .55 + .45 * Math.min(1, this.comb[c] * 2) : 0;
        if (this.umid[c] > .5) alvo = 0; Q[c] += limita(alvo - Q[c], -1.1 * d, .32 * d); this.comb[c] = Math.max(0, this.comb[c] - d * Q[c] * .034); this.queim[c] = Math.min(1, this.queim[c] + d * Q[c] * .42); this.umid[c] = Math.max(0, this.umid[c] - d * .10); this.calor += Q[c] / (1 + r * r / 60);
        const g = Math.exp(-(r * r) / (4.3 * 4.3)) * alc; if (g > .04) { if (manso > 0) { Q[c] -= d * 1.6 * g * manso; this.umid[c] = Math.min(1, this.umid[c] + d * 1.6 * g * manso); } if (bravo > 0 && r < 7) { Q[c] = Math.min(1.25, Q[c] + d * 1.6 * bravo); mais += bravo * g; if (Math.random() < d * 14 * bravo) this.fagulha(x, T.chao(x, z) + .5, z, sn * (6 + Math.random() * 9), 2 + Math.random() * 3, -cn * (6 + Math.random() * 9), 1.8, .028); } }
        // passa pro vizinho: devagar sozinho, depressa pra onde o vento forte manda
        if (Q[c] > .4) { const a = Math.floor(Math.random() * 8), I = i + [1, 1, 0, -1, -1, -1, 0, 1][a], J = j + [0, 1, 1, 1, 0, -1, -1, -1][a], v = J * N + I; if (I > 1 && J > 1 && I < N - 2 && J < N - 2 && Q[v] <= 0 && W.length < 64 && this.comb[v] > .3 && this.queim[v] < .4 && this.umid[v] < .3) { const al = Math.max(0, (I - i) * sn - (J - j) * cn), forte = bravo * g; this.ign[v] += d * Q[c] * (this.solto && W.length < this.teto ? this.pega : 0) + d * forte * al * 26; if (this.ign[v] > 1) { this.ign[v] = 0; Q[v] = .12; W.push(v); } } }
        if (Q[c] <= .01) { Q[c] = 0; W.splice(k, 1); if (this.apagou) this.apagou(x, z, this.comb[c] > .05); }
      }
      if (mais > .2 && this.alastra) this.alastra(mais);
      const D = this.v.jardim.fogoD; for (let c = 0; c < N * N; c++) { const o = c * 4; D[o] = Math.min(255, Q[c] * 215); D[o + 1] = this.queim[c] * 255; D[o + 2] = this.broto[c] * 255; } this.v.jardim.fogo.needsUpdate = true;
    }
    // ---- chamas: as mais próximas ganham mais línguas
    const cam = this.m.camera.position, A = this.cA.array, B = this.cB.array; let n = 0; const L = W.map((c) => { const [x, z] = this.onde(c % N, (c / N) | 0); return { c, x, z, d: Math.hypot(x - cam.x, z - cam.z) }; }).sort((a, b) => a.d - b.d);
    const chama = (x, y, z, H, f, s, ix = 0, iz = 0) => { if (n >= this.nC) return; A[n * 4] = x; A[n * 4 + 1] = y; A[n * 4 + 2] = z; A[n * 4 + 3] = H; B[n * 4] = f; B[n * 4 + 1] = s; B[n * 4 + 2] = ix; B[n * 4 + 3] = iz; n++; };
    if (this.copa > .02 && this.arvore) { const a = this.arvore, K = Math.min(18, this.nC >> 2); for (let i = 0; i < K; i++) { const s = (i * .618) % 1, g = i * 2.4, r = (.5 + 2.6 * ((i * .37) % 1)) * a.esc, y = (2.6 + 5.2 * s) * a.esc; chama(a.x + Math.cos(g) * r, a.y + y - .4, a.z + Math.sin(g) * r, (1.5 + 1.5 * ((i * .71) % 1)) * (.4 + .6 * this.copa), 1.05 * Math.min(1, this.copa * 1.6 - s * .5), s); } }
    const por = L.length ? Math.max(1, Math.min(6, Math.floor((this.nC - n) / L.length))) : 0; for (const l of L) { const q = Q[l.c], k = l.d < 18 ? por + 1 : l.d < 40 ? por : Math.max(1, por - 1); for (let i = 0; i < k; i++) { const s = ((l.c * 7919 + i * 104729) % 1000) / 1000, s2 = ((l.c * 3571 + i * 7907) % 1000) / 1000, x = l.x + (s - .5) * CEL * 1.25, z = l.z + (s2 - .5) * CEL * 1.25; chama(x, T.chao(x, z), z, (.75 + 1.15 * s2) * (.35 + .75 * q) * (1 + (k - 1 - i) * .08), .35 + .8 * q, s + s2 * 3); } }
    this.gC.instanceCount = n; this.cA.needsUpdate = this.cB.needsUpdate = true; this.malhas[0].visible = n > 0;
    // ---- fagulhas e fumaça
    this.fT = (this.fT || 0) - dt; if (this.fT <= 0 && L.length) { this.fT = .045; const l = L[Math.floor(Math.random() * Math.random() * L.length)], q = Q[l.c]; if (Math.random() < q) this.fagulha(l.x + (Math.random() - .5) * 2, T.chao(l.x, l.z) + .4 + Math.random(), l.z + (Math.random() - .5) * 2, (Math.random() - .5) * .8, 1.2 + Math.random() * 1.8, (Math.random() - .5) * .8, 1.6 + Math.random() * 1.6); if (this.copa > .2 && this.arvore && Math.random() < .5) { const a = this.arvore; this.fagulha(a.x + (Math.random() - .5) * 5, a.y + 3 + Math.random() * 5, a.z + (Math.random() - .5) * 5, 0, .8 + Math.random(), 0, 2.6, .024); } }
    this.sT = (this.sT || 0) - dt; if (this.sT <= 0 && L.length) { this.sT = 4.6 / this.nM; const l = L[Math.floor(Math.random() * L.length)]; this.fumo(l.x + (Math.random() - .5) * 2, T.chao(l.x, l.z) + 1.3 + Q[l.c] * 1.2, l.z, 1.1, .20 * Math.min(1, Q[l.c] * 1.5), 4.6); }
    { const a = this.fA.array, b = this.fB.array, t = this.t, V = vento.velV; let k = 0; for (const f of this.fag) { f.t += dt; const u = f.v ? f.t / f.v : 1; if (u >= 1) continue; f.vx += (Math.sin(t * 2.3 + f.s) * 1.6 + U.uBrisa.value.x * 1.2 - f.vx * .7) * dt; f.vz += (Math.cos(t * 1.9 + f.s * 1.3) * 1.6 + U.uBrisa.value.y * 1.2 - f.vz * .7) * dt; f.vy = chega(f.vy, 1.1, .5, dt); const dx = f.x - p.x, dy = f.y - p.y, dz = f.z - p.z, g = Math.exp(-(dx * dx + dy * dy + dz * dz) * .10); f.vx += (V.x - f.vx) * g * dt * 3; f.vz += (V.z - f.vz) * g * dt * 3; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; a[k * 4] = f.x; a[k * 4 + 1] = f.y; a[k * 4 + 2] = f.z; a[k * 4 + 3] = f.tam; b[k * 4] = Math.min(1, u * 8) * (1 - u) * (1 - u) * (.6 + .4 * Math.sin(t * 13 + f.s)); k++; } this.gF.instanceCount = k; this.fA.needsUpdate = this.fB.needsUpdate = true; this.malhas[1].visible = k > 0; }
    { const a = this.mA.array, b = this.mB.array, V = vento.velV; let k = 0; for (const f of this.fum) { f.t += dt; const u = f.v ? f.t / f.v : 1; if (u >= 1) continue; const dx = f.x - p.x, dy = f.y - p.y, dz = f.z - p.z, g = Math.exp(-(dx * dx + dy * dy + dz * dz) * .06); f.vx += (U.uBrisa.value.x * .9 - f.vx) * dt * .8 + V.x * g * dt * 1.4; f.vz += (U.uBrisa.value.y * .9 - f.vz) * dt * .8 + V.z * g * dt * 1.4; f.x += f.vx * dt; f.z += f.vz * dt; f.y += (1.7 - u * .8) * dt; f.r += dt * (1.05 - u * .5); a[k * 4] = f.x; a[k * 4 + 1] = f.y; a[k * 4 + 2] = f.z; a[k * 4 + 3] = f.r; b[k * 4] = f.dens * Math.min(1, u * 5) * (1 - u) * 1.3; b[k * 4 + 1] = f.s; k++; } this.gM.instanceCount = k; this.mA.needsUpdate = this.mB.needsUpdate = true; this.malhas[2].visible = k > 0; }
    if (this.raioT >= 0) { this.raioT += dt; const t = this.raioT, f = suave(0, .05, t) * (1 - suave(.10, .22, t)) + .55 * suave(.20, .27, t) * (1 - suave(.30, .80, t)); this.uR.uForca.value = f; this.malhas[3].visible = f > .003; this.clarao = f; if (t > 1) { this.raioT = -1; this.clarao = 0; } }
  }
}
