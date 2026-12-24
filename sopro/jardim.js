// jardim.js — tudo que brota no vale: o mapa do que já nasceu, o capim que se curva quando o vento passa, as flores
// e as folhas soltas que o sopro carrega. O capim é um tapete de ladrilhos repetidos; só o que a câmera vê é desenhado.
import * as THREE from 'three';
import { U, usa, material, VERT_TELA, TRI, GLSL_RUIDO, limita, BRANCA } from './comum.js';
import { GLSL_CEU, usaCeu } from './ceu.js';
import { AMOSTRAS, LINHAS } from './vento.js';

export const VIVA = [-2, -6, 150]; // centro x, z e lado do pedaço onde as coisas brotam
const NM = 256, NS = 512, NC = 128, CAMPO = 40, CEL = 40;
export const DENSO = { baixo: .36, medio: .68, alto: 1 };

export const GLSL_VALE = `
uniform sampler2D tViva,tFogo,tSombra,tCampo,tBruma,tTerra,tLuz; uniform vec4 uViva,uTerra,uBrisa; uniform vec3 uCampo;
float chao(vec2 p){ return textureLod(tTerra,(p-uTerra.xy)/uTerra.z+.5,0.).r; }
vec2 noVale(vec2 p){ return (p-uViva.xy)/uViva.z+.5; }
vec3 brumaEm(vec2 v){ return textureLod(tBruma,normalize(v+vec2(1e-4,0.))*.46+.5,0.).rgb; }
float solNoChao(vec2 p){ return textureLod(tLuz,(p-uTerra.xy)/uTerra.z+.5,0.).r*textureLod(tSombra,noVale(p),0.).r; }
// brisa do lugar: ondas que atravessam o campo, mais o que o jogador empurra
vec2 brisa(vec2 p){ vec2 d=uBrisa.xy; float a=dot(p,d),b=dot(p,vec2(-d.y,d.x)),t=uTempo; float w=sin(a*.30-t*2.0+sin(b*.19+t*.35)*1.8)*.5+.5; w*=w*w; float q=sin(a*1.7-t*4.3+b*.9)*.5+sin(b*2.3+t*3.1)*.5;
  return d*(.08+w*.62)*uBrisa.z+(vec2(-d.y,d.x)*q*.06+d*q*.07)*(.4+uBrisa.z); }
vec2 sopra(vec2 p){ vec2 u=(p-uCampo.xy)/uCampo.z+.5, m=abs(u-.5); vec2 f=max(m.x,m.y)<.49?textureLod(tCampo,u,0.).xy:vec2(0); return brisa(p)*(1.-.55*min(1.,length(f)))+f; }
vec3 corRelva(vec2 p,float h){ float m=ruido2(p*.085+7.),m2=ruido2(p*.31+2.); vec3 a=mix(vec3(.036,.086,.014),vec3(.115,.158,.024),m*.75+m2*.25); return mix(a,vec3(.27,.215,.085),clamp(h*.55+(m2-.55)*.35,0.,.75)); }
vec3 luzRelva(vec3 alb,vec3 N,vec3 V,float t,float so){ float c=max(0.,dot(-V,uSolDir)),nl=dot(N,uSolDir)*.5+.5; vec3 sol=uSolCor*so*mix(.03,1.,t*t);
  vec3 r=alb*(sol*(.16+.62*nl*nl)+uAmbiente*vec3(.88,1.,1.08)*(.30+.95*t)*1.15+uHorizonte*(.08+.24*t)); c*=c; return r+alb*mix(vec3(.6,.9,.95),vec3(1.45,1.22,.26),smoothstep(-.1,.3,uSolCor.r-uSolCor.b))*sol*(.22*c+1.55*c*c*c); }
vec3 brasa(vec2 p,vec3 alb){ vec2 u=noVale(p); float a=textureLod(tFogo,u,1.).r, b=textureLod(tFogo,u,3.).r; float n=ruido2(p*1.9+uTempo*.25)*ruido2(p*.7-uTempo*.4); return alb*vec3(9.,2.5,.32)*(a*.30*n+b*(.9+.35*sin(uTempo*7.+p.x)*sin(uTempo*5.3+p.y*.7))); }
`;
export const usaVale = () => usa('tViva', 'tFogo', 'tSombra', 'tCampo', 'tBruma', 'tTerra', 'tLuz', 'uViva', 'uTerra', 'uBrisa', 'uCampo', 'uSolDir', 'uSolCor', 'uAmbiente', 'uHorizonte', 'uTempo', 'uCam', 'uRes', 'uVentoPos', 'uVentoCor', 'uEspelhoY');
export const LUZES = 'uniform vec3 uSolDir,uSolCor,uAmbiente,uHorizonte,uCam,uVentoCor; uniform vec4 uVentoPos; uniform vec2 uRes; uniform float uTempo,uEspelhoY;';

function sorte(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// um pedaço de chão com capim plantado, repetido lado a lado; cada cópia se embaralha sozinha
class Tapete {
  constructor(geo, mat, T, d0, d1, max) { this.T = T; this.d0 = d0; this.d1 = d1; this.g = geo; this.d = new Float32Array(max * 3); this.max = max; this.a = new THREE.InstancedBufferAttribute(this.d, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', this.a); geo.instanceCount = 0; this.malha = new THREE.Mesh(geo, mat); this.malha.frustumCulled = false; this.malha.renderOrder = .35; this.e = new THREE.Sphere(); }
  passo(cam, fr, J) {
    const T = this.T, x = cam.position.x, z = cam.position.z, i0 = Math.floor((x - this.d1) / T), i1 = Math.floor((x + this.d1) / T), j0 = Math.floor((z - this.d1) / T), j1 = Math.floor((z + this.d1) / T), r = T * .7072; let n = 0;
    for (let j = j0; j <= j1 && n < this.max; j++) for (let i = i0; i <= i1 && n < this.max; i++) { const cx = (i + .5) * T, cz = (j + .5) * T, d = Math.hypot(cx - x, cz - z); if (d - r > this.d1 || d + r < this.d0 * .78 || !J.temVerde(cx, cz, T)) continue; this.e.center.set(cx, J.terra.chao(cx, cz) + .3, cz); this.e.radius = r + 1.2; if (!fr.intersectsSphere(this.e)) continue; const o = n * 3; this.d[o] = i * T; this.d[o + 1] = j * T; this.d[o + 2] = d; n++; }
    this.g.instanceCount = n; this.malha.visible = n > 0; this.a.needsUpdate = true;
  }
}

export class Jardim {
  constructor(motor, terra, vento) {
    this.m = motor; this.terra = terra; this.vento = vento; this.manchas = []; this.novas = []; this.cel = new Float32Array(CEL * CEL); this.corpo = null; this.brisaF = .5; this.ligado = false; this.empurra = 1;
    U.uViva.value.set(...VIVA, 0);
    this.gm = motor.alvo(NM, NM, { type: THREE.UnsignedByteType, mips: true, min: THREE.LinearMipmapLinearFilter }); this.sm = motor.alvo(NS, NS, { type: THREE.UnsignedByteType });
    this.ca = motor.alvo(NC, NC); this.cb = motor.alvo(NC, NC); this.br = motor.alvo(32, 32);
    this.fogoD = new Uint8Array(64 * 64 * 4); this.fogo = new THREE.DataTexture(this.fogoD, 64, 64, THREE.RGBAFormat, THREE.UnsignedByteType); this.fogo.minFilter = THREE.LinearMipmapLinearFilter; this.fogo.magFilter = THREE.LinearFilter; this.fogo.generateMipmaps = true; this.fogo.needsUpdate = true;
    this.limpa();
    U.tViva.value = this.gm.texture; U.tSombra.value = this.sm.texture; U.tFogo.value = this.fogo; U.tBruma.value = this.br.texture; U.uBrisa.value.w = 0;
    this.monta();
  }
  limpa() { const r = this.m.r; for (const [a, c] of [[this.gm, 0], [this.sm, 0xffffff], [this.ca, 0], [this.cb, 0], [this.br, 0]]) { r.setRenderTarget(a); r.setClearColor(c, c ? 1 : 0); r.clear(true, false, false); } r.setClearColor(0, 0); r.setRenderTarget(null); this.manchas.length = 0; this.cel.fill(0); this.fogoD.fill(0); this.fogo.needsUpdate = true; }

  // ---- geometrias
  capim(T, porM, seg) {
    const n = Math.round(T * T * porM), r = sorte(97 + seg * 7), P = [], B = [], I = []; let v = 0;
    for (let i = 0; i < n; i++) { const b = [r(), r(), r(), r()]; for (let s = 0; s <= seg; s++) { const t = s / seg; for (const l of s === seg ? [0] : [-1, 1]) { P.push(l, t, 0); B.push(...b); } if (s < seg) { const a = v + s * 2; if (s === seg - 1) I.push(a, a + 1, a + 2); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } v += seg * 2 + 1; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 4)); g.setIndex(new THREE.BufferAttribute(v > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); return g;
  }
  canteiro(T, porM) { // flores: haste de 4 pontos e cabeça em leque de 9
    const n = Math.round(T * T * porM), r = sorte(311), P = [], B = [], I = []; let v = 0;
    for (let i = 0; i < n; i++) { const b = [r(), r(), r(), r()]; const poe = (x, y, z) => { P.push(x, y, z); B.push(...b); }; poe(-1, 0, 0); poe(1, 0, 0); poe(-1, .55, 0); poe(1, .55, 0); poe(0, 1, 0); I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); v += 5; poe(0, 0, 1); for (let k = 0; k < 6; k++) { poe(k / 6 * 6.2831853, 1, 1); I.push(v, v + 1 + k, v + 1 + (k + 1) % 6); } v += 7; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 4)); g.setIndex(new THREE.BufferAttribute(v > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); return g;
  }

  matCapim(defs) {
    return material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec3 position; in vec4 aB; in vec3 aT; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec4 vC;
      void main(){ vC=vec4(0); gl_Position=vec4(2.,2.,2.,1.);
        float k=hash1(aT.xy*.137+3.1); vec2 q=fract(aB.xy+vec2(k,fract(k*7.31))), p=aT.xy+q*LADRILHO; float h1=aB.z,h2=fract(aB.z*57.31+k),h3=fract(aB.w*31.7+k*3.);
        float d=distance(p,uCam.xz); float f=smoothstep(LONGE,LONGE*.74,d+h2*LONGE*.18); if(PERTO>0.) f*=smoothstep(PERTO*.76,PERTO,d+(h3-.5)*PERTO*.2); else f*=smoothstep(.26,.80,d); if(f<=0.) return;
        vec2 u=noVale(p); if(max(abs(u.x-.5),abs(u.y-.5))>.497) return; vec4 G=textureLod(tViva,u,0.),F=textureLod(tFogo,u,0.); float g=smoothstep(h2*.55,h2*.55+.40,G.r)*f; if(g<.04) return;
        float y0=chao(p); float alto=ALTO*(.50+.80*h3*h3+.25*h1)*mix(.60,1.30,ruido2(p*.07))*g*(1.-.88*F.g)*(1.-.35*smoothstep(.0,.5,F.r))*(1.-.80*F.a);
        vec2 n=vec2(cos(aB.w*56.5),sin(aB.w*56.5)), L=n*(.16+.46*h2)+sopra(p)*(1.15-.35*h3); float l=length(L); L*=1.35/(1.35+max(0.,l-.35)); l=dot(L,L);
        float t=position.y; vec3 P=vec3(p.x,y0-.04,p.y); P.xz+=L*alto*t*t*.9; P.y+=alto*t*(1.-.33*min(1.7,l)*t);
        vec3 V=uCam-P; float dist=length(V); V/=dist; vec2 sc=vec2(V.z,-V.x)/max(1e-3,length(V.xz)), s=vec2(-n.y,n.x); s*=dot(s,sc)<0.?-1.:1.; s=normalize(mix(s,sc,.62));
        float px=dist/(projectionMatrix[1][1]*uRes.y*.5), la=max(LARG*(.65+.7*h1),px*.62)*(1.-t*t*.93); P.xz+=s*position.x*la;
        vec3 N=normalize(vec3(n.x,.60,n.y)); if(dot(N.xz,V.xz)<0.) N.xz=-N.xz; vec3 alb=corRelva(p,step(.84,h1)*(.4+h2))*(.30+1.55*t*t+.35*t)*(.75+.5*h3); alb=mix(alb,alb*vec3(1.5,.62,.4)*.5,smoothstep(.15,.6,F.g)*(1.-smoothstep(.6,.95,F.g))); alb=mix(alb,vec3(.011,.010,.010),smoothstep(.45,.9,F.g)); alb=mix(alb,vec3(.10,.22,.03)*mix(.6,1.4,t),F.b);
        float so=solNoChao(p); vec3 c=luzRelva(alb,N,V,t,so)+brasa(p,alb)*(.3+t)+alb*uVentoCor*uVentoPos.w*2.2*t/(1.+dot(uVentoPos.xyz-P,uVentoPos.xyz-P)*.35);
        c=mix(brumaEm(-V.xz),c,exp(-dist*uBr)); vC=vec4(c,position.x*(1.-t)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    `in vec4 vC; out vec4 o; void main(){ o=vec4(vC.rgb*(1.08-.30*vC.w*vC.w-.10*vC.w),1.); }`, this.u, { defs, depthTest: true, depthWrite: true, side: THREE.DoubleSide });
  }

  monta() {
    const q = this.m.q, k = DENSO[q.nome], lim = q.nome === 'baixo' ? .82 : 1; this.u = { ...usaVale(), uBr: { value: 1 / 330 } };
    const def = (T, p, l, a, w) => `#define LADRILHO ${T.toFixed(1)}\n#define PERTO ${p.toFixed(1)}\n#define LONGE ${l.toFixed(1)}\n#define ALTO ${a.toFixed(3)}\n#define LARG ${w.toFixed(4)}\n`;
    const a = 10 * lim, b = 29 * lim, c = 76 * lim, w = 1 / Math.sqrt(k); this.tapetes = [
      new Tapete(this.capim(4, 74 * k, 3), this.matCapim(def(4, 0, a, .72, .0080 * w)), 4, 0, a, 48), new Tapete(this.capim(8, 19 * k, 2), this.matCapim(def(8, a, b, .74, .017 * w)), 8, a, b, 60), new Tapete(this.capim(16, 4.4 * k, 1), this.matCapim(def(16, b, c, .78, .045 * w)), 16, b, c, 60)];
    // flores
    this.matF = material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec3 position; in vec4 aB; in vec3 aT; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vC; out vec4 vQ; out vec3 vF;
      void main(){ vC=vF=vec3(0); vQ=vec4(0); gl_Position=vec4(2.,2.,2.,1.); float k=hash1(aT.xy*.211+1.7); vec2 q=fract(aB.xy+vec2(k,fract(k*7.31))), p=aT.xy+q*LADRILHO; float h=aB.z,h2=fract(aB.z*57.31+k),h3=fract(aB.w*31.7+k*3.);
        float d=distance(p,uCam.xz), f=smoothstep(LONGE,LONGE*.8,d+h2*LONGE*.12); vec2 u=noVale(p); if(f<=0.||max(abs(u.x-.5),abs(u.y-.5))>.497) return; vec4 G=textureLod(tViva,u,0.),F=textureLod(tFogo,u,0.); float g=smoothstep(h*.80,h*.80+.20,G.g)*f*(1.-F.g); if(g<.03) return;
        // cada espécie mora em roda: vizinhas parecidas
        float e=ruido2(p*.19+11.)+ (h2-.5)*.34, tipo=e<.36?0.:e<.50?1.:e<.64?2.:3.; float alto=(.40+.34*h3)*mix(.7,1.25,ruido2(p*.07))*g*(1.-.75*F.a); vec2 L=vec2(cos(aB.w*40.),sin(aB.w*40.))*.16+sopra(p)*.80; L*=1.2/(1.2+max(0.,length(L)-.3)); float t=position.z>.5?1.:position.y; vec3 P=vec3(p.x+L.x*alto*t*t,chao(p)-.03+alto*t*(1.-.3*dot(L,L)*t),p.y+L.y*alto*t*t); vec3 V=uCam-P; float dist=length(V); V/=dist; float px=dist/(projectionMatrix[1][1]*uRes.y*.5), so=solNoChao(p); vec3 alb;
        if(position.z<.5){ vec2 sc=vec2(V.z,-V.x)/max(1e-3,length(V.xz)); P.xz+=sc*position.x*max(.0045,px*.42); alb=vec3(.06,.105,.022)*(.5+.6*t); vC=luzRelva(alb,vec3(V.x,.5,V.z),V,t,so); vQ=vec4(0.,0.,-1.,0.); }
        else { float R=(tipo<.5?.052:tipo<1.5?.060:tipo<2.5?.050:.040)*(.8+.5*h2); R=max(R,px*1.15)*smoothstep(.45,1.,g); vec3 A=normalize(vec3(L.x*1.1+uSolDir.x*.25,1.,L.y*1.1+uSolDir.z*.25)+V*.85+vec3(cos(h*50.),0.,sin(h*50.))*.35), U1=normalize(cross(A,vec3(.3,.1,1.))), W=cross(A,U1); float abre=mix(1.15,(tipo>.5&&tipo<1.5)||tipo>2.5?.55:.20,smoothstep(.5,1.,g)); vec2 c=vec2(cos(position.x+h*30.),sin(position.x+h*30.))*position.y; P+=(U1*c.x+W*c.y)*R*1.16+A*(position.y*abre*R+.004);
          vQ=vec4(vec2(cos(position.x),sin(position.x))*position.y*1.16,tipo,h2); float cc=max(0.,dot(-V,uSolDir)); vF=uSolCor*so*(.20+.50*max(0.,dot(A,uSolDir)*.6+.4)+.75*cc*cc*cc)+uAmbiente*1.35+uHorizonte*.2+vec3(10.,3.,.5)*textureLod(tFogo,u,3.).r; }
        vec3 b=brumaEm(-V.xz); float a=exp(-dist*uBr); vC=mix(b,vC,a); vF=vF*a; vC=position.z>.5?b*(1.-a):vC; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    `in vec3 vC; in vec4 vQ; in vec3 vF; out vec4 o;
      void main(){ if(vQ.z<-.5){ o=vec4(vC,1.); return; } vec2 q=vQ.xy; float r=length(q), a=atan(q.y,q.x), t=vQ.z, s=vQ.w; vec3 c; float lim;
        if(t<.5){ float w=abs(fract(a*2.0690)-.5)*2.; lim=.62+.40*sqrt(max(0.,1.-w*w*1.25)); if(r>lim) discard; c=mix(vec3(.80,.78,.74),vec3(.92,.90,.88),r)*(1.-.22*w*w); float m=smoothstep(.34,.27,r); c=mix(c,vec3(.86,.50,.035)*(.65+.55*fract(sin(dot(floor(q*26.),vec2(12.9,78.2)))*437.)),m); }
        else if(t<1.5){ float w=abs(fract(a*.6366+s)-.5)*2.; lim=.80+.24*sqrt(max(0.,1.-w*w)); if(r>lim) discard; c=mix(vec3(.50,.030,.012),vec3(.78,.105,.022),r)*(1.-.25*w); c=mix(c,vec3(.018,.012,.02),smoothstep(.30,.16,r)); }
        else if(t<2.5){ float w=abs(fract(a*1.4324)-.5)*2.; lim=.50+.54*sqrt(max(0.,1.-w*w*1.1))*(.9+.1*cos(a*27.)); if(r>lim) discard; c=mix(vec3(.13,.05,.36),vec3(.13,.20,.72),r*1.1); c=mix(c,vec3(.10,.02,.16),smoothstep(.26,.16,r)); }
        else { float w=abs(fract(a*.7958)-.5)*2.; lim=.72+.32*sqrt(max(0.,1.-w*w)); if(r>lim) discard; c=mix(vec3(.80,.40,.01),vec3(.90,.62,.03),r)*(1.-.18*w); }
        o=vec4(c*vF*.92+vC,1.); }`, this.u, { defs: `#define LADRILHO 6.0\n#define LONGE ${(q.nome === 'baixo' ? 20 : q.nome === 'medio' ? 28 : 36).toFixed(1)}\n`, depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.tapetes.push(new Tapete(this.canteiro(6, 4.2 * Math.sqrt(k)), this.matF, 6, 0, q.nome === 'baixo' ? 20 : q.nome === 'medio' ? 28 : 36, 90));
    // manchas que crescem no mapa
    const g = this.gB = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.bA = new THREE.InstancedBufferAttribute(new Float32Array(256 * 4), 4).setUsage(THREE.DynamicDrawUsage); this.bB = new THREE.InstancedBufferAttribute(new Float32Array(256 * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.bA); g.setAttribute('iB', this.bB);
    this.matB = material(`in vec3 position; in vec4 iA; in vec2 iB; uniform vec4 uViva; out vec2 vQ,vW; out vec3 vI; void main(){ vQ=position.xy; vW=iA.xy+position.xy*iA.z; vI=vec3(iA.w,iB); gl_Position=vec4((vW-uViva.xy)/uViva.z*2.,0.,1.); }`, GLSL_RUIDO + `in vec2 vQ,vW; in vec3 vI; out vec4 o; uniform sampler2D tTerra,tMapa; uniform vec4 uTerra;
      void main(){ vec2 u=(vW-uTerra.xy)/uTerra.z+.5; float h=texture(tTerra,u).r; vec2 m=texture(tMapa,u).rg*2.-1.; float ny=sqrt(max(0.,1.-dot(m,m))); float ok=smoothstep(.55,1.7,h)*smoothstep(.70,.86,ny);
        float n=ruido2(vW*.33+vI.z)*.6+ruido2(vW*1.25)*.4, a=smoothstep(1.,.30,length(vQ)+(n-.5)*.62)*ok; o=vec4(a*vI.x,a*vI.y*smoothstep(.34,.62,ruido2(vW*.13+3.)*.6+n*.4),0.,1.); }`,
    { ...usa('uViva', 'tTerra', 'uTerra'), tMapa: this.terra.u.tMapa }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.mB = new THREE.Mesh(g, this.matB); this.mB.frustumCulled = false; this.cB = new THREE.Scene(); this.cB.add(this.mB);
    // campo de vento: cada ponto é uma mola que o sopro empurra e que volta balançando
    this.uC = { t: { value: null }, uDesl: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector3(0, 0, CAMPO) }, uDe: { value: new THREE.Vector4() }, uAte: { value: new THREE.Vector4() }, uDir: { value: new THREE.Vector4() }, uDt: { value: .016 } };
    this.matC = material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 uDesl; uniform vec3 uC; uniform vec4 uDe,uAte,uDir; uniform float uDt;
      void main(){ vec2 u=vUv+uDesl; vec4 s=max(abs(u.x-.5),abs(u.y-.5))<.5?texture(t,u):vec4(0); vec2 w=uC.xy+(vUv-.5)*uC.z; vec2 ab=uAte.xy-uDe.xy; float k=clamp(dot(w-uDe.xy,ab)/max(1e-4,dot(ab,ab)),0.,1.); vec2 r=w-(uDe.xy+ab*k); float R=uDir.w, g=exp(-dot(r,r)/(R*R))*uDir.z;
        vec2 e=length(r)>.01?normalize(r):vec2(0); vec2 al=uDir.xy*g*1.15+e*g*.55*smoothstep(0.,R*.7,length(r)); vec2 F=(al-s.xy)*g*70.-s.xy*(30.*(1.-min(1.,g)))-s.zw*(3.2+5.*g); s.zw+=F*uDt; s.xy+=s.zw*uDt; o=clamp(s,-9.,9.); }`, this.uC);
    // cor da distância em cada rumo (uma imagenzinha de 32 x 32 no lugar de contas em cada folha)
    this.matR = material(VERT_TELA, GLSL_CEU + `in vec2 vUv; out vec4 o; void main(){ vec2 q=(vUv-.5)/.46; q=normalize(q+1e-4); o=vec4(ceu(normalize(vec3(q.x,.035,q.y)),3.),1.); }`, usaCeu());
    // folhas e pétalas que andam com o sopro
    const n = this.nF = 34, gF = this.gF = new THREE.InstancedBufferGeometry(); { const e = [0, .10, .18, .22, .29, .38, .49, .61, .73, .83, .91, .965, .992, 1], v = [], q = []; e.forEach((u, i) => { for (const y of [-1, -.5, 0, .5, 1]) v.push(u * 2 - 1, y, 0); if (i) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a - 5; q.push(b, a, b + 1, a, a + 1, b + 1); } }); gF.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); gF.setIndex(q); } const s = new Float32Array(n * 4), r = sorte(41); for (let i = 0; i < n * 4; i++) s[i] = r(); gF.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); gF.instanceCount = 0;
    this.uF = { ...usaVale(), tTri: { value: this.vento.tr.tex }, uResto: this.vento.u.uResto, uQ: { value: 0 }, uPet: { value: .4 } };
    this.folhas = new THREE.Mesh(gF, material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec3 position; in vec4 aS; uniform sampler2D tTri; uniform float uResto,uQ,uPet; uniform mat4 projectionMatrix,viewMatrix; out vec3 vC; out vec3 vQ;
      vec4 tr(float id){ float f=id<uResto?id/max(uResto,1e-4):1.+(id-uResto)*30.; f=min(f,${AMOSTRAS - 1}.-.01); int i=int(f); return mix(texelFetch(tTri,ivec2(i,0),0),texelFetch(tTri,ivec2(min(i+1,${AMOSTRAS - 1}),0),0),fract(f)); }
      void main(){ float s=aS.x, P=2.6+3.*aS.y, ph=fract(uTempo/P+s*7.), id=.08+ph*(1.5+aS.z); vec4 c=tr(id); float a=s*40.+uTempo*(1.4+aS.w*1.6), r=.35+1.25*aS.y+ph*.5; vec3 p=c.xyz+vec3(cos(a)*r,sin(a*1.3+s*9.)*r*.62-ph*.35,sin(a)*r); p.y=max(p.y,chao(p.xz)+.12);
        float t=uTempo*(2.+3.*aS.z)+s*50.; vec3 A=normalize(vec3(cos(t),sin(t*.7),sin(t))), B=normalize(cross(A,vec3(sin(t*.6),cos(t*.8),.3))); bool pet=aS.w<uPet; float R=(pet?.050:.068)*(.7+.6*aS.z)*smoothstep(0.,.12,ph)*smoothstep(1.,.75,ph)*uQ*c.w*smoothstep(.55,1.7,distance(p,uCam));
        // folha: cabo fino, barriga e ponta; pétala: estreita no pé e redonda em cima. As duas entortadas, nenhuma lisa
        float u=position.x*.5+.5, kk=clamp((u-.17)/.83,0.,1.), w=pet?.80*pow(u,.60)*sqrt(max(0.,1.-pow(u,6.))):.54*pow(max(0.,sin(3.14159*pow(kk,.70))),.86)+.024*(1.-kk), y=position.y*w, c1=pet?.42:-.30+.5*aS.y, c2=pet?.55:.70; vQ=vec3(u,y,pet?(aS.z<.5?2.:3.):aS.z); y+=pet?0.:.05*sin(u*3.4+s*9.)*kk;
        vec3 N=cross(A,B); p+=(A*position.x+B*y+N*(c1*position.x*position.x+c2*y*y))*R; N=normalize(N-A*2.*c1*position.x-B*2.*c2*y);
        vec3 V=normalize(uCam-p); float cc=max(0.,dot(-V,uSolDir)); vec3 alb=pet?(aS.z<.5?vec3(.85,.80,.76):vec3(.80,.12,.05)):mix(vec3(.10,.17,.03),vec3(.34,.24,.05),aS.z); float so=mix(1.,solNoChao(p.xz),.7); vC=alb*(uSolCor*so*(.15+.6*abs(dot(N,uSolDir))+1.2*cc*cc*cc)+uAmbiente*1.2+uHorizonte*.25); p.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `in vec3 vC; in vec3 vQ; out vec4 o; void main(){ float m=abs(vQ.y); vec3 c=vC; if(vQ.z<1.5){ float v=vQ.x*8.-m*4.6; c*=1.-.42*smoothstep(.034,.0,m)-.20*smoothstep(.36,.5,abs(fract(v)-.5))*smoothstep(.0,.08,m); c*=.80+.42*smoothstep(.0,.42,m); } else { c*=1.-.13*sin(atan(vQ.y,vQ.x+.12)*38.); c=mix(c*(vQ.z<2.5?vec3(1.05,.92,.45):vec3(.22,.14,.18)),c,smoothstep(.08,.34,vQ.x)); } o=vec4(c,1.); }`, this.uF, { depthTest: true, depthWrite: true, side: THREE.DoubleSide })); this.folhas.frustumCulled = false; this.folhas.renderOrder = 1;
    this._passo = (dt, cam) => this.passo(dt, cam); this.fr = new THREE.Frustum(); this.mm = new THREE.Matrix4();
  }

  poe() { if (this.ligado) return; this.ligado = true; for (const t of this.tapetes) this.m.mundo.add(t.malha); this.m.ar.add(this.folhas); this.m.antes.push(this._passo); }
  tira() { if (!this.ligado) return; this.ligado = false; for (const t of this.tapetes) this.m.mundo.remove(t.malha); this.m.ar.remove(this.folhas); this.m.antes.splice(this.m.antes.indexOf(this._passo), 1); }

  // ---- brotar
  celula(x, z) { const i = Math.floor(((x - VIVA[0]) / VIVA[2] + .5) * CEL), j = Math.floor(((z - VIVA[1]) / VIVA[2] + .5) * CEL); return i < 0 || j < 0 || i >= CEL || j >= CEL ? -1 : j * CEL + i; }
  verdeEm(x, z) { const c = this.celula(x, z); return c < 0 ? 1 : this.cel[c]; }
  temVerde(x, z, T) { const p = VIVA[2] / CEL, n = Math.ceil(T / p / 2); const ci = ((x - VIVA[0]) / VIVA[2] + .5) * CEL, cj = ((z - VIVA[1]) / VIVA[2] + .5) * CEL; for (let j = Math.floor(cj - n); j <= cj + n; j++) for (let i = Math.floor(ci - n); i <= ci + n; i++) if (i >= 0 && j >= 0 && i < CEL && j < CEL && this.cel[j * CEL + i] > 0) return true; return false; }
  // uma semente pegou: a mancha se abre até o raio R em `dura` segundos
  semeia(x, z, R = 7, { flor = 1, dura = 4.5, forca = 1, ja = false } = {}) { const m = { x, z, R, flor, forca, dura, t: ja ? dura : 0, r: 0, s: Math.random() * 40 }; this.manchas.push(m); return m; }
  passaMapa(dt) {
    if (!this.manchas.length) return; const A = this.bA.array, B = this.bB.array; let n = 0; const p = VIVA[2] / CEL;
    for (let i = this.manchas.length - 1; i >= 0 && n < 256; i--) { const m = this.manchas[i]; m.t += dt; const u = limita(m.t / m.dura, 0, 1), e = 1 - (1 - u) * (1 - u); m.r = m.R * (.12 + .88 * e); A[n * 4] = m.x; A[n * 4 + 1] = m.z; A[n * 4 + 2] = m.r; A[n * 4 + 3] = m.forca * Math.min(1, .25 + u * 1.5); B[n * 2] = m.flor * limita((u - .35) / .6, 0, 1); B[n * 2 + 1] = m.s; n++;
      const c = Math.ceil(m.r / p), ci = Math.floor(((m.x - VIVA[0]) / VIVA[2] + .5) * CEL), cj = Math.floor(((m.z - VIVA[1]) / VIVA[2] + .5) * CEL); for (let j = -c; j <= c; j++) for (let k = -c; k <= c; k++) { const I = ci + k, J = cj + j; if (I < 0 || J < 0 || I >= CEL || J >= CEL) continue; const d = Math.hypot(k, j) * p; if (d < m.r + p * .5) { const o = J * CEL + I, q = d < m.r * .72 ? Math.min(1, u * 1.6 + .02) : .02; if (q > this.cel[o]) this.cel[o] = q; } }
      if (u >= 1) this.manchas.splice(i, 1); }
    this.gB.instanceCount = n; this.bA.needsUpdate = this.bB.needsUpdate = true; const r = this.m.r; r.setRenderTarget(this.gm); r.render(this.cB, this.m.quadCam);
  }
  // quanto do vale já está vivo
  coberto(centro, raio) { const p = VIVA[2] / CEL; let n = 0, s = 0; for (let j = 0; j < CEL; j++) for (let i = 0; i < CEL; i++) { const x = VIVA[0] + (i + .5) * p - VIVA[2] / 2, z = VIVA[1] + (j + .5) * p - VIVA[2] / 2; if (Math.hypot(x - centro[0], z - centro[1]) > raio || this.terra.chao(x, z) < 1) continue; n++; s += this.cel[j * CEL + i] > .5 ? 1 : 0; } return n ? s / n : 0; }

  passo(dt, cam) {
    this.passaMapa(dt); const M = this.m, v = this.vento, p = v.pos, q = CAMPO / NC, U1 = this.uC;
    // o campo acompanha o vento, sempre em passos inteiros pra não borrar
    const cx = Math.round((p.x + v.velV.x * .4) / q) * q, cz = Math.round((p.z + v.velV.z * .4) / q) * q, C = U1.uC.value; U1.uDesl.value.set((cx - C.x) / CAMPO, (cz - C.y) / CAMPO); C.set(cx, cz, CAMPO);
    const B = this.corpo; if (B) { U1.uDe.value.set(this.ax ?? B.x, this.az ?? B.z, 0, 0); if (Math.hypot(B.x - (this.ax ?? B.x), B.z - (this.az ?? B.z)) > 3) U1.uDe.value.set(B.x, B.z, 0, 0); U1.uAte.value.set(B.x, B.z, 0, 0); this.ax = B.x; this.az = B.z; U1.uDir.value.set(0, -1, B.f, .85); }
    else { const h = p.y - this.terra.chao(p.x, p.z), perto = Math.exp(-Math.max(0, h - 1.1) / 1.7) * v.presente * this.empurra, sp = Math.max(.01, Math.hypot(v.velV.x, v.velV.z)); U1.uDe.value.set(this.ax ?? p.x, this.az ?? p.z, 0, 0); if (Math.hypot(p.x - (this.ax ?? p.x), p.z - (this.az ?? p.z)) > 6) U1.uDe.value.set(p.x, p.z, 0, 0); U1.uAte.value.set(p.x, p.z, 0, 0); this.ax = p.x; this.az = p.z;
    U1.uDir.value.set(v.velV.x / sp, v.velV.z / sp, perto * limita(sp / 6, .15, 1.7), 1.7 + v.forca * 2.1); }
    U1.uDt.value = Math.min(dt, .033); U1.t.value = this.ca.texture; M.tela(this.matC, this.cb); const x = this.ca; this.ca = this.cb; this.cb = x; U.tCampo.value = this.ca.texture; U.uCampo.value.copy(C);
    U.uBrisa.value.z = this.brisaF; M.tela(this.matR, this.br);
    this.mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.mm); for (const t of this.tapetes) t.passo(cam, this.fr, this);
    this.gF.instanceCount = this.uF.uQ.value > .02 ? this.nF : 0;
  }

  encerra() { this.tira(); for (const t of this.tapetes) { t.g.dispose(); t.malha.material.dispose(); } for (const m of [this.matB, this.matC, this.matR, this.folhas.material]) m.dispose(); this.gB.dispose(); this.gF.dispose(); for (const a of [this.gm, this.sm, this.ca, this.cb, this.br]) a.dispose(); this.fogo.dispose(); for (const n of ['tViva', 'tFogo', 'tCampo', 'tBruma']) U[n].value = U.tVazia.value; U.tSombra.value = BRANCA; U.uViva.value.w = 0; }
}
