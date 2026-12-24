// terra.js — a primeira terra: relevo esculpido por chuva simulada, luz já assada na textura, pedra fotografada (ambientCG, CC0).
// Ela sobe do fundo do mar escorrendo água; o mar sabe onde ela está e faz espuma na beira.
import * as THREE from 'three';
import { U, usa, material, GLSL_RUIDO, limita, suave, BRANCA } from './comum.js';
import { GLSL_CEU, usaCeu } from './ceu.js';
import { GLSL_VALE, usaVale } from './jardim.js';

export const LADO = 380; // metros de lado do pedaço de mundo

export const abreImagem = async (baixa, nome) => { const b = await baixa(nome, 'blob'); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { return await createImageBitmap(b); } };

export class Terra {
  constructor(motor) {
    this.m = motor; this.sobe = 0; this.x = 0; this.z = 0;
    this.u = {
      ...usaCeu(), ...usaVale(), ...usa('uCam', 'uEspelhoY', 'uSolCor', 'uAmbiente', 'uHorizonte', 'uVentoPos', 'uVentoCor', 'tTerra', 'uTerra'),
      tMapa: { value: null }, tRelva: { value: null }, tPedra: { value: null }, tPedraN: { value: null },
      uE: { value: new THREE.Vector4(1, 0, 1 / 330, 0) }, // molhado, água escorrendo, bruma, -
    };
  }

  async carregar(baixa) {
    const [h, n, l, p, pn, rv] = await Promise.all(['terra-h.webp', 'terra-n.webp', 'terra-l.webp', 'rocha.webp', 'rocha-n.webp', 'relva.webp'].map((x) => abreImagem(baixa, x)));
    // altura em 16 bits guardada em dois canais da imagem
    const N = this.N = h.width, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(h, 0, 0); const q = x.getImageData(0, 0, N, N).data;
    const a = this.alt = new Float32Array(N * N), m = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) { a[i] = (q[i * 4] * 256 + q[i * 4 + 1]) / 65535 * 80 - 16; m[i] = THREE.DataUtils.toHalfFloat(a[i]); }
    const tA = new THREE.DataTexture(m, N, N, THREE.RedFormat, THREE.HalfFloatType); tA.minFilter = tA.magFilter = THREE.LinearFilter; tA.needsUpdate = true; this.tA = tA;
    const tex = (bmp, repete) => { const t = new THREE.Texture(bmp); t.flipY = false; t.wrapS = t.wrapT = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = repete ? 4 : 2; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    this.u.tMapa.value = tex(n); this.luz = tex(l); this.u.tRelva.value = tex(rv, true); this.u.tPedra.value = tex(p, true); this.u.tPedraN.value = tex(pn, true); this.monta();
  }

  // altura do chão (metros) num ponto do mundo
  chao(x, z) { const N = this.N, u = limita(((x - this.x) / LADO + .5) * N - .5, 0, N - 1.01), v = limita(((z - this.z) / LADO + .5) * N - .5, 0, N - 1.01), i = u | 0, j = v | 0, f = u - i, g = v - j, a = this.alt, o = j * N + i; return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + N] * (1 - f) + a[o + N + 1] * f) * g; }

  grade(G) {
    const p = [], idx = [], id = new Int32Array((G + 1) * (G + 1)).fill(-1); let n = 0;
    const h = (i, j) => this.chao(this.x + (i / G - .5) * LADO, this.z + (j / G - .5) * LADO), V = (i, j) => { const k = j * (G + 1) + i; if (id[k] < 0) { id[k] = n++; p.push(i / G, j / G, 0); } return id[k]; };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { if (Math.max(h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)) < -5.5) continue; const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); return g;
  }

  monta() {
    const g = this.grade({ baixo: 100, medio: 136, alto: 164 }[this.m.q.nome]);
    this.mat = material(`
      in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform sampler2D tTerra; uniform vec4 uTerra; uniform vec3 uCam; uniform float uEspelhoY; out vec3 vP; out vec2 vT; out vec3 vBr;` + GLSL_CEU + `
      void main(){ vT=position.xy; vec2 c=position.xy-.5; float h=textureLod(tTerra,vT,0.).r; float e=smoothstep(0.,1.,clamp(uTerra.w*1.55-length(c*vec2(1.1,1.5))*1.2,0.,1.));
        vP=vec3(uTerra.x+c.x*uTerra.z,mix(h*.30-21.,h,e),uTerra.y+c.y*uTerra.z); vec3 v=vP-uCam; vBr=ceu(normalize(vec3(v.x+1e-4,.03*length(v.xz),v.z)),3.);
        vec3 w=vP; w.y*=uEspelhoY; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    GLSL_RUIDO + GLSL_CEU + `
      in vec3 vP; in vec2 vT; in vec3 vBr; out vec4 o; uniform vec3 uCam,uSolCor,uAmbiente,uHorizonte,uVentoCor; uniform vec4 uE,uVentoPos; uniform float uEspelhoY; uniform sampler2D tMapa,tPedra,tPedraN,tRelva;` + GLSL_VALE + `
      void main(){
        if(uEspelhoY<0.&&vP.y<0.) discard;
        vec3 mp=texture(tMapa,vT).rgb, lz=texture(tLuz,vT).rgb; vec3 N=vec3(mp.r*2.-1.,0.,mp.g*2.-1.); N.y=sqrt(max(.03,1.-dot(N.xz,N.xz))); vec3 N0=N; float ao=mp.b; vec3 V=uCam-vP; float dist=length(V); V/=dist;
        if(uEspelhoY<0.){ float b=smoothstep(.72,.93,N.y); vec3 k=mix(vec3(.27,.235,.205),vec3(.10,.08,.064),b)*(uSolCor*vec3(.92,1.,1.25)*(max(0.,dot(N,uSolDir))+.04)*lz.r+uAmbiente*1.2*ao)*1.55; o=vec4(mix(k,vBr,1.-exp(-dist*uE.z)),1.); return; } // no espelho basta a forma e a luz
        // pedra fotografada: de lado nos paredões, de cima no chão
        float ax=smoothstep(.35,.65,abs(N.x)/(abs(N.x)+abs(N.z)+1e-3)); vec2 ua=mix(vP.xy,vP.zy,step(.5,ax))/8.5; vec2 ub=vP.xz/7.; float chao=smoothstep(.62,.86,N.y);
        vec3 ca=texture(tPedra,ua).rgb, cb=texture(tPedra,ub*mat2(.83,.56,-.56,.83)).rgb; vec3 na=texture(tPedraN,ua).rgb, nb=texture(tPedraN,ub*mat2(.83,.56,-.56,.83)).rgb;
        vec3 pd=mix(ca,cb,chao); pd*=pd; vec3 pn=mix(na,nb,chao); vec2 dt=(pn.xy*2.-1.);
        // a mesma pedra em escala de paredão: é o que se vê de longe
        vec2 um=(chao>.5?ub*mat2(.83,.56,-.56,.83):ua)*.17+.3; vec3 ga=texture(tPedraN,um).rgb, gb=texture(tPedra,um).rgb; if(dist<34.){ vec3 nf=texture(tPedraN,vP.xz*.47).rgb; float kf=chao*(1.-dist/34.); dt+=(nf.xy*2.-1.)*.9*kf; pd*=mix(1.,.45+1.05*nf.z,kf); pn.z=mix(pn.z,nf.z,kf*.6); } dt+=(ga.xy*2.-1.)*1.5*(1.-chao*.8); pd*=mix(1.,dot(gb,vec3(.62))*1.55*(.42+.95*ga.z),.85*(1.-chao*.7)); float perto=smoothstep(150.,14.,dist);
        float r1=ruido2(vP.xz*.21), r2=ruido2(vP.xz*.9+3.), barro=smoothstep(.72,.93,N0.y+(r1-.5)*.22+(1.-pn.z)*.10)*smoothstep(-2.,1.,vP.y+3.);
        vec3 T=normalize(cross(vec3(0,1,0),N)+vec3(1e-4,0.,0.)), B=cross(N,T); N=normalize(N+(T*dt.x+B*dt.y)*mix(1.15,.62,barro)*(.60+.40*perto));
        float cam=ruido2(vec2(vP.y*.42+r1*2.2,r1*3.)); vec3 alb=pd*mix(vec3(.80,.76,.74),vec3(1.05,.86,.68),cam)*(.80+.45*cam); alb=mix(alb,vec3(.128,.104,.084)*(.50+.60*r1+.45*r2)*(.42+1.05*pn.z),barro); // a pedra tem camadas; o barro é escuro
        float beira=smoothstep(1.7,.15,vP.y), fio=smoothstep(.50,.86,lz.g+(r2-.5)*.12), molha=clamp(uE.x*(.55+.45*r1)+beira+fio*uE.x,0.,1.); alb*=mix(1.,.40,molha);
        // onde o vale já brotou: relva fotografada, da mesma cor do capim; onde ardeu, cinza e brasa
        float gr=0., qm=0., fg=0., sa=1.; vec2 gu=noVale(vP.xz), gm=abs(gu-.5); if(uViva.w>0.&&max(gm.x,gm.y)<.498){ vec4 G=texture(tViva,gu), Fg=texture(tFogo,gu); sa=mix(1.,texture(tSombra,gu).r,smoothstep(.42,.74,N0.y)); vec3 rv=texture(tRelva,vP.xz*mat2(.83,.56,-.56,.83)/2.9).rgb; rv*=rv; float lr=dot(rv,vec3(.3,.6,.1));
          gr=smoothstep(.10,.62,G.r+(lr*3.2-.42)*.35+(r2-.5)*.20)*smoothstep(.55,.80,N0.y); qm=smoothstep(.20,.75,Fg.g+(r2-.5)*.35); fg=Fg.r; vec3 cr=corRelva(vP.xz,.12)*(.28+lr*3.6); cr=mix(cr,cr.ggg*vec3(1.25,.62,.35),qm*.5); alb=mix(alb,cr,gr*(1.-qm)); float cz=ruido2(vP.xz*11.)*.6+ruido2(vP.xz*27.)*.4; alb=mix(alb,mix(vec3(.007,.006,.006),vec3(.085,.080,.076),smoothstep(.50,.80,cz*.75+lr*1.2)),qm*.96); N0=normalize(N0+vec3(cz-.5,0.,ruido2(vP.zx*13.)-.5)*.5*qm); alb=mix(alb,vec3(.07,.15,.022)*(.4+lr*2.),Fg.b*.7*smoothstep(.3,.6,r2+lr)); N=normalize(mix(N,N0+vec3(rv.r-rv.g,0.,rv.b-rv.g)*.6,gr*.75)); molha*=1.-gr*.86; }
        // poças e fios de água no chão raso
        float poca=clamp(fio*.9+smoothstep(.62,.80,ruido2(vP.xz*.13+9.)*.6+ruido2(vP.xz*.37)*.4)*barro*smoothstep(.955,.992,N0.y),0.,1.)*uE.x*(1.-gr); N=normalize(mix(N,vec3(0.,1.,0.)+vec3(dt.x,0.,dt.y)*.03,poca*.92));
        vec3 sol=mix(uSolCor,dot(uSolCor,vec3(.34,.5,.16))*vec3(1.12,1.,.84),.38); float nl=max(0.,dot(N,uSolDir)), nl0=max(0.,dot(N0,uSolDir)), so=lz.r*sa; vec3 li=sol*(.92*nl+.10*nl0)*so+uAmbiente*vec3(.86,1.,1.22)*(1.30*ao*(.55+.45*N.y))+uHorizonte*(.22*ao*(1.-.5*N.y))+uSolCor*.035*ao;
        vec3 c=alb*li*1.55; if(gr>.01) c=mix(c,luzRelva(alb,normalize(N0+vec3(0.,0.,-.35)),V,mix(.30,.72,smoothstep(6.,60.,dist)),so),gr*(1.-qm));
        if(uViva.w>0.){ c+=brasa(vP.xz,alb+.003)+vec3(3.4,.50,.03)*fg*smoothstep(.56,.80,ruido2(vP.xz*6.3+uTempo*.05)*.55+ruido2(vP.xz*17.)*.45)*(.6+.4*sin(uTempo*3.+vP.x*2.+vP.z*3.)); }
        float ru=mix(.62,mix(.30,.06,poca),molha), a=ru*ru; vec3 H=normalize(V+uSolDir); float nh=max(0.,dot(N,H)), nv=max(.02,dot(N,V)), dn=nh*nh*(a*a-1.)+1., F=.04+.96*pow(1.-max(0.,dot(V,H)),5.); c+=uSolCor*so*min(12.,a*a/(PI*dn*dn)*F*nl/(4.*max(.12,nv*nl+.08)))*.9*(.25+.75*molha);
        vec3 R=reflect(-V,N); R.y=abs(R.y)+.01; float Fa=.035+.965*pow(1.-nv,5.)*(1.-ru*.8); float br=Fa*ao*(.18+.82*molha); if(br>.012) c+=ceu(normalize(R),1.+ru*5.)*br; else c+=uAmbiente*br;
        // água que escorre enquanto a terra sobe
        float corre=ruido2(vec2(vP.x*.9+vP.z*.7+r2*1.6,vP.y*.35+uTempo*4.5))*.5+ruido2(vec2(vP.x*3.1-vP.z*2.6+r1*3.,vP.y*.8+uTempo*7.))*.5, esc=uE.y*smoothstep(.62,.95,lz.g*1.05+corre*.34+(r1-.5)*.35)*smoothstep(.1,1.4,vP.y+.6); c=mix(c,(uAmbiente*1.3+uSolCor*(.10+.22*nl0)*so+uHorizonte*.25)*(.50+.7*corre),esc*.72);
        c+=uVentoCor*uVentoPos.w*.10*max(0.,dot(N,normalize(uVentoPos.xyz-vP)))/(1.+dot(uVentoPos.xyz-vP,uVentoPos.xyz-vP)*.12);
        c=mix(c,vBr,1.-exp(-dist*uE.z)); o=vec4(max(c,0.),1.);
      }`, this.u, { depthTest: true, depthWrite: true, side: THREE.DoubleSide });
    this.malha = new THREE.Mesh(g, this.mat); this.malha.frustumCulled = false; this.malha.renderOrder = .5; this.malha2 = new THREE.Mesh(this.grade(60), this.mat); this.malha2.frustumCulled = false; // a do espelho é simples: a onda já embaralha o reflexo
  }

  poe(x, z) { this.x = x; this.z = z; U.tTerra.value = this.tA; U.tLuz.value = this.luz; this.m.mundo.add(this.malha); this.m.espelho.add(this.malha2); this.passo(); }
  passo() { U.uTerra.value.set(this.x, this.z, LADO, this.sobe); }
  encerra() { if (this.malha) { this.m.mundo.remove(this.malha); this.malha.geometry.dispose(); this.mat.dispose(); } if (this.malha2) { this.m.espelho.remove(this.malha2); this.malha2.geometry.dispose(); } const minha = U.tTerra.value === this.tA; if (this.luz) { if (U.tLuz.value === this.luz) U.tLuz.value = BRANCA; this.luz.dispose(); } for (const t of ['tMapa', 'tRelva', 'tPedra', 'tPedraN']) if (this.u[t].value) this.u[t].value.dispose(); if (minha) { U.uTerra.value.w = 0; U.tTerra.value = U.tVazia.value; } if (this.tA) this.tA.dispose(); }
}
