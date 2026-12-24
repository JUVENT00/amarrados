// poeira.js — o que o vento carrega: grãos de luz no ar (calculados na placa de vídeo), gotas d'água e as gotas de luz.
import * as THREE from 'three';
import { U, usa, material, TRI, VERT_TELA, GLSL_RUIDO, limita } from './comum.js';
import { GLSL_CEU, usaCeu } from './ceu.js';

const NOS = 9;

export class Poeira {
  constructor(motor, vento) {
    this.m = motor; this.v = vento;
    this.centro = new THREE.Vector3(); this.passado = new THREE.Vector3();
    this.nos = Array.from({ length: NOS }, () => new THREE.Vector4()); this.nosV = Array.from({ length: NOS }, () => new THREE.Vector4());
    this.corrente = new THREE.Vector3(0, 0, 0);
    this.brilho = 1; this.ouro = 0; this.quantia = 1;
    this.uS = { tP: { value: null }, tV: { value: null }, uDC: { value: new THREE.Vector3() }, uCx: { value: new THREE.Vector3() }, uN1: { value: this.nos }, uN2: { value: this.nosV }, uDt: { value: 0 }, uCorr: { value: this.corrente }, uCaixa: { value: new THREE.Vector3(22, 7, 22) }, uIni: { value: 1 }, ...usa('uTempo', 'uLuz') };
    this.matS = material(VERT_TELA, GLSL_RUIDO + `
      layout(location=0) out vec4 oP; layout(location=1) out vec4 oV; uniform sampler2D tP,tV; uniform vec3 uDC,uCx,uCorr,uCaixa; uniform vec4 uN1[${NOS}],uN2[${NOS}],uLuz[6]; uniform float uDt,uTempo,uIni;
      void main(){
        ivec2 i=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tP,i,0),V=texelFetch(tV,i,0); vec2 f=gl_FragCoord.xy;
        if(uIni>.5){ P=vec4((hash1(f)*2.-1.)*uCaixa.x,(hash1(f+7.)*2.-1.)*uCaixa.y,(hash1(f+13.)*2.-1.)*uCaixa.z,0.); V=vec4(0,0,0,hash1(f+29.)); }
        P.xyz-=uDC; vec3 w=P.xyz+uCx;
        vec3 am=uCorr+vec3(sin(w.y*.9+uTempo*.31+w.z*.22),.55*sin(w.x*.33+uTempo*.27),sin(w.x*.41-uTempo*.23+w.y*.7))*.20;
        vec3 ac=vec3(0); float ex=0.;
        for(int k=0;k<${NOS};k++){ vec3 d=P.xyz-uN1[k].xyz; float R=uN1[k].w; float g=exp(-dot(d,d)/(R*R)); vec3 v=uN2[k].xyz; float s=length(v);
          vec3 T=s>.01?v/s:vec3(0); ac+=g*(v*.92+cross(T,d)*(1.1+s*.22)-d*(.35+s*.08)-V.xyz)*uN2[k].w; ex+=g*uN2[k].w*min(1.,s*.16); }
        V.xyz+=(am-V.xyz)*(1.-exp(-uDt*.55))+ac*(1.-exp(-uDt*7.));
        for(int k=0;k<6;k++){ if(uLuz[k].w<=.02) continue; vec3 d=uLuz[k].xyz-w; float q=dot(d,d); float g=exp(-q/14.); V.xyz+=(cross(normalize(d+1e-3),vec3(0,1,0))*1.6+vec3(0,.6,0)+d*.25-V.xyz*.2)*g*uDt*2.; P.w=max(P.w,g*1.6*min(1.,uLuz[k].w)); }
        float sp=length(V.xyz); if(sp>22.) V.xyz*=22./sp;
        P.xyz+=V.xyz*uDt; P.w=max(P.w*exp(-uDt*.55),min(1.,ex));
        if(w.y<.10&&V.y<0.) V.y=abs(V.y)*.5+.05;
        vec3 c=uCaixa; vec3 a=P.xyz; P.xyz=mod(P.xyz+c,2.*c)-c; if(distance(a,P.xyz)>.5){ P.w=0.; V.xyz=am; }
        if(P.y+uCx.y<.04) P.y=.04-uCx.y+hash1(f+uTempo)*uCaixa.y*.9;
        oP=P; oV=V; }`, this.uS);
    this.uD = { tP: { value: null }, tV: { value: null }, uCx: this.uS.uCx, uCaixa: this.uS.uCaixa, uA: { value: new THREE.Vector4(1, 0, 1, 0) }, uLado: { value: 64 },
      ...usa('uCam', 'uEspelhoY', 'uRes', 'uVentoCor', 'uLuzCor', 'uSolCor', 'uSolDir', 'uAmbiente', 'uHorizonte', 'uTempo') };
    this.pontos = new THREE.Points(new THREE.BufferGeometry(), material(`
      in vec3 position; uniform sampler2D tP,tV; uniform vec3 uCx,uCam,uCaixa,uVentoCor,uLuzCor,uSolCor,uSolDir,uAmbiente,uHorizonte; uniform mat4 projectionMatrix,viewMatrix; uniform vec4 uA; uniform float uLado,uEspelhoY,uTempo; uniform vec2 uRes; out vec3 vC; out vec3 vE;
      void main(){ int i=gl_VertexID, n=int(uLado); ivec2 q=ivec2(i%n,i/n); vec4 P=texelFetch(tP,q,0),V=texelFetch(tV,q,0); float s=V.w, s2=fract(s*57.3), s3=fract(s*113.7);
        vec3 w=P.xyz+uCx; w.y*=uEspelhoY; vec4 c=viewMatrix*vec4(w,1.); float z=-c.z; gl_Position=projectionMatrix*c;
        vec3 vv=V.xyz; vv.y*=uEspelhoY; vec4 c2=projectionMatrix*viewMatrix*vec4(w-vv*.028,1.); vec2 r=(gl_Position.xy/gl_Position.w-c2.xy/max(c2.w,.05))*uRes*.5; float L=length(r);
        float px=projectionMatrix[1][1]*uRes.y*.5/max(z,.05); float raio=(.0042+.0075*s2*s2*s2)*px; float fora=clamp((1.9-z)*.55,0.,1.); raio+=fora*px*.018;
        float d=max(raio,.62); float forca=min(1.,raio*raio/(d*d)*1.2+.10); forca*=mix(1.,.055,fora);
        L=min(L*.7,7.)*(1.-fora); float tam=min(2.*(d*2.0+L),64.); gl_PointSize=tam;
        vec3 b=abs(P.xyz)/uCaixa; float borda=1.-smoothstep(.72,1.,max(b.x,max(b.y,b.z)));
        vec3 dir=normalize(w-uCam); vec3 sd=uSolDir; sd.y*=uEspelhoY; float fr=pow(max(dot(dir,sd),0.),6.);
        float pisca=.55+.45*sin(uTempo*(1.+s2*2.6)+s*90.);
        vec3 calmo=uAmbiente*.9+uHorizonte*.35*(.25+fr)+uSolCor*(.10+fr*.85)*pisca;
        vec3 vivo=mix(uVentoCor*1.15,uLuzCor*2.4,clamp(uA.y*.8+step(.55,s3)*uA.y+max(0.,P.w-1.),0.,1.));
        vC=(calmo*uA.z*.72+vivo*P.w*P.w*(.35+1.4*s2)*pisca*1.25)*forca*borda*uA.x*smoothstep(.12,.7,z)*step(s,uA.w);
        float lr=length(r); vE=vec3((lr>.01?r/lr:vec2(1,0))*(d+L)*2./tam,d*2./tam); vC*=1./(1.+L*.22/d); if(uA.w<=0.||z<.05) gl_Position=vec4(2,2,2,1); }`,
    `in vec3 vC; in vec3 vE; out vec4 o; void main(){ vec2 p=(gl_PointCoord*2.-1.)*vec2(1,-1); float le=length(vE.xy); vec2 e=vE.xy/max(le,1e-4); float a=dot(p,e)/le, c=dot(p,vec2(-e.y,e.x))/vE.z; float r=a*a+c*c;
        float g=max(0.,1.-r); o=vec4(vC*g*g*(1.+r),0.); }`, this.uD, { transparent: true, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = 7;
    motor.antes.push((dt, cam) => this.passo(dt, cam)); motor.aoMudar.push((q) => this.refazer(q));
  }

  refazer(q) {
    const M = this.m, n = q.po; this.lado = n;
    if (this.a) { this.a.dispose(); this.b.dispose(); }
    const op = { type: M.f32 ? THREE.FloatType : THREE.HalfFloatType, min: THREE.NearestFilter, mag: THREE.NearestFilter, count: 2 };
    this.a = M.alvo(n, n, op); this.b = M.alvo(n, n, op);
    this.uS.uIni.value = 1; this.uD.uLado.value = n;
    this.pontos.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); this.pontos.geometry.setDrawRange(0, n * n);
  }

  passo(dt, cam) {
    const v = this.v, t = this._t || (this._t = new THREE.Vector3()), t2 = this._u || (this._u = new THREE.Vector3());
    cam.getWorldDirection(t); this.passado.copy(this.centro);
    const cy = cam.position.y; this.centro.set(cam.position.x + t.x * 13, cy < 10 ? Math.max(4.4, cy * .8 + 1.5) : cy - .5, cam.position.z + t.z * 13);
    this.uS.uCx.value.copy(this.centro); this.uS.uDC.value.copy(this.centro).sub(this.passado); if (this.uS.uIni.value) this.uS.uDC.value.set(0, 0, 0);
    for (let k = 0; k < NOS; k++) {
      const id = k * k * .021 + k * .035; v.tr.le(0, id, t); v.tr.le(0, id + .08, t2);
      this.nos[k].set(t.x - this.centro.x, t.y - this.centro.y, t.z - this.centro.z, .75 + k * .13 + v.forca * .5);
      this.nosV[k].set((t.x - t2.x) / .08, (t.y - t2.y) / .08, (t.z - t2.z) / .08, v.presente * (1 - k / (NOS + 3)) * .8);
    }
    this.uS.uDt.value = Math.min(dt, .04); this.uS.tP.value = this.a.textures[0]; this.uS.tV.value = this.a.textures[1];
    M_tela(this.m, this.matS, this.b); const x = this.a; this.a = this.b; this.b = x; this.uS.uIni.value = 0;
    this.uD.tP.value = this.a.textures[0]; this.uD.tV.value = this.a.textures[1];
    this.uD.uA.value.set(this.brilho, this.ouro, this.calmo ?? 1, this.quantia);
  }
}
const M_tela = (m, mat, alvo) => m.tela(mat, alvo);

// Gotas: sobem quando o vento raspa a água, caem devagar e abrem anéis onde tocam
export class Gotas {
  constructor(motor, agua) {
    this.m = motor; this.agua = agua; this.lista = []; this.i = 0; this.aoCair = null;
    const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.dados = new Float32Array(160 * 4); this.vels = new Float32Array(160 * 4);
    g.setAttribute('aG', this.aG = new THREE.InstancedBufferAttribute(this.dados, 4)); g.setAttribute('aV', this.aV = new THREE.InstancedBufferAttribute(this.vels, 4));
    this.aG.setUsage(THREE.DynamicDrawUsage); this.aV.setUsage(THREE.DynamicDrawUsage); g.instanceCount = 0;
    this.malha = new THREE.Mesh(g, material(`
      in vec3 position; in vec4 aG,aV; uniform mat4 projectionMatrix,viewMatrix; uniform float uEspelhoY; uniform vec2 uRes; out vec2 vQ; out vec3 vP; out vec3 vX,vY; out float vA;
      void main(){ vec3 w=aG.xyz; w.y*=uEspelhoY; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec3 v=aV.xyz; v.y*=uEspelhoY; vec2 e=vec2(dot(v,X),dot(v,Y)); float l=length(e); e=l>.01?e/l:vec2(0,1); float es=1.+min(l*.06,.9);
        float z=max(.1,-(viewMatrix*vec4(w,1.)).z), px=projectionMatrix[1][1]*uRes.y*.5/z, r=aG.w, mn=.9/px; vA=r<mn?(r*r)/(mn*mn):1.; r=max(r,mn); vA*=smoothstep(1.,2.6,z)*aV.w;
        vec2 q=position.xy; vec2 s=e*q.y*es+vec2(e.y,-e.x)*q.x/sqrt(es); vQ=position.xy; vX=X; vY=Y; vP=w; vP.xyz+=(X*s.x+Y*s.y)*r; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    GLSL_CEU + `in vec2 vQ; in vec3 vP; in vec3 vX,vY; in float vA; out vec4 o; uniform vec3 uCam,uSolCor,uLuzCor,uVentoCor,uAmbiente; uniform vec4 uLuz[6],uVentoPos; uniform float uEspelhoY;
      void main(){ float r=dot(vQ,vQ); if(r>1.) discard; vec3 V=normalize(uCam-vP), Z=normalize(cross(vX,vY)); vec3 N=normalize(vX*vQ.x+vY*vQ.y+Z*sqrt(1.-r));
        if(uEspelhoY<0.){ N.y=-N.y; V.y=-V.y; }
        vec3 R=reflect(-V,N), T=refract(-V,N,.75); float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);
        vec3 a=ceu(normalize(vec3(R.x,abs(R.y),R.z)),3.), b=ceu(normalize(vec3(T.x,abs(T.y)+.02,T.z)),2.5)*(T.y<0.?.62:1.);
        vec3 c=mix(b*(.55+.45*sqrt(1.-r)),a,F); c+=uSolCor*(pow(max(dot(R,uSolDir),0.),160.)*9.+pow(max(dot(T,uSolDir),0.),26.)*2.2);
        vec3 w=vP; w.y*=uEspelhoY; vec3 l=uVentoPos.xyz-w; c+=uVentoCor*uVentoPos.w*(.10+pow(max(dot(N,normalize(l)),0.),6.))*.8/(1.+dot(l,l));
        for(int i=0;i<6;i++){ if(uLuz[i].w<=0.) continue; vec3 k=uLuz[i].xyz-w; c+=uLuzCor*uLuz[i].w*(.25+2.2*pow(max(dot(N,normalize(k)),0.),5.))/(1.+dot(k,k)*.35); }
        float bo=smoothstep(1.,.80,r)*vA; o=vec4((c+uVentoCor*.018+uAmbiente*.25)*bo,bo*.60); }`,
    { ...usaCeu(), ...usa('uCam', 'uEspelhoY', 'uRes', 'uSolCor', 'uLuz', 'uLuzCor', 'uVentoPos', 'uVentoCor', 'uAmbiente') },
    { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 5;
  }
  nasce(x, y, z, vx, vy, vz, r, leve = 1) {
    const max = this.m.q.gotas; if (this.lista.length >= max) return;
    this.lista.push({ x, y, z, vx, vy, vz, r, t: 0, leve });
  }
  // coroa de gotas em volta de um ponto
  coroa(x, z, n, raio, sobe) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = .5 + Math.random() * .7; this.nasce(x + Math.cos(a) * raio * q, .06, z + Math.sin(a) * raio * q, Math.cos(a) * q * 1.1, sobe * (.5 + Math.random() * .8), Math.sin(a) * q * 1.1, .010 + Math.random() * Math.random() * .036, .42); } }
  rastro(v, dt) {
    const f = v.rente * v.presente * limita((v.vel - 4.5) / 9, 0, 1) * (.35 + v.forca * 1.5); this.i += f * dt * 46;
    while (this.i > 1) { this.i -= 1; const l = (Math.random() - .5) * 2, s = Math.sin(v.rumo), c = Math.cos(v.rumo);
      this.nasce(v.pos.x - s * Math.random() + c * l * .7, .05, v.pos.z + c * Math.random() + s * l * .7, s * v.vel * (.25 + Math.random() * .3) + c * l * 1.2, 1.1 + Math.random() * (1.2 + v.forca * 2.4), -c * v.vel * (.25 + Math.random() * .3) + s * l * 1.2, .006 + Math.random() * Math.random() * .024, .75); }
  }
  passo(dt) {
    const L = this.lista, D = this.dados, W = this.vels; let n = 0;
    for (let i = L.length - 1; i >= 0; i--) { const g = L[i]; g.t += dt; g.vy -= 5.2 * g.leve * dt; const k = Math.exp(-dt * .5); g.vx *= k; g.vz *= k; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      if (g.y < .02 && g.vy < 0) { this.agua.gota(g.x, g.z, .10 + g.r * 5, -(.05 + g.r * 7)); if (this.aoCair) this.aoCair(g); L[i] = L[L.length - 1]; L.pop(); } }
    for (const g of L) { const o = n * 4; D[o] = g.x; D[o + 1] = g.y; D[o + 2] = g.z; D[o + 3] = g.r; W[o] = g.vx; W[o + 1] = g.vy; W[o + 2] = g.vz; W[o + 3] = limita(g.t * 8, 0, 1); n++; }
    this.g.instanceCount = n; this.malha.visible = n > 0;
    if (n) { this.aG.needsUpdate = this.aV.needsUpdate = true; }
  }
}

// Gotas de luz. Enquanto dormem só existem no espelho: a água guarda o reflexo de uma luz que o céu ainda não tem.
export class Luzes {
  constructor(motor) {
    this.l = Array.from({ length: 6 }, (_, i) => ({ i, x: 0, y: 0, z: 0, fundo: 5, acesa: 0, raio: .55, forca: 0, medo: 0 }));
    this.uE = { value: this.l.map(() => new THREE.Vector4()) }; this.uP = { value: this.l.map(() => new THREE.Vector4()) };
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 6;
    this.malha = new THREE.Mesh(g, material(`
      in vec3 position; uniform vec4 uE[6],uP[6]; uniform mat4 projectionMatrix,viewMatrix; uniform float uEspelhoY,uTempo; uniform vec3 uCam; out vec2 vQ; out vec3 vI;
      void main(){ vec4 p=uP[gl_InstanceID], e=uE[gl_InstanceID]; float f=uEspelhoY<0.?e.x:e.y; vec3 w=vec3(p.x,uEspelhoY<0.?-e.z:p.y,p.z);
        vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vQ=position.xy*8.; f*=smoothstep(1.2,4.6,distance(vec3(w.x,abs(w.y),w.z),uCam)); vI=vec3(f,float(gl_InstanceID),e.w); vec4 c=viewMatrix*vec4(w+(X*position.x+Y*position.y)*p.w*8.,1.); gl_Position=f>.001?projectionMatrix*c:vec4(2,2,2,1); }`,
    GLSL_RUIDO + `in vec2 vQ; in vec3 vI; out vec4 o; uniform vec3 uLuzCor; uniform float uTempo;
      void main(){ float t=uTempo+vI.y*17.; float an=atan(vQ.y,vQ.x), r=length(vQ);
        float bo=1.+.060*sin(an*2.+t*.9)+.045*sin(an*3.-t*1.3); float q=r/bo;
        float n=sqrt(max(0.,1.-q*q)); vec2 e=vQ/(.7+n*.6); e+=.35*vec2(ruido2(e*1.3+t*.3)-.5,ruido2(e*1.3-t*.27+7.)-.5);
        float v=abs(ruido2(e*2.1+vec2(t*.20,-t*.26))-.5)*2.; v=pow(1.-v,5.); float v2=pow(1.-abs(ruido2(e*4.3-vec2(t*.31,t*.17))-.5)*2.,6.);
        float corpo=smoothstep(1.10,.30,q)*(.34+.62*n*n+.26*v*n+.16*v2*n+1.0*pow(n,8.));
        float halo=.50*exp(-r*.95)+.080*exp(-r*.44); halo*=smoothstep(8.,4.,r);
        vec3 cor=mix(uLuzCor,vec3(1.,.86,.62),clamp(corpo*.35,0.,.6));
        vec3 c=(cor*corpo*1.15+uLuzCor*halo*1.1)*vI.x; c=mix(c,vec3(dot(c,vec3(.4)))*vec3(.55,.68,.9),vI.z*.8); o=vec4(c,0.); }`,
    { uE: this.uE, uP: this.uP, ...usa('uEspelhoY', 'uTempo', 'uLuzCor', 'uCam') }, { transparent: true, side: THREE.DoubleSide, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 8;
    motor.antes.push(() => this.envia());
  }
  envia() {
    const t = U.uTempo.value; let n = 0;
    for (const l of this.l) {
      const pulso = .82 + .18 * Math.sin(t * .9 + l.i * 2.1);
      this.uP.value[l.i].set(l.x, l.y, l.z, l.raio);
      // x: força no espelho, y: força no ar, z: altura do reflexo, w: medo
      const esp = l.forca * pulso * (1 - l.medo * .75);
      this.uE.value[l.i].set(esp, esp * l.acesa, l.acesa > .001 ? l.y : l.fundo + l.medo * 3, l.medo);
      U.uLuz.value[l.i].set(l.x, l.y, l.z, l.acesa * l.forca * pulso * (l.raio < .2 ? .42 : .9)); if (l.acesa * l.forca > .001) n = l.i + 1;
    }
    U.uQtd.value.x = n;
  }
}
