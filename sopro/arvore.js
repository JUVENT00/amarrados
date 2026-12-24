// arvore.js — árvores crescidas por regra (galho que solta galho, à maneira do ez-tree, MIT) na hora de carregar.
// Perto são malha inteira e crescem da raiz pra ponta; longe viram retratos feitos ali mesmo, de oito lados.
import * as THREE from 'three';
import { usa, material, GLSL_RUIDO, limita } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

const QUADRO = 12.6; // metros que cabem em cada retrato

const RECEITA = [ // carvalho, freixo, pinheiro
  { s: 35729, niv: 3, ang: [0, 54, 58, 32], filhos: [6, 4, 3], forca: -.01, no: [0, -.1, -.15, .09], comp: [37.2, 12.6, 12.4, 7.2], raio: [1.5, .9, .69, 1.19], sec: [8, 6, 3, 1], seg: [7, 5, 3, 3], ini: [0, .42, .06, .12], afina: [.73, .42, .69, .75], gira: [-.23, .42, 0, 0], folha: [42, 10, .16, 3.6, .55], tipo: 0, esc: .27 },
  { s: 36330, niv: 3, ang: [0, 48, 72, 60], filhos: [7, 4, 3], forca: -.05, no: [.03, .22, .2, .09], comp: [40, 25, 9.5, 4.6], raio: [1.9, .63, .76, .7], sec: [10, 7, 4, 2], seg: [9, 5, 3, 3], ini: [0, .26, .33, 0], afina: [.7, .7, .7, .7], gira: [.09, -.07, 0, 0], folha: [55, 7, 0, 3.7, .55], tipo: 1, esc: .28 },
  { s: 13977, niv: 1, ang: [0, 108], filhos: [84], forca: -.003, no: [.04, .08], comp: [52, 21], raio: [1.05, .36], sec: [12, 6], seg: [7, 4], ini: [0, .16], afina: [.7, .7], gira: [0, 0], folha: [39, 13, .06, 3.0, .25], tipo: 2, esc: .225, agulha: true },
];
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, CIMA = new V3(0, 1, 0), LADO = new V3(1, 0, 0);

function cresce(R, semente) {
  let s = (R.s + semente * 7919) % 2147483647 || 1; const rn = (a = 1, b = 0) => b + (a - b) * ((s = (s * 16807) % 2147483647) / 2147483647), P = [], N = [], E = [], C = [], I = [], fila = [{ o: new V3(), q: new Q4(), L: R.comp[0], r: R.raio[0], n: 0, b: 0 }], e = new THREE.Euler(), v = new V3(), w = new V3(); let maxB = 0;
  const folha = (o, q, b) => { const T = R.folha[3] * (1 + rn(R.folha[4], -R.folha[4])); for (const g of [0, Math.PI / 2]) { const i = P.length / 3, gx = Math.cos(g), gz = -Math.sin(g); for (const [x, y] of [[-.5, 1], [-.5, 0], [.5, 0], [.5, 1]]) { v.set(x * T * gx, y * T, x * T * gz).applyQuaternion(q).add(o); P.push(v.x, v.y, v.z); w.set(gz, 0, gx).applyQuaternion(q); N.push(w.x, w.y, w.z); E.push(o.x, o.y, o.z, b); C.push((R.tipo + (x + .5) * .97 + .015) / 3, y * .97 + .015, 1, 1); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); } maxB = Math.max(maxB, b); };
  while (fila.length) {
    const g = fila.shift(), S = R.sec[g.n], M = R.seg[g.n], passo = g.L / S / (R.agulha ? 1 : R.niv - 1), base = P.length / 3, secs = [], o = g.o.clone(), q = g.q.clone();
    for (let i = 0; i <= S; i++) {
      const f = i / S, r = i === S && g.n === R.niv ? .001 : R.agulha ? g.r * (1 - f) + .02 : g.r * (1 - R.afina[g.n] * f), b = g.b + passo * i; maxB = Math.max(maxB, b);
      const raiz = g.n === 0 ? 1 + .55 * Math.exp(-i * 1.1) : 1; // o pé alarga
      for (let j = 0; j <= M; j++) { const a = j / M * 6.2831853; w.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q); N.push(w.x, w.y, w.z); v.copy(w).multiplyScalar(r * raiz).add(o); P.push(v.x, v.y, v.z); E.push(o.x, o.y, o.z, b); C.push((R.agulha ? .5 : 0) + j / M * .5, b * .09, 0, 1); }
      if (i < S) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j; I.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
      secs.push({ o: o.clone(), q: q.clone(), r, b }); o.add(v.set(0, passo, 0).applyQuaternion(q)); const no = Math.max(1, 1 / Math.sqrt(r)) * R.no[g.n]; e.setFromQuaternion(q); e.x += rn(no, -no); e.z += rn(no, -no); q.setFromEuler(e).multiply(new Q4().setFromAxisAngle(CIMA, R.gira[g.n])); q.rotateTowards(new Q4(), R.forca / r);
    }
    const em = (t) => { const k = Math.min(S - 1, Math.floor(t * S)), a = t * S - k, A = secs[k], B = secs[k + 1]; return { o: A.o.clone().lerp(B.o, a), q: A.q.clone().slerp(B.q, a), r: A.r + (B.r - A.r) * a, b: A.b + (B.b - A.b) * a }; }, fim = secs[S];
    if (!R.agulha) { if (g.n < R.niv) fila.push({ o: fim.o, q: fim.q, L: R.comp[g.n + 1], r: fim.r, n: g.n + 1, b: fim.b }); else folha(fim.o, fim.q, fim.b); }
    const gira = rn(), vira = (q0, ang, a) => q0.clone().multiply(new Q4().setFromAxisAngle(CIMA, a)).multiply(new Q4().setFromAxisAngle(LADO, ang * Math.PI / 180));
    if (g.n === R.niv) for (let i = 0; i < R.folha[1]; i++) { const t = em(rn(1, R.folha[2])); folha(t.o, vira(t.q, R.folha[0], 6.2831853 * (gira + i / R.folha[1])), t.b); }
    else for (let i = 0; i < R.filhos[g.n]; i++) { const t0 = rn(1, R.ini[g.n + 1]), t = em(t0); fila.push({ o: t.o, q: vira(t.q, R.ang[g.n + 1], 6.2831853 * (gira + i / R.filhos[g.n])), L: R.comp[g.n + 1] * (R.agulha ? 1 - t0 * .93 : 1), r: R.raio[g.n + 1] * t.r, n: g.n + 1, b: t.b }); }
  }
  // tamanho em metros; luz da copa: normal abre pra fora e o miolo é mais escuro
  const n = P.length / 3, k = R.esc; let cy = 0, nf = 0, alto = 0; for (let i = 0; i < n; i++) { alto = Math.max(alto, P[i * 3 + 1]); if (C[i * 4 + 2]) { cy += P[i * 3 + 1]; nf++; } } cy /= nf || 1; let rm = 0; for (let i = 0; i < n; i++) if (C[i * 4 + 2]) rm += Math.hypot(P[i * 3], (P[i * 3 + 1] - cy) * (R.agulha ? .35 : .8), P[i * 3 + 2]); rm = rm / (nf || 1) * 1.35;
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (C[i * 4 + 2]) { const yy = R.agulha ? y * .12 : y - cy * .82, l = Math.hypot(x, yy, z) || 1, a = .72; let nx = N[i * 3] * (1 - a) + x / l * a, ny = N[i * 3 + 1] * (1 - a) + (yy / l + .15) * a, nz = N[i * 3 + 2] * (1 - a) + z / l * a; const q = Math.hypot(nx, ny, nz) || 1; N[i * 3] = nx / q; N[i * 3 + 1] = ny / q; N[i * 3 + 2] = nz / q; const fora = R.agulha ? Math.hypot(x, z) / (Math.max(2, (alto - y) * .34)) : Math.hypot(x, (y - cy) * .8, z) / rm; C[i * 4 + 3] = limita(.30 + .72 * Math.pow(limita(fora, 0, 1.1), 1.4), .3, 1); } else C[i * 4 + 3] = limita(1.05 - y / alto * .55, .45, 1); }
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] *= k; E[i * 4 + j] *= k; } E[i * 4 + 3] /= maxB; }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(E), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 4)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.instanceCount = 0; g.alto = alto * k; let lg = 0; for (let i = 0; i < n; i++) lg = Math.max(lg, Math.hypot(P[i * 3], P[i * 3 + 2])); g.larg = lg * 2; return g;
}

export const PERTO = 5; // árvores inteiras de cada espécie ao mesmo tempo
const LUZ = `
vec3 luzArvore(vec3 alb,vec3 N,vec3 V,float folha,float ao,float so){ float nl=dot(N,uSolDir), c=max(0.,dot(-V,uSolDir)); float d=folha>.5?clamp(nl*.62+.38,0.,1.):max(nl,0.); vec3 sol=uSolCor*so;
  ao*=ao; vec3 r=alb*(sol*d*.95*mix(1.,ao,.75)+uAmbiente*vec3(.90,1.,1.10)*(1.7*ao*(.62+.38*N.y))+uHorizonte*.35*ao); return r+alb*mix(vec3(.55,.85,.90),vec3(1.45,1.28,.42),smoothstep(-.1,.3,uSolCor.r-uSolCor.b))*sol*folha*(.14*c+1.15*c*c*c*c)*(.10+.90*ao); }`;

export class Arvores {
  constructor(motor) {
    this.m = motor; this.lista = []; this.geo = []; this.uI = RECEITA.map(() => ({ value: Array.from({ length: PERTO }, () => new THREE.Vector4(0, -99, 0, 0)) })); this.uJ = RECEITA.map(() => ({ value: Array.from({ length: PERTO }, () => new THREE.Vector4()) }));
    this.u = { ...usaVale(), tFolha: { value: null }, tCasca: { value: null }, uBr: { value: 1 / 330 } }; this.ligado = false;
  }

  async carregar(imagem) {
    const [f, c] = await Promise.all(['folhas.webp', 'casca.webp'].map(imagem)); const tex = (b, r) => { const t = new THREE.Texture(b); t.flipY = false; t.wrapS = t.wrapT = r ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    this.u.tFolha.value = tex(f); this.u.tCasca.value = tex(c, true);
    for (let i = 0; i < RECEITA.length; i++) { this.geo.push(cresce(RECEITA[i], 0)); await new Promise((r) => setTimeout(r, 0)); }
    this.monta();
  }

  monta() {
    const vert = (solto) => LUZES + GLSL_RUIDO + GLSL_VALE + (solto ? LUZ : '') + `
      in vec3 position,aN; in vec4 aE,aC; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; uniform vec4 uI[${PERTO}],uJ[${PERTO}]; out vec3 vP,vN,vL,vH; out vec4 vC,vJ;
      void main(){ vec4 A=uI[gl_InstanceID],J=uJ[gl_InstanceID]; float g=J.y, c=cos(J.x),s=sin(J.x); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
        float n=smoothstep(aE.w*.80,aE.w*.80+.20,g); if(aC.z>.5){ float x=clamp((g-aE.w*.80-.10)/.16,0.,1.); n=x*(1.+.35*sin(x*3.14159)*(1.-x)); } // galho engrossa; folha estala pra fora
        ${solto ? 'vec3 q0=R*aE.xyz*A.w+A.xyz; float dq=distance(q0,uCam); if(dq<6.5) n*=aC.z>.5?smoothstep(1.6,4.6,dq-fract(aE.w*91.7+aE.x*3.1)*1.7):smoothstep(.5,2.0,dq); // perto da câmera a folha se recolhe e deixa ver' : ''}
        vec3 e=aE.xyz, p=mix(e,position,n); p.y*=mix(.55,1.,smoothstep(0.,1.,g)); p=R*p*A.w+A.xyz;
        ${solto ? `float h=max(0.,p.y-A.y), t=uTempo, r=ruido2(A.xz*.05+vec2(t*.23,-t*.17)); vec2 b=uBrisa.xy*(.35+r)*uBrisa.z*h*h*.0045+vec2(sin(t*1.1+A.x),cos(t*.9+A.z))*h*.004; if(aC.z>.5) b+=vec2(sin(t*3.3+p.x*2.+p.y*3.),cos(t*2.9+p.z*2.4))*.022*(.4+r+uBrisa.z);
        vec3 w=p-uVentoPos.xyz; float q=exp(-dot(w,w)*.075)*uVentoPos.w; b+=normalize(w.xz+1e-3)*q*.45*min(1.,h*.25)+vec2(sin(t*17.+p.y*4.),cos(t*15.+p.x*5.))*q*.10*aC.z; p.xz+=b;` : ''}
        vP=p; vN=R*aN; vC=aC; vJ=vec4(J.y,J.z,J.w,A.y); vL=vH=vec3(0); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        ${solto ? `// a luz é calculada em cada ponta da folha, não em cada pixel: a copa tem dez folhas de fundo
        vec3 V=uCam-p; float dist=length(V); V/=dist; float al=p.y-A.y, so=al<2.8?mix(solNoChao(p.xz),1.,smoothstep(0.,2.6,al)):1.; vL=luzArvore(vec3(1.),normalize(vN),V,aC.z,aC.w,so)*mix(.62,1.38,ruido2(p.xz*.35+p.y*.2))+vec3(6.,1.7,.22)*textureLod(tFogo,noVale(p.xz),2.5).r*exp(-max(0.,al)*.16)+uVentoCor*uVentoPos.w*1.6/(1.+dot(uVentoPos.xyz-p,uVentoPos.xyz-p)*.35);
        float az=exp(-dist*uBr); vL*=az; vH=brumaEm(-V.xz)*(1.-az);` : ''} }`;
    const frag = (retrato) => LUZES + GLSL_RUIDO + `
      in vec3 vP,vN,vL,vH; in vec4 vC,vJ; ${retrato ? 'layout(location=0) out vec4 o; layout(location=1) out vec4 oN;' : 'out vec4 o;'} uniform sampler2D tFolha,tCasca;
      void main(){ vec3 alb; float fo=vC.z;
        if(fo>.5){ vec4 f=texture(tFolha,vec2(vC.x,1.-vC.y)); if(f.a<.42) discard; if(vJ.y>.01&&f.a<.42+vJ.y*.62*(.5+ruido2(vP.xz*3.+vP.y*2.))) discard; alb=f.rgb*f.rgb*vec3(.60,.56,.42); ${retrato ? 'alb*=mix(.62,1.38,ruido2(vP.xz*.35+vP.y*.2));' : ''} alb=mix(alb,alb.ggg*vec3(1.15,.62,.12),vJ.y*.9); }
        else { ${retrato ? '' : 'if(!gl_FrontFacing) discard;'} vec3 b=texture(tCasca,vC.xy).rgb; alb=b*b*vec3(.86,.80,.74); alb=mix(alb,vec3(.012),smoothstep(0.,.5,vJ.y)); }
        ${retrato ? 'vec3 N=normalize(vN); if(N.z<-.2&&fo<.5) N=-N; o=vec4(sqrt(alb),1.); oN=vec4(N*.5+.5,(fo>.5?.5:0.)+clamp(vC.w,.02,.98)*.5);' : `vec3 c=alb*vL+vH; if(vJ.z>.01) c+=(alb*.8+.004)*vec3(16.,2.8,.25)*vJ.z*smoothstep(.50,.86,ruido2(vP.xz*1.6+vP.y*1.3-uTempo*1.1)*.7+ruido2(vP.zy*4.1+uTempo*2.)*.3);
        o=vec4(c,1.);`} }`;
    this.mats = RECEITA.map((R, i) => material(vert(true), frag(false), { ...this.u, uI: this.uI[i], uJ: this.uJ[i] }, { depthTest: true, depthWrite: true, side: THREE.DoubleSide }));
    this.malhas = this.geo.map((g, i) => { const m = new THREE.Mesh(g, this.mats[i]); m.frustumCulled = false; m.renderOrder = .3; m.visible = false; return m; });
    this.retrata(vert(false), frag(true));
    // longe: uma placa por árvore, com o retrato do lado certo
    const q = this.gQ = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.max = 240; this.dA = new Float32Array(this.max * 4); this.dB = new Float32Array(this.max * 4); q.setAttribute('aA', this.aA = new THREE.InstancedBufferAttribute(this.dA, 4).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('aB', this.aB = new THREE.InstancedBufferAttribute(this.dB, 4).setUsage(THREE.DynamicDrawUsage)); q.instanceCount = 0;
    const uL = { ...this.u, tRa: { value: this.ra.textures[0] }, tRb: { value: this.ra.textures[1] }, uTan: { value: .16 } }; this.uL = uL;
    this.matL = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position; in vec4 aA,aB; uniform mat4 projectionMatrix,viewMatrix; out vec3 vP; out vec2 vQ; out vec4 vB; out vec3 vF; out float vY;
      void main(){ vec3 d=uCam-aA.xyz; float az=atan(d.x,d.z); vec3 X=vec3(cos(az),0.,-sin(az)); float g=aB.y, T=aA.w*${QUADRO.toFixed(1)}, k=smoothstep(0.,1.,g); vec2 e=vec2(mix(.35,1.,k),k*(1.+.10*sin(k*3.14159)));
        vec3 p=aA.xyz+X*position.x*T*e.x+vec3(0.,position.y*T*e.y-.12,0.); float h=position.y, r=ruido2(aA.xz*.05+vec2(uTempo*.23,-uTempo*.17)); p.xz+=uBrisa.xy*(.35+r)*uBrisa.z*h*h*.45; vP=p; vY=aA.y; vQ=vec2(position.x+.5,h); float f=mod((az-aB.x)/6.2831853*8.,8.); vF=vec3(floor(f+.5),fract(f+.5),az); vB=aB; p.y*=uEspelhoY; gl_Position=g<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + LUZ + `in vec3 vP; in vec2 vQ; in vec4 vB; in vec3 vF; in float vY; out vec4 o; uniform float uBr; uniform sampler2D tRa,tRb;
      void main(){ float dc=distance(uCam,vP); float some=dc<9.?(1.-smoothstep(3.,8.5,dc))*(.15+1.1*ruido2(vP.xy*3.3+vP.z*2.9)):0.; vec2 u=vec2((mod(vF.x,8.)+clamp(vQ.x,.004,.996))/8.,(vB.z+clamp(vQ.y,.004,.996))/3.); vec4 a=texture(tRa,u); if(a.a<.40+some+vB.w*.75*(.4+ruido2(vP.xy*1.7+vP.z))) discard; // perto da câmera ela some folha por folha
        vec4 b=texture(tRb,u); a.rgb/=max(a.a,.3); b/=max(a.a,.3);
        vec3 n=b.xyz*2.-1.; float z=vF.z; vec3 N=normalize(vec3(cos(z)*n.x+sin(z)*n.z,n.y,-sin(z)*n.x+cos(z)*n.z)+vec3(0.,1e-3,0.)), V=uCam-vP; float dist=length(V); V/=dist; float fo=step(.5,b.a), ao=clamp(fract(min(b.a,.999)*2.),0.,1.);
        vec3 alb=a.rgb*a.rgb*mix(vec3(.82,.92,.90),vec3(1.30,1.10,1.0),hash1(vB.xx*7.)); alb=mix(alb,vec3(.016),smoothstep(0.,.6,vB.w)); float so=mix(solNoChao(vP.xz),1.,smoothstep(0.,3.,vP.y-vY)); vec3 c=luzArvore(alb,N,V,fo,ao,so); vec3 fg=textureLod(tFogo,noVale(vP.xz),3.).rrr; c+=alb*vec3(6.,1.7,.22)*fg*exp(-max(0.,vP.y-vY)*.12); c=mix(brumaEm(-V.xz),c,exp(-dist*uBr)); o=vec4(max(c,0.),1.); }`, uL, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.placas = new THREE.Mesh(q, this.matL); this.placas.frustumCulled = false; this.placas.renderOrder = .4; this.placas2 = new THREE.Mesh(q, this.matL); this.placas2.frustumCulled = false;
    // sombra: o retrato deitado no chão, esticado pelo sol baixo
    const gs = this.gS = new THREE.InstancedBufferGeometry(); gs.setAttribute('position', q.attributes.position); gs.setIndex(q.index); this.sA = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.sB = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage); gs.setAttribute('aA', this.sA); gs.setAttribute('aB', this.sB);
    this.matS = material(`in vec3 position; in vec4 aA,aB; uniform vec4 uViva; uniform vec3 uSolDir; uniform float uTan; out vec2 vQ; out vec4 vB; void main(){ vec2 d=normalize(-uSolDir.xz), l=vec2(-d.y,d.x); float T=aA.w*${QUADRO.toFixed(1)}*aB.y; vec2 p=aA.xz+l*position.x*T*(1.+position.y*.12)+d*(position.y*T/uTan-.2); vQ=vec2(position.x+.5,position.y); vB=aB; gl_Position=vec4((p-uViva.xy)/uViva.z*2.,0.,1.); }`,
    `in vec2 vQ; in vec4 vB; out vec4 o; uniform sampler2D tRa; void main(){ float k=floor(mod(vB.x/6.2831853*8.+4.,8.)); float a=0.; float w=.012+.05*vQ.y; for(int i=-1;i<=1;i++) a+=textureLod(tRa,vec2((k+clamp(vQ.x+float(i)*w,.01,.99))/8.,(vB.z+clamp(vQ.y,.01,.99))/3.),1.+3.*vQ.y).a; a=min(1.,a/3.*1.25)*(1.-vB.w*.6); a*=mix(.94,.62,vQ.y)*smoothstep(0.,.06,vB.y); o=vec4(vec3(1.-a),1.); }`,
    { ...usa('uViva', 'uSolDir'), tRa: uL.tRa, uTan: uL.uTan }, { transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
    const mS = new THREE.Mesh(gs, this.matS); mS.frustumCulled = false; this.cS = new THREE.Scene(); this.cS.add(mS);
  }

  // retratos: 8 lados de cada espécie, com cor, recorte, normal e sombra do miolo
  retrata(vert, frag) {
    const M = this.m, T = M.q.nome === 'baixo' ? 128 : 224, r = M.r; this.ra = M.alvo(T * 8, T * 3, { count: 2, type: THREE.UnsignedByteType, depth: true, mips: true, min: THREE.LinearMipmapLinearFilter });
    const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-QUADRO / 2, QUADRO / 2, QUADRO, 0, -30, 30), I = { value: Array.from({ length: PERTO }, () => new THREE.Vector4(0, 0, 0, 1)) }, J = { value: Array.from({ length: PERTO }, () => new THREE.Vector4(0, 1.3, 0, 0)) }, auto = r.autoClear;
    this.geo.forEach((g, e) => { g.escR = Math.min(1, QUADRO / Math.max(g.alto * 1.02, g.larg * 1.02)); }); r.autoClear = false;
    r.setRenderTarget(this.ra); r.setClearColor(0, 0); r.clear(true, true, false);
    this.geo.forEach((g, e) => { const mat = material(vert, frag, { ...this.u, uI: I, uJ: J }, { depthTest: true, depthWrite: true, side: THREE.DoubleSide }); g.instanceCount = 1; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; cena.add(m); I.value[0].set(0, 0, 0, g.escR);
      for (let k = 0; k < 8; k++) { J.value[0].x = -k / 8 * 6.2831853; mat.uniformsNeedUpdate = true; this.ra.viewport.set(k * T, e * T, T, T); r.setRenderTarget(this.ra); r.render(cena, cam); } cena.remove(m); mat.dispose(); g.instanceCount = 0; });
    this.ra.viewport.set(0, 0, T * 8, T * 3); r.autoClear = auto; r.setRenderTarget(null);
  }

  poe() { if (this.ligado) return; this.ligado = true; this.m.mundo.add(...this.malhas, this.placas); this.m.espelho.add(this.placas2); }
  tira() { if (!this.ligado) return; this.ligado = false; this.m.mundo.remove(...this.malhas, this.placas); this.m.espelho.remove(this.placas2); }
  // cada árvore: x, y, z, esc, rot, esp, g (crescimento 0..1.3), q (queimada 0..1), f (fogo 0..1)
  nova(x, y, z, esc, rot, esp, g = 0) { const a = { x, y, z, esc, rot, esp, g, q: 0, f: 0 }; this.lista.push(a); return a; }

  passo(cam) {
    const c = cam.position, d = this._d || (this._d = new V3()); cam.getWorldDirection(d); const alc = this.m.q.nome === 'baixo' ? 12 : this.m.q.nome === 'medio' ? 18 : 24, usados = RECEITA.map(() => 0); for (const a of this.lista) { const dx = a.x - c.x, dz = a.z - c.z, l = Math.hypot(dx, dz) + .01; a.d = l - 9 * Math.max(0, (dx * d.x + dz * d.z) / l) + (a.perto ? 0 : 0); }
    this.lista.sort((a, b) => a.d - b.d); const lim = this.m.q.nome === 'baixo' ? 2 : this.m.q.nome === 'medio' ? 2 : 3; let n = 0;
    for (const a of this.lista) { if (a.g <= .01) continue; const e = a.esp; if ((a.d < alc || a.f > 0) && usados[e] < lim) { const k = usados[e]++; this.uI[e].value[k].set(a.x, a.y - .1, a.z, a.esc); this.uJ[e].value[k].set(a.rot, a.g, a.q, a.f); } else if (n < this.max) { const o = n * 4, s = a.esc / this.geo[e].escR; this.dA[o] = a.x; this.dA[o + 1] = a.y; this.dA[o + 2] = a.z; this.dA[o + 3] = s; this.dB[o] = a.rot; this.dB[o + 1] = Math.min(1, a.g); this.dB[o + 2] = e; this.dB[o + 3] = a.q; n++; } }
    this.geo.forEach((g, e) => { g.instanceCount = usados[e]; this.malhas[e].visible = usados[e] > 0; }); this.gQ.instanceCount = n; this.placas.visible = this.placas2.visible = n > 0; this.aA.needsUpdate = this.aB.needsUpdate = true;
  }
  sombras(alvo, tan, vultos = []) {
    const r = this.m.r, A = this.sA.array, B = this.sB.array; let n = 0; for (const a of [...this.lista, ...vultos]) { if (a.g <= .02 || n >= this.max) continue; const o = n * 4; A[o] = a.x; A[o + 1] = a.y; A[o + 2] = a.z; A[o + 3] = a.esc / this.geo[a.esp].escR; B[o] = a.rot; B[o + 1] = Math.min(1, a.g); B[o + 2] = a.esp; B[o + 3] = a.q; n++; }
    this.gS.instanceCount = n; this.sA.needsUpdate = this.sB.needsUpdate = true; if (tan) this.uL.uTan.value = tan; r.setRenderTarget(alvo); r.setClearColor(0xffffff, 1); r.clear(true, false, false); r.setClearColor(0, 0); if (n) r.render(this.cS, this.m.quadCam); r.setRenderTarget(null);
  }
  encerra() { this.tira(); this.geo.forEach((g) => g.dispose()); this.mats.forEach((m) => m.dispose()); this.gQ.dispose(); this.gS.dispose(); this.matL.dispose(); this.matS.dispose(); this.ra.dispose(); this.u.tFolha.value.dispose(); this.u.tCasca.value.dispose(); }
}
