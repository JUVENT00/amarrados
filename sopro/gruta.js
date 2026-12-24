// gruta.js — a pedra furada na beira do vale: camadas comidas pelo vento, com um túnel onde o ar ronca grave.
// A forma, a sombra dos cantos e as horas em que o sol alcança cada ponto já vêm prontas no gruta.txt.
import * as THREE from 'three';
import { usa, material, GLSL_RUIDO, limita, chega, suave } from './comum.js';
import { GLSL_VALE, LUZES, usaVale } from './jardim.js';

export const PEDRA = [-21, -43, 16 * Math.PI / 180]; // onde fica e pra onde o túnel aponta
const [PX, PZ, ANG] = PEDRA, C = Math.cos(ANG), S = Math.sin(ANG), EIXO = 1.5; // EIXO: o meio do túnel, de lado

export class Gruta {
  constructor(motor, terra) { this.m = motor; this.terra = terra; this.ligado = false; this.som = 0; }

  async carregar(baixa) {
    const [cab, b64] = (await baixa('gruta.txt', 'text')).split('\n'), H = JSON.parse(cab), cru = atob(b64.trim()), by = new Uint8Array(cru.length); for (let i = 0; i < by.length; i++) by[i] = cru.charCodeAt(i);
    let o = 0; const n = H.v, fatia = (T, k) => { const a = new T(by.buffer.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; }, q = fatia(Uint16Array, n * 3), nq = fatia(Int8Array, n * 3), ao = fatia(Uint8Array, n), sol = fatia(Uint8Array, n * 4), f = fatia(Uint16Array, H.t * 3);
    this.gx = H.gx; this.gz = H.gz; this.tp = fatia(Uint8Array, H.gx[1] * H.gz[1]); this.tt = fatia(Uint8Array, H.gx[1] * H.gz[1]); this.y0 = H.y0;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((k) => H.lo[k] + (H.hi[k] - H.lo[k]) * q[i * 3 + k] / 65535), m = [0, 1, 2].map((k) => nq[i * 3 + k] / 127); P[i * 3] = PX + p[0] * C + p[2] * S; P[i * 3 + 1] = H.y0 + p[1]; P[i * 3 + 2] = PZ - p[0] * S + p[2] * C; N[i * 4] = m[0] * C + m[2] * S; N[i * 4 + 1] = m[1]; N[i * 4 + 2] = -m[0] * S + m[2] * C; N[i * 4 + 3] = ao[i] / 255; }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(N, 4)); g.setAttribute('aL', new THREE.BufferAttribute(sol, 4, true)); g.setIndex(new THREE.BufferAttribute(f, 1)); this.esfera = new THREE.Sphere(new THREE.Vector3(PX, this.y0 + 4, PZ), 19);
    this.monta();
  }

  monta() {
    const t = this.terra.u; this.u = { ...usaVale(), tPedra: t.tPedra, tPedraN: t.tPedraN, tRelva: t.tRelva, uBr: { value: 1 / 330 } };
    this.mat = material(LUZES + GLSL_RUIDO + GLSL_VALE + `
      in vec3 position; in vec4 aN,aL; uniform mat4 projectionMatrix,viewMatrix; uniform float uBr; out vec3 vP,vN; out vec4 vH; out vec2 vL;
      void main(){ vP=position; vN=aN.xyz; float a=degrees(asin(clamp(uSolDir.y,-1.,1.))); float s=a<5.?mix(aL.x,aL.y,clamp((a-2.)/3.,0.,1.)):a<8.4?mix(aL.y,aL.z,(a-5.)/3.4):mix(aL.z,aL.w,clamp((a-8.4)/5.6,0.,1.)); vL=vec2(aN.w,s);
        vec3 V=uCam-vP; float d=length(V), z=exp(-d*uBr); vH=vec4(brumaEm(-V.xz/d)*(1.-z),z); vec3 w=vP; w.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    LUZES + GLSL_RUIDO + GLSL_VALE + `in vec3 vP,vN; in vec4 vH; in vec2 vL; out vec4 o; uniform sampler2D tPedra,tPedraN,tRelva;
      void main(){ if(uEspelhoY<0.&&vP.y<0.) discard; vec3 N0=normalize(vN), N=N0, V=uCam-vP; float dist=length(V); V/=dist; float ao=vL.x;
        // o mesmo jeito da serra: pedra fotografada de lado e de cima, e a mesma pedra em escala de paredão
        float ax=smoothstep(.35,.65,abs(N.x)/(abs(N.x)+abs(N.z)+1e-3)); vec2 ua=mix(vP.xy,vP.zy,step(.5,ax))/4.4, ub=vP.xz*mat2(.83,.56,-.56,.83)/4.6; float cima=smoothstep(.55,.85,abs(N.y)); vec2 uv=cima>.5?ub:ua;
        vec3 pd=mix(texture(tPedra,ua).rgb,texture(tPedra,ub).rgb,cima), pn=mix(texture(tPedraN,ua).rgb,texture(tPedraN,ub).rgb,cima); pd*=pd; vec2 dt=pn.xy*2.-1.; vec3 ga=texture(tPedraN,uv*.23+.3).rgb, gb=texture(tPedra,uv*.23+.3).rgb; dt+=(ga.xy*2.-1.)*.9; pd*=mix(1.,dot(gb,vec3(.62))*1.55*(.42+.95*ga.z),.65);
        if(dist<16.){ vec3 fi=texture(tPedraN,uv*3.7).rgb; float k=1.-dist/16.; dt+=(fi.xy*2.-1.)*.8*k; pd*=mix(1.,.45+1.05*fi.z,k*.8); }
        vec3 T=normalize(cross(vec3(0,1,0),N)+vec3(1e-4,0.,0.)), B=cross(N,T); N=normalize(N+(T*dt.x+B*dt.y)*.95);
        // bancos de cor: a mesma inclinação das camadas esculpidas
        vec2 l=vec2((vP.x-PX)*COS-(vP.z-PZ)*SEN,(vP.x-PX)*SEN+(vP.z-PZ)*COS); float r1=ruido2(vP.xz*.21), r2=ruido2(vP.xz*.9+vP.y*.7+3.), yb=vP.y-Y0+.13*l.x-.05*l.y+r1*1.1, cam=ruido2(vec2(yb*.98,3.+r1*.6))*.7+ruido2(vec2(yb*3.1,9.))*.3;
        vec3 alb=pd*.84*mix(vec3(.74,.68,.66),vec3(1.18,.94,.70),cam)*(.78+.55*cam); alb*=mix(.62,1.,smoothstep(.0,.55,ao)); alb=mix(alb,alb*vec3(.62,.60,.60),smoothstep(.45,.8,ruido2(vec2(l.x*.9+r2*.6,vP.y*.13+l.y*.4)))*(1.-cima)*.55); // escorridos escuros
        // verde que sobe pelos degraus quando o vale brota; no pé, barro
        vec2 gu=noVale(vP.xz); vec4 G=texture(tViva,gu); float lr=dot(texture(tRelva,vP.xz*.36).rgb,vec3(.33)), deg=N0.y*.72+N.y*.28, gr=smoothstep(.50,.80,deg+(r2-.5)*.45+(lr-.35)*.5)*smoothstep(.15,.7,G.r+(r1-.5)*.4)*smoothstep(.10,.32,ao); alb=mix(alb,corRelva(vP.xz,.10)*(.30+lr*2.1),gr);
        float mu=smoothstep(.62,.90,ruido2(vP.xz*2.3+vP.y*1.9)*.6+r2*.4+N0.y*.12)*smoothstep(.2,.7,G.r)*(1.-gr); alb=mix(alb,vec3(.10,.115,.035)*(.5+pd.g*2.),mu*.6); // musgo e líquen
        float ch=vP.y-chao(vP.xz); alb=mix(alb,vec3(.105,.085,.066)*(.5+1.1*pn.z),smoothstep(.55,.0,ch+(r2-.5)*.5)*(1.-gr));
        vec3 sol=mix(uSolCor,dot(uSolCor,vec3(.34,.5,.16))*vec3(1.12,1.,.84),.30); float nl=max(0.,dot(N,uSolDir)), nl0=max(0.,dot(N0,uSolDir)), so=vL.y*smoothstep(-.02,.012,uSolDir.y);
        vec3 li=sol*(.64*nl+.10*nl0)*so+uAmbiente*vec3(.90,1.,1.16)*(1.30*ao*(.55+.45*N.y))+uHorizonte*(.24*ao*(1.-.5*N.y))+sol*vec3(1.,.72,.46)*(.10*ao*(1.-N.y*.6)); // o chão claro devolve luz pra dentro do túnel
        vec3 c=alb*li*1.55; float nv=max(.02,dot(N,V)); c+=uSolCor*so*pow(1.-nv,4.)*max(0.,dot(-V,uSolDir))*.10*(1.-gr)+alb*luzRelva(vec3(1.),N,V,.4,so)*gr*.30;
        c+=uVentoCor*uVentoPos.w*alb*1.2/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*.22); c+=alb*vec3(6.,1.7,.22)*textureLod(tFogo,gu,3.).r;
        o=vec4(max(c*vH.w+vH.rgb,0.),1.); }`, this.u, { depthTest: true, depthWrite: true, defs: `#define PX ${PX.toFixed(2)}\n#define PZ ${PZ.toFixed(2)}\n#define Y0 ${this.y0.toFixed(3)}\n#define COS ${C.toFixed(5)}\n#define SEN ${S.toFixed(5)}\n` });
    this.malha = new THREE.Mesh(this.g, this.mat); this.malha.frustumCulled = false; this.malha.renderOrder = .28;
    // sombra: cada ponto desce pelo raio do sol até o chão de verdade; a luz que passa pelo túnel sobra no meio
    this.uT = { value: .16 }; this.matS = material(GLSL_VALE.split('float solNoChao')[0].replace('uniform vec3 uCampo;', '') + `in vec3 position; uniform vec3 uSolDir; uniform float uTan; void main(){ vec2 d=normalize(-uSolDir.xz), q=position.xz; for(int i=0;i<5;i++) q=mix(q,position.xz+d*max(0.,position.y-chao(q))/uTan,.75); gl_Position=vec4((q-uViva.xy)/uViva.z*2.,0.,1.); }`, 'out vec4 o; void main(){ o=vec4(vec3(.10),1.); }',
    { ...usa('tTerra', 'uTerra', 'uViva', 'uSolDir'), uTan: this.uT }, { transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.cS = new THREE.Scene(); const s = new THREE.Mesh(this.g, this.matS); s.frustumCulled = false; this.cS.add(s);
  }
  materiais() { return [this.mat, this.matS]; }
  sombra(alvo, tan) { const r = this.m.r, a = r.autoClear; this.uT.value = tan; r.autoClear = false; r.setRenderTarget(alvo); r.render(this.cS, this.m.quadCam); r.setRenderTarget(null); r.autoClear = a; }

  // do mundo pro jeito da pedra: [de lado, ao longo do túnel (positivo = campo)]
  local(x, z) { const a = x - PX, b = z - PZ; return [a * C - b * S, a * S + b * C]; }
  le(G, lx, lz) { const [x0, nx] = this.gx, [z0, nz] = this.gz, i = Math.round(lx - x0), j = Math.round(lz - z0); if (i < 0 || j < 0 || i >= nx || j >= nz) return 0; const v = G[j * nx + i]; return v ? v / 254 * 18 - 4 + this.y0 : 0; }
  // quem quer plantar pergunta antes
  ocupa(x, z, folga) { const [a, b] = this.local(x, z); return (a / (17 + folga)) ** 2 + (b / (8 + folga)) ** 2 < 1; }
  // o chão que o vento sente: por baixo do teto é o do túnel, por cima é o alto da pedra
  chao(x, z, y) { const g = this.terra.chao(x, z), a = x - PX, b = z - PZ; if (this.aberto || a * a + b * b > 420) return g; const [lx, lz] = this.local(x, z), t = this.le(this.tp, lx, lz); if (t <= g + .4) return g; const c = this.le(this.tt, lx, lz); return c && y < c - .2 ? g : Math.max(g, t); }

  // perto da boca o ar é puxado pra dentro; lá dentro as paredes devolvem quem encosta
  conduz(dt, v) {
    const p = v.pos, [lx, lz] = this.local(p.x, p.z), g = this.terra.chao(p.x, p.z), y = p.y - g, ex = lx - EIXO, az = Math.abs(lz), hx = Math.sin(v.rumo), hz = -Math.cos(v.rumo), hl = hx * S + hz * C;
    const dentro = az < 9 && Math.abs(ex) < 5 && y < 6.5 ? 1 : 0; this.fundo = dentro * suave(9.5, 4.5, az) * suave(5, 3, Math.abs(ex)); this.dist = Math.hypot(ex, Math.max(0, az - 5), Math.max(0, y - 5));
    this.aberto = false; if (!v.livre || az > 19 || y > 10) return; const indo = -Math.sign(lz) * hl, vira = (wx, wz, k) => { const r = Math.atan2(wx, -wz), d = Math.atan2(Math.sin(r - v.rumo), Math.cos(r - v.rumo)); v.rumo += limita(d, -1, 1) * k * dt; };
    if (az > 6 && indo > .3 && Math.abs(ex) < 2.5 + (az - 6) * .6) { this.aberto = true; const s = Math.sign(lz), tx = EIXO - lx, tz = s * 2 - lz, k = 2.1 * suave(19, 9, az) * suave(.3, .75, indo); vira(tx * C + tz * S, -tx * S + tz * C, k); if (y > 4.6) p.y = chega(p.y, g + 4.2, 1.6 * suave(17, 7, az), dt); }
    else if (dentro) { this.aberto = true; const s = Math.sign(hl) || 1; vira(s * S - ex * .10 * C, s * C + ex * .10 * S, 2.6 * (1 - az / 11)); const f = Math.abs(ex) - 1.7; if (f > 0) { const q = Math.sign(ex) * f * 3.2 * dt; p.x -= q * C; p.z += q * S; } if (y > 4.4) p.y = chega(p.y, g + 4.2, 3, dt); }
  }
  // o ronco: quase nada de longe, cheio lá dentro, e só enquanto o ar anda
  passo(dt, v, lugar) { this.conduz(dt, v); const a = this.fundo + .22 * suave(13, 2, this.dist) * (1 - this.fundo), q = a * (.25 + .75 * suave(1.5, 8, v.vel)) * v.presente; this.som = chega(this.som, q, q > this.som ? 4.5 : 1.7, dt); if (lugar && (this.som > .003 || lugar.caverna)) lugar.caverna = this.som; }

  poe() { if (this.ligado) return; this.ligado = true; this.m.mundo.add(this.malha); }
  tira() { if (!this.ligado) return; this.ligado = false; this.m.mundo.remove(this.malha); }
  encerra() { this.tira(); this.g.dispose(); this.mat.dispose(); this.matS.dispose(); }
}
