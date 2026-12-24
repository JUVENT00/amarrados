// frases.js — frases que se formam no ar como vapor, ficam um pouco e o vento leva. Também aparecem no espelho d'água.
import * as THREE from 'three';
import { U, usa, material, GLSL_RUIDO, limita, chega } from './comum.js';

const LARG = 2048, ALT = 256, CORPO = 74;

export class Frases {
  constructor(motor) {
    this.m = motor; this.ativa = null; this.fila = [];
    this.tela = document.createElement('canvas'); this.tela.width = LARG; this.tela.height = ALT;
    this.x = this.tela.getContext('2d', { willReadFrequently: false });
    this.tex = new THREE.CanvasTexture(this.tela); this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.generateMipmaps = true; this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 4;
    this.u = { t: { value: this.tex }, uE: { value: 0 }, uS: { value: 0 }, uCor: { value: new THREE.Vector3(1, .97, .92) }, uSombra: { value: .35 }, uSem: { value: 0 }, uP: { value: new THREE.Vector3() }, uT: { value: new THREE.Vector2(1, 1) }, uClaro: { value: 0 }, ...usa('uEspelhoY', 'uTempo') };
    this.malha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 1), material(`
      in vec3 position; in vec2 uv; uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uP; uniform vec2 uT; uniform float uEspelhoY,uTempo,uSem; out vec2 vUv;
      void main(){ vUv=uv; vec3 w=uP; vec3 X=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec2 q=position.xy*uT; q.y+=sin(position.x*5.+uTempo*.7+uSem)*uT.y*.035;
        w+=X*q.x+vec3(0,1,0)*q.y; w.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    GLSL_RUIDO + `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform float uE,uS,uSem,uSombra,uTempo,uClaro; uniform vec3 uCor;
      void main(){ vec2 q=vUv; float n=ruido2(q*vec2(15.,3.2)+uSem)*.62+ruido2(q*vec2(46.,9.)+uSem*2.)*.38;
        float e=smoothstep(0.,.34,uE*1.42-(q.x*.70+n*.38)), s=smoothstep(0.,.42,uS*1.55-(q.x*.62+n*.50));
        float solto=(1.-e)*.55+s; q.x-=solto*(.012+.05*n); q.y-=solto*(n-.42)*.42; q+=vec2(ruido2(q*vec2(60.,12.)+uTempo*.3)-.5,ruido2(q*vec2(52.,11.)-uTempo*.3+9.)-.5)*solto*vec2(.010,.10);
        vec4 c=texture(t,q,solto*1.6); float m=e*(1.-s); float a=c.r*m, h=c.g*m;
        o=vec4(uCor*(a*(1.05+uClaro*1.5)+h*.10*(1.-uClaro)),max(a*.95,min(1.,h*1.25)*uSombra)); }`, this.u,
    { transparent: true, side: THREE.DoubleSide, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 20; this.malha.visible = false;
    this.alvo = new THREE.Vector3(); this.dir = new THREE.Vector3();
  }

  async carregar(baixa) {
    try {
      const f = new FontFace('Sopro', await baixa('letra.woff2', 'arrayBuffer'), { style: 'italic', weight: '400' });
      await f.load(); document.fonts.add(f);
    } catch (e) { /* fica com a serifa do sistema */ }
  }

  pinta(txt) {
    const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.shadowColor = 'transparent';
    x.fillStyle = '#000'; x.fillRect(0, 0, LARG, ALT);
    let corpo = CORPO; const fonte = () => { x.font = `italic 400 ${corpo}px Sopro, "Cormorant Garamond", Georgia, serif`; };
    fonte(); if ('letterSpacing' in x) x.letterSpacing = '1.5px';
    const l = x.measureText(txt).width; if (l > LARG - 150) { corpo = corpo * (LARG - 150) / l; fonte(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.globalCompositeOperation = 'lighter';
    // verde: halo borrado (dá leitura contra céu claro); vermelho: a letra
    x.shadowColor = 'rgb(0,255,0)'; x.shadowBlur = 30; x.shadowOffsetX = 0; x.shadowOffsetY = LARG; x.fillStyle = '#0f0';
    x.fillText(txt, LARG / 2, ALT / 2 - LARG); x.fillText(txt, LARG / 2, ALT / 2 - LARG);
    x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; x.fillStyle = '#f00'; x.fillText(txt, LARG / 2, ALT / 2);
    x.globalCompositeOperation = 'source-over'; this.tex.needsUpdate = true;
  }

  // mostra uma frase. op: dura (s), alto (0 no horizonte .. 1 no topo), agora (corta a anterior)
  diz(txt, op = {}) {
    if (this.ativa && !op.agora) { if (this.fila.length < 1) this.fila.push([txt, op]); return; }
    this.comeca(txt, op);
  }
  comeca(txt, op) {
    this.pinta(txt);
    this.ativa = { t: 0, entra: op.entra || 2.2, dura: op.dura || 4.2, sai: op.sai || 2.6, alto: op.alto ?? .30, dist: op.dist || 13, preto: !!op.preto, novo: true };
    this.u.uSem.value = Math.random() * 50; this.u.uE.value = 0; this.u.uS.value = 0; this.malha.visible = true;
  }
  some() { if (this.ativa && this.ativa.t < this.ativa.entra + this.ativa.dura) this.ativa.t = this.ativa.entra + this.ativa.dura; }

  passo(dt, claro) {
    const a = this.ativa; if (!a) { if (this.fila.length) this.comeca(...this.fila.shift()); return; }
    a.t += dt;
    this.u.uE.value = limita(a.t / a.entra, 0, 1); this.u.uS.value = limita((a.t - a.entra - a.dura) / a.sai, 0, 1);
    if (a.t > a.entra + a.dura + a.sai) { this.ativa = null; this.malha.visible = false; return; }
    const c = this.m.camera, d = c.getWorldDirection(this.dir), D = a.dist, meia = Math.tan(c.fov * Math.PI / 360) * D, h = meia * a.alto, l = Math.hypot(d.x, d.z) || 1;
    this.alvo.set(c.position.x + d.x * D - d.x / l * d.y * h, c.position.y + d.y * D + h * l, c.position.z + d.z * D - d.z / l * d.y * h);
    const p = this.u.uP.value;
    if (a.novo) { p.copy(this.alvo); a.novo = false; } else {
      // acompanha o olhar com atraso, como algo solto no ar
      const k = p.distanceTo(this.alvo) > 14 ? 30 : 7; p.x = chega(p.x, this.alvo.x, k, dt); p.y = chega(p.y, this.alvo.y, 3, dt); p.z = chega(p.z, this.alvo.z, k, dt);
    }
    const alt = meia * 2 * .060 * ALT / CORPO; this.u.uT.value.set(alt * LARG / ALT, alt);
    this.u.uSombra.value = .18 + .46 * (claro || 0); this.u.uClaro.value = claro || 0;
  }
}
