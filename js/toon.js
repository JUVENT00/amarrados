// ===== VISUAL DESENHO ANIMADO: sombreado em degraus + contorno =====
// toonMat() = material de cartoon (luz em 3 faixas, sem cara de plástico liso).
// outline(obj) = contorno escuro em volta de tudo que tem dentro (espessura fixa na tela).
let _grad=null;
function gradMap(){if(_grad)return _grad;const d=new Uint8Array([90,90,90,255, 170,170,170,255, 235,235,235,255, 255,255,255,255]);
  _grad=new THREE.DataTexture(d,4,1,THREE.RGBAFormat);_grad.magFilter=_grad.minFilter=THREE.NearestFilter;_grad.needsUpdate=true;return _grad}
function toonMat(color,o={}){return new THREE.MeshToonMaterial({color,gradientMap:gradMap(),...o})}
const OUTLINE_MAT_CACHE={};
function outlineMat(col=0x2a1840,th=1){const k=col+':'+th;if(OUTLINE_MAT_CACHE[k])return OUTLINE_MAT_CACHE[k];
  const m=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col)},t:{value:.0055*th}},side:THREE.BackSide,
    vertexShader:'uniform float t;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalize(mat3(projectionMatrix)*(normalMatrix*normal));p.xy+=normalize(n.xy+1e-5)*t*p.w;gl_Position=p;}',
    fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});
  OUTLINE_MAT_CACHE[k]=m;return m}
function outline(obj,col,th){if(vis===1)return obj;const list=[];obj.traverse(o=>{if(o.isMesh&&!o.userData.isOutline&&!o.isInstancedMesh)list.push(o)});
  list.forEach(o=>{const l=new THREE.Mesh(o.geometry,outlineMat(col,th));l.userData.isOutline=true;l.castShadow=false;o.add(l)});return obj}
