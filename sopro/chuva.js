// chuva.js — a primeira chuva: riscos de água em volta do olhar, anéis de pingo no mar (simulação num ladrilho) e o arco-íris.
import * as THREE from 'three';
import { U, usa, material, VERT_TELA, TRI, GLSL_RUIDO, limita } from './comum.js';

const CAIXA = [22, 14, 22], QUEDA = 10.5;

export class Chuva {
  constructor(motor) {
    this.m = motor; this.forca = 0; this.arco = 0; this.deriva = new THREE.Vector3(.9, 0, 1.6); this.antCam = new THREE.Vector3(); this.velCam = new THREE.Vector3(); this.desl = new THREE.Vector3();
    // pingos: ondinhas de verdade num ladrilho de 2,6 m que se repete
    this.uS = { t: { value: null }, uG: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } };
    this.matS = material(VERT_TELA, `out vec4 o; uniform sampler2D t; uniform vec4 uG[6]; const ivec2 M=ivec2(127);
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 c=texelFetch(t,p,0); float l=texelFetch(t,(p+ivec2(1,0))&M,0).r+texelFetch(t,(p+ivec2(-1,0))&M,0).r+texelFetch(t,(p+ivec2(0,1))&M,0).r+texelFetch(t,(p+ivec2(0,-1))&M,0).r;
        float q=texelFetch(t,(p+ivec2(1,1))&M,0).r+texelFetch(t,(p+ivec2(-1,1))&M,0).r+texelFetch(t,(p+ivec2(1,-1))&M,0).r+texelFetch(t,(p+ivec2(-1,-1))&M,0).r; float lap=(4.*l+q-20.*c.r)/6.;
        float h=(2.*c.r-c.g+.115*lap)*.988; for(int i=0;i<6;i++){ if(uG[i].w==0.) continue; vec2 d=abs(gl_FragCoord.xy-uG[i].xy); d=min(d,128.-d); h-=uG[i].w*exp(-dot(d,d)/(uG[i].z*uG[i].z)); } o=vec4(clamp(h,-1.,1.),c.r,0.,1.); }`, this.uS);
    this.matN = material(VERT_TELA, `out vec4 o; uniform sampler2D t; const ivec2 M=ivec2(127); void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec2 s=vec2(texelFetch(t,(p+ivec2(1,0))&M,0).r-texelFetch(t,(p+ivec2(-1,0))&M,0).r,texelFetch(t,(p+ivec2(0,1))&M,0).r-texelFetch(t,(p+ivec2(0,-1))&M,0).r)*.5; o=vec4(s,texelFetch(t,p,0).r,dot(s,s)); }`, { t: { value: null } });
    // riscos
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    this.u = { ...usa('uCam', 'uTempo', 'uRes', 'uSolDir', 'uSolCor', 'uAmbiente', 'uHorizonte', 'uEspelhoY'), uDesl: { value: this.desl }, uVel: { value: new THREE.Vector3() }, uF: { value: 0 } };
    this.malha = new THREE.Mesh(g, material(GLSL_RUIDO + `
      in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uCam,uDesl,uVel,uSolDir,uSolCor,uAmbiente,uHorizonte; uniform vec2 uRes; uniform float uF,uEspelhoY; out vec3 vQ; out vec3 vC;
      void main(){ float i=float(gl_InstanceID); vec3 s=vec3(hash1(vec2(i,1.7)),hash1(vec2(i,9.1)),hash1(vec2(i,17.3))), C=vec3(${CAIXA.map((x) => x.toFixed(1))});
        vec3 p=mod(s*C+uDesl-uCam+C*.5,C)-C*.5; vec3 b=abs(p)/(C*.5); vec3 w=uCam+p; float tam=.55+.9*fract(s.x*37.); vec3 v=uVel*(.028*tam); float lv=length(v); if(lv<.05) v=vec3(0.,-.05,0.);
        vec3 a=w, z=w-v; vec4 A=viewMatrix*vec4(a,1.), Z=viewMatrix*vec4(z,1.); vec2 pa=A.xy/max(.2,-A.z), pz=Z.xy/max(.2,-Z.z); vec2 d=pz-pa; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.); vec2 n=vec2(-d.y,d.x);
        vec4 q=mix(A,Z,position.y); float dist=max(.3,-q.z), px=projectionMatrix[1][1]*uRes.y*.5/dist, larg=.0046*(.6+.9*s.y*s.y), mn=.55/px, f=1.; if(larg<mn){ f=larg/mn; larg=mn; } q.xy+=n*position.x*larg;
        gl_Position=projectionMatrix*q; float fr=max(0.,dot(normalize(w-uCam),uSolDir)); vQ=vec3(position.x,position.y,l*px*dist);
        vC=(uAmbiente*1.15+uHorizonte*(.30+.5*fr)+uSolCor*(.030+.42*pow(fr,9.)))*f*(1.-smoothstep(.72,1.,max(b.x,max(b.y,b.z))))*smoothstep(.9,2.6,dist)*step(.03,w.y)*step(s.z*.999,uF)*step(0.,uEspelhoY); if(-A.z<.35||-Z.z<.35) gl_Position=vec4(2.,2.,2.,1.); }`,
    `in vec3 vQ; in vec3 vC; out vec4 o; void main(){ float a=(1.-vQ.x*vQ.x)*smoothstep(0.,.18,vQ.y)*smoothstep(1.,.45,vQ.y); o=vec4(vC*a*.95,a*.06); }`, this.u, { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 9; this.malha.visible = false; motor.ar.add(this.malha);
    // arco-íris: um círculo em volta do ponto oposto ao sol
    this.uA = { ...usa('uCam', 'uTempo', 'uSolCor', 'uHorizonte'), uInvPV: { value: new THREE.Matrix4() }, uP: { value: new THREE.Vector4(0, 0, 1, 0) }, uRaio: { value: .60 } };
    this.quadA = new THREE.Mesh(TRI, material(VERT_TELA, GLSL_RUIDO + `in vec2 vUv; out vec4 o; uniform mat4 uInvPV; uniform vec3 uCam,uSolCor,uHorizonte; uniform vec4 uP; uniform float uTempo,uRaio;
      vec3 faixa(float x){ return vec3(exp(-pow((x-.90)/.30,2.))+.30*exp(-pow((x-.02)/.14,2.)),exp(-pow((x-.54)/.24,2.)),exp(-pow((x-.20)/.22,2.))); }
      void main(){ vec4 a=uInvPV*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); float t=acos(clamp(dot(d,uP.xyz),-1.,1.)); if(t>uRaio*1.42||d.y<-.02){ o=vec4(0); return; }
        float x=(t-uRaio)/.040, x2=1.-(t-uRaio*1.235)/.060; vec3 c=vec3(0); if(x>-1.&&x<2.) c+=mix(vec3(.55),faixa(x),.62)*exp(-pow((x-.5)/.78,4.)); if(x2>-1.&&x2<2.) c+=mix(vec3(.5),faixa(x2),.5)*.13*exp(-pow((x2-.5)/.78,4.)); c+=vec3(1.,.93,.86)*.16*smoothstep(uRaio+.01,uRaio*.72,t)*(.5+.5*smoothstep(0.,uRaio,t));
        float az=atan(d.x,d.z), cort=.62+.38*ruido2(vec2(az*9.,d.y*3.+uTempo*.05))+.18*ruido2(vec2(az*46.+d.y*4.,d.y*2.+uTempo*.7)); float l=dot(uSolCor,vec3(.34,.5,.16));
        o=vec4(c*mix(vec3(l),uSolCor,.22)*uP.w*cort*smoothstep(-.01,.10,d.y),0.); }`, this.uA, { transparent: true, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.quadA.frustumCulled = false; this.quadA.renderOrder = 4.5; this.quadA.visible = false; motor.mundo.add(this.quadA);
    this._passo = (dt, cam) => this.passo(dt, cam); motor.antes.push(this._passo); this.refazer();
  }
  refazer() { const M = this.m; this.a = M.alvo(128, 128, { min: THREE.NearestFilter, mag: THREE.NearestFilter }); this.b = M.alvo(128, 128, { min: THREE.NearestFilter, mag: THREE.NearestFilter }); this.n = M.alvo(128, 128, { mips: true, min: THREE.LinearMipmapLinearFilter, wrap: THREE.RepeatWrapping, aniso: 2 }); for (const t of [this.a, this.b, this.n]) { M.r.setRenderTarget(t); M.r.setClearColor(0, 0); M.r.clear(true, false, false); } }
  objetos() { return [this.malha, this.quadA]; }
  encerra() { const M = this.m; M.ar.remove(this.malha); M.mundo.remove(this.quadA); M.antes.splice(M.antes.indexOf(this._passo), 1); for (const t of [this.a, this.b, this.n]) t.dispose(); for (const x of [this.matS, this.matN, this.malha.material, this.quadA.material]) x.dispose(); this.g.dispose(); if (U.tPingos.value === this.n.texture) { U.uChuva.value = 0; U.tPingos.value = U.tVazia.value; } }

  passo(dt, cam) {
    const M = this.m, p = cam.position, d = Math.max(dt, 1e-3); this.velCam.copy(p).sub(this.antCam).divideScalar(d); if (this.velCam.length() > 60) this.velCam.set(0, 0, 0); this.antCam.copy(p);
    this.desl.x += this.deriva.x * dt; this.desl.y -= QUEDA * dt; this.desl.z += this.deriva.z * dt; this.u.uVel.value.set(this.deriva.x, -QUEDA, this.deriva.z).sub(this.velCam);
    this.u.uF.value = this.forca; this.malha.visible = this.forca > .01; this.g.instanceCount = Math.round({ baixo: 1300, medio: 3000, alto: 4800 }[M.q.nome]);
    const no = limita((this.forca - .02) * 1.3, 0, 1); U.uChuva.value = no;
    if (no > 0) {
      this.resto = Math.min((this.resto || 0) + dt, .05); let k = 0;
      while (this.resto > 0 && k++ < 3) { this.resto -= 1 / 60; const G = this.uS.uG.value; for (let i = 0; i < 6; i++) { if (Math.random() < no * .85) { const r = Math.random(); G[i].set(Math.random() * 128, Math.random() * 128, 1.5 + r * r * 1.7, .25 + r * .5); } else G[i].w = 0; } this.uS.t.value = this.a.texture; M.tela(this.matS, this.b); const x = this.a; this.a = this.b; this.b = x; }
      this.matN.uniforms.t.value = this.a.texture; M.tela(this.matN, this.n); U.tPingos.value = this.n.texture;
    }
    this.quadA.visible = this.arco > .003; if (this.quadA.visible) { this.uA.uInvPV.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); const s = U.uSolDir.value, l = Math.hypot(s.x, s.z) || 1, e = -.10; this.uA.uP.value.set(-s.x / l * Math.cos(e), Math.sin(e), -s.z / l * Math.cos(e), this.arco); }
  }
}
