// motor.js — desenha o quadro: alvos de imagem, qualidade, resolução automática e o acabamento de cinema.
import * as THREE from 'three';
import { U, usa, material, TRI, VERT_TELA, GLSL_RUIDO, limita } from './comum.js';

export const NIVEIS = {
  baixo: { nome: 'baixo', alt: 620, esc: .74, sim: 160, simT: 44, onda: 96, po: 48, nevDiv: 5, nevN: 7, refDiv: 3.5, raios: 0, dist: 0, lente: 0, ang: 88, aneis: 64, veu: 2048, gotas: 48, nuvDiv: 4, nuvN: 14 },
  medio: { nome: 'medio', alt: 820, esc: .82, sim: 256, simT: 54, onda: 128, po: 84, nevDiv: 4, nevN: 10, refDiv: 2.6, raios: 8, dist: 1, lente: 1, ang: 128, aneis: 88, veu: 4096, gotas: 90, nuvDiv: 3, nuvN: 20 },
  alto: { nome: 'alto', alt: 1080, esc: .88, sim: 384, simT: 64, onda: 192, po: 120, nevDiv: 3, nevN: 12, refDiv: 2, raios: 10, dist: 1, lente: 1, ang: 176, aneis: 120, veu: 4096, gotas: 150, nuvDiv: 2.5, nuvN: 24 },
};

function adivinha(gl) {
  let nome = '';
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); nome = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* segue */ }
  const mem = navigator.deviceMemory || 4, nuc = navigator.hardwareConcurrency || 4;
  const movel = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
  if (/SwiftShader|llvmpipe|Basic Render/i.test(nome)) return 'baixo';
  if (!movel) return /Intel/i.test(nome) ? 'medio' : 'alto';
  if (/Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[12]\d|Mali-G[89]\d\d|Mali-G7[78]|Immortalis|Apple GPU/i.test(nome)) return mem >= 6 || /Apple/i.test(nome) ? 'alto' : 'medio';
  if (/Adreno \(TM\) [1-5]\d\d|Mali-(4|T)|Mali-G(31|51|52|57)|PowerVR/i.test(nome) || mem <= 3 || nuc <= 4) return 'baixo';
  return 'medio';
}

export class Motor {
  constructor(canvas, pedido) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    THREE.ColorManagement.enabled = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.autoClear = false;
    r.info.autoReset = false;
    const gl = r.getContext();
    this.tipo = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : null;
    // nem todo celular desenha em 32 bits; testa de verdade antes de confiar
    this.f32 = false;
    if (gl.getExtension('EXT_color_buffer_float')) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.f32 = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); r.resetState(); }
    this.auto = !pedido;
    this.q = NIVEIS[pedido] || NIVEIS[adivinha(gl)];
    this.fator = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? .9 : 1; // começa com folga e sobe se o aparelho aguentar
    this.tamanho = [1, 1];
    this.alvos = [];
    this.antes = [];   // passos fora da tela (ondas, poeira, névoa…)
    this.aoMudar = []; // avisa quem precisa refazer coisas quando muda a qualidade

    this.camera = new THREE.PerspectiveCamera(52, 2, .12, 60000);
    this.mundo = new THREE.Scene(); // água e céu
    this.ar = new THREE.Scene();    // vento, poeira, gotas, luz, frases (também aparece no espelho)
    this.tremor = new THREE.Scene(); // o que entorta a imagem, como ar quente
    this.veu = new THREE.Scene(); this.depois = null;
    this.espelho = new THREE.Scene(); // coisas sólidas que a água reflete (terra)
    this.mundo.matrixAutoUpdate = this.ar.matrixAutoUpdate = false;

    this.quad = new THREE.Mesh(TRI, null);
    this.quad.frustumCulled = false;
    this.quadCena = new THREE.Scene();
    this.quadCena.add(this.quad);
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.pos = { exp: 1, brilho: .10, raios: 0, vinheta: .42, grao: .022, preto: 1, calor: 0, pano: 0, palpebra: 1 };
    this.montaAcabamento();
    this.tempos = []; this.descanso = 0; this.tetoFator = 1;
  }

  alvo(w, h, op = {}) {
    const t = new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), {
      type: op.type || this.tipo || THREE.UnsignedByteType, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace,
      minFilter: op.min || THREE.LinearFilter, magFilter: op.mag || THREE.LinearFilter,
      wrapS: op.wrap || THREE.ClampToEdgeWrapping, wrapT: op.wrap || THREE.ClampToEdgeWrapping,
      generateMipmaps: !!op.mips, depthBuffer: !!op.depth, stencilBuffer: false, count: op.count || 1, anisotropy: op.aniso || 1,
    });
    if (op.prof) { t.depthTexture = new THREE.DepthTexture(t.width, t.height, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
    return t;
  }

  tela(mat, alvo) {
    this.quad.material = mat;
    this.r.setRenderTarget(alvo);
    this.r.render(this.quadCena, this.quadCam);
  }

  montaAcabamento() {
    const T = { value: null }, P = { value: new THREE.Vector2() };
    this.mDesce = material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float uTeto;
      vec3 le(vec2 u){ vec3 c=texture(t,u).rgb; return c*min(1.,uTeto/max(1e-3,max(c.r,max(c.g,c.b)))); } // corta o excesso sem mudar a cor do sol
      void main(){ vec3 c=le(vUv)*4.; if(!(c.r+c.g+c.b>=0.)) c=vec3(0);
        c+=le(vUv+px*vec2(1,1))+le(vUv+px*vec2(-1,1))+le(vUv+px*vec2(1,-1))+le(vUv-px);
        o=vec4(max(c*.125,0.),1.); }`, { t: T, px: P, uTeto: { value: 40 } });
    this.mSobe = material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; uniform float uPeso;
      void main(){ vec3 c=texture(t,vUv+px*vec2(-2,0)).rgb+texture(t,vUv+px*vec2(2,0)).rgb+texture(t,vUv+px*vec2(0,2)).rgb+texture(t,vUv+px*vec2(0,-2)).rgb;
        c+=2.*(texture(t,vUv+px*vec2(-1,1)).rgb+texture(t,vUv+px).rgb+texture(t,vUv+px*vec2(1,-1)).rgb+texture(t,vUv-px).rgb);
        o=vec4(c/12.,uPeso); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, uPeso: { value: .7 } },
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.uRaio = { t: { value: null }, uSolTela: { value: new THREE.Vector3() }, uAsp: { value: 2 }, uCorte: { value: 1 }, uHor: { value: new THREE.Vector3() }, uVez: { value: new THREE.Vector2() } };
    this.mRaios = null;
    this.uFim = {
      tCena: { value: null }, tBrilho: { value: null }, tRaios: { value: null }, tDist: { value: null },
      uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uPano: { value: new THREE.Vector3(.40, .43, .47) }, uAsp: { value: 2 }, uPalp: { value: 1 }, uTam: { value: new THREE.Vector2() },
      ...usa('uTempo'),
    };
    this.mFim = null;
  }

  montaFim() {
    const q = this.q;
    if (this.mFim) { this.mFim.dispose(); this.mRaios.dispose(); }
    this.mRaios = material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec3 uSolTela,uHor; uniform float uAsp,uCorte; uniform vec2 uVez;
      void main(){ vec2 d=(uSolTela.xy-vUv); float comp=length(d*vec2(uAsp,1.)); d*=uVez.x/float(N);
        vec2 p=vUv; vec3 s=vec3(0); float w=1.,tot=0.;
        for(int i=0;i<N;i++){ vec3 c=texture(t,p).rgb;
          if(uVez.y>.5){ c*=min(1.,7.*uCorte/max(1e-3,max(c.r,max(c.g,c.b)))); c=max(c-uCorte*.75*c/max(1e-3,max(c.r,max(c.g,c.b))),0.)*smoothstep(-.01,.03,dot(uHor,vec3(p*2.-1.,1.))); w=1.; }
          s+=c*w; tot+=w; w*=.90; p+=d; }
        o=vec4(s/tot*(uVez.y>.5?1.:uSolTela.z*exp(-comp*1.6)),1.); }`, this.uRaio, { defs: `#define N ${Math.max(1, q.raios)}\n` });
    this.mFim = material(VERT_TELA, GLSL_RUIDO + `
      in vec2 vUv; out vec4 o;
      uniform sampler2D tCena,tBrilho,tRaios,tDist; uniform vec4 uA,uB; uniform vec3 uPano; uniform float uAsp,uTempo,uPalp; uniform vec2 uTam;
      vec3 cv(vec3 x){ x=max(x,0.); return x*(1.36*x+.047)/(x*(1.23*x+.62)+.14); }
      vec3 filme(vec3 c){
        c=max(mat3(1.02,.015,0.,0.,.955,.03,-.01,-.015,.93)*c,0.);
        vec3 p=min(cv(c),1.); float m=max(c.r,max(c.g,c.b))+1e-6, t=min(cv(vec3(m)).r,1.);
        vec3 h=c/m*t; float k=clamp((t-.72)/.28,0.,1.); h+=(t-h)*pow(k,1.6)*.75;
        return p*.35+h*.65;
      }
      void main(){
        vec2 uv=vUv, c0=uv-.5; float r2=dot(c0*vec2(1.,1./uAsp*1.6),c0*vec2(1.,1./uAsp*1.6));
        #if DIST
          uv+=texture(tDist,vUv).rg;
        #endif
        vec3 c;
        #if LENTE
          vec2 ca=c0*r2*.010;
          c=vec3(texture(tCena,uv+ca).r,texture(tCena,uv).g,texture(tCena,uv-ca).b);
        #else
          c=texture(tCena,uv).rgb;
        #endif
        vec3 b=texture(tBrilho,uv).rgb;
        c=mix(c,b,uA.y)+b*vec3(.030,.010,.0);
        #if RAIOS
          c+=texture(tRaios,vUv).rgb*uA.z;
        #endif
        c=mix(c,uPano*(1.05-.35*uv.y),uA.w); // dentro da nuvem
        c*=uA.x*(1.-uB.x*smoothstep(.02,.42,r2));
        c=filme(c);
        float l=dot(c,vec3(.3,.59,.11));
        c=mix(c*mix(vec3(.93,.99,1.07),vec3(.99,.985,1.02),uB.w),c*mix(vec3(1.),vec3(1.035,1.,.94),uB.w),smoothstep(.02,.62,l));
        c=mix(c,c*c*(3.-2.*c),.30); c=mix(vec3(l),c,1.07);
        c=pow(max(c,0.),vec3(1./2.2));
        float g=hash1(floor(vUv*uTam)+fract(uTempo*7.13)*vec2(311.7,183.3))-.5;
        c+=g*uB.y*(1.-.55*l);
        if(uPalp<.995){ vec2 q=(vUv-.5)*2.; float ab=uPalp*1.45*(1.-.42*q.x*q.x*(1.-uPalp*.6)), y=q.y>0.?q.y:-q.y*1.25; c*=smoothstep(ab+.05+.10*uPalp,ab-.16,y); } // pálpebras
        o=vec4(c*uB.z,1.);
      }`, this.uFim, { defs: `#define DIST ${q.dist}\n#define LENTE ${q.lente}\n#define RAIOS ${q.raios ? 1 : 0}\n` });
  }

  // tamanho em pixels de CSS (já deitado)
  medir(l, a) {
    this.css = [l, a];
    const dpr = window.devicePixelRatio || 1, q = this.q;
    const alt = Math.min(q.alt, a * dpr), W = Math.round(alt * l / a), H = Math.round(alt);
    this.r.setPixelRatio(1);
    this.r.setSize(W, H, false);
    this.tamanho = [W, H];
    this.camera.aspect = l / a; this.camera.updateProjectionMatrix();
    this.uFim.uAsp.value = this.uRaio.uAsp.value = l / a;
    this.uFim.uTam.value.set(W, H);
    this.refazAlvos();
  }

  refazAlvos() {
    const q = this.q, [W, H] = this.tamanho, s = q.esc * this.fator, w = Math.round(W * s), h = Math.round(H * s);
    for (const a of this.alvos) a.dispose();
    this.alvos = [];
    const novo = (...x) => { const t = this.alvo(...x); this.alvos.push(t); return t; };
    this.aMundo = novo(w, h, { depth: true, prof: true });
    this.aReflexo = novo(W / q.refDiv, H / q.refDiv, { mips: true, min: THREE.LinearMipmapLinearFilter, depth: true });
    this.aNevoa = novo(W / q.nevDiv, H / q.nevDiv); this.aNevoa2 = novo(W / q.nevDiv, H / q.nevDiv);
    if (q.dist) this.aDist = novo(W / 4, H / 4);
    this.aDesce = [];
    let bw = w / 2, bh = h / 2;
    for (let i = 0; i < 6 && bh > 6; i++) { this.aDesce.push(novo(bw, bh)); bw /= 2; bh /= 2; }
    if (q.raios) { this.aRaios = novo(W / 4, H / 4); this.aRaiosA = novo(W / 4, H / 4); }
    U.uRes.value.set(w, h);
    this.interno = [w, h];
  }

  mudaQualidade(nome, manual) {
    this.q = NIVEIS[nome]; this.fator = 1; this.tetoFator = 1;
    if (manual) this.auto = false;
    this.montaFim();
    this.medir(...this.css);
    for (const f of this.aoMudar) f(this.q);
  }

  // altura da direção do olhar em cada ponto da tela: dot(uHor, (x, y, 1)) > 0 é céu
  linhaHorizonte() {
    const c = this.camera, e = c.matrixWorld.elements, p = c.projectionMatrix.elements, v = this._h || (this._h = new THREE.Vector3());
    return v.set(e[1] / p[0], e[5] / p[5], -e[9]);
  }

  // mede o ritmo e ajusta a resolução sozinho pra segurar 60 quadros
  ritmo(ms) {
    if (ms > 250) return;
    this.tempos.push(ms);
    if (this.tempos.length < 50) return;
    const m = this.tempos.sort((a, b) => a - b).slice(5, 45).reduce((a, b) => a + b) / 40;
    this.tempos.length = 0; this.media = m; if (this.aoMedir) this.aoMedir(1000 / m);
    if (this.descanso-- > 0) return;
    if (m > 19.5) {
      if (this.fator > .62) { this.tetoFator = this.fator - .05; this.fator = limita(this.fator - (m > 26 ? .2 : .1), .6, 1); this.descanso = 1; this.refazAlvos(); }
      else if (this.auto && this.q.nome !== 'baixo') { this.mudaQualidade(this.q.nome === 'alto' ? 'medio' : 'baixo'); this.descanso = 3; }
    } else if (m < 17.4 && this.fator < Math.min(1, this.tetoFator) - .04) { this.fator = Math.min(this.tetoFator, this.fator + .1); this.descanso = 8; this.refazAlvos(); }
  }

  quadro(dt) {
    const r = this.r, cam = this.camera, P = this.pos, q = this.q;
    r.info.reset();
    cam.updateMatrixWorld();
    cam.getWorldPosition(U.uCam.value);
    for (const f of this.antes) f(dt, cam);

    // o que vive no ar, visto pelo espelho
    U.uEspelhoY.value = -1;
    r.setRenderTarget(this.aReflexo); r.setClearColor(0, 0); r.clear(true, true, false);
    if (this.espelho.children.length) r.render(this.espelho, cam);
    r.render(this.ar, cam);
    U.uEspelhoY.value = 1;

    if (q.dist) { r.setRenderTarget(this.aDist); r.clear(true, false, false); r.render(this.tremor, cam); }

    r.setRenderTarget(this.aMundo); r.clear(true, true, false);
    r.render(this.mundo, cam);
    if (this.depois) { this.depois(cam); r.setRenderTarget(this.aMundo); r.render(this.veu, cam); } // no vale a névoa sabe a que distância está cada coisa
    r.render(this.ar, cam);

    // brilho que vaza da luz
    let ant = this.aMundo;
    const D = this.aDesce, mD = this.mDesce.uniforms, mS = this.mSobe.uniforms;
    for (let i = 0; i < D.length; i++) { mD.t.value = ant.texture; mD.px.value.set(1 / ant.width, 1 / ant.height); this.tela(this.mDesce, D[i]); ant = D[i]; }
    for (let i = D.length - 1; i > 0; i--) { mS.t.value = D[i].texture; mS.px.value.set(.5 / D[i].width, .5 / D[i].height); mS.uPeso.value = .66; this.tela(this.mSobe, D[i - 1]); }

    // raios de sol
    const s = this.uRaio.uSolTela.value;
    s.copy(U.uSolDir.value).multiplyScalar(1000).add(cam.position).project(cam);
    const frente = s.z < 1 && s.z > -1 && U.uSolDir.value.dot(cam.getWorldDirection(this._d || (this._d = new THREE.Vector3()))) > 0;
    s.set(s.x * .5 + .5, s.y * .5 + .5, frente ? limita(1.6 - Math.max(Math.abs(s.x), Math.abs(s.y)), 0, 1) : 0);
    if (q.raios) {
      if (P.raios > .001 && s.z > 0) { this.uRaio.t.value = D[Math.min(2, D.length - 1)].texture; this.uRaio.uHor.value.copy(this.linhaHorizonte()); this.uRaio.uCorte.value = 1 / Math.max(.05, P.exp); this.uRaio.uVez.value.set(1 / q.raios, 1); this.tela(this.mRaios, this.aRaiosA); this.uRaio.t.value = this.aRaiosA.texture; this.uRaio.uVez.value.set(1, 0); this.tela(this.mRaios, this.aRaios); }
      else { r.setRenderTarget(this.aRaios); r.clear(true, false, false); }
    }

    const F = this.uFim;
    F.tCena.value = this.aMundo.texture; F.tBrilho.value = D[0].texture;
    F.tRaios.value = q.raios ? this.aRaios.texture : null; F.tDist.value = q.dist ? this.aDist.texture : null;
    F.uA.value.set(P.exp, P.brilho, P.raios, P.pano); F.uB.value.set(P.vinheta, P.grao, P.preto, P.calor); F.uPalp.value = P.palpebra;
    this.tela(this.mFim, null);
  }
}
