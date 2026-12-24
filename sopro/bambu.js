// bambu.js — o corredor de bambus do lado do campo. Colmos que se curvam quando o sopro passa e devolvem uma nota: é a flauta do vale.
import * as THREE from 'three';
import { material, GLSL_RUIDO, limita, suave } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

// touceiras dos dois lados de uma passagem: x, z, quantos colmos, altura
export const TOUCEIRAS = [[-28.6, -8.4, 17, 9.2], [-30.0, -.4, 20, 10.2], [-26.9, 6.6, 18, 9.6], [-21.6, 11.2, 15, 8.8], [-20.2, -4.0, 14, 8.6], [-18.4, 1.2, 15, 9.0]];
const MAX = TOUCEIRAS.length;

// a mesma curva pro colmo e pras folhas: sobe reto, verga na ponta e balança
const CURVA = `
uniform vec2 uG[${MAX}];
vec2 campo(vec2 p){ vec2 u=(p-uCampo.xy)/uCampo.z+.5, m=abs(u-.5); return max(m.x,m.y)<.49?textureLod(tCampo,u,0.).xy:vec2(0); }
vec3 colmo(vec4 A,vec4 B,float t,float g){ float s=fract(B.w), H=A.w*g, h=H*t; vec2 d=vec2(cos(B.x),sin(B.x)); vec3 p=vec3(A.x,A.y,A.z); p.xz+=d*B.y*H*pow(t,2.6); p.y+=h*(1.-.42*B.y*t*t*t);
  float k=h*h*.0062, r=ruido2(A.xz*.07+vec2(uTempo*.23,-uTempo*.17)); vec2 b=uBrisa.xy*(.30+r)*uBrisa.z*k+vec2(sin(uTempo*(1.05+.4*s)+s*40.),cos(uTempo*(.9+.3*s)+s*23.))*k*.16+campo(A.xz)*k*1.9;
  vec3 w=p-uVentoPos.xyz; float q=exp(-dot(w,w)*.10)*uVentoPos.w; b+=normalize(w.xz+1e-3)*q*.55*min(1.,h*.22); p.xz+=b; p.y-=dot(b,b)*.5/max(1.,h); return p; }`;

export class Bambu {
  constructor(motor, vale) { this.m = motor; this.v = vale; this.lista = []; this.ligado = false; this.fT = 0; this.nota = 3; this.bT = 0; }

  monta() {
    let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, q = this.m.q.nome, T = this.v.terra, col = [], fol = []; this.u = { ...usaVale(), uG: { value: TOUCEIRAS.map(() => new THREE.Vector2(0, 0)) }, uBr: { value: 1 / 330 }, uFo: { value: 1 } };
    TOUCEIRAS.forEach(([x, z, n, H], i) => {
      this.lista.push({ x, z, y: T.chao(x, z), r: 1.5, H, g: 0, i });
      for (let k = 0; k < n; k++) {
        const a = r() * 6.283, d = 1.75 * Math.sqrt((k + .5) / n), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, A = [cx, T.chao(cx, cz) - .06, cz, H * (.62 + .42 * r() + .06 * (1 - d))], B = [a + (r() - .5) * 1.3, .10 + .24 * r() + .07 * d, .030 + .021 * r(), i + .02 + r() * .96]; col.push(A.concat(B));
        const m = 20 + Math.floor(r() * 5); for (let j = 0; j < m; j++) { const t = .30 + .70 * Math.pow((j + r() * .8) / m, .80); fol.push(A.concat(B, [Math.min(.995, t), r() * 6.283, .75 + .5 * r(), r()])); }
      }
    });
    for (let i = fol.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = fol[i]; fol[i] = fol[j]; fol[j] = t; } // embaralhadas: de longe basta desenhar um pedaço
    this.nF = Math.round(fol.length * { baixo: .42, medio: .70, alto: 1 }[q]);
    const inst = (g, dados, nomes) => nomes.forEach((nome, k) => { const a = new Float32Array(dados.length * 4); dados.forEach((d, i) => { for (let c = 0; c < 4; c++) a[i * 4 + c] = d[k * 4 + c]; }); g.setAttribute(nome, new THREE.InstancedBufferAttribute(a, 4)); });
    // colmo: tubo de 6 lados que afina
    const L = 6, S = q === 'baixo' ? 9 : 12, P = [], I = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= L; j++) P.push(j / L, i / S, 0); for (let i = 0; i < S; i++) for (let j = 0; j < L; j++) { const a = i * (L + 1) + j; I.push(a, a + 1, a + L + 1, a + 1, a + L + 2, a + L + 1); }
    const gc = this.gC = new THREE.InstancedBufferGeometry(); gc.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); gc.setIndex(I); inst(gc, col, ['aA', 'aB']); gc.instanceCount = col.length;
    this.matC = material(LUZES + GLSL_RUIDO + GLSL_VALE + CURVA + `
      in vec3 position; in vec4 aA,aB; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vP,vN; out vec4 vC;
      void main(){ int i=int(aB.w); float s=fract(aB.w), g=smoothstep(s*.45,s*.45+.62,uG[i].x), t=position.y; vec3 p=colmo(aA,aB,t,g), p2=colmo(aA,aB,t+.02,g); vec3 T=normalize(p2-p+vec3(0.,1e-4,0.)), X=normalize(cross(T,vec3(0.,0.,1.))), Z=cross(X,T); float a=position.x*6.2831853;
        float h=aA.w*g*t, k=fract(h/.33+s*7.), no=1.+.16*smoothstep(.07,.0,min(k,1.-k)); float R=aB.z*mix(1.,.22,pow(t,1.3))*no*smoothstep(0.,.12,g)*smoothstep(.35,1.4,distance(p,uCam)); vec3 n=X*cos(a)+Z*sin(a); vP=p+n*R; vN=n; vC=vec4(h,s,t,k); gl_Position=g<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 vP,vN; in vec4 vC; out vec4 o; uniform float uBr;
      void main(){ vec3 N=normalize(vN), V=uCam-vP; float d=length(V); V/=d; float k=vC.w, m=min(k,1.-k); vec3 alb=mix(vec3(.085,.170,.028),vec3(.27,.235,.060),clamp(vC.y*1.25-.35+vC.z*.25,0.,1.)); alb*=.78+.44*ruido2(vec2(vC.x*1.7+vC.y*30.,atan(N.x,N.z)*1.6));
        alb=mix(alb,vec3(.42,.44,.34),smoothstep(.17,.03,k)*.55); alb*=mix(.32,1.,smoothstep(.0,.030,m)); alb*=mix(.55,1.,smoothstep(0.,1.3,vC.x)); // anel claro embaixo de cada nó, risco escuro no nó
        float so=mix(solNoChao(vP.xz),1.,smoothstep(0.,5.,vC.x)), nl=dot(N,uSolDir), c=max(0.,dot(-V,uSolDir)); vec3 H=normalize(V+uSolDir); float ao=mix(.42,1.,smoothstep(.2,4.,vC.x));
        vec3 r=alb*(uSolCor*so*(max(0.,nl)*.95+.10*max(0.,.5+nl*.5))+uAmbiente*1.35*ao*(.62+.38*N.y)+uHorizonte*.40*ao)+uSolCor*so*(pow(max(0.,dot(N,H)),46.)*.16*step(0.,nl)+pow(1.-max(0.,dot(N,V)),4.)*c*.12);
        r+=alb*uVentoCor*uVentoPos.w*1.8/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*.35); r+=alb*vec3(6.,1.7,.22)*textureLod(tFogo,noVale(vP.xz),2.5).r; o=vec4(mix(brumaEm(-V.xz),r,exp(-d*uBr)),1.); }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    // folhagem: cada raminho é uma haste fina com nove folhas compridas que pendem dos dois lados
    const F = 10, Pf = [], If = []; for (let f = 0; f < F; f++) { const a = f * 4; Pf.push(0, 0, f, .36, -1, f, .36, 1, f, 1, 0, f); If.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const gf = this.gF = new THREE.InstancedBufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Pf), 3)); gf.setIndex(If); inst(gf, fol, ['aA', 'aB', 'aC']); gf.instanceCount = this.nF;
    this.matF = material(LUZES + GLSL_RUIDO + GLSL_VALE + CURVA + `
      in vec3 position; in vec4 aA,aB,aC; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr,uFo; out vec3 vL,vH,vA; out vec2 vQ;
      void main(){ int i=int(aB.w); float s=fract(aB.w), gg=uG[i].x, g=smoothstep(s*.45,s*.45+.62,gg), n=smoothstep(.55+.35*aC.w,.85+.45*aC.w,gg); vec3 c=colmo(aA,aB,aC.x,g); float f=position.z, h1=fract(sin(f*12.9898+aC.w*78.233)*43758.5453), h2=fract(sin(f*39.346+aC.w*11.135)*24634.634), h3=fract(h1*7.31+h2*3.7);
        float dc=distance(c,uCam); n*=smoothstep(.9,3.4,dc-aC.w*.8); vL=vH=vA=vec3(0); vQ=vec2(0); if(n<.02||g<.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vec3 O=vec3(cos(aC.y),0.,sin(aC.y)), La=vec3(-O.z,0.,O.x); float haste=step(f,.5), tw=(.62+.55*aC.w)*aC.z*(1.25-.72*aC.x)*n, k=haste>.5?position.x:.24+.76*(f-.4)/9., la=mod(f,2.)*2.-1.; vec3 b=c+O*tw*k+vec3(0.,tw*(.34*k-.52*k*k),0.)+La*tw*.16*sin(k*2.6+aC.w*9.); // onde a folha prende na haste
        float w0=uTempo*(2.1+h1*1.6)+h2*20.; vec2 cp=campo(aA.xz); float ag=uBrisa.z*.6+length(cp)*1.4+uVentoPos.w*exp(-dot(b-uVentoPos.xyz,b-uVentoPos.xyz)*.12)*2.2; vec3 D=normalize(O*(.45+.45*h2)+La*la*(.40+.75*h1)+vec3(0.,-.30-.75*h3,0.)+vec3(uBrisa.x,0.,uBrisa.y)*.35*uBrisa.z+vec3(cp.x,0.,cp.y)*.8+vec3(sin(w0),cos(w0*1.3)*.6,cos(w0*.8))*.10*(.5+ag));
        float C=(.19+.11*h3)*aC.z*n*uFo*(1.-haste), u=position.x, v=position.y; vec3 W=normalize(cross(D,vec3(sin(h1*6.),1.2,cos(h1*6.)))), N=normalize(cross(W,D)); vec3 p=b+D*C*u+W*v*C*.090*mix(1.,uFo,.5)+vec3(0.,-.16*C*u*u,0.)+N*(abs(v)*C*.018)+La*v*.006*haste; if(N.y<0.) N=-N; N=normalize(N+W*v*.35);
        vec3 V=uCam-p; float d=length(V); V/=d; float al=p.y-aA.y, so=mix(solNoChao(p.xz),1.,smoothstep(.5,5.,al)), t=clamp(.35+.65*smoothstep(1.,7.,al),0.,1.), ao=mix(.50,1.,smoothstep(.2,1.1,length(p.xz-aA.xz)*.8+(aC.x-.3)*.9));
        vA=mix(vec3(.060,.135,.018),vec3(.150,.215,.030),h3*.7+aC.w*.3); vA=mix(vA,vec3(.30,.235,.055),step(.90,h1)*.8); vA=mix(vA,vec3(.15,.14,.045),haste); vL=luzRelva(vec3(1.),N,V,t*ao,so)*ao+uVentoCor*uVentoPos.w*1.6/(1.+dot(uVentoPos.xyz-p,uVentoPos.xyz-p)*.35)+vec3(6.,1.7,.22)*textureLod(tFogo,noVale(p.xz),2.5).r*exp(-al*.16);
        float z=exp(-d*uBr); vL*=z; vH=brumaEm(-V.xz)*(1.-z); vQ=vec2(u,v); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    `in vec3 vL,vH,vA; in vec2 vQ; out vec4 o; void main(){ vec3 a=vA*(1.-.30*smoothstep(.16,.0,abs(vQ.y)))*(.82+.30*vQ.x); o=vec4(a*vL+vH,1.); }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.malhas = [new THREE.Mesh(gc, this.matC), new THREE.Mesh(gf, this.matF)]; this.malhas.forEach((m, i) => { m.frustumCulled = false; m.renderOrder = .31 + i * .01; m.visible = false; }); this.esf = new THREE.Sphere(new THREE.Vector3(-24.5, 10, 1), 17); this.fr = new THREE.Frustum(); this.mm = new THREE.Matrix4();
    // pra sombra no chão bastam duas copas magras por touceira
    this.vultos = this.lista.flatMap((b) => [0, 1].map((k) => ({ x: b.x + (k ? .9 : -.8), y: b.y, z: b.z + (k ? -.6 : .7), esc: b.H * (k ? .050 : .058), rot: b.i * 1.7 + k * 2.4, esp: 1, get g() { return b.g; }, q: 0 })));
  }
  materiais() { return [this.matC, this.matF]; }

  passo(dt, cam, vento, som) {
    const J = this.v.jardim, p = vento.pos; let d = 1e9, b = null;
    for (const q of this.lista) { if (q.g < 1.3 && J.verdeEm(q.x, q.z) > .34) q.g = Math.min(1.3, q.g + dt / 3.0); this.u.uG.value[q.i].x = q.g; const e = Math.hypot(q.x - p.x, q.z - p.z) - q.r; if (q.g > .7 && e < d) { d = e; b = q; } }
    // só o que a câmera vê; de longe, menos folhas e maiores
    this.mm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.mm); const vivo = this.lista.some((q) => q.g > .01) && this.fr.intersectsSphere(this.esf); this.malhas[0].visible = this.malhas[1].visible = vivo; if (vivo) { const l = Math.max(0, cam.position.distanceTo(this.esf.center) - 14), f = limita(24 / (l + 8), .30, 1); this.gF.instanceCount = Math.round(this.nF * f); this.u.uFo.value = Math.pow(f, -.42) * (this.m.q.nome === 'alto' ? 1 : this.m.q.nome === 'medio' ? 1.12 : 1.34); }
    this.canta(dt, vento, som, b, d);
  }

  // passar perto tira nota; a melodia anda de degrau em degrau, pra onde o vento vira ou sobe
  canta(dt, vento, som, b, d) {
    this.fT -= dt; this.vira = (this.vira || 0) + vento.giro * dt + (vento.velV.y || 0) * dt * .25; if (!b || !som || !som.pronto || vento.presente < .3) return; const alt = vento.pos.y - b.y, perto = (1 - suave(1.6, 6.6, d)) * (1 - suave(8, 13, alt)), v = suave(1.8, 8, vento.vel); if (perto < .12 || v < .05) return;
    if (this.fT <= 0) {
      const E = som.escala().filter((x) => x >= 1.4 && x <= 4.1), sobe = Math.abs(this.vira) > .12 ? Math.sign(this.vira) : Math.random() < .5 ? 1 : -1; this.vira = 0; this.nota += sobe * (Math.random() < .25 ? 2 : 1); if (this.nota < 0) this.nota = 1; if (this.nota >= E.length) this.nota = E.length - 2;
      const c = Math.cos(vento.rumo), s = Math.sin(vento.rumo), pan = limita(((b.x - vento.pos.x) * c + (b.z - vento.pos.z) * s) / 6, -.75, .75); som.flauta(E[Math.max(0, this.nota)], (.11 + .20 * perto) * (.5 + .5 * v), pan); this.fT = (Math.random() < .22 ? .75 : .34) + .16 * Math.random() + .5 * (1 - v); b.toca = 1;
    }
    // força demais: os colmos batem uns nos outros
    this.bT -= dt; if (vento.forca > .6 && this.bT <= 0) { this.bT = .10 + Math.random() * .22; som.toque(Math.floor(Math.random() * 4), .07 + .09 * perto, (Math.random() - .5) * 1.1, .7 + Math.random() * .5); }
  }

  poe() { if (this.ligado) return; this.ligado = true; this.m.mundo.add(...this.malhas); }
  tira() { if (!this.ligado) return; this.ligado = false; this.m.mundo.remove(...this.malhas); }
  encerra() { this.tira(); if (this.gC) { this.gC.dispose(); this.gF.dispose(); this.matC.dispose(); this.matF.dispose(); } }
}
