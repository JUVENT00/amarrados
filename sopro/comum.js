// comum.js — o que todos os módulos dividem: valores do mundo (U) e pedaços de shader.
import * as THREE from 'three';

const v = (x) => ({ value: x });

// Um valor aqui muda em todos os materiais ao mesmo tempo.
export const U = {
  uTempo: v(0),
  uCam: v(new THREE.Vector3(0, 3, 0)),
  uRes: v(new THREE.Vector2(1, 1)),
  uEspelhoY: v(1), // 1 = mundo, -1 = desenhando o reflexo

  // céu
  tAtm: v(null), tVeu: v(null),
  uSolDir: v(new THREE.Vector3(0, 0, -1)),
  uSolAz: v(0),
  uSolCor: v(new THREE.Vector3()),
  uCeu: v(new THREE.Vector4(0, 1, 1, 1)), // fatia do sol, brilho, frieza, força do véu
  uNublado: v(new THREE.Vector4()), // cor do temporal e quanto ele cobre
  uVeuSol: v(new THREE.Vector3()), uVeuAmb: v(new THREE.Vector3()),
  uBancoSol: v(new THREE.Vector3()), uBancoAmb: v(new THREE.Vector3()),
  uHorizonte: v(new THREE.Vector3()), uAmbiente: v(new THREE.Vector3()),

  // água
  tDeriv: v(null), tSim: v(null), tOndaA: v(null), tOndaB: v(null),
  uSimC: v(new THREE.Vector2()), uSimT: v(64),
  uMar: v(new THREE.Vector2(0, 0)), // onda grande, onda fina
  uAnel: v([0, 1, 2, 3].map(() => new THREE.Vector4())),
  uAnelF: v([0, 1, 2, 3].map(() => new THREE.Vector2(8, 4))),
  uAnelC: v([0, 1, 2, 3].map(() => new THREE.Vector3())), // luz que a crista carrega

  // terra e chuva (a partir do segundo dia)
  tVazia: v(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)), tTerra: v(null), uTerra: v(new THREE.Vector4(0, 0, 380, 0)), // centro x, z, lado, quanto já subiu
  tPingos: v(null), uChuva: v(0),

  // o vale (a partir do terceiro dia): o que brotou, o que arde, a sombra das árvores, o capim que se curva
  tViva: v(null), tFogo: v(null), tSombra: v(null), tCampo: v(null), tBruma: v(null), tLuz: v(null),
  uViva: v(new THREE.Vector4(0, 0, 150, 0)), uCampo: v(new THREE.Vector3(0, 0, 40)), uBrisa: v(new THREE.Vector4(.35, -.94, .5, 0)),

  // luzes vivas (gotas de luz)
  uLuz: v(Array.from({ length: 6 }, () => new THREE.Vector4(0, -50, 0, 0))),
  uQtd: v(new THREE.Vector2(0, 0)), // quantas luzes e quantos anéis estão vivos (o resto nem é calculado)
  uLuzCor: v(new THREE.Vector3(1.0, 0.66, 0.30)),

  // vento
  uVentoPos: v(new THREE.Vector4(0, 0, 0, 0)), // posição e brilho próprio
  uVentoCor: v(new THREE.Vector3(0.75, 0.86, 1.0)),
};

U.tVazia.value.needsUpdate = true; for (const n of ['tTerra', 'tPingos', 'tViva', 'tFogo', 'tCampo', 'tBruma']) U[n].value = U.tVazia.value;
export const BRANCA = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); BRANCA.needsUpdate = true; U.tSombra.value = U.tLuz.value = BRANCA;

// Escolhe só os valores pedidos, mantendo a referência viva.
export function usa(...nomes) {
  const o = {};
  for (const n of nomes) o[n] = U[n];
  return o;
}

export const CABECA = `precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
#define PI 3.14159265359
`;

export const GLSL_RUIDO = `
float hash1(vec2 p){ p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float ruido2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y); }
`;

export const TRI = new THREE.BufferGeometry();
TRI.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

export const VERT_TELA = `in vec3 position; out vec2 vUv;
void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

// Material cru (GLSL 3) com o mínimo de cerimônia.
export function material(vert, frag, uniforms, extra = {}) {
  const defs = extra.defs || '';
  delete extra.defs;
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: CABECA + defs + vert,
    fragmentShader: CABECA + defs + frag,
    uniforms,
    depthTest: false, depthWrite: false,
    ...extra,
  });
}

export const limita = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mistura = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = limita((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// aproxima `a` de `b` com meia-vida constante, igual em qualquer taxa de quadros
export const chega = (a, b, vel, dt) => b + (a - b) * Math.exp(-vel * dt);
