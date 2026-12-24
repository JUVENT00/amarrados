// cervo.js — o bando: um corpo só, com 21 ossos, que pasta, escuta, dobra os joelhos, deita e dorme. E os vaga-lumes.
import * as THREE from 'three';
import { material, GLSL_RUIDO, limita, chega, suave, mistura } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

const NO = 21, MAX = 8, OSSO = { quadril: 0, lombo: 1, peito: 2, p1: 3, p2: 4, cabeca: 5, rabo: 18, orL: 19, orR: 20 };
const M4 = THREE.Matrix4, V3 = THREE.Vector3;

export class Cervos {
  constructor(motor, vale) { this.m = motor; this.v = vale; this.l = []; this.t = 0; }

  async carregar(baixa) {
    const [cab, b64] = (await baixa('cervo.txt', 'text')).split('\n'), H = JSON.parse(cab), cru = atob(b64.trim()), by = new Uint8Array(cru.length); for (let i = 0; i < by.length; i++) by[i] = cru.charCodeAt(i);
    let o = 0; const n = H.v, fatia = (T, k) => { const a = new T(by.buffer.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; }, q = fatia(Uint16Array, n * 3), nq = fatia(Int8Array, n * 3), ix = fatia(Uint8Array, n * 4), w = fatia(Uint8Array, n * 4), ao = fatia(Uint8Array, n), tp = fatia(Uint8Array, n), f = fatia(Uint16Array, H.t * 3);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), X = new Float32Array(n * 2); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = H.lo[k] + (H.hi[k] - H.lo[k]) * q[i * 3 + k] / 65535; N[i * 3 + k] = nq[i * 3 + k] / 127; } X[i * 2] = ao[i] / 255; X[i * 2 + 1] = tp[i]; }
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(N, 3)); g.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(ix), 4)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(X, 2)); g.setIndex(new THREE.BufferAttribute(f, 1)); g.instanceCount = 0;
    // juntas na pose de pé e quem é filho de quem
    const J = H.j; this.piv = [[0, .86, -.38], [0, .86, -.20], [0, .86, .06], [0, .92, .38], [0, 1.08, .55], [0, 1.30, .70], J.fL[0], J.fR[0], J.fL[1], J.fR[1], J.fL[2], J.fR[2], J.tL[0], J.tR[0], J.tL[1], J.tR[1], J.tL[2], J.tR[2], [0, .955, -.535], [.052, 1.42, .722], [-.052, 1.42, .722]].map((p) => new V3(...p));
    this.pai = [-1, 0, 1, 2, 3, 4, 2, 2, 6, 7, 8, 9, 0, 0, 12, 13, 14, 15, 0, 5, 5];
    this.dO = new Float32Array(NO * 3 * MAX * 4); this.tO = new THREE.DataTexture(this.dO, NO * 3, MAX, THREE.RGBAFormat, THREE.FloatType); this.tO.minFilter = this.tO.magFilter = THREE.NearestFilter; this.tO.needsUpdate = true; this.iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.iA); // galhada, tom, fecha o olho, filhote
    this.u = { ...usaVale(), tO: { value: this.tO }, uBr: { value: 1 / 330 } };
    this.mat = material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec3 position,aN; in vec4 aI,aW,iA; in vec2 aX; uniform mat4 projectionMatrix,viewMatrix; uniform sampler2D tO; uniform float uBr; out vec3 vN,vP,vB,vK,vH; out vec4 vI;
      vec4 lin(int b,int r){ return texelFetch(tO,ivec2(b*3+r,gl_InstanceID),0); }
      void main(){ vec3 p0=position; if(aX.y>3.5&&iA.x<.5) p0=vec3(0.,1.40,.74); if(aX.y>2.5&&aX.y<3.5){ float c=p0.y-1.381; p0.y=1.381-.004*iA.z+c*mix(1.,.16,iA.z); }
        vec4 a=vec4(0),b=vec4(0),c=vec4(0); for(int i=0;i<4;i++){ int k=int(aI[i]+.5); float w=aW[i]; if(w<=0.) continue; a+=lin(k,0)*w; b+=lin(k,1)*w; c+=lin(k,2)*w; }
        vec4 h=vec4(p0,1.); vec3 p=vec3(dot(a,h),dot(b,h),dot(c,h)); vN=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN)); vP=p; vB=position; vK=vec3(aX,aN.y); vI=iA; vec3 V=uCam-p; float d=length(V), z=exp(-d*uBr); vH=brumaEm(-V.xz/d)*(1.-z); vI.w=z; vI.z=smoothstep(.75,.2,p.y-chao(p.xz)); vI.y=iA.y+iA.w*10.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 vN,vP,vB,vK,vH; in vec4 vI; out vec4 o;
      void main(){ vec3 V=normalize(uCam-vP), N=normalize(vN); float tp=floor(vK.y+.5), ao=vK.x, fil=step(5.,vI.y), tom=fil>.5?vI.y-10.:vI.y; vec3 B=vB, alb; float c=max(0.,dot(-V,uSolDir)), nv=abs(dot(N,V)), nl=dot(N,uSolDir); if((tp>.5&&tp<2.5)&&dot(N,V)<0.) N=-N;
        // pelo: fio fino que corre pra trás, manchas grandes e pequenas
        float fio=ruido2(vec2(B.x*90.+B.y*70.,B.z*17.+B.y*9.))*.6+ruido2(vec2(B.x*190.-B.y*150.,B.z*38.))*.4, man=ruido2(B.zy*6.)*.6+ruido2(B.xy*13.+3.)*.4; vec3 dorso=mix(vec3(.165,.088,.040),vec3(.225,.135,.070),man)*mix(.80,1.18,tom), claro=vec3(.52,.42,.31);
        float bar=smoothstep(.05,-.75,vK.z)*step(-.62,B.z)*step(B.z,.55)*smoothstep(.45,.62,B.y); float per=smoothstep(.62,.40,B.y); alb=mix(dorso,claro,bar*.85); alb=mix(alb,vec3(.20,.125,.072),per*.7); float gar=smoothstep(.30,-.35,vK.z)*step(.50,B.z)*step(B.y,1.36); alb=mix(alb,claro*.92,gar*.65); // barriga, pernas, garganta
        float anc=smoothstep(-.50,-.545,B.z)*smoothstep(.62,.70,B.y); alb=mix(alb,vec3(.66,.57,.45),anc*.85); alb=mix(alb,vec3(.055,.034,.022),smoothstep(.955,.985,B.z)*step(1.2,B.y)); alb=mix(alb,vec3(.09,.052,.030),smoothstep(.85,.95,B.z)*smoothstep(1.27,1.34,B.y)*step(1.2,B.y)*.7); alb=mix(alb,vec3(.028,.022,.018),smoothstep(.060,.045,B.y)); // anca clara, focinho, casco
        if(fil>.5){ vec2 q=B.zy*vec2(13.,13.)+vec2(0.,B.z*2.); vec2 i=floor(q), f=fract(q)-.5-(vec2(hash1(i),hash1(i+9.))-.5)*.55; alb=mix(alb,vec3(.70,.60,.47),smoothstep(.27,.17,length(f))*step(.32,hash1(i+4.))*smoothstep(.74,.80,B.y)*step(B.z,.36)*step(-.5,B.z)*(1.-bar)*.8); }
        alb*=.60+.80*fio; if(tp>1.5&&tp<2.5) alb=mix(vec3(.50,.34,.25),claro,.5)*(.7+.5*fio); if(tp>.5&&tp<1.5) alb=dorso*(.6+.7*fio);
        float so=mix(solNoChao(vP.xz),1.,smoothstep(.2,2.2,vP.y-chao(vP.xz))), g=vI.z; ao*=mix(1.,.55,g); vec3 r;
        if(tp>3.5){ alb=mix(vec3(.16,.105,.062),vec3(.42,.34,.24),smoothstep(1.70,1.92,B.y))*(.7+.6*ruido2(B.xy*60.)); r=alb*(uSolCor*so*(max(0.,nl)*.9+.08)+uAmbiente*1.3); }
        else if(tp>2.5){ vec3 R=normalize(V+uSolDir); r=vec3(.010,.007,.005)*uAmbiente*3.+uSolCor*pow(max(0.,dot(N,R)),50.)*1.3+uAmbiente*1.8*smoothstep(.90,.97,dot(N,normalize(V+vec3(.2,.9,.1)))); }
        else { r=alb*(uSolCor*so*(clamp(nl*.72+.28,0.,1.)*.95*mix(1.,ao,.5))+uAmbiente*vec3(.95,1.,1.05)*(1.55*ao*(.62+.38*N.y))+uHorizonte*.30*ao); float bor=pow(1.-nv,2.6); r+=(alb*.55+vec3(.11,.085,.06))*bor*(uSolCor*so*(.10+2.3*c*c)*(.55+.9*fio)+uAmbiente*.75*(.6+.4*N.y)); if(tp>.5) r+=vec3(.55,.20,.10)*uSolCor*so*c*c*c*.8; }
        r+=(alb+.01)*uVentoCor*uVentoPos.w*1.3/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*.35); r+=alb*vec3(6.,1.7,.22)*textureLod(tFogo,noVale(vP.xz),3.).r; o=vec4(r*vI.w+vH,1.); }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.malha = new THREE.Mesh(g, this.mat); this.malha.frustumCulled = false; this.malha.renderOrder = .22; this.montaLumes();
    this._a = new M4(); this._b = new M4(); this._r = new M4(); this.G = Array.from({ length: NO }, () => new M4()); this._v = new V3(); this._e = new THREE.Euler();
  }

  montaLumes() { // vaga-lumes: pontos que passeiam e piscam cada um no seu tempo
    const n = this.nL = { baixo: 40, medio: 70, alto: 110 }[this.m.q.nome], g = this.gL = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; this.uL = { ...usaVale(), uQ: { value: 0 }, uC: { value: new THREE.Vector3(0, 0, 18) } };
    this.matL = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform float uQ; uniform vec3 uC; out vec2 vQ; out float vL;
      void main(){ float i=float(gl_InstanceID)+1.; vec4 s=vec4(hash1(vec2(i,3.1)),hash1(vec2(i,7.7)),hash1(vec2(i,13.3)),hash1(vec2(i,21.9))); float t=uTempo*(.22+.22*s.w)+s.x*60.; float a=s.x*6.2832, r=sqrt(s.y)*uC.z; vec2 b=uC.xy+vec2(cos(a),sin(a))*r+vec2(sin(t*1.3+s.y*9.),cos(t*1.1+s.z*9.))*1.6+vec2(sin(t*2.9),cos(t*3.3))*.4; vec3 p=vec3(b.x,chao(b)+.45+1.5*s.z*s.z+.35*sin(t*2.1+s.w*20.),b.y);
        vec3 w=p-uVentoPos.xyz; p+=normalize(w+1e-3)*exp(-dot(w,w)*.25)*1.1*uVentoPos.w; float f=fract(uTempo*(.16+.10*s.y)+s.w*7.); vL=smoothstep(0.,.10,f)*(1.-smoothstep(.22,.62,f))*step(s.z,uQ*1.02)*min(1.,uQ*2.); vec4 c=viewMatrix*vec4(p.x,p.y*uEspelhoY,p.z,1.); float px=-c.z/(projectionMatrix[1][1]*uRes.y*.5), R=max(.085,px*2.4); vL*=min(1.,.085/R+.35); c.xy+=position.xy*R; vQ=position.xy; gl_Position=vL<.004?vec4(2.,2.,2.,1.):projectionMatrix*c; }`,
    `in vec2 vQ; in float vL; out vec4 o; void main(){ float r=dot(vQ,vQ); if(r>1.) discard; o=vec4((vec3(.62,.80,.16)*exp(-r*4.5)*1.1+vec3(1.6,1.7,.75)*exp(-r*42.)*2.2)*vL*(1.-r),0.); }`, this.uL, { transparent: true, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.lumes = new THREE.Mesh(g, this.matL); this.lumes.frustumCulled = false; this.lumes.renderOrder = 8;
  }
  materiais() { return [this.mat, this.matL]; }
  poe() { this.m.mundo.add(this.malha); this.m.ar.add(this.lumes); }
  encerra() { this.m.mundo.remove(this.malha); this.m.ar.remove(this.lumes); this.g.dispose(); this.gL.dispose(); this.mat.dispose(); this.matL.dispose(); this.tO.dispose(); const D = this.v.jardim.fogoD; for (let i = 3; i < D.length; i += 4) D[i] = 0; this.v.jardim.fogo.needsUpdate = true; }

  nova(o) { const c = Object.assign({ x: 0, z: 0, rumo: 0, esc: 1.25, macho: 0, filhote: 0, tom: Math.random(), sono: 0, deita: 0, dorme: 0, pasta: 0, olhaY: 0, olhaP: 0, susto: 0, s: Math.random() * 50, lado: Math.random() < .5 ? -1 : 1, or: 0 }, o); this.l.push(c); return c; }

  // a pose sai de poucos números: quanto deitou, quanto dorme, se pasta, pra onde olha
  pose(c, linha) {
    const t = this.t + c.s, G = this.G, D = c.deita, a1 = suave(0, .62, D), a2 = suave(.34, 1, D), Yp = -.565 * a1, Yq = -.565 * a2, ang = {}, res = Math.sin(t * mistura(1.5, .9, c.dorme)); // frente ajoelha primeiro, depois a anca desce
    const pit = Math.asin(limita((Yq - Yp) / .72, -.9, .9)), rola = c.lado * .10 * a2, m = this._a, y0 = this.v.terra.chao(c.x, c.z), R = (x, y = 0, z = 0) => ({ x, y, z });
    const vivo = 1 - c.dorme, pa = c.pasta * (1 - D), ol = vivo * (1 - pa), S = c.lado, dz = c.dorme;
    ang[0] = R(pit, 0, rola); ang[1] = R(pit * .9 - .02 * a2, 0, rola); ang[2] = R(pit * .8, 0, rola * .6);
    ang[3] = R(1.12 * pa + (.12 * Math.sin(t * .5) + c.olhaP * .3) * ol + .86 * dz, c.olhaY * .35 * ol + S * 1.25 * dz + .25 * Math.sin(t * .31) * pa, 0); ang[4] = R(1.48 * pa + c.olhaP * .5 * ol + 1.22 * dz, c.olhaY * .65 * ol + S * 2.35 * dz + .4 * Math.sin(t * .31) * pa, 0); ang[5] = R(.92 * pa + .10 * Math.sin(t * 5.2) * pa + (c.olhaP * .6 + .04 * Math.sin(t * .8)) * ol + .30 * dz, c.olhaY * ol + S * 2.80 * dz + .5 * Math.sin(t * .31) * pa, S * .22 * dz);
    const pas = Math.sin(t * .6) * .03 * (1 - D); for (const [k, s] of [[0, 1], [1, -1]]) { ang[6 + k] = R(.551 * a1 + pas * s, 0, s * .10 * a1); ang[8 + k] = R(-1.237 * a1 + pas * s, 0, s * .06 * a1); ang[10 + k] = R(1.38 * a1 + pas * s, 0, s * .06 * a1); ang[12 + k] = R(-.608 * a2 - pas * s, 0, s * .24 * a2); ang[14 + k] = R(.391 * a2 - pas * s, 0, s * .20 * a2); ang[16 + k] = R(-1.268 * a2 - pas * s, 0, s * .14 * a2); }
    ang[18] = R(pit + .1 + (Math.sin(t * .37) > .86 ? .7 * Math.sin(t * 16) * vivo : 0), .2 * Math.sin(t * .9), 0); const or = c.or, c5 = ang[5]; ang[19] = R(c5.x + .2 * dz, c5.y + .3 * or + (Math.sin(t * .43) > .9 ? .5 * Math.sin(t * 14) : 0) * vivo, -.35 * dz - .1 * or); ang[20] = R(c5.x + .2 * dz, c5.y - .3 * or + (Math.sin(t * .53 + 2) > .9 ? .5 * Math.sin(t * 13) : 0) * vivo, .35 * dz + .1 * or);
    const e = c.esc, base = this._b.makeRotationY(c.rumo).scale(this._v.set(e, e, e)).setPosition(c.x, y0 - .02, c.z), d = this.dO, o0 = linha * NO * 12;
    for (let b = 0; b < NO; b++) { const p = this.piv[b], q = this._v; if (b === 0) q.set(p.x, p.y + Yq, p.z); else q.copy(p).applyMatrix4(G[this.pai[b]]); const A = ang[b]; this._e.set(A.x, A.y, A.z, 'YZX'); this._r.makeRotationFromEuler(this._e); const g = G[b].copy(this._r); if (b === 2 || b === 1) { const k = 1 + .014 * res; g.scale(new V3(k, k, 1)); } const x = g.elements; const tx = q.x - (x[0] * p.x + x[4] * p.y + x[8] * p.z), ty = q.y - (x[1] * p.x + x[5] * p.y + x[9] * p.z), tz = q.z - (x[2] * p.x + x[6] * p.y + x[10] * p.z); g.setPosition(tx, ty, tz); m.multiplyMatrices(base, g); const f = m.elements, o = o0 + b * 12; for (let r = 0; r < 3; r++) { d[o + r * 4] = f[r]; d[o + r * 4 + 1] = f[4 + r]; d[o + r * 4 + 2] = f[8 + r]; d[o + r * 4 + 3] = f[12 + r]; } if (b === 5) c.cab = (c.cab || new V3()).set(0, 1.33, .80).applyMatrix4(m); }
  }

  passo(dt) {
    this.t += dt; let n = 0; const D = this.v.jardim.fogoD, A = this.iA.array;
    for (const c of this.l) { if (n >= MAX) break; this.pose(c, n); A[n * 4] = c.macho; A[n * 4 + 1] = c.tom; A[n * 4 + 2] = suave(.5, .95, c.dorme); A[n * 4 + 3] = c.filhote; n++; }
    this.g.instanceCount = n; this.tO.needsUpdate = true; this.iA.needsUpdate = true;
    // onde alguém deita o capim fica amassado
    this.kT = (this.kT || 0) - dt; if (this.kT <= 0) { this.kT = .12; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const x = -2 + (i + .5) * 150 / 64 - 75, z = -6 + (j + .5) * 150 / 64 - 75; let a = 0; for (const c of this.l) { const r = Math.hypot(x - c.x, z - c.z); if (r < 5.5) a = Math.max(a, (.42 + .58 * c.deita) * Math.exp(-Math.pow(r / (2.0 * c.esc), 2))); } D[(j * 64 + i) * 4 + 3] = Math.min(255, a * 330); } this.v.jardim.fogo.needsUpdate = true; }
  }
}
