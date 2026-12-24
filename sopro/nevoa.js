// nevoa.js — neblina de volume deitada sobre a água. O raio de visão atravessa a camada em passos;
// onde o vento passou (canal "presença" da água) ela se abre.
import * as THREE from 'three';
import { U, usa, material, TRI, VERT_TELA, GLSL_RUIDO } from './comum.js';

export const BAFOS = 16; // nuvenzinhas de fôlego vivas ao mesmo tempo

// abre uma imagem com 64 fatias (8 x 8) como um cubo de ruído
export async function volume(baixa, nome) {
  const bmp = await createImageBitmap(await baixa(nome, 'blob'));
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
  const p = x.getImageData(0, 0, 512, 512).data, v = new Uint8Array(64 * 64 * 64);
  for (let k = 0; k < 64; k++) for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) v[(k * 64 + j) * 64 + i] = p[(((k >> 3) * 64 + j) * 512 + (k & 7) * 64 + i) * 4];
  const t = new THREE.Data3DTexture(v, 64, 64, 64);
  t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

export class Nevoa {
  constructor(motor) {
    this.m = motor;
    this.bafos = Array.from({ length: BAFOS }, () => ({ t: 1, vida: 0 })); this.iBafo = 0;
    this.uB = { value: this.bafos.map(() => new THREE.Vector4()) }; this.uBd = { value: this.bafos.map(() => new THREE.Vector4()) };
    this.densidade = 1;
    this.u = {
      ...usa('uQtd', 'uCam', 'uTempo', 'uSolDir', 'uSolCor', 'uHorizonte', 'uAmbiente', 'uSimC', 'uSimT', 'tDeriv', 'uLuz', 'uLuzCor', 'uVentoPos', 'uVentoCor'),
      tR: { value: null }, uInvPV: { value: new THREE.Matrix4() },
      uN: { value: new THREE.Vector4(1, 1.35, .44, 110) }, // densidade, altura, limiar, alcance
      ...usa('tTerra', 'uTerra', 'tSombra', 'tFogo', 'uViva'), uVn: { value: new THREE.Vector4(0, 9, .16, 0) }, tProf: { value: null }, uFrente: { value: new THREE.Vector4() }, // no vale: ligado, altura do chão mais alto, tangente do sol
      uDeriva: { value: new THREE.Vector2() }, uLuzNev: { value: 1 }, uB: this.uB, uBd: this.uBd, uBafoLuz: { value: .12 }, uNBafo: { value: 0 },
    };
    this.quad = new THREE.Mesh(TRI, material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; void main(){ o=texture(t,vUv+px*.5); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() } }, { transparent: true, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    // o pontilhado do passo de luz some inteiro numa média de 4 x 4 (a mesma grade do sorteio)
    this.matM = material(VERT_TELA, `in vec2 vUv; out vec4 o; uniform sampler2D t; uniform vec2 px; void main(){ vec2 a=vUv-px*1.5,b=vUv+px*.5; o=(texture(t,a)+texture(t,b)+texture(t,vec2(a.x,b.y))+texture(t,vec2(b.x,a.y)))*.25; }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.quad.frustumCulled = false; this.quad.renderOrder = 3;
    motor.antes.push((dt, cam) => this.passo(dt, cam));
    motor.aoMudar.push((q) => this.refazer(q));
  }

  async carregar(baixa) { this.u.tR.value = await volume(baixa, 'nevoa.webp'); this.refazer(this.m.q); }

  refazer(q) {
    if (this.mat) this.mat.dispose();
    this.mat = material(VERT_TELA, GLSL_RUIDO + `
      in vec2 vUv; out vec4 o; uniform sampler3D tR; uniform sampler2D tDeriv; uniform mat4 uInvPV; uniform vec3 uCam,uSolDir,uSolCor,uHorizonte,uAmbiente,uLuzCor,uVentoCor;
      uniform vec4 uN,uLuz[6],uVentoPos; uniform vec2 uSimC,uDeriva,uQtd; uniform float uTempo,uSimT,uLuzNev,uNBafo; const int BAY[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); uniform vec4 uB[NB],uBd[NB],uTerra,uViva,uVn; uniform float uBafoLuz; uniform sampler2D tTerra,tSombra,tFogo; uniform highp sampler2D tProf; uniform vec4 uFrente;
      vec4 bafos(vec3 d,vec3 li0,float fase,float dm){ // fôlego: nuvens macias somadas de uma vez só, sem passos, e o reflexo delas na água
        float tw=d.y<-.0004&&uVn.x<.5?uCam.y/-d.y:1e5, tau=0.; vec3 L=vec3(0); float F=.16+.84*pow(1.-min(1.,abs(d.y)),5.);
        for(int i=0;i<int(uNBafo);i++){ vec4 b=uB[i], e=uBd[i]; for(int k=0;k<2;k++){ if(k==1&&(d.y>=-.0004||uVn.x>.5)) break; vec3 c=b.xyz; if(k==1) c.y=-c.y; vec3 oc=c-uCam; float tc=dot(oc,d), R=b.w; vec3 q=d*tc-oc; float d2=dot(q,q)/(R*R); if(d2>3.2||tc<-R) continue;
          float seg=k==0?smoothstep(-R*.9,R*.6,tc)*(1.-smoothstep(tw-R*.8,tw+R*.4,tc)):smoothstep(tw-R*.4,tw+R*.8,tc)*F; if(seg<=.001) continue;
          seg*=1.-smoothstep(dm-R*.6,dm+R*.5,tc); if(seg<=.001) continue; vec3 p=q/R; if(k==1) p.y=-p.y; float n=textureLod(tR,p*.33+e.y+vec3(0.,-uTempo*.018,uTempo*.012),0.).r*.65+textureLod(tR,p*.93+e.y*1.7+vec3(uTempo*.02,0.,0.),0.).r*.35;
          float a=max(0.,exp(-d2*1.25)-(1.-n)*.62); a=a*a*(3.-2.*min(a,1.)); float x=e.x*a*seg*1.77; tau+=x; vec3 w=c-uVentoPos.xyz; if(k==1) w.y=c.y+uVentoPos.y; L+=x*((li0+uVentoCor*uBafoLuz*e.z)*(.40+1.0*n*n)+uVentoCor*uVentoPos.w*.34/(1.+dot(w,w)*.05)); } }
        float A=1.-exp(-tau); return vec4(tau>1e-4?L/tau*A:vec3(0),A); }
      void main(){
        vec4 a=uInvPV*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam);
        float dm=1e6; if(uVn.x>.5){ float z=texture(tProf,vUv).r*2.-1.; dm=uFrente.w*2./(1.+uFrente.w/60000.-z*(1.-uFrente.w/60000.))/max(.2,dot(d,uFrente.xyz)); }
        float c=dot(d,uSolDir), g=1.5776-1.52*c; float fase=.055+.4224*.10/(g*sqrt(g)); vec3 sol=uSolCor*fase*.85;
        vec4 bf=bafos(d,uAmbiente*1.05+uHorizonte*(.16+.55*pow(max(0.,1.-abs(d.y)),12.)*(.35+.65*max(0.,c)))+sol*1.6,fase,dm);
        float H=uN.y*2.1, t0=0., t1;
        if(uVn.x>.5){ float T1=uVn.y+H; t1=uN.w; if(uCam.y>T1){ if(d.y>-.0005){ o=bf; return; } t0=(uCam.y-T1)/-d.y; } else if(d.y>0.) t1=min(t1,(T1-uCam.y)/max(d.y,1e-4)); t1=min(t1,dm); } // no vale ela se deita no chão, não na água
        else if(uCam.y>H){ if(d.y>-.0005){ o=bf; return; } t0=(uCam.y-H)/-d.y; t1=uCam.y/-d.y; }
        else t1=d.y<0.?uCam.y/max(-d.y,1e-4):(H-uCam.y)/max(d.y,1e-4);
        t1=min(t1,uN.w); if(t0>=t1||uN.x<=.001){ o=bf; return; }
        ivec2 gp=ivec2(gl_FragCoord.xy)&3; float j=(float(BAY[gp.y*4+gp.x])+.5)/16.; vec3 L=vec3(0); float T=1., ant=0.;
        for(int i=0;i<N;i++){
          float f=(float(i)+j)/float(N); f=f*f*(.75)+f*.25; float t=mix(t0+.35,t1,f), dt=(mix(t0+.35,t1,min(1.,(float(i)+1.)/float(N)*((float(i)+1.)/float(N)*.75+.25)))-mix(t0+.35,t1,float(i)/float(N)*(float(i)/float(N)*.75+.25)));
          vec3 p=uCam+d*t; float y=max(p.y,0.), sh=1.; if(uVn.x>.5){ y=p.y-max(0.,textureLod(tTerra,(p.xz-uTerra.xy)/uTerra.z+.5,0.).r); if(y<-.6) break; y=max(y,0.); vec2 u=(p.xz-normalize(uSolDir.xz)*y/uVn.z-uViva.xy)/uViva.z+.5; if(max(abs(u.x-.5),abs(u.y-.5))<.49) sh=textureLod(tSombra,u,0.).r; }
          vec2 q=p.xz-uDeriva; 
          vec2 s=(p.xz-uSimC)/uSimT; vec4 D=vec4(0); float m=max(abs(s.x),abs(s.y)); if(m<.5) D=textureLod(tDeriv,s+.5,1.5)*smoothstep(.5,.42,m);
          float n=textureLod(tR,vec3(q.x/17.,y/9.-uTempo*.012,q.y/17.),0.).r*.62+textureLod(tR,vec3(q.y/6.1+.3,y/4.3+uTempo*.02,q.x/6.1),0.).r*.38;
          float lon=smoothstep(14.,70.,t); n=mix(n,.56,lon*.80); float alt=exp(-y/uN.y*1.35)*(1.-smoothstep(H*.45,H,y))*(1.-smoothstep(uN.w*.35,uN.w,t));
          float den=smoothstep(uN.z,uN.z+.42,n+(.16-.16*y/H))*alt*(1.-min(.96,D.z*1.25));
          if(den>.003){
            float ex=den*uN.x*.085; float ab=1.-exp(-ex*dt);
            vec3 li=uAmbiente*.62+uHorizonte*.30+sol*(.35+.65*exp(-den*2.))*sh;
            vec3 w=uVentoPos.xyz-p; li+=uVentoCor*uVentoPos.w*1.3/(1.+dot(w,w)*.75); if(uVn.x>.5) li+=vec3(3.4,.95,.14)*textureLod(tFogo,(p.xz-uViva.xy)/uViva.z+.5,3.).r*exp(-y*.22);
            for(int k=0;k<int(uQtd.x);k++){ if(uLuz[k].w<=0.) continue; vec3 l=uLuz[k].xyz-p; li+=uLuzCor*uLuz[k].w*uLuzNev*.80/(1.6+dot(l,l)*.9); }
            L+=T*ab*li; T*=1.-ab;
          }
        }
        o=vec4(bf.rgb+L*(1.-bf.a),1.-T*(1.-bf.a));
      }`, this.u, { defs: `#define N ${q.nevN}\n#define NB ${BAFOS}\n` });
  }

  // solta uma nuvem de fôlego que cresce, desacelera e some
  bafo(x, y, z, vx, vy, vz, raio, dens, vida, cresce, luz = 1) { const b = this.bafos[this.iBafo++ % BAFOS]; Object.assign(b, { x, y, z, vx, vy, vz, raio, dens, vida, cresce, luz, t: 0, s: Math.random() * 7 }); }

  // no vale: marcha depois do mundo desenhado, lendo a distância de cada ponto
  noVale(sim) { const M = this.m; this.u.uVn.value.x = sim ? 1 : 0; if (sim === !!M.depois) return; if (sim) { M.mundo.remove(this.quad); M.veu.add(this.quad); M.depois = (cam) => this.marcha(cam); } else { M.veu.remove(this.quad); M.mundo.add(this.quad); M.depois = null; } }
  passo(dt, cam) {
    const u = this.u; let i = 0; this.bafos.forEach((b) => { b.t += dt; const u = b.vida ? b.t / b.vida : 1; if (u >= 1) return; const k = Math.exp(-dt * .8); b.vx *= k; b.vy *= k; b.vz *= k; b.x += b.vx * dt; b.y = Math.max(b.y + b.vy * dt, .3); b.z += b.vz * dt; b.raio += b.cresce * dt * (1 - u * .6);
      this.uB.value[i].set(b.x, b.y, b.z, b.raio); this.uBd.value[i].set(b.dens * Math.min(1, u * 9) * (1 - u) * (1 - u), b.s, b.luz * (1 - u), 0); i++; }); u.uNBafo.value = i;
    u.uInvPV.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();
    u.uDeriva.value.x += dt * .10; u.uDeriva.value.y -= dt * .16;
    u.uN.value.x = this.densidade;
    if (!this.m.depois) this.marcha(cam);
  }
  marcha(cam) {
    const f = this._f || (this._f = new THREE.Vector3()); cam.getWorldDirection(f); this.u.uFrente.value.set(f.x, f.y, f.z, cam.near); this.u.tProf.value = this.m.depois ? this.m.aMundo.depthTexture : U.tVazia.value;
    this.m.tela(this.mat, this.m.aNevoa);
    const A = this.m.aNevoa, B = this.m.aNevoa2, u2 = this.matM.uniforms, q = this.quad.material.uniforms; u2.t.value = A.texture; u2.px.value.set(1 / A.width, 1 / A.height); this.m.tela(this.matM, B); q.t.value = B.texture; q.px.value.set(1 / B.width, 1 / B.height);
  }
}
