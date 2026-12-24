// sementes.js — dentes-de-leão: a planta, a bola de sementes e o voo de cada uma. A semente presa balança com a haste;
// solta, ela vai com o sopro, cai um pouco à frente e, onde encosta, o chão brota.
import * as THREE from 'three';
import { material, GLSL_RUIDO, limita, chega } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

const PLANTAS = 12, ALTURA = 1.06, BOLA = .055, FIO = .235; // metros: um dente-de-leão grande, do tamanho da importância dele
const PONTA = `vec3 ponta(vec3 b,float e,float g){ vec2 w=sopra(b.xz)*.8+vec2(sin(b.x*7.),cos(b.z*5.))*.14; w*=.8/(1.+length(w)*.7); float h=${ALTURA.toFixed(2)}*e*g; return vec3(b.x+w.x*h*.55,b.y+h*(1.-.2*dot(w,w)),b.z+w.y*h*.55); }`;

export class Sementes {
  constructor(motor, terra) {
    this.m = motor; this.terra = terra; this.max = { baixo: 300, medio: 420, alto: 560 }[motor.q.nome]; this.plantas = []; this.s = []; this.aoPousar = null; this.t = 0;
    this.u = { ...usaVale(), uBr: { value: 1 / 330 } };
    // semente: haste fina com o grão, dois leques de fios e um disco por cima
    const P = [], T = [], I = []; const quad = (a, t) => { const o = P.length / 3; for (const p of a) { P.push(p[0], p[1], p[2]); T.push(p[3], p[4], t); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    quad([[-1, 0, 0, -1, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 1], [-1, 1, 0, -1, 1]], 0);
    for (const [cx, cz] of [[1, 0], [0, 1]]) quad([[-cx, .60, -cz, -1, 0], [cx, .60, cz, 1, 0], [cx, 1.02, cz, 1, 1], [-cx, 1.02, -cz, -1, 1]], 1);
    quad([[-1, .93, -1, -1, -1], [1, .93, -1, 1, -1], [1, .93, 1, 1, 1], [-1, .93, 1, -1, 1]], 2);
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 3)); g.setIndex(I);
    this.dP = new Float32Array(this.max * 4); this.dD = new Float32Array(this.max * 4); g.setAttribute('iP', this.aP = new THREE.InstancedBufferAttribute(this.dP, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iD', this.aD = new THREE.InstancedBufferAttribute(this.dD, 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    this.mat = material(LUZES + GLSL_RUIDO + GLSL_VALE + PONTA + `
      in vec3 position,aT; in vec4 iP,iD; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vT,vC; out vec2 vF;
      void main(){ float preso=step(1.5,iD.w), tam=iP.w*${FIO.toFixed(3)}, some=preso>.5?1.:iD.w; vec3 A=normalize(iD.xyz), o=iP.xyz; if(preso>.5) o=ponta(iP.xyz,iP.w,1.)+A*${BOLA.toFixed(3)}*iP.w;
        vec3 U1=normalize(cross(A,abs(A.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), W=cross(A,U1), V=normalize(uCam-o); float va=dot(V,A); vec3 q=position; vec3 p; float dist=distance(uCam,o), px=dist/(projectionMatrix[1][1]*uRes.y*.5);
        if(aT.z<.5){ vec3 L=normalize(cross(A,V)+1e-5); p=o+A*q.y*.66*tam+L*q.x*max(.011*tam/.2,px*.8); vF=vec2(1.,0.); } else { float R=.43*tam; R=max(R,px*2.2); p=o+A*q.y*tam+(U1*q.x+W*q.z)*R; vF=vec2(aT.z<1.5?sqrt(max(0.,1.-va*va))*.75:abs(va),px/R); }
        vT=aT; float c=max(0.,dot(-V,uSolDir)), so=mix(solNoChao(o.xz),1.,.5); vC=(uSolCor*so*(.16+.24*max(0.,dot(A,uSolDir))+.62*c*c*c*c)+uAmbiente*1.25+uHorizonte*.25+uVentoCor*uVentoPos.w*.6/(1.+dot(uVentoPos.xyz-o,uVentoPos.xyz-o)*.4))*exp(-dist*uBr)*some; vF.x*=some*(preso>.5?.62:1.); p.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `in vec3 vT,vC; in vec2 vF; out vec4 o;
      void main(){ float a; vec3 c=vec3(1.,.985,.95); if(vT.z<.5){ float y=vT.y, w=mix(.85,.16,smoothstep(.12,.34,y)); if(y<.06) w*=y/.06; a=1.-smoothstep(w*.6,w,abs(vT.x)); c=mix(vec3(.20,.12,.06),vec3(.75,.72,.62),smoothstep(.2,.4,y)); a*=.9; }
        else { vec2 q=vT.z<1.5?vec2(vT.x,vT.y*1.02):vT.xy; float r=length(q), n=vT.z<1.5?8.:13., k=atan(q.x,q.y+(vT.z<1.5?.02:0.))*n/3.14159, f=abs(fract(k)-.5)*2., aa=clamp(vF.y*n*.55/max(r,.05),0.,1.); float w=.16/max(r,.16); float l=smoothstep(1.-w-aa*.4,1.-w*.2,f); a=mix(l,.30,aa)*smoothstep(1.02,.86,r)*(vT.z<1.5?smoothstep(.0,.2,vT.y+.12):1.); a=max(a,.10*smoothstep(1.,.5,r)); a+=.38*smoothstep(.12,.0,abs(r-.93))*(1.-aa*.6)*.5; a*=vF.x*.85; }
        o=vec4(c*vC*a,a*min(1.,vF.x)*.62); }`, this.u, { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.malha = new THREE.Mesh(g, this.mat); this.malha.frustumCulled = false; this.malha.renderOrder = 5.5;
    this.montaPlanta();
  }

  montaPlanta() { // haste, miolo e a roda de folhas denteadas
    const P = [], T = [], I = []; const S = 9, M = 6; for (let i = 0; i <= S; i++) for (let j = 0; j <= M; j++) { P.push(Math.cos(j / M * 6.2832), i / S, Math.sin(j / M * 6.2832)); T.push(0, i / S); } for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
    let o = P.length / 3; const H = 6; for (let i = 0; i <= H; i++) for (let j = 0; j <= M; j++) { const f = i / H * Math.PI; P.push(Math.sin(f) * Math.cos(j / M * 6.2832), Math.cos(f), Math.sin(f) * Math.sin(j / M * 6.2832)); T.push(1, 0); } for (let i = 0; i < H; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j; I.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1); }
    for (let k = 0; k < 11; k++) { o = P.length / 3; for (let i = 0; i <= 6; i++) for (const l of [-1, 0, 1]) { P.push(k / 11 * 6.2832 + (k % 3) * .2, i / 6, l); T.push(2 + (k * .37 % 1), i / 6); } for (let i = 0; i < 6; i++) for (let l = 0; l < 2; l++) { const a = o + i * 3 + l; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    const g = this.gP = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 2)); g.setIndex(I); this.pA = new THREE.InstancedBufferAttribute(new Float32Array(PLANTAS * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.pA); g.instanceCount = 0;
    this.matP = material(LUZES + GLSL_RUIDO + GLSL_VALE + PONTA + `in vec3 position; in vec2 aT; in vec4 iP; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vC; out vec3 vQ;
      void main(){ vec3 b=iP.xyz, p, N, alb; float e=iP.w; vQ=vec3(0.); vec3 t=ponta(b,e,1.); float h=t.y-b.y;
        if(aT.x<.5){ float y=position.y; vec3 c=vec3(mix(b.xz,t.xz,y*y),b.y+h*y); p=vec3(c.x,c.z,c.y); N=normalize(vec3(position.x,.1,position.z)); p+=vec3(position.x,0.,position.z)*mix(.017,.0105,y)*e; alb=mix(vec3(.17,.055,.04),vec3(.13,.17,.05),smoothstep(.0,.5,y)); }
        else if(aT.x<1.5){ N=normalize(position); p=t+position*vec3(.050,.046,.050)*e; alb=vec3(.16,.15,.07); }
        else { float a=position.x+b.x*3., y=position.y, l=position.z; vec2 d=vec2(cos(a),sin(a)), s=vec2(-d.y,d.x); float L=(.44+.22*fract(aT.x*7.))*e; float w=.052*e*sin(min(1.,y*1.05+.05)*3.1)*(.55+.45*abs(sin(y*17.))); p=b+vec3(d.x*L*y+s.x*l*w,.03+L*(.42*y-.52*y*y)+abs(l)*w*.35,d.y*L*y+s.y*l*w); N=normalize(vec3(-d.x*.3+s.x*l*-.5,1.,-d.y*.3+s.y*l*-.5)); alb=mix(vec3(.055,.105,.02),vec3(.11,.16,.035),y); alb=mix(alb,vec3(.20,.22,.10),step(abs(l),.1)*.5); }
        vec3 V=normalize(uCam-p); float so=solNoChao(p.xz); vC=luzRelva(alb*1.3,N,V,aT.x>1.5?.75:.6+.4*position.y,so); vC=mix(brumaEm(-V.xz),vC,exp(-distance(uCam,p)*uBr)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `in vec3 vC,vQ; out vec4 o; void main(){ o=vec4(vC,1.); }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.malhaP = new THREE.Mesh(g, this.matP); this.malhaP.frustumCulled = false; this.malhaP.renderOrder = .34;
  }

  poe() { this.m.mundo.add(this.malhaP); this.m.ar.add(this.malha); }
  encerra() { this.m.mundo.remove(this.malhaP); this.m.ar.remove(this.malha); this.g.dispose(); this.gP.dispose(); this.mat.dispose(); this.matP.dispose(); }

  // nasce um dente-de-leão com n sementes
  flor(x, z, n = 60, esc = 1, ja = false) {
    if (this.plantas.length >= PLANTAS) this.plantas.shift(); const f = { x, y: this.terra.chao(x, z), z, esc, g: ja ? 1 : 0, n: 0 }; this.plantas.push(f); n = Math.min(n, this.max - this.s.length);
    for (let i = 0; i < n; i++) { const y = 1 - 1.72 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; this.s.push({ e: 1, f, dx: Math.cos(a) * r, dy: y, dz: Math.sin(a) * r, x, y: 0, z, vx: 0, vy: 0, vz: 0, tam: 1, t: 0, k: Math.random(), some: 1 }); f.n++; } return f;
  }
  topo(f) { return f.y + ALTURA * f.esc * f.g; }
  // o sopro passou pela flor: as sementes se soltam em leva
  colhe(f, vento, quantas = 999) { let n = 0; for (const s of this.s) { if (s.e !== 1 || s.f !== f || n >= quantas) continue; const T = this.topo(f); s.e = 2; s.t = -Math.random() * .7 - (s.dx * Math.sin(vento.rumo) - s.dz * Math.cos(vento.rumo) + 1) * .12; s.x = f.x + s.dx * .06; s.y = T + s.dy * .06; s.z = f.z + s.dz * .06; s.vx = s.vy = s.vz = 0; n++; } f.n -= n; return n; }
  get levadas() { let n = 0; for (const s of this.s) if (s.e === 2) n++; return n; }
  // solta uma semente que cai mais ou menos em (x, z)
  larga(x, z) { let m = null; for (const s of this.s) if (s.e === 2 && s.t > .5 && (!m || s.t > m.t)) m = s; if (!m) return false; const y = this.terra.chao(x, z), h = Math.max(.3, m.y - y), T = limita(.55 + h * .16, .6, 1.7); m.e = 3; m.t = 0; m.T = T; m.x0 = m.x; m.y0 = m.y; m.z0 = m.z; m.x1 = x; m.y1 = y; m.z1 = z; m.vx0 = m.vx; m.vy0 = m.vy; m.vz0 = m.vz; return true; }
  // força demais: parte delas se perde longe
  espalha(vento, parte) { let n = 0; for (const s of this.s) if (s.e === 2 && Math.random() < parte) { s.e = 4; s.t = 0; const a = vento.rumo + (Math.random() - .5) * 2.2, v = 11 + Math.random() * 12; s.vx = Math.sin(a) * v; s.vz = -Math.cos(a) * v; s.vy = 2 + Math.random() * 6; n++; } return n; }

  passo(dt, vento) {
    this.t += dt; const t = this.t, S = this.s, p = vento.pos, sn = Math.sin(vento.rumo), cn = Math.cos(vento.rumo), P = this.dP, Q = this.dD; let n = 0;
    for (const f of this.plantas) f.g = Math.min(1, f.g + dt / 1.5);
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; let modo = 1; s.t += dt;
      if (s.e === 1 || (s.e === 2 && s.t < 0)) { const f = s.f, g = f.g * f.g * (3 - 2 * f.g); if (n < this.max) { const o = n++ * 4; P[o] = f.x; P[o + 1] = f.y; P[o + 2] = f.z; P[o + 3] = f.esc * Math.max(.02, g); Q[o] = s.dx; Q[o + 1] = s.dy; Q[o + 2] = s.dz; Q[o + 3] = 2; } continue; }
      if (s.e === 2) { // vai com o vento, num bando solto um pouco à frente dele
        const a = s.k * 40 + t * (.7 + s.k * .9), r = .5 + 1.7 * ((s.k * 7.3) % 1), D = 1.5 + 5.5 * ((s.k * 3.7) % 1) + vento.vel * .12, X = p.x + sn * D + cn * Math.cos(a) * r, Y = p.y + .15 + Math.sin(a) * r * .55 + Math.sin(t * 1.7 + s.k * 30) * .15, Z = p.z - cn * D + sn * Math.cos(a) * r, w = limita(s.t * .9, 0, 1), k = 5.5 * w, c = 3.4, V = vento.velV;
        s.vx += ((X - s.x) * k - (s.vx - V.x * w) * c) * dt; s.vy += ((Y - s.y) * k - (s.vy - V.y * w) * c) * dt; s.vz += ((Z - s.z) * k - (s.vz - V.z * w) * c) * dt; const l = Math.hypot(s.vx, s.vy, s.vz); if (l > 24) { s.vx *= 24 / l; s.vy *= 24 / l; s.vz *= 24 / l; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const ch = this.terra.chao(s.x, s.z) + .25; if (s.y < ch) { s.y = ch; s.vy = Math.abs(s.vy) * .3; }
      } else if (s.e === 3) { // cai em arco, freando
        const u = Math.min(1, s.t / s.T), e = 1 - (1 - u) * (1 - u), b = Math.sin(u * 9 + s.k * 20) * .12 * (1 - u); s.x = s.x0 + (s.x1 - s.x0) * e + b; s.z = s.z0 + (s.z1 - s.z0) * e + b; const y = s.y0 + (s.y1 - s.y0) * (u * u * .55 + u * .45) + Math.sin(u * 3.14) * .35, vy = (y - s.y) / Math.max(dt, 1e-3); s.y = y; s.vx = (s.x1 - s.x0) / s.T * 2 * (1 - u); s.vz = (s.z1 - s.z0) / s.T * 2 * (1 - u); s.vy = vy;
        if (u >= 1) { s.e = 5; s.t = 0; if (this.aoPousar) this.aoPousar(s.x1, s.z1, s); }
      } else if (s.e === 4) { s.vx *= Math.exp(-dt * .5); s.vz *= Math.exp(-dt * .5); s.vy = chega(s.vy, 1.2, .8, dt); s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; modo = 1 - limita((s.t - .7) / 1.5, 0, 1); if (modo <= 0) { S.splice(i, 1); continue; } }
      else { modo = 1 - s.t / .8; if (modo <= 0) { S.splice(i, 1); continue; } }
      if (n < this.max) { // o tufo fica pra cima e se inclina contra o ar que passa
        const o = n++ * 4, V = vento.velV, k = s.e === 5 ? 0 : 1; let ax = -(s.vx - V.x * .8) * .07 * k + Math.sin(t * 2.1 + s.k * 50) * .28, az = -(s.vz - V.z * .8) * .07 * k + Math.cos(t * 1.8 + s.k * 40) * .28; const l = Math.hypot(ax, 1, az); P[o] = s.x; P[o + 1] = s.y - .08; P[o + 2] = s.z; P[o + 3] = .95; Q[o] = ax / l; Q[o + 1] = 1 / l; Q[o + 2] = az / l; Q[o + 3] = limita(modo, 0.01, 1); }
    }
    this.g.instanceCount = n; this.aP.needsUpdate = this.aD.needsUpdate = true; const A = this.pA.array; this.plantas.forEach((f, i) => { const g = f.g * f.g * (3 - 2 * f.g); A[i * 4] = f.x; A[i * 4 + 1] = f.y; A[i * 4 + 2] = f.z; A[i * 4 + 3] = f.esc * Math.max(.02, g); }); this.gP.instanceCount = this.plantas.length; this.pA.needsUpdate = true;
  }
}
