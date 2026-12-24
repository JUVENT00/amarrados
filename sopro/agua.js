// agua.js — o espelho: ondas de verdade (simulação que segue o vento), mar que acorda aos poucos, reflexo e brilho do sol.
import * as THREE from 'three';
import { U, usa, material, VERT_TELA, GLSL_RUIDO, limita } from './comum.js';
import { GLSL_CEU, usaCeu } from './ceu.js';

const NO = 20;          // ondas somadas em cada ladrilho
const LADO_A = 26, LADO_B = 4.3; // metros de cada ladrilho

function sorteia(sem) { let s = sem; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// escolhe ondas que se encaixam no ladrilho, com energia espalhada em volta do rumo do vento
function espectro(lado, kmin, kmax, rumo, abre, queda, inclina, sem) {
  const r = sorteia(sem), o = []; let soma = 0;
  while (o.length < NO) {
    const k = kmin * Math.pow(kmax / kmin, (o.length + r() * .9) / NO), a = rumo + (r() + r() + r() - 1.5) * abre;
    const kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k);
    if (!kx && !kz) continue;
    if (o.some((q) => q.kx === kx && q.kz === kz)) { if (r() < .8) continue; }
    const K = 2 * Math.PI * Math.hypot(kx, kz) / lado;
    const incl = Math.pow(Math.hypot(kx, kz), queda) * (.6 + .8 * r());
    soma += incl * incl * .5;
    o.push({ kx, kz, K, incl, fase: r() * 6.283, w: Math.sqrt(9.81 * K + 7.4e-5 * K * K * K) });
  }
  const g = inclina / Math.sqrt(soma);
  for (const q of o) q.incl *= g;
  return o;
}

const GLSL_ONDAS = `
uniform sampler2D tOndaA,tOndaB; uniform vec2 uMar,uQtd; uniform vec4 uAnel[4]; uniform vec2 uAnelF[4];
const mat2 G1=mat2(.7986,.6018,-.6018,.7986), G2=mat2(.3256,-.9455,.9455,.3256);
float anelAltura(vec2 p){ float h=0.; for(int i=0;i<int(uQtd.y);i++){ if(uAnel[i].w<=0.) continue; float r=length(p-uAnel[i].xy),u=(r-uAnel[i].z)/uAnelF[i].y;
    h+=uAnel[i].w*exp(-u*u)*sin(6.2832*(r-uAnel[i].z)/uAnelF[i].x)/(1.+r*.022)*smoothstep(230.,90.,r); } return h; }
`;
// só no pixel: longe, a crista fica mais fina que um ponto da tela; aí ela vira aspereza em vez de serrilhado
const GLSL_ANEL = `uniform vec3 uAnelC[4];
vec3 anelLuz(vec2 p,float fw){ vec3 c=vec3(0); for(int i=0;i<int(uQtd.y);i++){ if(uAnel[i].w<=0.) continue; float r=length(p-uAnel[i].xy),u=(r-uAnel[i].z)/(uAnelF[i].y*.55),f=exp(-pow(fw*5./uAnelF[i].x,2.));
    float b=mix(.17,pow(.5+.5*sin(6.2832*(r-uAnel[i].z)/uAnelF[i].x+.5),14.),f); c+=uAnelC[i]*exp(-u*u)*b*(.45+.55*f*sin(p.x*1.9+sin(p.y*1.3)*2.)*sin(p.y*1.7))*smoothstep(260.,60.,r)*smoothstep(0.,7.,r); } return c; }
vec3 anelIncl(vec2 p,float fw){ vec3 s=vec3(0); for(int i=0;i<int(uQtd.y);i++){ if(uAnel[i].w<=0.) continue; vec2 d=p-uAnel[i].xy; float r=length(d)+1e-3,u=(r-uAnel[i].z)/uAnelF[i].y,k=6.2832/uAnelF[i].x,f=exp(-pow(fw*k*.90,2.));
    float A=uAnel[i].w*exp(-u*u)*k/(1.+r*.022)*smoothstep(230.,90.,r); s.xy+=d/r*A*f*cos(k*(r-uAnel[i].z)); s.z+=A*A*(1.-f*f)*.5; } return s; }
`;

export class Agua {
  constructor(motor) {
    this.m = motor;
    this.ondA = espectro(LADO_A, 1, 13, -1.35, .75, -.55, .075, 7);
    this.ondB = espectro(LADO_B, 1, 14, -1.2, 1.15, -.35, .085, 91);
    const vec = () => ({ value: Array.from({ length: NO }, () => new THREE.Vector4()) });
    const fragOnda = `in vec2 vUv; out vec4 o; uniform vec4 uO[${NO}]; uniform float uK;
      void main(){ vec2 s=vec2(0); float h=0.; for(int i=0;i<${NO};i++){ vec4 q=uO[i]; float a=6.2831853*dot(q.xy,vUv)+q.w; float l=length(q.xy);
        s+=q.xy/l*q.z*cos(a); h+=q.z/(l*uK)*sin(a); } o=vec4(s,h,dot(s,s)); }`;
    this.matA = material(VERT_TELA, fragOnda, { uO: vec(), uK: { value: 2 * Math.PI / LADO_A } });
    this.matB = material(VERT_TELA, fragOnda, { uO: vec(), uK: { value: 2 * Math.PI / LADO_B } });

    // simulação: altura, velocidade, presença do vento, água batida
    this.uS = {
      t: { value: null }, uDesl: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector4() },
      uDe: { value: new THREE.Vector2() }, uAte: { value: new THREE.Vector2() }, uSopro: { value: new THREE.Vector4() },
      uGota: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, ...usa('uTempo'),
    };
    this.matSim = material(VERT_TELA, GLSL_RUIDO + `out vec4 o; uniform sampler2D t; uniform vec2 uDesl,uDe,uAte; uniform vec4 uC,uSopro,uGota[10]; uniform float uTempo;
      vec4 b(ivec2 p){ int n=int(uC.x); if(p.x<0||p.y<0||p.x>=n||p.y>=n) return vec4(0); return texelFetch(t,p,0); }
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(uDesl); vec4 c=b(p);
        vec4 l=b(p+ivec2(-1,0)),r=b(p+ivec2(1,0)),d=b(p+ivec2(0,-1)),u=b(p+ivec2(0,1));
        vec4 e=b(p+ivec2(-1,-1)),f=b(p+ivec2(1,-1)),g=b(p+ivec2(-1,1)),h=b(p+ivec2(1,1));
        vec4 lap=(4.*(l+r+d+u)+e+f+g+h-20.*c)/6.;
        float dt=uC.z,dx=uC.y;
        float vel=c.g+uC.w*lap.r*dt+lap.g*.055; float alt=c.r;
        vec2 x=(gl_FragCoord.xy-.5*uC.x)*dx;
        vec2 ab=uAte-uDe,ap=x-uDe; float k=clamp(dot(ap,ab)/max(dot(ab,ab),1e-5),0.,1.); vec2 q=ap-ab*k; float R=uSopro.x;
        float n=ruido2(x*2.1+uTempo*1.7)*.7+ruido2(x*5.3-uTempo*2.3)*.5;
        float gg=exp(-dot(q,q)/(R*R));
        vel-=gg*uSopro.y*(.45+n)*dt;
        float larg=exp(-dot(q,q)/(R*R*5.));
        for(int i=0;i<10;i++){ vec4 G=uGota[i]; if(G.w==0.) continue; vec2 w=x-G.xy; float a=dot(w,w)/(G.z*G.z); if(a<9.) vel+=G.w*(1.-a*1.05)*exp(-a)*dt*60.; }
        vel*=exp(-dt*(.34+c.a*1.1)); alt=(alt+vel*dt)*exp(-dt*.10);
        float pres=(c.b+lap.b*.09)*exp(-dt*.20); pres=max(pres,larg*uSopro.z);
        float ag=(c.a+lap.a*.05)*exp(-dt*.42); ag=min(1.,ag+gg*uSopro.w*dt);
        vec2 m=abs(gl_FragCoord.xy/uC.x*2.-1.); float bd=smoothstep(1.,.86,max(m.x,m.y));
        alt*=mix(.9,1.,bd); vel*=mix(.88,1.,bd);
        o=vec4(clamp(alt,-1.2,1.2),clamp(vel,-9.,9.),clamp(pres,0.,1.5),ag);
      }`, this.uS);
    this.matDer = material(VERT_TELA, `out vec4 o; uniform sampler2D t; uniform vec4 uC;
      float b(ivec2 p){ return texelFetch(t,clamp(p,ivec2(0),ivec2(int(uC.x)-1)),0).r; }
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 c=texelFetch(t,p,0);
        vec2 s=vec2(b(p+ivec2(1,0))-b(p+ivec2(-1,0)),b(p+ivec2(0,1))-b(p+ivec2(0,-1)))*.5/uC.y;
        o=vec4(s,c.b,c.a); }`, { t: { value: null }, uC: this.uS.uC });

    this.uAgua = {
      ...usaCeu(), ...usa('uCam', 'uRes', 'uMar', 'uQtd', 'uAnel', 'uAnelF', 'uAnelC', 'uSimC', 'uSimT', 'uLuz', 'uLuzCor', 'uVentoPos', 'uVentoCor', 'uSolCor', 'uAmbiente', 'uHorizonte', 'tOndaA', 'tOndaB', 'tSim', 'tDeriv', 'tTerra', 'uTerra', 'tPingos', 'uChuva'),
      projectionMatrix: { value: null }, viewMatrix: { value: null },
      tReflexo: { value: null },
      uEsp: { value: new THREE.Vector4(.16, 1 / 1100, 1, .05) }, // reflexo de frente, bruma, brilho do sol, aspereza
      uFundo: { value: new THREE.Vector3(.010, .040, .052) },
      uViva: { value: new THREE.Vector3(.10, .30, .26) },
    };
    delete this.uAgua.projectionMatrix; delete this.uAgua.viewMatrix;
    this.malha = new THREE.Mesh(new THREE.BufferGeometry(), material(`
      in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform vec3 uCam; uniform sampler2D tSim; uniform vec2 uSimC; uniform float uSimT;
      out vec3 vP; out vec2 vX; out vec3 vBruma;` + GLSL_CEU + GLSL_ONDAS + `
      void main(){
        vec2 x=uCam.xz+position.xy*position.z; float r=position.z, perto=smoothstep(110.,20.,r);
        float h=anelAltura(x)*smoothstep(52.,24.,r);
        if(perto>0.){
          h+=perto*(textureLod(tOndaA,x/${LADO_A}.,0.).b+textureLod(tOndaA,G1*x/61.7+.37,0.).b*1.9)*uMar.x;
          vec2 s=(x-uSimC)/uSimT; float m=max(abs(s.x),abs(s.y)); if(m<.5) h+=textureLod(tSim,s+.5,0.).r;
        }
        vec2 dh=x-uCam.xz; vBruma=ceu(normalize(vec3(dh.x+1e-4,.012*length(dh)+1e-5,dh.y)),3.);
        vX=x; vP=vec3(x.x,h,x.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`, GLSL_RUIDO + GLSL_CEU + GLSL_ONDAS + GLSL_ANEL + `
      in vec3 vP; in vec2 vX; in vec3 vBruma; out vec4 o;
      uniform vec3 uCam,uLuzCor,uVentoCor,uSolCor,uAmbiente,uFundo,uViva; uniform vec2 uRes,uSimC; uniform float uSimT;
      uniform vec4 uLuz[6],uVentoPos,uEsp,uTerra; uniform sampler2D tDeriv,tReflexo,tTerra,tPingos; uniform mat4 viewMatrix; uniform float uChuva; uniform vec3 uHorizonte;
      // distância até a borda da bolha mais próxima: é o que desenha a renda da espuma
      float teia(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), r=g+vec2(hash1(i+g),hash1(i+g+17.3))-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else b=min(b,d); } return sqrt(b)-sqrt(a); }
      void main(){
        vec3 V=uCam-vP; float dist=length(V); V/=dist;
        vec4 a1=texture(tOndaA,vX/${LADO_A}.), a2=texture(tOndaA,G1*vX/61.7+.37);
        vec4 b1=texture(tOndaB,vX/${LADO_B}), b2=texture(tOndaB,G2*vX/1.83+.21), a3=texture(tOndaA,G2*vX/187.+.11);
        // rajadas: manchas em que o ar encosta mais na água (e o desenho das ondas nunca se repete igual)
        float raj=smoothstep(-.115,.115,a3.x*.9+texture(tOndaA,G1*vX/610.+.4).y); vec2 mar=uMar*vec2(mix(.52,1.30,raj),mix(.45,1.55,raj));
        vec2 q=(vX-uSimC)/uSimT; vec2 m=abs(q); float dentro=smoothstep(.5,.40,max(m.x,m.y));
        vec4 D=texture(tDeriv,q+.5)*dentro;
        float pres=D.z, bat=D.w;
        vec2 sa=a1.xy*mix(1.,.72,raj)+a2.xy*G1*.85+a3.xy*G2*.55, sb=b1.xy, sc=b2.xy*G2;
        float fino=mar.y+pres*.16+bat*1.5;
        float fw=length(fwidth(vX)); vec3 an=anelIncl(vX,fw);
        vec2 s=sa*mar.x+sb*(fino+bat*.8)+sc*(fino*.8+bat*1.2)+D.xy+an.xy;
        float ch=0.; if(uChuva>0.){ vec4 g1=texture(tPingos,vX/2.6), g2=texture(tPingos,G1*vX/3.9+.31); ch=uChuva; s+=(g1.xy+g2.xy*G1*.8)*ch*.95; } // pingos
        // o que as ondinhas longe não mostram vira aspereza (é isso que abre a estrada de luz do sol)
        float va=max(0.,a1.w-dot(a1.xy,a1.xy))+max(0.,a2.w-dot(a2.xy,a2.xy))*.7;
        float vb=(max(0.,b1.w-dot(b1.xy,b1.xy))+max(0.,b2.w-dot(b2.xy,b2.xy))*.7);
        float var=va*mar.x*mar.x+vb*fino*fino*1.4+an.z+ch*smoothstep(4.,40.,dist)*.0065;
        vec3 N=normalize(vec3(-s.x,1.,-s.y));
        float nv=max(dot(N,V),.015); vec3 R=reflect(-V,N); R.y=max(abs(R.y),.0015); R=normalize(R);
        float F=uEsp.x+(1.-uEsp.x)*pow(1.-nv,5.); F*=1.-bat*.22;
        float asp=sqrt(var)+uEsp.w*.02;
        vec3 refl=ceu(R,clamp(log2(1.+asp*900.),0.,6.));
        // vento, gotas, luzes e frases no espelho
        vec2 uv=gl_FragCoord.xy/uRes; vec3 lado=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); vec2 L=normalize(lado.xz+1e-5), T=vec2(L.y,-L.x);
        vec2 des=vec2(dot(s,L)*.20,dot(s,T)*.34)*(.35+1.4/(1.+dist*.10)); des*=.030/(.030+length(des));
        vec4 ob=textureLod(tReflexo,uv+des,clamp(log2(1.+asp*70.+length(des)*18.),0.,4.));
        refl=refl*(1.-ob.a)+ob.rgb;
        // corpo da água: fundo escuro, crista acesa contra o sol, luzes por baixo
        vec3 corpo=uFundo*(uAmbiente*2.2+.004);
        float cr=max(0.,vP.y*2.2+.05+dot(s,-normalize(uSolDir.xz))*.9); vec3 Vp=normalize(vec3(-V.x,0.,-V.z));
        corpo+=uViva*uSolCor*(.03+cr*.42)*pow(max(0.,dot(Vp,normalize(vec3(uSolDir.x,0.,uSolDir.z)))),3.)*.55;
        // perto da terra: fundo claro no raso e espuma na beira
        float espuma=0.; if(uTerra.w>.002){ vec2 ct=(vX-uTerra.xy)/uTerra.z; if(max(abs(ct.x),abs(ct.y))<.498){ float h=textureLod(tTerra,ct+.5,0.).r, e=smoothstep(0.,1.,clamp(uTerra.w*1.55-length(ct*vec2(1.1,1.5))*1.2,0.,1.)), prof=vP.y-mix(h*.30-21.,h,e);
          float sobe=1.-smoothstep(.75,1.,uTerra.w), n1=ruido2(vX*.75+vec2(uTempo*.35,-uTempo*.22)), n2=ruido2(vX*2.9-uTempo*.5); corpo=mix(corpo,vec3(.17,.14,.095)*(uAmbiente*1.3+uSolCor*.05)+uViva*uAmbiente*.35,exp(-max(prof,0.)*.95)*.62);
          float q=prof+(n1-.5)*.9, fx=fract(q*.62+uTempo*.13); // cada onda chega com a frente cheia e deixa renda atrás
          float De=smoothstep(1.,.86,fx)*smoothstep(.0,.86,fx)*exp(-max(q,0.)*.85)*step(-1.,q)*.95; De=max(De,smoothstep(.34,.0,prof)*(.55+.45*n1)); De=max(De,sobe*exp(-abs(prof)*.42)*(.45+.55*n1)); De*=1.-smoothstep(70.,240.,dist)*.55;
          if(De>.03){ vec2 g=vX*1.05+vec2(n1,n2)*.8+vec2(uTempo*.05,-uTempo*.04); float k=min(teia(g),teia(g*2.6+5.)*1.2+.05), w=De*sqrt(De)*.95-.10; espuma=mix((1.-smoothstep(w,w+.20,k))*smoothstep(.03,.25,De)*(.62+.38*n2),De*.55,smoothstep(26.,90.,dist)); } } }
        for(int i=0;i<int(uQtd.x);i++){ if(uLuz[i].w<=0.) continue; vec3 l=uLuz[i].xyz-vP; float d2=dot(l,l); corpo+=uLuzCor*uLuz[i].w*.34/(1.+d2*.62)*exp(-sqrt(d2)*.24);
          vec3 h=normalize(normalize(l)+V); refl+=uLuzCor*uLuz[i].w*pow(max(dot(h,N),0.),220.)*2.2/(1.+d2*.06); }
        { vec3 l=uVentoPos.xyz-vP; float d2=dot(l,l); corpo+=uVentoCor*uVentoPos.w*.05/(1.+d2*.5); vec3 h=normalize(l/sqrt(d2)+V); refl+=uVentoCor*uVentoPos.w*pow(max(dot(h,N),0.),90.)*.85/(1.+d2*.05); }
        vec3 c=mix(corpo,refl,F);
        // sol na água
        float sl=max(uSolDir.y,0.); vec3 H=normalize(V+uSolDir); float nh=max(dot(N,H),0.), a=clamp(.0011+var*1.6+uEsp.w*.012,.0011,.35);
        float dn=nh*nh*(a-1.)+1.; float Dg=a/(PI*dn*dn); float Fh=.03+.97*pow(1.-max(dot(V,H),0.),5.);
        float esp=Dg*Fh*.25/max(.09,nv+.05)*smoothstep(0.,.03,sl+.012);
        c+=uSolCor*min(esp,90.)*uEsp.z*(1.-bat*.3);
        c+=anelLuz(vX,fw)*(.35+.65*F); c=mix(c,uAmbiente*1.25+uHorizonte*.25+uSolCor*max(.03,uSolDir.y)*.55,espuma*.80);
        // bruma que apaga a linha do horizonte
        c=mix(c,vBruma,1.-exp(-dist*uEsp.y));
        o=vec4(max(c,0.),1.);
      }`, this.uAgua, { depthTest: true, depthWrite: true }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 1;

    this.fila = []; // gotas que vão cair na simulação
    this.sopro = { x: 0, z: 0, ax: 0, az: 0, raio: 1.2, pressao: 0, presenca: 0, batida: 0 };
    this.resto = 0; this.quadros = 0;
    this.aneis = [];
    motor.antes.push((dt, cam) => this.passo(dt, cam));
    motor.aoMudar.push((q) => this.refazer(q));
  }

  refazer(q) {
    const M = this.m;
    for (const n of ['oA', 'oB', 's0', 's1', 'der']) if (this[n]) this[n].dispose();
    const op = { mips: true, min: THREE.LinearMipmapLinearFilter, wrap: THREE.RepeatWrapping, aniso: q.nome === 'baixo' ? 1 : 2 };
    this.oA = M.alvo(q.onda, q.onda, op); this.oB = M.alvo(q.onda, q.onda, op);
    U.tOndaA.value = this.oA.texture; U.tOndaB.value = this.oB.texture;
    this.N = q.sim; this.dx = q.simT / q.sim;
    U.uSimT.value = q.simT;
    this.s0 = M.alvo(q.sim, q.sim, {}); this.s1 = M.alvo(q.sim, q.sim, {});
    this.der = M.alvo(q.sim, q.sim, { mips: true, min: THREE.LinearMipmapLinearFilter, aniso: q.nome === 'baixo' ? 1 : 2 });
    for (const t of [this.s0, this.s1, this.der]) { M.r.setRenderTarget(t); M.r.setClearColor(0, 0); M.r.clear(true, false, false); }
    U.tDeriv.value = this.der.texture; U.tSim.value = this.s0.texture;
    const C = 3.3; // velocidade das ondinhas (m/s)
    this.uS.uC.value.set(q.sim, this.dx, 1 / 60, C * C / (this.dx * this.dx));
    this.cx = this.cz = null;
    // malha em leque: detalhe perto, simples longe
    const g = this.malha.geometry, A = q.ang, B = q.aneis, p = new Float32Array((A * B + 1) * 3), idx = [];
    p[2] = 0; const r0 = .35, k = Math.pow(620 / r0, 1 / (B - 2));
    for (let j = 0; j < B; j++) { const r = j === B - 1 ? 46000 : r0 * Math.pow(k, j); for (let i = 0; i < A; i++) { const a = (i + (j & 1) * .5) / A * 6.2831853, o = (1 + j * A + i) * 3; p[o] = Math.cos(a); p[o + 1] = Math.sin(a); p[o + 2] = r; } }
    for (let i = 0; i < A; i++) idx.push(0, 1 + (i + 1) % A, 1 + i);
    for (let j = 0; j < B - 1; j++) for (let i = 0; i < A; i++) { const a = 1 + j * A + i, b = 1 + j * A + (i + 1) % A, c = a + A, d = b + A; if (j & 1) idx.push(a, d, c, a, b, d); else idx.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx.length > 65535 || p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
    this.malha.material.side = THREE.DoubleSide;
  }

  gota(x, z, raio, forca) { if (this.fila.length < 60) this.fila.push([x, z, raio, forca]); }

  // anel grande que corre até o horizonte
  anel(x, z, amp, comp = 7, larg = 7, vel = 11, luz = null, some = .22) {
    const a = { x, z, r: .1, amp, comp, larg, vel, t: 0, luz, some };
    if (this.aneis.length >= 4) this.aneis.shift();
    this.aneis.push(a); return a;
  }

  // altura aproximada da água (pra câmera e gotas)
  altura() { return 0; }

  passo(dt, cam) {
    const M = this.m, t = U.uTempo.value;
    // ladrilhos de onda
    if (U.uMar.value.x > .001 || U.uMar.value.y > .001 || this.quadros < 2 || true) {
      const poe = (mat, ond, vel) => { const o = mat.uniforms.uO.value; for (let i = 0; i < NO; i++) { const q = ond[i]; o[i].set(q.kx, q.kz, q.incl, (q.fase - q.w * t * vel) % 6.2831853); } };
      poe(this.matA, this.ondA, .78); M.tela(this.matA, this.oA);
      if (M.q.nome !== 'baixo' || (this.quadros & 1) === 0) { poe(this.matB, this.ondB, .72); M.tela(this.matB, this.oB); }
    }
    this.quadros++;
    // anéis
    for (const a of this.aneis) { a.t += dt; a.r += a.vel * dt; }
    this.aneis = this.aneis.filter((a) => a.t < 34);
    U.uQtd.value.y = Math.min(4, this.aneis.length);
    for (let i = 0; i < 4; i++) {
      const a = this.aneis[i], A = U.uAnel.value[i], F = U.uAnelF.value[i];
      if (a) { A.set(a.x, a.z, a.r, a.amp * limita(a.t * 1.6, 0, 1) * limita((34 - a.t) / 8, 0, 1)); F.set(a.comp * (1 + a.t * .03), a.larg * (1 + a.t * .05)); const C = U.uAnelC.value[i]; if (a.luz) C.fromArray(a.luz).multiplyScalar(Math.exp(-a.t * a.some) * limita(a.t * 3, 0, 1)); else C.setScalar(0); } else A.w = 0;
    }
    // simulação em passo fixo de 60 por segundo
    this.resto = Math.min(this.resto + dt, 3 / 60);
    const S = this.sopro, u = this.uS, dx = this.dx;
    let n = 0;
    while (this.resto >= 1 / 60 - 1e-6 && n < 3) {
      this.resto -= 1 / 60; n++;
      const d = this._d || (this._d = new THREE.Vector3()); cam.getWorldDirection(d);
      const l = Math.hypot(d.x, d.z) || 1, av = M.q.simT * .30, cx = Math.round((cam.position.x + d.x / l * av) / dx), cz = Math.round((cam.position.z + d.z / l * av) / dx);
      if (this.cx === null) { this.cx = cx; this.cz = cz; }
      // o centro anda no máximo uns pixels por passo pra não perder ondas de uma vez
      u.uDesl.value.set(cx - this.cx, cz - this.cz); this.cx = cx; this.cz = cz;
      const X = cx * dx, Z = cz * dx; U.uSimC.value.set(X, Z);
      u.uDe.value.set(S.ax - X, S.az - Z); u.uAte.value.set(S.x - X, S.z - Z); S.ax = S.x; S.az = S.z;
      u.uSopro.value.set(S.raio, S.pressao, S.presenca, S.batida);
      for (let i = 0; i < 10; i++) { const g = this.fila.shift(), G = u.uGota.value[i]; if (g) G.set(g[0] - X, g[1] - Z, Math.max(g[2], dx * 1.3), g[3]); else G.w = 0; }
      u.t.value = this.s0.texture; M.tela(this.matSim, this.s1);
      const x = this.s0; this.s0 = this.s1; this.s1 = x;
    }
    if (n) { this.matDer.uniforms.t.value = this.s0.texture; M.tela(this.matDer, this.der); }
    U.tSim.value = this.s0.texture;
    this.uAgua.tReflexo.value = M.aReflexo.texture;
  }
}
