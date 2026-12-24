// adao.js — o homem de barro deitado na relva e, depois, as duas mãos vistas por ele mesmo: barro que racha e vira pele.
import * as THREE from 'three';
import { material, GLSL_RUIDO, limita, suave, mistura } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, NO = 17;
const GLSL_BARRO = `
// rachaduras: a borda entre células sorteadas, como lama que secou
float racha(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d=length(g+vec2(hash1(i+g),hash1(i+g+17.3))*.86-f); if(d<a){ b=a; a=d; } else b=min(b,d); } return b-a; }`;

export class Adao {
  constructor(motor, vale) { this.m = motor; this.v = vale; this.vida = { value: 0 }; this.uB = { value: 1 }; this.t = 0; this.mao = [this.pose0(), this.pose0()]; this.lasca = []; }
  pose0() { return { p: new V3(0, -.7, -.34), f: new V3(.1, .9, -.4), gira: 0, fecha: [0, 0, 0, 0, 0], abre: 0 }; }

  async carregar(baixa) {
    const [cab, b64] = (await baixa('adao.txt', 'text')).split('\n'), H = JSON.parse(cab), cru = atob(b64.trim()), by = new Uint8Array(cru.length); for (let i = 0; i < by.length; i++) by[i] = cru.charCodeAt(i); let o = 0; const fatia = (T, k) => { const a = new T(by.buffer.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
    const malha = (h, osso) => { const n = h.v, q = fatia(Uint16Array, n * 3), nq = fatia(Int8Array, n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = i % 3; P[i] = h.lo[k] + (h.hi[k] - h.lo[k]) * q[i] / 65535; N[i] = nq[i] / 127; } const g = osso ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(N, 3)); if (osso) { g.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(fatia(Uint8Array, n * 4)), 4)); g.setAttribute('aW', new THREE.BufferAttribute(fatia(Uint8Array, n * 4), 4, true)); } const X = new Float32Array(n * 3), ex = osso ? 3 : 1; for (let e = 0; e < ex; e++) { const a = fatia(Uint8Array, n); for (let i = 0; i < n; i++) X[i * 3 + e] = a[i] / 255; } g.setAttribute('aX', new THREE.BufferAttribute(X, 3)); g.setIndex(new THREE.BufferAttribute(fatia(Uint16Array, h.t * 3), 1)); return g; };
    this.gM = malha(H.mao, true); o = H.nm + (H.nm % 2); this.gC = malha(H.corpo, false); this.nariz = H.corpo.nariz; this.piv = H.mao.piv.map((p) => new V3(...p)); this.eixo = H.mao.eixo.map((p) => new V3(...p).normalize()); this.gM.instanceCount = 2;
    this.dO = new Float32Array(NO * 3 * 2 * 4); this.tO = new THREE.DataTexture(this.dO, NO * 3, 2, THREE.RGBAFormat, THREE.FloatType); this.tO.minFilter = this.tO.magFilter = THREE.NearestFilter; this.tO.needsUpdate = true; this.G = Array.from({ length: NO }, () => new M4()); this._r = new M4(); this._b = new M4(); this._m = new M4(); this.monta();
  }

  monta() {
    const base = { ...usaVale(), uBr: { value: 1 / 330 }, uVida: this.vida, tRelva: this.v.terra.u.tRelva }; this.uM = { value: new M4() };
    this.matC = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position,aN,aX; uniform mat4 projectionMatrix,viewMatrix,uM; out vec3 vN,vP,vB; out float vA; void main(){ vec4 p=uM*vec4(position,1.); vP=p.xyz; vN=mat3(uM)*aN; vB=position; vA=aX.x; gl_Position=projectionMatrix*viewMatrix*p; }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + GLSL_BARRO + `in vec3 vN,vP,vB; in float vA; out vec4 o; uniform float uVida,uBr; uniform sampler2D tRelva;
      void main(){ vec3 N=normalize(vN), V=uCam-vP; float d=length(V); V/=d; vec2 q=vec2(vB.x-(.17-vB.y)*clamp(vB.x*-14.,-1.,1.)*.9,vB.z); float h=vP.y-chao(vP.xz); // o corpo desenrolado, sem emenda
        float n1=ruido2(q*9.+3.), n2=ruido2(q*34.), n3=ruido2(q*110.), cabeca=smoothstep(.60,.72,vB.z); float r1=racha(q*mix(10.,13.,cabeca)+vec2(n1,ruido2(q.yx*9.+8.))*1.5), r2=racha(q*31.+n2*.6); float so1=smoothstep(.34,.62,ruido2(q*5.2+11.)*.7+n1*.3); float fenda=smoothstep(.010+.085*so1,.004,r1)*mix(.12,1.,so1)*mix(1.,.8,cabeca), fina=smoothstep(.07,.0,r2)*.35*smoothstep(.35,.7,n1);
        vec3 alb=mix(vec3(.105,.074,.050),vec3(.215,.160,.112),smoothstep(.25,.75,n1*.6+n2*.4))*(.72+.56*n3); alb=mix(alb,vec3(.026,.018,.013),max(fenda,fina)); alb=mix(alb,vec3(.075,.055,.040)*(.6+.8*n2),smoothstep(.10,.0,h));
        // musgo e capim miúdo tomando o corpo aos poucos
        vec3 rv=texture(tRelva,vP.xz/1.3).rgb; float mu=smoothstep(.56,.74,ruido2(vB.xz*5.5+7.)*.7+n2*.3)*smoothstep(.35,.85,N.y)*(1.-cabeca*.85)*smoothstep(.75,.35,vB.z+.0); mu=max(mu,smoothstep(.12,.02,h+(n2-.5)*.10)*.8); alb=mix(alb,corRelva(vP.xz,.1)*(.35+rv.g*rv.g*4.),mu); N=normalize(N+vec3(n2-.5,0.,n3-.5)*.30*(1.-fenda)+vec3(ruido2(q.yx*34.+5.)-.5,0.,0.)*.2);
        float so=solNoChao(vP.xz), nl=max(0.,dot(N,uSolDir)), ao=vA*vA*(3.-2.*vA)*mix(.35,1.,smoothstep(0.,.10,h)), c=max(0.,dot(-V,uSolDir)); vec3 r=alb*(uSolCor*so*(nl*1.05+.05)*mix(1.,ao,.6)+uAmbiente*1.5*ao*(.6+.4*N.y)+uHorizonte*.30*ao); r+=alb*uSolCor*so*pow(1.-max(0.,dot(N,V)),3.)*c*.8;
        // a vida entrando: luz dentro das rachaduras, a partir do rosto
        float vai=smoothstep(uVida*1.9-.55,uVida*1.9-.95,distance(vB,vec3(0.,.16,.82))); r+=vec3(3.6,1.75,.48)*max(fenda*(.30+.70*so1),fina*.55)*vai*step(.001,uVida)*smoothstep(.22,.50,vA)*(.75+.25*sin(uTempo*6.+vB.z*9.))+alb*vec3(1.6,.8,.25)*vai*uVida*.6;
        r+=alb*uVentoCor*uVentoPos.w*1.2/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*2.); o=vec4(mix(brumaEm(-V.xz),r,exp(-d*uBr)),1.); }`, { ...base, uM: this.uM }, { depthTest: true, depthWrite: true });
    this.corpo = new THREE.Mesh(this.gC, this.matC); this.corpo.frustumCulled = false; this.corpo.renderOrder = .21;
    // mãos
    this.matM = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position,aN,aX; in vec4 aI,aW; uniform mat4 projectionMatrix,viewMatrix; uniform sampler2D tO; out vec3 vN,vP,vB,vX,vNb; flat out float vE;
      vec4 lin(int b,int r){ return texelFetch(tO,ivec2(b*3+r,gl_InstanceID),0); } void main(){ vec4 a=vec4(0),b=vec4(0),c=vec4(0); for(int i=0;i<4;i++){ float w=aW[i]; if(w<=0.) continue; int k=int(aI[i]+.5); a+=lin(k,0)*w; b+=lin(k,1)*w; c+=lin(k,2)*w; } vec4 h=vec4(position,1.); vec3 p=vec3(dot(a,h),dot(b,h),dot(c,h)); vN=vec3(dot(a.xyz,aN),dot(b.xyz,aN),dot(c.xyz,aN)); vP=p; vB=position; vX=aX; vNb=aN; vE=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + GLSL_BARRO + `in vec3 vN,vP,vB,vX,vNb; flat in float vE; out vec4 o; uniform float uB,uVida;
      float arco(vec2 p,vec2 c,float r,float w,float a0,float a1){ vec2 d=p-c; float a=atan(d.y,d.x); return smoothstep(w,w*.2,abs(length(d)-r))*smoothstep(a0-.15,a0+.15,a)*smoothstep(a1+.15,a1-.15,a); }
      void main(){ vec3 N=normalize(vN), V=normalize(uCam-vP), Nb=normalize(vNb); vec3 a=abs(Nb); vec2 q=a.y>max(a.x,a.z)*.8?vB.xz:a.x>a.z?vB.zy:vB.xy; float palma=smoothstep(.15,-.45,Nb.y), dorso=smoothstep(.1,.6,Nb.y);
        float n1=ruido2(q*46.+vE*31.), n2=ruido2(q*190.+vE*7.), n3=ruido2(q*620.), nl=dot(N,uSolDir), c=max(0.,dot(-V,uSolDir)), nv=max(0.,dot(N,V)), ao=vX.x*vX.x*(3.-2.*vX.x);
        // pele: tons por baixo da pele, vincos nas juntas, linhas da palma, unhas
        vec3 pele=mix(vec3(.44,.235,.140),vec3(.50,.285,.185),n1); pele=mix(pele,vec3(.60,.335,.235),palma*.75); pele*=.90+.20*n2; float ponta=smoothstep(.115,.175,vB.z); pele=mix(pele,pele*vec3(1.12,.86,.82),max(ponta*.6,vX.y*.45)); float veia=smoothstep(.06,.0,abs(ruido2(vB.xz*vec2(38.,15.)+4.)-.5))*dorso*smoothstep(.10,.02,vB.z); pele*=1.-.10*veia;
        float vinco=vX.y*smoothstep(.40,.62,ruido2(vec2(q.x*30.,q.y*560.)))*.55+vX.y*palma*smoothstep(.75,1.,vX.y)*.5; vec2 pp=vB.xz+(vec2(ruido2(vB.xz*70.),ruido2(vB.zx*70.+5.))-.5)*.0075; float lin=arco(pp,vec2(-.052,.020),.046,.0016,-1.0,1.35)+arco(pp,vec2(.012,.118),.052,.0014,-2.75,-1.25)+arco(pp,vec2(-.010,.120),.040,.0013,-2.4,-.7)*.8; vinco+=lin*palma*step(-.01,vB.z)*step(vB.z,.105)*.75; vinco+=.16*smoothstep(.62,.8,ruido2(q*vec2(230.,120.)))*(1.-ponta); pele*=1.-.42*clamp(vinco,0.,1.);
        float unha=smoothstep(.35,.75,vX.z); pele=mix(pele,vec3(.66,.42,.34),unha*.75); vec3 Np=normalize(N+(n2-.5)*.10+(n3-.5)*.05); vec3 H=normalize(V+uSolDir);
        // luz que entra na pele: o vermelho espalha mais longe na sombra
        vec3 dif=clamp((vec3(nl)+vec3(.55,.24,.14))/(vec3(1.)+vec3(.55,.24,.14)),0.,1.); vec3 r=pele*(uSolCor*dif*1.0*mix(1.,ao,.45)+uAmbiente*1.45*ao*(.65+.35*N.y)+uHorizonte*.35*ao); r+=vec3(.95,.30,.11)*uSolCor*pow(1.-nv,2.4)*(.05+.70*c*c)*.46*ao; float esp=pow(max(0.,dot(Np,H)),mix(26.,70.,unha))*mix(.10,.30,unha); r+=uSolCor*esp*max(0.,nl+.1)+uAmbiente*(.035+.25*pow(1.-nv,5.))*ao*.8;
        // barro por cima, que se solta em placas
        float r1=racha(q*150.+n1*1.2+vE*9.), pl=ruido2(q*24.+vE*13.)*.62+ruido2(q*70.)*.38; float ainda=smoothstep(uB-.02,uB-.06,pl+(1.-uB)*.02); if(uB>.999) ainda=1.; float borda=smoothstep(uB-.13,uB-.05,pl)*ainda; float fe=smoothstep(.13,.02,r1); vec3 br=mix(vec3(.120,.086,.060),vec3(.255,.195,.140),n1*.6+n2*.4)*(.75+.5*n3); br=mix(br,vec3(.030,.021,.015),max(fe,borda*.6)); vec3 Nr=normalize(N+(n2-.5)*.5+(n3-.5)*.4); vec3 rb=br*(uSolCor*(max(0.,dot(Nr,uSolDir))+.06)*mix(1.,ao,.6)+uAmbiente*1.4*ao+uHorizonte*.3*ao)+vec3(3.2,1.45,.38)*fe*uVida*(.6+.4*n1); float po=smoothstep(uB+.20,uB,pl)*(1.-ainda)*step(.002,uB)*.55; r=mix(r,r*.6+br*.35*(uSolCor*.4+uAmbiente),po); r=mix(r,rb,ainda); o=vec4(r,1.); }`, { ...base, tO: { value: this.tO }, uB: this.uB }, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.maos = new THREE.Mesh(this.gM, this.matM); this.maos.frustumCulled = false; this.maos.renderOrder = .1; this.maos.visible = false;
    // lascas de barro que caem
    const g = this.gL = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -.6, 0, .8, -.9, .2, 1, .5, -.1, -.3, 1, .15]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.lA = new THREE.InstancedBufferAttribute(new Float32Array(48 * 4), 4).setUsage(THREE.DynamicDrawUsage); this.lB = new THREE.InstancedBufferAttribute(new Float32Array(48 * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.lA); g.setAttribute('iB', this.lB); g.instanceCount = 0;
    this.matL = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position; in vec4 iA,iB; uniform mat4 projectionMatrix,viewMatrix; out vec3 vC; void main(){ float t=iB.w; vec3 A=normalize(iB.xyz); vec3 p=position*iA.w, k=cross(A,p); p=p*cos(t)+k*sin(t)+A*dot(A,p)*(1.-cos(t)); vec3 n=vec3(0.,0.,1.); n=n*cos(t)+cross(A,n)*sin(t)+A*dot(A,n)*(1.-cos(t)); vC=vec3(.19,.14,.10)*(uSolCor*(abs(dot(n,uSolDir))*.8+.1)+uAmbiente*1.3); gl_Position=projectionMatrix*viewMatrix*vec4(p+iA.xyz,1.); }`, `in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }`, base, { depthTest: true, depthWrite: true, side: THREE.DoubleSide }); this.lascas = new THREE.Mesh(g, this.matL); this.lascas.frustumCulled = false; this.lascas.renderOrder = .12;
  }
  materiais() { return [this.matC, this.matM, this.matL]; }
  poe() { this.m.mundo.add(this.corpo, this.maos, this.lascas); }
  encerra() { this.m.mundo.remove(this.corpo, this.maos, this.lascas); for (const x of [this.gC, this.gM, this.gL, this.matC, this.matM, this.matL, this.tO]) x.dispose(); const D = this.v.jardim.fogoD; for (let i = 3; i < D.length; i += 4) D[i] = 0; this.v.jardim.fogo.needsUpdate = true; }

  // deita o corpo no chão, acompanhando o declive; a cabeça aponta pra (sen, cos) do rumo
  deita(x, z, rumo, esc = 1.12) {
    const T = this.v.terra, e = .8, n = new V3(T.chao(x - e, z) - T.chao(x + e, z), 2 * e, T.chao(x, z - e) - T.chao(x, z + e)).normalize(), Z = new V3(Math.sin(rumo), 0, Math.cos(rumo)); Z.addScaledVector(n, -Z.dot(n)).normalize(); const X = new V3().crossVectors(n, Z); this.uM.value.makeBasis(X, n, Z).scale(new V3(esc, esc, esc)).setPosition(x + n.x * .02, T.chao(x, z) + .045, z + n.z * .02); this.rosto = new V3(this.nariz[0] * -1, this.nariz[2] + .004, this.nariz[1]).applyMatrix4(this.uM.value); this.X = X; this.Y = n; this.Z = Z;
    const D = this.v.jardim.fogoD; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const px = -2 + (i + .5) * 150 / 64 - 75, pz = -6 + (j + .5) * 150 / 64 - 75, r = Math.hypot(px - x - Z.x * .6, pz - z - Z.z * .6); D[(j * 64 + i) * 4 + 3] = r < 5 ? Math.min(250, 520 * Math.exp(-r * r / 3.6)) : 0; } this.v.jardim.fogo.needsUpdate = true;
  }

  soltaLasca(e, n = 1, v = .4) { const G = this._m, k = e * NO * 12 + 12, d = this.dO; for (let i = 0; i < n; i++) { if (this.lasca.length >= 48) this.lasca.shift(); const z = Math.random() * .16, x = (Math.random() - .5) * .07, f = (r) => d[k + r * 4] * x + d[k + r * 4 + 2] * z + d[k + r * 4 + 3]; this.lasca.push({ x: f(0), y: f(1), z: f(2), vx: (Math.random() - .5) * v, vy: Math.random() * v * .5, vz: (Math.random() - .5) * v, t: 0, r: .0018 + Math.random() * Math.random() * .0075, ax: Math.random() - .5, ay: Math.random() - .5, az: Math.random() - .5, g: Math.random() * 6, w: 4 + Math.random() * 9 }); } }

  // ossos: cada dedo dobra no seu eixo; o punho segue a câmera
  passo(dt, cam) {
    this.t += dt; const L = this.lasca, A = this.lA.array, B = this.lB.array; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; q.vy -= 4.2 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > 1.3) L.splice(i, 1); } L.forEach((q, i) => { A.set([q.x, q.y, q.z, q.r * (1 - suave(.9, 1.3, q.t))], i * 4); B.set([q.ax, q.ay, q.az, q.g + q.w * q.t], i * 4); }); this.gL.instanceCount = L.length; this.lA.needsUpdate = this.lB.needsUpdate = true; this.lascas.visible = L.length > 0;
    if (!this.maos.visible) return; const t = this.t;
    for (let e = 0; e < 2; e++) {
      const M = this.mao[e], G = this.G, lado = e ? -1 : 1, f = this._f || (this._f = new V3()), d = this._d || (this._d = new V3()), x = this._x || (this._x = new V3()); f.copy(M.f).normalize(); d.set(0, -.25, -1); d.addScaledVector(f, -d.dot(f)).normalize(); x.crossVectors(d, f); const c = Math.cos(M.gira), s = Math.sin(M.gira); const y2 = d.clone().multiplyScalar(c).addScaledVector(x, s); x.crossVectors(y2, f); // roda em volta do antebraço
      this._b.makeBasis(x, y2, f).setPosition(M.p.x, M.p.y, M.p.z); if (e) { const E = new M4().makeScale(-1, 1, 1); this._b.premultiply(E); } this._b.premultiply(cam.matrixWorld);
      for (let b = 0; b < NO; b++) {
        const p = this.piv[b], q = b === 0 ? p.clone() : p.clone().applyMatrix4(G[b === 1 ? 0 : (b - 2) % 3 === 0 ? 1 : b - 1]); let R = this._r.identity(); if (b > 1) { const dd = Math.floor((b - 2) / 3), k = (b - 2) % 3, h = limita(M.fecha[dd], -.2, 1.05), ang = dd === 0 ? [.62, .78, .95][k] * h : [1.28, 1.62, 1.02][k] * h; R = new M4().makeRotationAxis(this.eixo[b], ang + .03 * Math.sin(t * .9 + b + e * 2)); if (k === 0) { const ab = dd === 0 ? -.35 * M.abre : (dd - 2.4) * .085 * M.abre * (1 - h); R.premultiply(new M4().makeRotationY(ab)); } R.premultiply(new M4().identity()); const pai = G[k === 0 ? 1 : b - 1]; const Rp = new M4().extractRotation(pai); R.premultiply(Rp); } else if (b === 1) R = new M4().makeRotationX(M.punho || 0);
        const g = G[b].copy(R), m = g.elements; g.setPosition(q.x - (m[0] * p.x + m[4] * p.y + m[8] * p.z), q.y - (m[1] * p.x + m[5] * p.y + m[9] * p.z), q.z - (m[2] * p.x + m[6] * p.y + m[10] * p.z)); this._m.multiplyMatrices(this._b, g); const w = this._m.elements, o = (e * NO + b) * 12; for (let r = 0; r < 3; r++) { this.dO[o + r * 4] = w[r]; this.dO[o + r * 4 + 1] = w[4 + r]; this.dO[o + r * 4 + 2] = w[8 + r]; this.dO[o + r * 4 + 3] = w[12 + r]; }
      }
    } this.tO.needsUpdate = true;
  }
}
