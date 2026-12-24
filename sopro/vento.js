// vento.js — o jogador. Como o sopro anda, a trilha que ele deixa, os fios visíveis e a câmera que vai atrás.
import * as THREE from 'three';
import { U, usa, material, GLSL_RUIDO, limita, chega, suave, mistura } from './comum.js';

export const LINHAS = 8, AMOSTRAS = 96, TIQUE = 1 / 30; // linha 0 = vento; as outras são luzes e guias

// Trilhas: por onde cada um passou nos últimos 3 segundos
export class Trilhas {
  constructor() {
    this.d = new Float32Array(LINHAS * AMOSTRAS * 4);
    this.tex = new THREE.DataTexture(this.d, AMOSTRAS, LINHAS, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    this.resto = 0; this.a = new Float32Array(LINHAS * 4); // a: onde cada cabeça estava no quadro passado
  }
  planta(l, x, y, z, w = 0) { this.a.set([x, y, z, w], l * 4); for (let i = 0; i < AMOSTRAS; i++) { const o = (l * AMOSTRAS + i) * 4; this.d[o] = x; this.d[o + 1] = y; this.d[o + 2] = z; this.d[o + 3] = w; } }
  cabeca(l, x, y, z, w) { const o = l * AMOSTRAS * 4; this.d[o] = x; this.d[o + 1] = y; this.d[o + 2] = z; this.d[o + 3] = w; }
  passo(dt) {
    // o quadro não cai certinho no tique: o ponto guardado é onde a cabeça estava na hora dele, no meio do caminho
    this.resto += dt; let n = 0; const d = this.d, A = this.a;
    while (this.resto >= TIQUE && n++ < 6) {
      this.resto -= TIQUE; const k = limita(1 - this.resto / Math.max(dt, 1e-5), 0, 1);
      for (let l = 0; l < LINHAS; l++) { const a = l * AMOSTRAS * 4; d.copyWithin(a + 8, a + 4, a + (AMOSTRAS - 1) * 4); for (let c = 0; c < 4; c++) d[a + 4 + c] = A[l * 4 + c] + (d[a + c] - A[l * 4 + c]) * k; }
    }
    for (let l = 0; l < LINHAS; l++) { const a = l * AMOSTRAS * 4; for (let c = 0; c < 4; c++) A[l * 4 + c] = d[a + c]; }
    this.resto = Math.min(this.resto, TIQUE);
    this.tex.needsUpdate = true;
  }
  // há quantos segundos o vento estava a tantos metros daqui, medindo pelo caminho
  idadeEm(metros) { const d = this.d; let s = 0; for (let i = 1; i < AMOSTRAS - 2; i++) { const b = i * 4, a = b - 4, q = Math.hypot(d[a] - d[b], d[a + 1] - d[b + 1], d[a + 2] - d[b + 2]); if (s + q > metros) return (i - 1 + (metros - s) / q) * TIQUE; s += q; } return 3; }
  le(l, idade, alvo) {
    const f = Math.min(idade < this.resto ? idade / Math.max(this.resto, 1e-4) : 1 + (idade - this.resto) / TIQUE, AMOSTRAS - 1.01), i = f | 0, k = f - i, o = (l * AMOSTRAS + i) * 4, d = this.d;
    return alvo.set(d[o] + (d[o + 4] - d[o]) * k, d[o + 1] + (d[o + 5] - d[o + 1]) * k, d[o + 2] + (d[o + 6] - d[o + 2]) * k);
  }
}

const VERT_FIO = GLSL_RUIDO + `
in vec3 position; in vec4 aF; // t, lado, -  |  linha, semente, tipo (0 risco, 1 véu, 2 cauda), ouro
uniform mat4 projectionMatrix,viewMatrix; uniform sampler2D tTri; uniform vec3 uCam; uniform float uTempo,uEspelhoY,uResto; uniform vec2 uRes;
uniform vec4 uEst[${LINHAS}]; // raio, duração, brilho, giro
uniform float uGrosso,uPerto;
out vec2 vQ; out vec4 vC;
// o caminho é guardado 30 vezes por segundo; entre um ponto e outro passa uma curva, não uma reta
vec4 am(int i,int l){ return texelFetch(tTri,ivec2(clamp(i,0,${AMOSTRAS - 1}),l),0); } float qd(int i){ return i<=0?0.:uResto+float(i-1)/30.; }
vec4 tri(float id,int l){ float f=id<uResto?id/max(uResto,1e-4):1.+(id-uResto)*30.; f=min(f,${AMOSTRAS - 1}.-.01); int i=int(f); float u=fract(f), u2=u*u, u3=u2*u, h=max(qd(i+1)-qd(i),1e-4);
  vec4 p=am(i,l), q=am(i+1,l), m=i>0?(q-am(i-1,l))*h/(qd(i+1)-qd(i-1)):q-p, n=(am(i+2,l)-p)*h/(qd(i+2)-qd(i)); return (2.*u3-3.*u2+1.)*p+(u3-2.*u2+u)*m+(3.*u2-2.*u3)*q+(u3-u2)*n; }
vec3 fio(float id,int l,vec4 e,float s,float r0,float cresce,out float w){
  vec4 c=tri(id,l), b=tri(id+.12,l); w=c.w; vec3 T=c.xyz-b.xyz; float v=length(T); T=v>1e-4?T/v:vec3(0,0,-1);
  vec3 B=normalize(cross(T,vec3(0,1,0))+vec3(1e-4,0,0)), N=cross(B,T); float te=uTempo-id;
  float a=s*39.+te*e.w*(.45+.9*fract(s*5.1))+sin(te*1.9+s*21.)*.6; float r=e.x*r0*(1.+.35*sin(te*1.3+s*50.));
  vec3 p=c.xyz+(B*cos(a)+N*sin(a)*.66)*r;
  p+=cresce*vec3(sin(p.z*.55+uTempo*.5+s*9.),.45*sin(p.x*.6-uTempo*.4+s*5.),sin(p.x*.5+p.y*1.1+uTempo*.45+s*3.));
  p.y=max(p.y,.05+.05*fract(s*9.7)); return p; }
void main(){
  int l=int(aF.x+.5); vec4 e=uEst[l]; float t=position.x, w=0., tipo=aF.z, s=aF.y, id,passo,env,r0,larg,cr;
  if(tipo<.5){ // risco: nasce, corre junto e some
    float P=1.1+1.7*fract(s*7.31), q=uTempo/P+s*13.7, ph=fract(q); s=fract(s*1.7+floor(q)*.6180339+.013); float vida=sin(PI*ph);
    float comp=(.15+.34*fract(s*5.7)*fract(s*2.9+.3))*(.5+.5*vida); id=(.62*fract(s*3.1)+ph*.34+t*comp)*e.y; passo=comp*e.y*.045;
    r0=.30+1.30*fract(s*3.77)*(.4+.6*fract(s*8.3+.2)); cr=.04+id*.07; env=pow(max(vida,0.),1.3)*pow(max(sin(PI*min(1.,t*1.02)),0.),1.4)*(.22+.62*fract(s*17.9)*fract(s*17.9));
    larg=(.0032+.0052*fract(s*11.7))*(.35+.65*sin(PI*t));
  } else if(tipo<1.5){ id=t*e.y*1.15; passo=e.y*.03; r0=.10+.55*fract(s*3.77); cr=t*.30; env=smoothstep(0.,.26,t)*(1.-smoothstep(.45,1.,t)); larg=(.22+.50*fract(s*13.3))*(.40+.60*sin(PI*min(1.,.12+t*.9)))*(.75+.6*e.x); }
  else { id=t*e.y*(.6+.4*fract(s*7.3)); passo=e.y*.02; r0=(.2+.8*fract(s*3.7))*smoothstep(0.,.3,t); cr=t*.05; env=smoothstep(0.,.03,t)*(1.-smoothstep(.1,1.,t)); larg=(aF.x>5.5?.0115:.0065)*(1.-t*.6); }
  // onde o caminho dobra de repente a fita torceria: ali ela some
  if(tipo<1.5){ vec3 a0=tri(id,l).xyz, a1=tri(id+.07,l).xyz, a2=tri(id+.14,l).xyz; env*=smoothstep(tipo>.5?.60:.35,tipo>.5?.95:.85,dot(normalize(a0-a1+1e-5),normalize(a1-a2+1e-5))); }
  float w2; vec3 p=fio(id,l,e,s,r0,cr,w), q=fio(id+passo,l,e,s,r0,cr,w2); float perto=distance(p,uCam);
  p.y*=uEspelhoY; q.y*=uEspelhoY;
  vec3 dir=p-q; float ld=length(dir); dir=ld>1e-5?dir/ld:vec3(0,0,1); vec3 v=p-uCam; float dist=length(v);
  vec3 lado=cross(dir,v/dist); float ll=length(lado); lado=ll>1e-4?lado/ll:vec3(1,0,0); larg*=aF.x>.5?(tipo>1.5?sqrt(uPerto):uPerto):tipo>1.5?1.:tipo>.5?uGrosso:sqrt(uGrosso);
  float px=projectionMatrix[1][1]*uRes.y*.5/max(dist,.1), alfa=1., mn=.80/px; bool veu=tipo>.5&&tipo<1.5; if(!veu&&larg<mn){ alfa=larg/mn; larg=mn; }
  if(veu) alfa*=mix(smoothstep(.015,.24,ll),smoothstep(.10,.62,ll),clamp((uGrosso-1.)*2.,0.,1.))*mix(.46,1.,smoothstep(.12,.70,ll));
  alfa*=veu?smoothstep(3.0*uPerto,5.8*uPerto,perto):smoothstep(1.6*uPerto,4.6*uPerto,perto);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+lado*position.y*larg,1.);
  vQ=vec2(t,position.y); vC=vec4(e.z*alfa*env*1.08*w,s,tipo,aF.w);
}`;

export class Vento {
  constructor(motor) {
    this.m = motor;
    this.pos = new THREE.Vector3(0, 6, 0);
    this.olho = new THREE.Vector3();   // onde os fios nascem (posição + dança quando está parado)
    this.ant = new THREE.Vector3(0, 6, 0);
    this.velV = new THREE.Vector3();
    this.rumo = 0; this.subida = 0; this.giro = 0; this.vel = 0; this.forca = 0; this.inclina = 0;
    this.chao = null; // função que diz a altura do chão, quando existe chão
    this.livre = false; this.assenta = true; this.altura = 1.35; this.presente = 0; this.ouro = 0;
    this.corrente = new THREE.Vector3();
    this.teto = 26; this.sobeMax = .30; this.desceMax = .34; this.guiado = 0; this.rapida = 0; this.calma = 1; this.brilho = 1; this.escala = 1;
    this.tr = new Trilhas(); this.tr.planta(0, 0, 6, 0);
    this.est = Array.from({ length: LINHAS }, () => new THREE.Vector4(.3, 1.2, 0, 2));
    this.u = {
      ...usa('uCam', 'uTempo', 'uEspelhoY', 'uRes', 'uVentoCor', 'uLuzCor', 'uSolCor', 'uSolDir'),
      tTri: { value: this.tr.tex }, uResto: { value: 0 }, uEst: { value: this.est }, uGrosso: { value: 1 }, uPerto: { value: 1 }, uOuro: { value: 0 }, uTorce: { value: 1 },
    };
    this.monta();
    motor.antes.unshift((dt) => this.guarda(dt));
  }

  monta() {
    const fios = []; // [linha, semente, tipo, ouro, pedaços]
    const r = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let i = 0; i < 64; i++) fios.push([0, r(), 0, (i * .618) % 1, 20]);
    for (let i = 0; i < 9; i++) fios.push([0, r(), 1, .15 + i / 9 * .8, 44]);
    for (let l = 1; l < LINHAS; l++) { for (let i = 0; i < 5; i++) fios.push([l, r(), 2, -1, 40]); if (l < 6) fios.push([l, r(), 1, -1, 36]); }
    const p = [], f = [], idx = []; let n = 0;
    for (const q of fios) { const M = q[4]; for (let i = 0; i < M; i++) { for (const s of [-1, 1]) { p.push(i / (M - 1), s, 0); f.push(q[0], q[1], q[2], q[3]); } if (i < M - 1) { const a = n + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } n += M * 2; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(f), 4)); g.setIndex(idx);
    this.fios = new THREE.Mesh(g, material(VERT_FIO, GLSL_RUIDO + `
      in vec2 vQ; in vec4 vC; out vec4 o; uniform vec3 uVentoCor,uLuzCor; uniform float uTempo,uOuro;
      void main(){
        float x=vQ.y, a; float ouro=vC.w<0.?1.:smoothstep(vC.w-.05,vC.w+.12,uOuro);
        if(vC.z>.5&&vC.z<1.5){ // véu: fibras finas dentro de uma folha de ar
          float s=vC.y*40., k=vQ.x; float f1=ruido2(vec2(x*4.5+s+sin(k*3.1+s)*.9,k*2.3-uTempo*.42)), f2=ruido2(vec2(x*13.+s*1.7+sin(k*4.7+s)*1.6,k*3.9-uTempo*.6)), f3=ruido2(vec2(x*31.+s*2.3+sin(k*6.+s)*2.4,k*5.-uTempo*.8));
          float b=1.-x*x; a=b*b*(f1*f1*.55+f2*f2*f2*.95+f3*f3*f3*.55*b)*.36; }
        else a=exp(-x*x*3.6);
        vec3 c=mix(uVentoCor,uLuzCor*1.9,ouro*.85); a*=vC.x; o=vec4(c*a,a*.14); }`, this.u,
    { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.fios.frustumCulled = false; this.fios.renderOrder = 6;
    // o ar que passa entorta de leve o que está atrás
    this.torto = new THREE.Mesh(g, material(VERT_FIO, GLSL_RUIDO + `in vec2 vQ; in vec4 vC; out vec4 o; uniform float uTorce,uTempo;
      void main(){ if(vC.z<.5||vC.z>1.5) discard; float b=1.-vQ.y*vQ.y; vec2 q=vec2(vQ.x*9.-uTempo*1.4+vC.y*30.,vQ.y*2.+vC.y*11.);
        vec2 d=vec2(ruido2(q),ruido2(q.yx*1.3+17.))-.5; o=vec4(d*b*b*min(vC.x,1.2)*uTorce*.010,0.,0.); }`, this.u,
    { transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.torto.frustumCulled = false;
  }

  // com: {x, y, forca, toque}
  passo(dt, com) {
    this.ant.copy(this.pos);
    const c = this.livre ? com : { x: 0, y: 0, forca: 0, toque: false };
    if (this.livre) {
      this.forca = c.forca;
      this.giro = chega(this.giro, c.x * mistura(1.75, 1.15, this.forca), 3.6, dt);
      this.rumo += this.giro * dt;
      let alvoS;
      const sn = Math.sin(this.rumo), cn = Math.cos(this.rumo), G = this.chao ? Math.max(0, this.chao(this.pos.x, this.pos.z)) : 0, F = this.chao ? Math.max(G, this.chao(this.pos.x + sn * 6, this.pos.z - cn * 6), this.chao(this.pos.x + sn * 12, this.pos.z - cn * 12) * .97) : 0, yr = this.pos.y - G;
      const sozinho = this.assenta ? limita((this.altura + F - this.pos.y) * (this.chao ? .14 : .075), -this.desceMax, this.sobeMax) : 0; // sem comando ele procura a altura do lugar
      alvoS = Math.abs(c.y) > .06 ? mistura(c.y * .60, sozinho + c.y * .15, this.guiado) : sozinho;
      if (this.pos.y > this.teto - 6) alvoS = Math.min(alvoS, (this.teto - this.pos.y) * .08);
      if (yr < 2.6 && alvoS < 0) alvoS *= limita((yr - .7) / 1.9, 0, 1);
      if (F > G && this.pos.y < F + .9) alvoS = Math.max(alvoS, limita((F + .9 - this.pos.y) * .12, 0, .8)); // sobe a encosta em vez de bater nela
      this.subida = chega(this.subida, alvoS, 2.6, dt);
      const alvoV = Math.max(c.toque ? mistura(7.4, 16, this.forca) : 3.8, this.rapida);
      this.vel = chega(this.vel, alvoV * this.calma, alvoV > this.vel ? 1.25 : .62, dt);
      const cs = Math.cos(this.subida), V = this.vel * dt;
      this.pos.x += Math.sin(this.rumo) * cs * V + this.corrente.x * dt; this.pos.z -= Math.cos(this.rumo) * cs * V - this.corrente.z * dt;
      this.pos.y += Math.sin(this.subida) * V;
      if (this.pos.y < G + .62) { this.pos.y = chega(this.pos.y, G + .62, 9, dt); if (this.pos.y < G + .42) this.pos.y = G + .42; }
    }
    this.inclina = chega(this.inclina, -this.giro * .115, 1.9, dt);
    this.velV.copy(this.pos).sub(this.ant).divideScalar(Math.max(dt, 1e-4));
    // parado, o sopro dança em volta de si mesmo
    const t = U.uTempo.value, par = 1 - suave(1.2, 5, this.vel);
    this.olho.set(Math.sin(t * 1.75) * .82 + Math.sin(t * .61) * .22, Math.sin(t * 1.75 * .5 + 1) * .30 + Math.sin(t * 2.9) * .10, Math.cos(t * 1.75) * .82).multiplyScalar(par).add(this.pos);
  }

  guarda(dt) {
    const v = suave(.5, 11, this.vel), p = this.presente;
    const av = .5 + v * 1.6, cs = Math.cos(this.subida); // o corpo nasce um pouco à frente
    this.tr.cabeca(0, this.olho.x + Math.sin(this.rumo) * cs * av * v, this.olho.y + Math.sin(this.subida) * av * v, this.olho.z - Math.cos(this.rumo) * cs * av * v, .45 + .55 * v);
    this.tr.passo(dt);
    this.u.uResto.value = this.tr.resto; this.u.uOuro.value = this.ouro;
    // ao sair do lugar, a dança de quando estava parado se apaga em vez de ser arrastada junto
    this.desde = this.vel > 2 ? (this.desde || 0) + dt : 0; if (this.desde > 0 && this.desde < 1.6) { const d = this.tr.d, k = Math.exp(-dt * 11); for (let i = Math.max(2, Math.ceil((this.desde - .3) / TIQUE)); i < AMOSTRAS; i++) d[i * 4 + 3] *= k; }
    const E = this.escala, dura = limita(this.tr.idadeEm(8.2 * E * (1 + this.forca * .9)), .5, 3.0); // o rastro mede uns 8 metros, em qualquer velocidade
    this.est[0].set((mistura(.15, .82, v) + this.forca * .28) * E, dura, p * mistura(.80, 1.3, v) * this.brilho, mistura(1.1, 1.7 + Math.min(1.3, Math.abs(this.giro) * 1.4), v) / Math.sqrt(E)); this.u.uGrosso.value = E * mistura(.50, 1, v);
    this.u.uTorce.value = p * (.35 + .65 * v);
    U.uVentoPos.value.set(this.olho.x, this.olho.y, this.olho.z, p * (.5 + .5 * v));
  }

  // vapor que o sopro larga por onde passa
  bafeja(nevoa, dt, quanto) {
    this.bT = (this.bT || 0) - dt; if (this.bT > 0 || this.presente < .1 || quanto <= .01) return; this.bT = .26; const v = this.velV, a = () => (Math.random() - .5) * .5;
    nevoa.bafo(this.olho.x + a(), Math.max(.35, this.olho.y + a() * .6), this.olho.z + a(), v.x * .28, v.y * .2 + .05, v.z * .28, .42 + this.forca * .3, .30 * quanto * this.presente, 3.4, .42);
  }

  // quanto o sopro encosta na água (0 longe, 1 rente)
  get rente() { return Math.exp(-Math.max(0, this.pos.y - (this.chao ? Math.max(0, this.chao(this.pos.x, this.pos.z)) : 0) - .7) / 1.35); }
  get naAgua() { return !this.chao || this.chao(this.pos.x, this.pos.z) < .15; }

  tocaAgua(agua) {
    const r = this.naAgua ? this.rente * this.presente : 0, S = agua.sopro, v = limita(this.vel / 7, 0, 1.6), f = this.forca;
    S.x = this.pos.x; S.z = this.pos.z;
    S.raio = .85 + f * .75; S.pressao = r * v * (2.4 + f * 6.5); S.presenca = limita(r * 1.25, 0, 1) * (.42 + .5 * f) * suave(.3, 3, this.vel);
    S.batida = r * suave(.60, 1, f) * 3.2;
  }
}

// Câmera: vai atrás do vento com atraso, abre quando acelera, inclina na curva. Em cena, obedece ao roteiro.
export class Olhar {
  constructor(motor, vento) {
    this.c = motor.camera; this.v = vento;
    this.p = new THREE.Vector3(0, 7, 8); this.a = new THREE.Vector3(0, 6, -6);
    this.roteiro = null; this.k = 0; this.fov = 50; this.rola = 0; this.dist = 6.6; this.alto = 1.05; this.sobe = 0; this.nivel = 0; this.baixo = 0; this.foco = null; this.kF = 0; // foco: alguém que a câmera também quer ver
    this.q = new THREE.Vector3(); this.w = new THREE.Vector3();
  }
  corta() { this.alvo(this.p, this.a); }
  alvo(p, a) {
    const v = this.v, s = Math.sin(v.rumo), c = Math.cos(v.rumo), d = this.dist + v.vel * .10, cs = Math.cos(v.subida * .7);
    let bx = v.pos.x, by = v.pos.y, bz = v.pos.z; const F = this.foco, k = F ? this.kF : 0; if (k > 0) { bx = mistura(bx, F.x, k * .5); by = mistura(by, F.y, k * .5); bz = mistura(bz, F.z, k * .5); }
    p.set(bx - s * d * cs, by - Math.sin(v.subida * .7) * d * (1 - this.nivel * .6) + this.alto - this.baixo + (v.chao ? 0 : Math.min(v.pos.y, 14) * .05), bz + c * d * cs);
    p.y = Math.max(p.y, (v.chao ? Math.max(0, v.chao(p.x, p.z)) : 0) + .95);
    a.set(v.pos.x + s * 7, v.pos.y + Math.sin(v.subida) * 5 * (1 - this.nivel) + .55 + this.sobe, v.pos.z - c * 7); if (k > 0) { a.x = mistura(a.x, F.x + s * 2.5, k); a.y = mistura(a.y, F.y + .1, k); a.z = mistura(a.z, F.z - c * 2.5, k); }
  }
  passo(dt) {
    const v = this.v, c = this.c, t = U.uTempo.value;
    this.alvo(this.q, this.w);
    const k = 3.4 + v.vel * .10;
    this.p.x = chega(this.p.x, this.q.x, k, dt); this.p.z = chega(this.p.z, this.q.z, k, dt); this.p.y = chega(this.p.y, this.q.y, 2.6, dt);
    this.a.x = chega(this.a.x, this.w.x, 5, dt); this.a.z = chega(this.a.z, this.w.z, 5, dt); this.a.y = chega(this.a.y, this.w.y, 3.2, dt);
    c.position.copy(this.p); this.w.copy(this.a);
    let fov = 50 + limita(v.vel - 3, 0, 14) * .75, rola = v.inclina;
    if (this.roteiro) { const r = this.roteiro; c.position.lerpVectors(this.p, r.p, r.k); this.w.lerpVectors(this.a, r.a, r.k); fov = mistura(fov, r.fov, r.k); rola = mistura(rola, r.rola || 0, r.k); }
    c.position.y = Math.max(c.position.y, (v.chao && !this.solta ? Math.max(0, v.chao(c.position.x, c.position.z)) : 0) + (this.solta ? .02 : .5));
    // respiração leve de quem segura a câmera
    c.position.x += Math.sin(t * .61) * .035; c.position.y += Math.sin(t * .83 + 2) * .03;
    c.up.set(0, 1, 0); c.lookAt(this.w); c.rotateZ(rola);
    this.fov = chega(this.fov, fov, 2.2, dt);
    if (Math.abs(c.fov - this.fov) > .01) { c.fov = this.fov; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  }
}
