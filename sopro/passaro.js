// passaro.js — o filhote, o ninho e o bando. O corpo é uma pele só, fofa; cada pena da asa é uma tira própria que abre, dobra e bate.
import * as THREE from 'three';
import { material, GLSL_RUIDO, limita } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

const MAX = 18;

function corpo() {
  const A = [], B = [], C = [], I = []; const poe = (a, b, c) => { A.push(...a); B.push(...b); C.push(...c); return A.length / 4 - 1; };
  // ---- tronco: anéis do bico ao rabo. z pra frente, y pra cima
  const P = [ // z, y, raio, achatado, cor do dorso, cor da barriga
    [.436, .134, .012], [.428, .136, .044], [.405, .142, .080], [.360, .152, .114], [.305, .154, .128], [.250, .142, .122], [.195, .116, .114], [.140, .085, .126], [.060, .050, .150], [-.030, .030, .162], [-.120, .022, .152], [-.200, .024, .124], [-.270, .032, .086], [-.330, .040, .050], [-.370, .044, .022]];
  const S = 14, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), ini = A.length / 4;
  P.forEach(([z, y, r], i) => { for (let j = 0; j <= S; j++) { const a = j / S * 6.2831853, s = Math.sin(a), c = Math.cos(a), w = i > 6 ? 1.04 : .97, x = s * r * w, Y = y + c * r * (i > 7 ? .92 : 1); const q = P[Math.max(0, i - 1)], k = P[Math.min(P.length - 1, i + 1)], dr = (k[2] - q[2]) / (q[0] - k[0] || 1), n = [s, c, dr]; const l = Math.hypot(...n);
    const dorso = [.078, .062, .050], barriga = [.50, .45, .38], peito = [.46, .185, .070], alto = c * .5 + .5; let cor = mix(barriga, dorso, Math.min(1, Math.max(0, (alto - .34) * 3.2))); const pe = Math.exp(-(((z - .20) / .13) ** 2)) * Math.min(1, Math.max(0, (.72 - alto) * 2.6)); cor = mix(cor, peito, pe * .92); if (z > .30 && alto > .22 && alto < .60) cor = mix(cor, [.40, .24, .13], .55); poe([x, Y, z, 0], [n[0] / l, n[1] / l, n[2] / l, 0], cor); } });
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < S; j++) { const a = ini + i * (S + 1) + j; I.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
  { const o = A.length / 4, B2 = [[.424, .131, .034], [.455, .129, .026], [.485, .124, .015], [.510, .117, .003]]; B2.forEach(([z, y, r], i) => { for (let j = 0; j <= 8; j++) { const a = j / 8 * 6.2831853, sn = Math.sin(a), c = Math.cos(a); poe([sn * r * .92, y + c * r * (c > 0 ? .85 : .62), z, 0], [sn * .85, c * .85, .5, 2], mix([.30, .175, .045], [.10, .07, .045], i / 3 * .7)); } }); for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) { const a = o + i * 9 + j; I.push(a, a + 9, a + 1, a + 1, a + 9, a + 10); } } // bico
  // ---- olhos
  for (const l of [-1, 1]) { const o = A.length / 4, c = [l * .099, .182, .356], R = .0250; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 8; j++) { const f = i / 6 * 3.14159, g = j / 8 * 6.2831853, n = [Math.sin(f) * Math.cos(g), Math.cos(f), Math.sin(f) * Math.sin(g)]; poe([c[0] + n[0] * R, c[1] + n[1] * R, c[2] + n[2] * R, 0], [...n, 3], [.006, .005, .005]); } for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const a = o + i * 9 + j; I.push(a, a + 1, a + 9, a + 1, a + 10, a + 9); } }
  // ---- penas: t no osso, v de lado, u no comprimento
  const pena = (osso, t, ang, L, W, lado, cor, sob) => { const o = A.length / 4; for (let i = 0; i <= 4; i++) for (const v of [-1, 0, 1]) poe([t, v, i / 4, osso], [ang, L, W, lado], [cor[0], cor[1], cor[2] + sob]); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const a = o + i * 3 + k; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } };
  for (const l of [-1, 1]) {
    for (let i = 0; i < 8; i++) pena(1, i / 7.4, 1.50 - i * .012, .235 + i * .006, .036, l, [.066 + (i % 2) * .010, .054, .045], 0); // secundárias
    for (let i = 0; i < 9; i++) pena(2, i / 8, 1.36 - i * .148, .275 + .125 * Math.sin(Math.min(1, i / 6.5) * 1.57) - (i > 7 ? .03 : 0), .031 - i * .0013, l, [.052, .044, .039], 0); // primárias
    for (let i = 0; i < 7; i++) pena(1, i / 6.4, 1.42, .125, .040, l, [.098, .078, .062], 1); for (let i = 0; i < 6; i++) pena(2, i / 5.5, 1.18 - i * .15, .120, .034, l, [.084, .068, .055], 1); // cobertura
    for (let i = 0; i < 6; i++) pena(1, i / 5.4, 1.30, .070, .036, l, [.112, .090, .072], 2);
  }
  for (let i = 0; i < 7; i++) pena(3, 0, (i - 3) * .115, .235 - Math.abs(i - 3) * .008, .028, 1, [.058, .048, .041], i * .001); // rabo
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 4)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); return g;
}

export class Passaros {
  constructor(motor, vale) {
    this.m = motor; this.v = vale; this.l = []; const g = this.g = corpo(), at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.iP = at('iP'); this.iQ = at('iQ'); this.iW = at('iW'); g.instanceCount = 0; this.u = { ...usaVale(), uBr: { value: 1 / 420 } };
    this.mat = material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec4 position,aB,iP,iQ,iW; in vec3 aC; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vN,vC,vL,vP,vH; out vec4 vK;
      vec3 gira(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
      void main(){ vec3 p,n; float osso=position.w, fl=iW.x, abre=iW.y; vec3 cor=aC; vK=vec4(0.);
        if(osso<.5){ p=position.xyz; n=aB.xyz; float inc=iW.z; if(p.z>.12){ float k=smoothstep(.12,.30,p.z); vec3 c=vec3(0.,.09,.18); p-=c; float a=-inc*k; p=vec3(p.x,p.y*cos(a)-p.z*sin(a),p.y*sin(a)+p.z*cos(a))+c; } p*=vec3(1.,1.+.018*sin(uTempo*5.+iW.w),1.); vK=vec4(aB.w>.5?aB.w:0.,(p.x+p.z*.16)*11.,(p.y-p.z*.22)*11.,0.); }
        else { float t=position.x, v=position.y, u=position.z, lado=aB.w, L=aB.y, sob=floor(aC.z), W=aB.z*(u<.01?.55:u<.99?1.:.30); cor.z=fract(aC.z);
          if(osso>2.5){ float a=aB.x*(.55+abre*1.0); vec2 d=vec2(sin(a),cos(a)), s=vec2(d.y,-d.x); p=vec3(d.x*L*u+s.x*v*W,.040+cor.z*0.+.012*(1.-abs(v))-.10*u*(1.-abre)+.03*u*sin(uTempo*3.+iW.w)*abre,-.315-d.y*L*u-s.y*v*W); n=vec3(v*.25,1.,0.); }
          else { float aa=mix(1.12,-.34,abre), ah=mix(1.60,.06,abre), La=mix(.155,.290,abre), Lh=mix(.13,.250,abre); vec2 S=vec2(.108,-.115), Wr=S+La*vec2(cos(aa),sin(aa)); vec2 raiz=osso<1.5?mix(S,Wr,t):Wr+Lh*t*vec2(cos(ah),sin(ah)); float ang=mix(1.56+.05*t,aB.x,abre); vec2 d=vec2(cos(ang),sin(ang)), s=vec2(-d.y,d.x), q=raiz-d*.012+d*u*L*mix(.80,1.,abre)+s*v*W*mix(.8,1.,abre);
            float xw=Wr.x-S.x, x1=q.x-S.x, xi=min(x1,xw), xo=max(0.,x1-xw), f1=fl, f2=fl*.42-iW.z*.0; vec2 xy=vec2(cos(f1),sin(f1))*xi+vec2(cos(f1+f2),sin(f1+f2))*xo; float al=.066+sob*.0075-(osso>1.5?t:0.)*.003; al+=.020*(1.-u)*abre-.034*u*u*(1.-abre)+.05*u*u*sin(fl)*.4*abre; p=vec3((S.x+xy.x)*lado,al+xy.y,-q.y); float f=x1>xw?f1+f2:f1; n=vec3(-sin(f)*lado,cos(f),v*.22); }
          vK=vec4(1.,v,u,sob); }
        p*=iP.w; p=gira(iQ,p)+iP.xyz; vN=gira(iQ,n); vP=p; vC=cor; vec3 V=uCam-p; float dist=length(V); V/=dist; float so=mix(solNoChao(p.xz),1.,smoothstep(.6,4.,p.y-chao(p.xz))); vL=uSolCor*so; float a=exp(-dist*uBr); vH=brumaEm(-V.xz)*(1.-a); vK.w+=100.*floor(a*9.99); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    LUZES + GLSL_RUIDO + `in vec3 vN,vC,vL,vP,vH; in vec4 vK; out vec4 o;
      void main(){ vec3 V=normalize(uCam-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N; float c=max(0.,dot(-V,uSolDir)), nl=dot(N,uSolDir), nv=max(0.,dot(N,V)); vec3 alb=vC, r;
        if(vK.x>2.5){ vec3 H=normalize(V+uSolDir); r=alb*uAmbiente+vL*pow(max(0.,dot(N,H)),60.)*1.6+uAmbiente*.8*pow(1.-nv,3.)+uAmbiente*1.6*smoothstep(.93,.97,dot(N,normalize(V+vec3(.3,.8,0.)))); }
        else if(vK.x>1.5) r=alb*(vL*(.55*max(0.,nl)+.25)+uAmbiente*1.1);
        else if(vK.x>.5){ float v=vK.y, u=vK.z; float barba=.86+.14*sin((u*64.+abs(v)*22.)); alb*=barba*mix(1.,1.9,smoothstep(.72,1.,abs(v))*step(0.,v)*.55)*mix(1.,.72,smoothstep(.10,.0,abs(v))); alb=mix(alb,alb*2.1,smoothstep(.86,1.,u)*.5); r=alb*(vL*(.42+.48*nl)+uAmbiente*1.35*(.6+.4*N.y)+uHorizonte*.25)+alb*vec3(1.35,1.,.62)*vL*(.35*c+1.3*c*c*c*c); }
        else { float f=ruido2(vK.yz*2.2)*.45+ruido2(vK.yz*6.)*.55; alb*=.62+.76*f; float rim=pow(1.-nv,2.4); r=alb*(vL*(.30+.55*clamp(nl*.7+.3,0.,1.))+uAmbiente*1.35*(.62+.38*N.y)+uHorizonte*.28)+(alb*.6+vec3(.16,.12,.08))*vL*rim*(.14+.95*c*c)*(.6+.8*f)+uAmbiente*rim*.16; }
        r+=alb*uVentoCor*uVentoPos.w*1.2/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*.35); o=vec4(r*(floor(vK.w/100.)+.5)*.1+vH,1.); }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.malha = new THREE.Mesh(g, this.mat); this.malha.frustumCulled = false; this.malha.renderOrder = .2; this.montaNinho(); this.q = new THREE.Quaternion(); this.mx = new THREE.Matrix4(); this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.Z = new THREE.Vector3();
  }

  // galho seco que o raio deixou, com o ninho na ponta
  montaNinho() {
    const a = this.v.carvalho, P = [], N = [], U2 = [], I = [], V3 = THREE.Vector3; const tubo = (pts, r0, r1, M, tipo) => { const o = P.length / 3; pts.forEach((p, i) => { const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), b = new V3().crossVectors(t, Math.abs(t.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0)).normalize(), n = new V3().crossVectors(b, t), r = r0 + (r1 - r0) * i / (pts.length - 1); for (let j = 0; j <= M; j++) { const g = j / M * 6.2831853, d = b.clone().multiplyScalar(Math.cos(g)).addScaledVector(n, Math.sin(g)); P.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); N.push(d.x, d.y, d.z); U2.push(j / M * .5, i * .22, tipo + r); } }); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < M; j++) { const k = o + i * (M + 1) + j; I.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } };
    let s = 55; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, y0 = a.y + 2.35, L = 4.4, pts = []; for (let i = 0; i <= 11; i++) { const f = i / 11; pts.push(new V3(a.x - .25 - f * L, y0 + .75 * f - .35 * f * f + (r() - .5) * .10, a.z + .3 * f + (r() - .5) * .16)); } tubo(new THREE.CatmullRomCurve3(pts).getPoints(40), .17, .045, 9, 0);
    for (const [i, dx, dy, dz, l] of [[5, -.5, .5, .5, .9], [7, -.4, .35, -.6, .8], [9, -.5, .55, .3, .55]]) { const b = pts[i], q = []; for (let k = 0; k <= 4; k++) q.push(new V3(b.x + dx * l * k / 4 + (r() - .5) * .04, b.y + dy * l * k / 4 + (r() - .5) * .04, b.z + dz * l * k / 4)); tubo(q, .034, .008, 5, 0); }
    const c = pts[8].clone(); c.y += .13; this.ninho = c; for (let k = 0; k < 64; k++) { const g = r() * 6.28, R = .20 + r() * .07, h = (r() - .35) * .16, q = [], gira = .7 + r() * .9; for (let i = 0; i <= 5; i++) { const w = g + gira * i / 5, R2 = R + Math.sin(i * 1.3 + k) * .018 + h * .25; q.push(new V3(c.x + Math.cos(w) * R2, c.y + h + Math.sin(i * 1.7 + k) * .02, c.z + Math.sin(w) * R2)); } tubo(q, .0085, .006, 4, 1); }
    this.poleiro = pts[11].clone(); this.poleiro.y += .06; const gm = this.gN = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); gm.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(N), 3)); gm.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(U2), 3)); gm.setIndex(I);
    this.matN = material(LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 position,aN,aU; uniform mat4 projectionMatrix,viewMatrix; out vec3 vN,vP,vU; void main(){ vec3 p=position; p-=aN*fract(aU.z)*(1.-smoothstep(.5,1.9,distance(p,uCam))); vP=p; vN=aN; // rente à lente o galho afina até sumir
 vU=aU; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 vN,vP,vU; out vec4 o; uniform sampler2D tCasca; void main(){ vec3 N=normalize(vN), V=uCam-vP; float d=length(V); V/=d; vec3 b=texture(tCasca,vU.xy).rgb, alb=vU.z>.5?mix(vec3(.17,.115,.062),vec3(.30,.22,.125),ruido2(vP.xy*31.+vP.z*17.)):b*b*vec3(.55,.50,.47); float c=max(0.,dot(-V,uSolDir)); vec3 r=alb*(uSolCor*(max(0.,dot(N,uSolDir))*.95+.05+pow(1.-max(0.,dot(N,V)),3.)*c*.8)+uAmbiente*1.3*(.6+.4*N.y)+uHorizonte*.2); o=vec4(mix(brumaEm(-V.xz),r,exp(-d/330.)),1.); }`, { ...this.u, tCasca: this.v.arvores.u.tCasca }, { depthTest: true, depthWrite: true });
    this.malhaN = new THREE.Mesh(gm, this.matN); this.malhaN.frustumCulled = false; this.malhaN.renderOrder = .25;
  }
  materiais() { return [this.mat, this.matN]; }
  poe() { this.m.mundo.add(this.malha, this.malhaN); } encerra() { this.m.mundo.remove(this.malha, this.malhaN); this.g.dispose(); this.gN.dispose(); this.mat.dispose(); this.matN.dispose(); }

  // ave: { p, dir (Vector3), rola, esc, bate (ângulo da asa), abre 0..1, cabeca, s }
  nova(o) { const a = Object.assign({ p: new THREE.Vector3(), dir: new THREE.Vector3(0, 0, 1), rola: 0, esc: .7, bate: 0, abre: 0, cabeca: 0, s: Math.random() * 9, some: 1 }, o); this.l.push(a); return a; }
  passo() {
    let n = 0; for (const a of this.l) { if (n >= MAX || a.some <= 0) continue; const Z = this.Z.copy(a.dir).normalize(), X = this.X.set(0, 1, 0).cross(Z).normalize(), Y = this.Y.copy(Z).cross(X); if (a.rola) { const c = Math.cos(a.rola), s = Math.sin(a.rola), x = X.clone(); X.multiplyScalar(c).addScaledVector(Y, s); Y.multiplyScalar(c).addScaledVector(x, -s); } this.mx.makeBasis(X, Y, Z); this.q.setFromRotationMatrix(this.mx); const o = n * 4, P = this.iP.array, Q = this.iQ.array, W = this.iW.array; P[o] = a.p.x; P[o + 1] = a.p.y; P[o + 2] = a.p.z; P[o + 3] = a.esc * a.some; Q[o] = this.q.x; Q[o + 1] = this.q.y; Q[o + 2] = this.q.z; Q[o + 3] = this.q.w; W[o] = a.bate; W[o + 1] = limita(a.abre, 0, 1); W[o + 2] = a.cabeca; W[o + 3] = a.s; n++; }
    this.g.instanceCount = n; this.iP.needsUpdate = this.iQ.needsUpdate = this.iW.needsUpdate = true;
  }
}
