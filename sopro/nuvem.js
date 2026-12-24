// nuvem.js — nuvens de volume de verdade: bolas macias que se fundem, esculpidas por ruído, atravessadas pela luz do sol.
// Cada nuvem é um corpo mole: o vento empurra, estica, abre um túnel; perto de outra, elas se juntam.
import * as THREE from 'three';
import { U, usa, material, VERT_TELA, TRI, GLSL_RUIDO, limita, chega, suave, mistura } from './comum.js';
import { volume } from './nevoa.js';

export const BOLAS = 16, FUROS = 6;

export class Nuvens {
  constructor(motor) {
    this.m = motor; this.lista = []; this.furos = []; this.neblina = 1 / 520; this.ligada = true; this.folga = 1; this.luz = { sol: 1, cima: 1, baixo: 1, branco: .55 };
    this.u = {
      ...usa('uCam', 'uTempo', 'uSolDir', 'uVentoPos', 'uVentoCor', 'uLuzCor'),
      tN: { value: null }, uInvPV: { value: new THREE.Matrix4() }, uB: { value: Array.from({ length: BOLAS }, () => new THREE.Vector4()) }, uNB: { value: 0 },
      uF: { value: Array.from({ length: FUROS }, () => new THREE.Vector4()) }, uNF: { value: 0 }, uNP: { value: 1 }, uFino: { value: 1.25 },
      uC: { value: new THREE.Vector4(1, 0, 0, 0) }, // densidade, carga de chuva, semente, brilho por dentro
      uE: { value: new THREE.Vector4(1 / 9, 1 / 3.1, .20, 1 / 520) }, // escala do ruído grande, do fino, quanto esculpe, bruma
      uBase: { value: new THREE.Vector2(0, 1) }, // altura do pé da nuvem e altura total
      uLzSol: { value: new THREE.Vector3() }, uLzCima: { value: new THREE.Vector3() }, uLzBaixo: { value: new THREE.Vector3() }, uAr: { value: new THREE.Vector3() }, // luz que chega: sol, céu de cima, claridade de baixo, bruma
    };
    this.uZ = { value: -1 }; // -1: a nuvem fica na frente de tudo; 1: só onde não há mar nem terra
    this.quad = new THREE.Mesh(TRI, material(`in vec3 position; out vec2 vUv; uniform float uZ; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,uZ,1.); }`, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; void main(){ o=texture(t,vUv)*.32+(texture(t,vUv+px*vec2(.9,.4))+texture(t,vUv+px*vec2(-.9,-.4))+texture(t,vUv+px*vec2(-.4,.9))+texture(t,vUv+px*vec2(.4,-.9)))*.17; }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, uZ: this.uZ }, { transparent: true, depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.quad.frustumCulled = false; this.quad.renderOrder = 4; this.quad.visible = false; motor.mundo.add(this.quad);
    this._passo = (dt, cam) => this.desenha(dt, cam); this._mudou = (q) => this.refazer(q); motor.antes.push(this._passo); motor.aoMudar.push(this._mudou);
  }
  async carregar(baixa) { this.u.tN.value = await volume(baixa, 'nuvem.webp'); this.refazer(this.m.q); }

  encerra() { const M = this.m; M.mundo.remove(this.quad); M.antes.splice(M.antes.indexOf(this._passo), 1); M.aoMudar.splice(M.aoMudar.indexOf(this._mudou), 1); if (this.alvo) this.alvo.dispose(); if (this.mat) this.mat.dispose(); this.quad.material.dispose(); if (this.u.tN.value) this.u.tN.value.dispose(); }

  refazer(q) {
    if (this.mat) this.mat.dispose();
    this.mat = material(VERT_TELA, GLSL_RUIDO + `
      in vec2 vUv; out vec4 o; uniform sampler3D tN; uniform mat4 uInvPV; uniform vec3 uCam,uSolDir,uLzSol,uLzCima,uLzBaixo,uAr,uVentoCor,uLuzCor; uniform vec4 uB[NB],uF[NF],uC,uE,uVentoPos; uniform vec2 uBase; uniform int uNB,uNF,uNP; uniform float uTempo,uFino;
      // campo das bolas (passa de ISO = dentro) e quanto de nuvem existe entre o ponto e o sol
      float campo(vec3 p,out float oc){ float f=0.; oc=0.;
        for(int i=0;i<uNB;i++){ vec3 d=uB[i].xyz-p; float r=uB[i].w; float dd=dot(d,d), b=dot(d,uSolDir), i2=1./(r*r); vec3 e=d; e.y*=e.y>0.?1.42:1.; float k=max(0.,1.-dot(e,e)*i2*.44); f+=k*k*k; oc+=r*exp(-max(0.,dd-b*b)*i2*1.5)*clamp(.5+.62*b/r,0.,1.); }
        for(int i=0;i<uNF;i++){ vec3 d=uF[i].xyz-p; float r=uF[i].w; f-=1.5*exp(-dot(d,d)/(r*r)*1.6); }
        return f; }
      float hg(float c,float g){ float a=1.+g*g-2.*g*c; return (1.-g*g)/(a*sqrt(a)); }
      const float ISO=.17;
      void main(){
        vec4 a=uInvPV*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam);
        float t0=1e5,t1=0.; for(int i=0;i<uNB;i++){ vec3 q=uB[i].xyz-uCam; float R=uB[i].w*1.42, b=dot(q,d), h=R*R-dot(q,q)+b*b; if(h<=0.) continue; h=sqrt(h); if(b+h<=0.) continue; t0=min(t0,max(0.,b-h)); t1=max(t1,b+h); }
        if(t0>=t1){ o=vec4(0); return; }
        float c=dot(d,uSolDir), carga=uC.y; float f0=.62*min(hg(c,.76),7.)+.82, f1=.55*hg(c,.42)+.62, f2=1.;
        float largo=(t1-t0)/float(uNP)*1.55, fino=clamp((t1-t0)/float(uNP)*.60,.20,uFino), t=t0+ign(gl_FragCoord.xy)*fino*1.2, T=1., tm=0., pm=0.; vec3 L=vec3(0);
        vec3 anda=vec3(uTempo*.10+uC.z*7.,-uTempo*.05,uC.z*3.1);
        for(int i=0;i<NP;i++){
          if(t>=t1||T<.015||i>=uNP) break; vec3 p=uCam+d*t; float oc, f=campo(p,oc);
          if(f<ISO-uE.z*.55){ t+=max(fino,largo*clamp((ISO-f)*4.5,.30,1.)); continue; }
          vec3 q=p+anda; float n=textureLod(tN,q*uE.x,0.).r, m=textureLod(tN,q.zxy*uE.y+.37,0.).r; float bor=n*.66+m*.34, fofo=textureLod(tN,q.yzx*uE.x*.27+.61,0.).r;
          float x=f-ISO-(.56-bor)*uE.z*2.1; float den=clamp(x*mix(1.7,6.2,smoothstep(.34,.66,fofo)),0.,1.); // umas bordas são firmes, outras se desfiam
          if(den>.004){
            float ns=textureLod(tN,(q+uSolDir*1.25)*uE.x,0.).r*.66+textureLod(tN,(q+uSolDir*.45).zxy*uE.y+.37,0.).r*.34; // o caroço vizinho na direção do sol faz sombra
            float relevo=clamp(.84+(bor-ns)*mix(1.15,2.0,smoothstep(-.4,.6,c)),.42,1.35);
            float ex=den*uC.x, dt=fino*(1.+float(i)*.05), ab=1.-exp(-ex*dt);
            float ts=oc*(.26+.42*carga)+max(0.,x)*.8; float dir=f0*exp(-ts*1.25)+.46*f1*exp(-ts*.46)+.13*f2*exp(-ts*.14);
            float h=clamp((p.y-uBase.x)/uBase.y,0.,1.); float ao=mix(.72,1.,smoothstep(.15,.80,bor))*mix(1.,.70,clamp(x*1.2,0.,1.));
            vec3 li=uLzSol*dir*relevo*(1.-.45*carga)*mix(1.,mix(.40,1.5,smoothstep(.05,.8,h)),carga)+(uLzCima*(.30+.70*h)+uLzBaixo*(1.-h)*(1.-.45*carga))*ao*(1.-.45*carga)*mix(1.,mix(.34,1.25,smoothstep(0.,.75,h)),carga);
            vec3 w=uVentoPos.xyz-p; li+=uVentoCor*uVentoPos.w*.95/(1.+dot(w,w)*.16)*(.5+.5*bor);
            li+=uLuzCor*uC.w*(.35+.9*bor)*exp(-oc*.02);
            L+=T*ab*li; tm+=T*ab*t; pm+=T*ab; T*=1.-ab; t+=dt; } else t+=fino;
        }
        float A=1.-T; if(A<.003){ o=vec4(0); return; }
        A=min(1.,A*1.02); float dist=tm/max(pm,1e-4), br=1.-exp(-dist*uE.w); vec3 ar=uAr*(1.+.55*pow(max(0.,c),3.));
        o=vec4(mix(L,ar*A,br),A);
      }`, this.u, { defs: `#define NB ${BOLAS}\n#define NF ${FUROS}\n#define NP ${q.nuvN}\n`, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.dim = null;
  }

  // op: x, y, z, bolas [[ox, oy, oz, r]…], esc, dens
  cria(op) {
    const n = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, esc: 1, cresce: 1, giro: 0, viraY: 0, dens: 1.15, carga: 0, brasa: 0, s: Math.random() * 9, dura: 9, t: 0, ...op };
    n.bolas = op.bolas.map(([ox, oy, oz, r]) => ({ ox, oy, oz, r, rr: 0, x: n.x + ox * n.esc, y: n.y + oy * n.esc, z: n.z + oz * n.esc, vx: 0, vy: 0, vz: 0, f: Math.random() * 6.3 }));
    this.lista.push(n); return n;
  }
  tira(n) { const i = this.lista.indexOf(n); if (i >= 0) this.lista.splice(i, 1); }
  furo(x, y, z, r, vida = 3.4) { this.furos.push({ x, y, z, r, t: 0, vida }); if (this.furos.length > FUROS) this.furos.shift(); }

  // corpo mole: cada bola é presa ao lugar dela por uma mola; o vento e os empurrões passam por ela
  fisica(dt, vento) {
    const t = U.uTempo.value; dt = Math.min(dt, .04);
    for (const f of this.furos) f.t += dt; this.furos = this.furos.filter((f) => f.t < f.vida);
    for (const n of this.lista) {
      n.t += dt; n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; n.giro += n.viraY * dt; const cs = Math.cos(n.giro), sn = Math.sin(n.giro), k = n.dura, e = n.esc * n.cresce;
      for (const b of n.bolas) {
        b.rr = chega(b.rr, b.r, b.pressa || 1.2, dt); const ox = (b.ox * cs + b.oz * sn) * e, oz = (b.oz * cs - b.ox * sn) * e, bal = .10 * b.r;
        const X = n.x + ox + Math.sin(t * .43 + b.f) * bal, Y = n.y + b.oy * e + Math.sin(t * .37 + b.f * 2) * bal, Z = n.z + oz + Math.cos(t * .39 + b.f) * bal;
        b.vx += ((X - b.x) * k - (b.vx - n.vx) * 3.2) * dt; b.vy += ((Y - b.y) * k - (b.vy - n.vy) * 3.2) * dt; b.vz += ((Z - b.z) * k - (b.vz - n.vz) * 3.2) * dt;
        if (vento) { const dx = b.x - vento.pos.x, dy = b.y - vento.pos.y, dz = b.z - vento.pos.z, g = Math.exp(-(dx * dx + dy * dy + dz * dz) / (b.r * b.r * .9 + 5)) * vento.presente, l = Math.hypot(dx, dy, dz) + .3, v = vento.velV, p = (2.2 + vento.forca * 7) * g; b.vx += (v.x * .8 * g + dx / l * p) * dt * 3; b.vy += (v.y * .6 * g + dy / l * p * .6) * dt * 3; b.vz += (v.z * .8 * g + dz / l * p) * dt * 3; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      }
    }
  }

  // raio que envolve a nuvem inteira
  envolve(n) { let R = 0; for (const b of n.bolas) R = Math.max(R, Math.hypot(b.x - n.x, b.y - n.y, b.z - n.z) + b.rr * n.esc * n.cresce * 1.45); return R; }

  desenha(dt, cam) {
    const M = this.m, q = M.q, u = this.u; if (!this.ligada || !this.lista.length || !this.mat) { this.quad.visible = false; return; }
    const W = Math.round(M.tamanho[0] / q.nuvDiv / this.folga), H = Math.round(M.tamanho[1] / q.nuvDiv / this.folga); if (!this.alvo || this.alvo.width !== W || this.alvo.height !== H) { if (this.alvo) this.alvo.dispose(); this.alvo = M.alvo(W, H); }
    u.uInvPV.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); const r = M.r, A = this.alvo, P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements;
    A.scissorTest = false; r.setRenderTarget(A); r.setClearColor(0, 0); r.clear(true, false, false);
    u.uE.value.w = this.neblina; const c = cam.position;
    { const S = U.uSolCor.value, A = U.uAmbiente.value, H = U.uHorizonte.value, L = this.luz, l = S.x * .34 + S.y * .5 + S.z * .16, k = L.branco; // lá em cima o sol chega mais branco que na beira do mar; a sombra é azul do céu
      u.uLzSol.value.set(mistura(S.x, l * 1.16, k), mistura(S.y, l * 1.0, k), mistura(S.z, l * .84, k)).multiplyScalar(.165 * L.sol);
      const m = A.x * .34 + A.y * .5 + A.z * .16; u.uLzCima.value.set(mistura(A.x, m * .80, .6), mistura(A.y, m * .98, .6), mistura(A.z, m * 1.36, .6)).multiplyScalar(2.1 * L.cima);
      u.uLzBaixo.value.set(H.x * .55 + A.x * .5, H.y * .62 + A.y * .55, H.z * .70 + A.z * .75).multiplyScalar(.62 * L.baixo); u.uAr.value.set(H.x * .55 + A.x * .3, H.y * .55 + A.y * .3, H.z * .55 + A.z * .3); } this.lista.sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) - Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z)); let algum = false;
    for (const n of this.lista) {
      const e = n.esc * n.cresce, R = this.envolve(n); if (R < .2) continue;
      // retângulo da tela que a nuvem ocupa: fora dele nada é calculado
      const vx = V[0] * n.x + V[4] * n.y + V[8] * n.z + V[12], vy = V[1] * n.x + V[5] * n.y + V[9] * n.z + V[13], vz = -(V[2] * n.x + V[6] * n.y + V[10] * n.z + V[14]);
      const lim = (x, p) => { const h = Math.hypot(x, vz); if (h <= R * 1.02) return [-1, 1]; const f = Math.atan2(x, vz), a = Math.asin(R / h), A0 = f - a, A1 = f + a; return [A0 <= -1.5 ? (A1 <= -1.5 || f < -1.57 && A1 < -1.5 ? 2 : -1) : Math.tan(Math.min(A0, 1.5)) * p, A1 >= 1.5 ? (A0 >= 1.5 ? -2 : 1) : Math.tan(Math.max(A1, -1.5)) * p]; };
      const [xa, xb] = lim(vx, P[0]), [ya, yb] = lim(vy, P[5]); if (vz < -R || xa >= 1 || xb <= -1 || ya >= 1 || yb <= -1) continue;
      const X0 = Math.max(0, Math.floor((limita(xa, -1, 1) * .5 + .5) * W) - 1), X1 = Math.min(W, Math.ceil((limita(xb, -1, 1) * .5 + .5) * W) + 1), Y0 = Math.max(0, Math.floor((limita(ya, -1, 1) * .5 + .5) * H) - 1), Y1 = Math.min(H, Math.ceil((limita(yb, -1, 1) * .5 + .5) * H) + 1); if (X1 <= X0 || Y1 <= Y0) continue;
      A.scissor.set(X0, Y0, X1 - X0, Y1 - Y0); A.scissorTest = true;
      let i = 0, pe = 1e9, topo = -1e9; for (const b of n.bolas) { const rr = b.rr * e; if (rr < .15 || i >= BOLAS) continue; u.uB.value[i++].set(b.x, b.y, b.z, rr); pe = Math.min(pe, b.y - rr * .8); topo = Math.max(topo, b.y + rr); } if (!i) continue; u.uNB.value = i;
      let k = 0; for (const f of this.furos) { if (Math.hypot(f.x - n.x, f.y - n.y, f.z - n.z) > R + f.r) continue; const x = f.t / f.vida; u.uF.value[k++].set(f.x, f.y, f.z, Math.max(.01, f.r * suave(0, .10, x) * (1 - suave(.35, 1, x)))); } u.uNF.value = k;
      u.uC.value.set(n.dens, n.carga, n.s, n.brasa); u.uBase.value.set(pe, Math.max(1, topo - pe)); const g = n.grao || 1; u.uE.value.x = 1 / (9 * g); u.uE.value.y = 1 / (3.1 * g); u.uE.value.z = n.ero || .20; u.uNP.value = Math.round(q.nuvN * (n.passos || 1)); u.uFino.value = n.passos ? 9 : 1.25;
      M.tela(this.mat, A); algum = true;
    }
    A.scissorTest = false; this.quad.visible = algum; const Q = this.quad.material.uniforms; Q.t.value = A.texture; Q.px.value.set(1 / W, 1 / H);
  }
}

// formas prontas (posições e raios em metros)
export const FILHOTE = [[0, 0, 0, 2.9], [-2.9, -.5, .5, 2.2], [2.9, -.4, -.4, 2.3], [.5, 1.7, 0, 2.2], [-.7, -.4, 2.2, 2.0], [.9, 0, -2.3, 1.9]];
export const MAE = [[0, 0, 0, 4.8], [-5.2, -.8, .8, 3.9], [5.4, -.7, -.6, 4.0], [-1.6, 3.4, .4, 3.8], [2.8, 2.6, -.8, 3.5], [.6, -.6, 4.4, 3.7], [-.8, -.4, -4.4, 3.6]];
