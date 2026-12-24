// ceu.js — cor do céu calculada antes (espalhamento da luz no ar) + véus e névoa pintados em volume.
import * as THREE from 'three';
import { U, usa, material, TRI, limita, mistura } from './comum.js';

const NA = 64, NE = 48, NS = 16;
const SOIS = [-14, -11, -9, -7.5, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3.5, 5.5, 8.5];
// cor do sol visto do chão em cada altura (vermelho, verde, azul)
const SOL_T = [[-1, .012, .0006, 0], [0, .0355, .0040, .0001], [1, .1649, .0330, .0014], [2, .2717, .0760, .0070],
  [3.5, .4009, .1560, .0270], [5.5, .5236, .2600, .0760], [8.5, .6405, .3900, .1700]];

export const GLSL_CEU = `
uniform sampler3D tAtm; uniform sampler2D tVeu;
uniform vec3 uSolDir,uVeuSol,uVeuAmb,uBancoSol,uBancoAmb; uniform vec4 uCeu,uNublado; uniform float uTempo,uSolAz;
vec3 esfria(vec3 c){ float l=dot(c,vec3(.34,.50,.16)); return mix(c,l*vec3(.70,.87,1.10),uCeu.z); }
// contas de ângulo aproximadas (erro menor que um centésimo de grau): o céu é lido em todo ponto da tela
float altura(float y){ y=clamp(y,0.,1.); return PI*.5-sqrt(1.-y)*(1.5707288+y*(-.2121144+y*(.0742610-y*.0187293))); }
float volta(float y,float x){ vec2 a=abs(vec2(x,y)); float m=min(a.x,a.y)/max(max(a.x,a.y),1e-6),s=m*m; float r=((-.0464964749*s+.15931422)*s-.327622764)*s*m+m;
  if(a.y>a.x) r=1.57079637-r; if(x<0.) r=PI-r; return y<0.?-r:r; }
vec3 corAr(float e,float az){ e=sqrt(e*e+.00045); az=abs(az-uSolAz); az=min(az,2.*PI-az);
  vec2 q=vec2(sqrt(az/PI),sqrt(e/(PI*.5)));
  return texture(tAtm,vec3(q*vec2(63./64.,47./48.)+vec2(.5/64.,.5/48.),uCeu.x)).rgb*uCeu.y+vec3(.034,.044,.064)*uCeu.y*exp(-e*2.4); }
vec3 mapaVeu(float e,float az,float lod){
  vec2 uv=vec2(az/(2.*PI)+.5,sqrt(sqrt(e*e+.00030)/(PI*.5))); float t=uTempo*.021;
  uv+=vec2(sin(uv.y*11.+t*1.3+sin(uv.x*19.+t)*1.1)*.0042,sin(uv.x*23.-t*1.1+uv.y*7.)*.0036)*smoothstep(.05,.45,uv.y);
  vec3 m=textureLod(tVeu,uv,lod).rgb; return m*m; }
vec3 veuMapa(vec3 d,float lod){ return mapaVeu(altura(d.y),volta(d.x,-d.z),lod); }
vec3 ceu(vec3 d,float lod){
  float e=altura(d.y), az=volta(d.x,-d.z); vec3 bg=corAr(e,az), m=mapaVeu(e,az,lod);
  float c=dot(d,uSolDir), g=1.5184-1.44*c; // Henyey-Greenstein g=.72
  float fase=.4816/(g*sqrt(g));
  float veu=m.r*uCeu.w;
  vec3 col=bg*(1.-.45*veu)+(uVeuSol*(.10+.055*fase)+uVeuAmb)*veu*1.15;
  col=mix(col,uBancoSol*m.g+uBancoAmb,m.b);
  if(uNublado.w>0.){ // teto de temporal: panos escuros que o sol baixo acende por baixo
    vec2 p=d.xz/(d.y+.16); float n=textureLod(tVeu,p*vec2(.021,.043)+vec2(uTempo*.0012,.31),lod*.6+1.5).r, n2=n; if(lod<.5) n2=textureLod(tVeu,p.yx*vec2(.047,.09)+.13,1.).r; n=sqrt(n)*.62+sqrt(n2)*.38;
    float cob=uNublado.w*smoothstep(-.02,.20,d.y+n*.10-.03); vec3 nb=uNublado.rgb*(.42+1.15*n)+uBancoSol*(.10+.30*smoothstep(.45,.75,n))*exp(-d.y*5.)*(.6-.4*c); col=mix(col,nb,cob*.94); }
  col.g-=max(0.,col.g-(col.r+col.b)*.5)*.62; // sem isso, laranja com azul vira verde-oliva perto do horizonte
  return esfria(col);
}
`;
export const usaCeu = () => usa('tAtm', 'tVeu', 'uSolDir', 'uVeuSol', 'uVeuAmb', 'uBancoSol', 'uBancoAmb', 'uCeu', 'uTempo', 'uSolAz', 'uNublado');

function deMeio(h) { // half float -> número
  const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023;
  return e === 0 ? s * f * 5.960464477539063e-8 : e === 31 ? 65504 * s : s * Math.pow(2, e - 15) * (1 + f / 1024);
}

export class Ceu {
  constructor(motor) {
    this.motor = motor;
    this.estado = { sol: -13, brilho: 0.3, frio: 1, veu: 1, solForca: 0, azimute: 0, nublado: 0, lua: 0, luaAlt: 12, estrelas: 0 };
    this.uNoite = { value: new THREE.Vector2() };
    this.malha = new THREE.Mesh(TRI, material(`
      in vec3 position; uniform mat4 uInvPV; uniform vec3 uCam; out vec3 vDir;
      void main(){ vec4 a=uInvPV*vec4(position.xy,1.,1.); vDir=a.xyz/a.w-uCam; gl_Position=vec4(position.xy,1.,1.); }`,
    GLSL_CEU + `
      in vec3 vDir; out vec4 o; uniform vec3 uSolCor; uniform vec2 uNoite; float h3(vec3 p){ p=fract(p*vec3(.1031,.1130,.0973)); p+=dot(p,p.yzx+33.3); return fract((p.x+p.y)*p.z); }
      void main(){
        vec3 d=normalize(vDir); d.y=abs(d.y);
        vec3 c=ceu(d,0.);
        // disco do sol: borda macia, meio coberto pela névoa do horizonte
        vec2 q=vec2(length(d.xz-uSolDir.xz*length(d.xz)/max(length(uSolDir.xz),1e-4)),(d.y-uSolDir.y)*1.07);
        float r=length(q);
        if(r<.14){
          vec3 m=veuMapa(d,1.); float ab=exp(-m.b*2.2)*(1.-.5*m.r*uCeu.w);
          float disco=smoothstep(.0172,.0140,r), borda=sqrt(max(0.,1.-r*r/(.0172*.0172)));
          if(uNoite.y>.5){ float m1=textureLod(tVeu,vec2(.31,.42)+q*7.,0.).r; c=mix(c,vec3(.62,.70,.80)*(.55+.75*sqrt(m1))*(.4+.6*borda)*2.2*max(uSolCor.b,.25),smoothstep(.0215,.0195,r)*ab*clamp(uSolCor.b*2.6,0.,1.)); c+=uSolCor*.35*exp(-r*30.)*ab; }
          else c+=uSolCor*(disco*(.45+.55*borda)*30.*ab+.75*exp(-r*38.)*ab);
        }
        if(uNoite.x>.003&&d.y>.02){ // estrelas: poucas, de tamanhos diferentes, piscando devagar
          vec3 p=d*46., i=floor(p), f=fract(p)-.5; float h=h3(i); if(h>.80){ vec3 of=(vec3(h3(i+7.),h3(i+13.),h3(i+29.))-.5)*.7; float g=length(f-of), b=pow(fract(h*91.7),5.); float s=smoothstep(.055+.05*b,.0,g)*(.25+2.4*b)*(.75+.25*sin(uTempo*(1.+3.*fract(h*37.))+h*90.)); c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.70),step(.7,fract(h*53.)))*s*uNoite.x*.30*smoothstep(.02,.25,d.y)*(1.-min(1.,veuMapa(d,2.).b*1.4)); }
          vec3 p2=d*120., i2=floor(p2); float k2=h3(i2+3.); if(k2>.90) c+=vec3(.6,.7,.9)*smoothstep(.16,.0,length(fract(p2)-.5))*uNoite.x*.035*fract(k2*77.)*smoothstep(.02,.3,d.y); }
        o=vec4(c,1.);
      }`,
    { ...usaCeu(), ...usa('uCam', 'uSolCor'), uNoite: this.uNoite, uInvPV: { value: new THREE.Matrix4() } },
    { depthTest: true, depthFunc: THREE.LessEqualDepth }));
    this.malha.frustumCulled = false;
    this.malha.renderOrder = 2;
  }

  async carregar(baixa) {
    const [cor, veu] = await Promise.all([
      baixa('ceu-cor.txt', 'text'), baixa('ceu-veu.webp', 'blob')]);
    const cru = atob(cor.trim()), by = new Uint8Array(cru.length); for (let i = 0; i < by.length; i++) by[i] = cru.charCodeAt(i);
    const h = new Uint16Array(by.buffer);
    const n = NA * NE * NS, px = new Uint16Array(n * 4);
    this.lut = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) { px[i * 4 + c] = h[i * 3 + c]; this.lut[i * 3 + c] = deMeio(h[i * 3 + c]); }
      px[i * 4 + 3] = 15360;
    }
    const t = new THREE.Data3DTexture(px, NA, NE, NS);
    t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    t.unpackAlignment = 1; t.needsUpdate = true;
    U.tAtm.value = t;
    this.veuBlob = veu;
    await this.refazer(this.motor.q);
    this.definir({});
  }

  async refazer(q) {
    if (!this.veuBlob || this.veuLarg === q.veu) return;
    this.veuLarg = q.veu;
    const op = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
    if (q.veu < 4096) Object.assign(op, { resizeWidth: q.veu, resizeHeight: q.veu / 4, resizeQuality: 'high' });
    let bmp;
    try { bmp = await createImageBitmap(this.veuBlob, op); } catch (e) { bmp = await createImageBitmap(this.veuBlob); }
    const t = new THREE.Texture(bmp);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.flipY = false; t.needsUpdate = true;
    const velho = U.tVeu.value;
    U.tVeu.value = t;
    if (velho) velho.dispose();
  }

  // cor do céu (sem véus) numa direção: altura em graus, distância do sol em radianos
  olha(alt, az, w, saida) {
    const x = Math.sqrt(az / Math.PI) * (NA - 1), y = Math.sqrt(alt / 90) * (NE - 1), z = limita(w * NS - .5, 0, NS - 1.001);
    const i = Math.min(NA - 2, x | 0), j = Math.min(NE - 2, y | 0), k = z | 0, a = x - i, b = y - j, c = z - k, L = this.lut;
    for (let n = 0; n < 3; n++) {
      const g = (I, J, K) => L[((K * NE + J) * NA + I) * 3 + n];
      saida[n] = mistura(
        mistura(mistura(g(i, j, k), g(i + 1, j, k), a), mistura(g(i, j + 1, k), g(i + 1, j + 1, k), a), b),
        mistura(mistura(g(i, j, k + 1), g(i + 1, j, k + 1), a), mistura(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), a), b), c);
    }
    return saida;
  }

  // muda a hora do mundo: sol (graus), brilho, frio (1 = sem cor), véu
  definir(novo) {
    const e = Object.assign(this.estado, novo);
    let k = 0; while (k < NS - 2 && e.sol > SOIS[k + 1]) k++;
    const f = limita((e.sol - SOIS[k]) / (SOIS[k + 1] - SOIS[k]), 0, 1);
    const w = (k + f + .5) / NS;
    U.uCeu.value.set(w, e.brilho, e.frio, e.veu);
    const s = e.sol * Math.PI / 180;
    U.uSolAz.value = Math.atan2(Math.sin(e.azimute), Math.cos(e.azimute));
    U.uSolDir.value.set(Math.sin(e.azimute) * Math.cos(s), Math.sin(s), -Math.cos(e.azimute) * Math.cos(s));

    const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], D = [0, 0, 0], b = e.brilho;
    this.olha(3, .02, w, A); this.olha(35, 2, w, B); this.olha(8, 1.5, w, C); this.olha(1.2, 1, w, D);
    const amb = [0, 1, 2].map((n) => (B[n] * .6 + C[n] * .4) * b);
    U.uVeuSol.value.fromArray(A).multiplyScalar(b);
    U.uVeuAmb.value.fromArray(amb).multiplyScalar(.9);
    U.uBancoSol.value.fromArray(A).multiplyScalar(b * .74);
    U.uBancoAmb.value.set(amb[0] * .75 + D[0] * b * .25, amb[1] * .75 + D[1] * b * .25, amb[2] * .75 + D[2] * b * .25);
    const frio = (v) => { const l = v.x * .34 + v.y * .5 + v.z * .16; v.set(mistura(v.x, l * .70, e.frio), mistura(v.y, l * .87, e.frio), mistura(v.z, l * 1.10, e.frio)); };
    U.uAmbiente.value.fromArray(amb); frio(U.uAmbiente.value);
    { const m = (amb[0] * .34 + amb[1] * .5 + amb[2] * .16); U.uNublado.value.set(m * .62, m * .78, m * 1.02, e.nublado); }
    U.uHorizonte.value.set(A[0] * .5 + D[0] * .5, A[1] * .5 + D[1] * .5, A[2] * .5 + D[2] * .5).multiplyScalar(b); frio(U.uHorizonte.value);

    let i = 0; while (i < SOL_T.length - 2 && e.sol > SOL_T[i + 1][0]) i++;
    const g = limita((e.sol - SOL_T[i][0]) / (SOL_T[i + 1][0] - SOL_T[i][0]), 0, 1), P = SOL_T[i], Q = SOL_T[i + 1];
    const acima = limita((e.sol + 1.2) / 1.6, 0, 1) * e.solForca;
    U.uSolCor.value.set(mistura(P[1], Q[1], g), mistura(P[2], Q[2], g), mistura(P[3], Q[3], g)).multiplyScalar(acima * 6);
    // de noite quem clareia é a lua: toma o lugar do sol em tudo que recebe luz
    if (e.lua > .001) { const a = e.luaAlt * Math.PI / 180; U.uSolDir.value.set(.12 * Math.cos(a), Math.sin(a), -Math.cos(a)).normalize(); U.uSolCor.value.set(.40, .56, .86).multiplyScalar(e.lua); } this.uNoite.value.set(e.estrelas, e.lua > .001 ? 1 : 0);
  }

  antes(camera) {
    const m = this.malha.material.uniforms.uInvPV.value;
    m.copy(camera.projectionMatrix).multiply(camera.matrixWorldInverse).invert();
  }
}
