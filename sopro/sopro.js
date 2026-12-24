// sopro.js — liga tudo: carrega, espera o primeiro toque, roda a abertura e entrega cada dia da criação.
import { U, limita, chega, suave } from './comum.js';
import { Motor, NIVEIS } from './motor.js';
import { Ceu } from './ceu.js';
import { Agua } from './agua.js';
import { Nevoa } from './nevoa.js';
import { Vento, Olhar } from './vento.js';
import { Poeira, Gotas, Luzes } from './poeira.js';
import { Frases } from './frases.js';
import { Som } from './som.js';
import { Controle } from './controle.js';
import { Abertura } from './abertura.js';
import { Dia1 } from './dia1.js';

// A semana. Cada dia é um arquivo e só é baixado perto da sua hora.
export const DIAS = [async () => Dia1, async () => (await import('./dia2.js')).Dia2, async () => (await import('./dia3.js')).Dia3, async () => (await import('./dia4.js')).Dia4, async () => (await import('./dia5.js')).Dia5, async () => (await import('./dia6.js')).Dia6, async () => (await import('./dia7.js')).Dia7];

const $ = (id) => document.getElementById(id), busca = new URLSearchParams(location.search);
const guarda = { le(k) { try { return localStorage.getItem('sopro.' + k); } catch (e) { return null; } }, poe(k, v) { try { localStorage.setItem('sopro.' + k, v); } catch (e) { /* tudo bem */ } } };
const baixa = async (nome, tipo) => { for (let i = 0; ; i++) { try { const r = await fetch(new URL(nome, import.meta.url)); if (!r.ok) throw new Error(nome + ' ' + r.status); return await r[tipo](); } catch (e) { if (i >= 3) throw e; await new Promise((s) => setTimeout(s, 500 * (i + 1))); } } };

const palco = $('palco'), tela = $('tela'), pedido = busca.get('q') || guarda.le('qualidade');
let motor;
try { motor = new Motor(tela, NIVEIS[pedido] ? pedido : null); if (!motor.tipo) throw new Error('sem textura de luz'); } catch (e) { $('aviso').textContent = 'Este navegador não alcança o vento. Tente pelo Chrome atualizado.'; $('aviso').className = 'vivo'; throw e; }

const ceu = new Ceu(motor), agua = new Agua(motor), vento = new Vento(motor), nevoa = new Nevoa(motor), olhar = new Olhar(motor, vento), poeira = new Poeira(motor, vento), gotas = new Gotas(motor, agua), luzes = new Luzes(motor), frases = new Frases(motor), som = new Som(), controle = new Controle(palco);
motor.mundo.add(agua.malha, ceu.malha, nevoa.quad); motor.ar.add(vento.fios, poeira.pontos, gotas.malha, luzes.malha, frases.malha); motor.tremor.add(vento.torto);
motor.antes.push((dt, cam) => ceu.antes(cam)); motor.aoMudar.push((q) => ceu.refazer(q));

const ritmo = { e: 1, alvo: 1, t: 0, lento(e, dura) { this.alvo = e; this.t = dura; }, passo(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.alvo = 1; } this.e = chega(this.e, this.alvo, this.alvo < this.e ? 7 : 1.6, dt); return this.e; } };
// um toque leve na mão quando o mundo responde (só onde o aparelho deixa)
const vibra = (...p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sem vibração */ } };
const j = { vibra, motor, ceu, agua, nevoa, vento, olhar, poeira, gotas, luzes, frases, som, controle, ritmo, calado: 1, chuva: 0, alto: 0, mato: 0, musica: 0, lugar: {}, dicaAtual: '', dica(n) { if (n === this.dicaAtual) return; this.dicaAtual = n; $('dica').setAttribute('class', n); clearTimeout(this.tDica); if (n === 'solta') this.tDica = setTimeout(() => this.dica(''), 6200); } };
gotas.aoCair = (g) => { const c = motor.camera.position, d = Math.hypot(g.x - c.x, g.z - c.z); if (d < 26 && Math.random() < 1 - d / 28) som.gota(limita((g.x - c.x) / 9 * Math.cos(vento.rumo) + (g.z - c.z) / 9 * Math.sin(vento.rumo), -.8, .8), g.r); };

// ---- tela sempre deitada: se o aparelho estiver em pé, o palco é virado
function mede() {
  const W = innerWidth, H = innerHeight, pe = H > W * 1.02 && (navigator.maxTouchPoints > 0 || W < 700); controle.girado = pe;
  const l = pe ? H : W, a = pe ? W : H; palco.style.width = l + 'px'; palco.style.height = a + 'px'; palco.style.transform = pe ? `translateX(${W}px) rotate(90deg)` : ''; controle.larg = l; controle.alt = a; motor.medir(l, a);
}
let tMede; addEventListener('resize', () => { clearTimeout(tMede); tMede = setTimeout(mede, 120); });

function telaCheia() {
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f || document.fullscreenElement) return;
  try { const p = f.call(d, { navigationUI: 'hide' }); if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) { /* segue na janela */ }
}
let trava; const acordado = () => { if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((t) => { trava = t; }).catch(() => {}); };

// ---- estados
let cena = null, dia = null, carregado = false, comecou = false, ultimo = 0, passou = 0, pulou = 0;
let indice = 0, trocando = false, fim = 0; const prontos = [];
const soltos = [], larga = (k) => { const p = prontos[k]; prontos[k] = null; if (p) soltos[k] = p.then((D) => D.descarta && D.descarta()).catch(() => {}); }; // dia que veio e não vai ser jogado devolve a memória
const traz = (n) => prontos[n] || (prontos[n] = (async () => { if (soltos[n]) await soltos[n]; const D = await DIAS[n](); if (D.carregar) await D.carregar(j, baixa); return D; })().catch((e) => { prontos[n] = null; throw e; }));
async function abre(n) { const D = await traz(n); if (dia && dia.encerra) dia.encerra(); if (n < 2 && j.vale) { for (let k = 2; k < DIAS.length; k++) larga(k); j.vale.solta(); } else if (n > 1) larga(1); dia = new D(j); indice = n; prontos[n] = null; } // cada dia leva as próprias peças; se for reaberto, elas são refeitas
j.adianta = () => { if (indice + 1 < DIAS.length) traz(indice + 1).catch(() => {}); }; // baixa e prepara o próximo dia enquanto se joga este
async function proximo() { if (trocando || fim) return; if (indice + 1 >= DIAS.length) { fim = .001; j.dica(''); som.solta(.32, .82); return; } trocando = true; try { await abre(indice + 1); dia.comeca(); } catch (e) { console.error(e); fim = .001; } trocando = false; }
// recomeça do escuro (n = 0) ou pula direto pra um dia
async function vaiPro(n, abertura) {
  if (trocando) return; trocando = true; try { await abre(n); fim = 0; frases.some(); motor.pos.preto = 1; motor.pos.exp = 1; j.chuva = j.alto = j.mato = j.musica = 0; j.lugar = {}; vento.escala = 1; olhar.roteiro = null; ritmo.t = 0; ritmo.alvo = 1; for (const l of luzes.l) { l.forca = l.acesa = 0; l.estado = ''; }
    if (abertura) { cena = new Abertura(j); cena.comeca(); document.body.classList.add('cinema'); } else { cena = null; document.body.classList.remove('cinema'); vento.pos.set(0, 5.2, 0); vento.rumo = 0; vento.tr.planta(0, 0, 5.2, 0, 0); olhar.corta(); dia.comeca(true); } } catch (e) { console.error(e); } trocando = false;
}

function comeca() {
  if (comecou || !carregado) return; comecou = true; $('inicio').className = 'foi'; cena = new Abertura(j); cena.comeca(); document.body.classList.add('cinema'); if (busca.has('pular')) { cena.t = 26.3; cena.fez = { puxa: 1, solta: 1, frase: 1 }; } if (+busca.get('dia') > 1) vaiPro(Math.min(DIAS.length, +busca.get('dia')) - 1);
}
let querComecar = false;
controle.aoAtivar = () => {
  if (!comecou) { som.acorda(); telaCheia(); acordado(); querComecar = true; comeca(); return; }
  if (som.c && som.c.state !== 'running') som.c.resume();
  if (fim > 7) vaiPro(0, true); // depois do fim não há botão nenhum; se alguém tocar na tela escura, o sopro recomeça
};
controle.aoTocar = () => {
  // quem já viu a abertura pode pular com dois toques
  if (cena && guarda.le('viu')) { const t = performance.now(); if (t - pulou < 420) cena.pula(); pulou = t; }
};

function passo(dtReal) {
  const dt = Math.min(dtReal, .05) * ritmo.passo(Math.min(dtReal, .05)); U.uTempo.value += dt;
  const com = controle.passo(Math.min(dtReal, .05));
  if (cena) { cena.passo(dt); if (cena.acabou) { cena = null; guarda.poe('viu', '1'); document.body.classList.remove('cinema'); dia.comeca(); } }
  vento.passo(dt, com); if (dia && !cena && comecou && !fim) { dia.passo(dt); if (dia.acabou) proximo(); }
  if (fim) { fim += dt; motor.pos.preto = Math.min(motor.pos.preto, 1 - suave(.3, 3.4, fim)); j.calado = suave(0, 3, fim); vento.presente = Math.min(vento.presente, 1 - suave(.2, 2.6, fim)); }
  vento.tocaAgua(agua); if (cena) { const S = agua.sopro; S.pressao = S.presenca = S.batida = 0; S.presenca = vento.presente * Math.exp(-vento.pos.y / 3) * .8; }
  if (!cena) { if (vento.naAgua) gotas.rastro(vento, dt); vento.bafeja(nevoa, dt, dia ? dia.vapor : 0); } gotas.passo(dt); olhar.passo(dt); frases.passo(dt, dia && !cena ? dia.claro : 0);
  if (som.pronto) som.passo(dtReal, { vel: limita(vento.vel / 14, 0, 1), forca: vento.forca, giro: vento.giro, rente: vento.naAgua ? vento.rente * (cena ? .15 : 1) : 0, mato: vento.naAgua ? 0 : vento.rente * (j.mato || 0), sobe: vento.velV.y, mar: limita(U.uMar.value.x / .3, 0, 1) * (1 - j.alto), chuva: j.chuva, alto: j.alto, calado: j.calado, presente: vento.presente, lugar: j.lugar, musica: j.musica || 0 });
}

let hz = 60, conta = 0, soma = 0, alterna = 0;
function volta(t) {
  requestAnimationFrame(volta); const ms = ultimo ? t - ultimo : 16; ultimo = t; if (ms > 500) return;
  if (conta < 60) { conta++; soma += ms; if (conta === 60) hz = 60000 / soma; }
  passou += ms; if (hz > 105 && (alterna ^= 1)) return; // telas de 120 Hz: 60 quadros firmes esquentam menos
  passo(passou / 1000); if (fim > 6) { passou = 0; return; } motor.quadro(Math.min(passou / 1000, .05) * ritmo.e); motor.ritmo(passou); passou = 0;
}

// ---- botãozinho de qualidade
const menu = $('ajuste'); let tMenu;
if (DIAS.length > 1) DIAS.forEach((_, i) => { const b = document.createElement('button'); b.dataset.dia = i; b.textContent = 'dia ' + (i + 1); $('dias').append(b); });
const pintaMenu = () => { for (const b of menu.querySelectorAll('button[data-q]')) b.classList.toggle('sim', b.dataset.q === motor.q.nome); for (const b of menu.querySelectorAll('button[data-dia]')) b.classList.toggle('sim', +b.dataset.dia === indice); };
const mostraMenu = (abre_) => { clearTimeout(tMenu); menu.classList.add('vivo'); menu.classList.toggle('aberto', !!abre_); if (abre_ && motor.media) $('ritmo').textContent = Math.round(1000 / motor.media); tMenu = setTimeout(() => menu.classList.remove('vivo', 'aberto'), abre_ ? 6000 : 3500); };
for (const n of ['pointerdown', 'touchstart', 'touchmove']) menu.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
motor.aoMedir = (q) => { if (menu.classList.contains('aberto')) $('ritmo').textContent = Math.round(q); };
menu.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q) { guarda.poe('qualidade', b.dataset.q); motor.mudaQualidade(b.dataset.q, true); pintaMenu(); mostraMenu(true); } else if (b.dataset.dia) { if (comecou) vaiPro(+b.dataset.dia).then(pintaMenu); menu.classList.remove('vivo', 'aberto'); } else if (b.dataset.cheia) { if (document.fullscreenElement) document.exitFullscreen(); else telaCheia(); mostraMenu(true); } else if (b.dataset.som) { som.cale(!som.mudo); b.textContent = som.mudo ? 'sem som' : 'com som'; mostraMenu(true); } else { pintaMenu(); mostraMenu(!menu.classList.contains('aberto')); } });
palco.addEventListener('pointerdown', (e) => { const [x, y] = controle.ponto(e); if (x > controle.larg * .82 && y < controle.alt * .22) mostraMenu(false); });

document.addEventListener('visibilitychange', () => { som.pausa(document.hidden); ultimo = 0; if (!document.hidden && comecou) acordado(); });
tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 600); });

// ---- arranque
(async () => {
  mede();
  const sons = som.carregar(baixa).catch(() => {});
  await Promise.all([ceu.carregar(baixa), nevoa.carregar(baixa), frases.carregar(baixa), abre(0)]);
  motor.montaFim(); motor.medir(...motor.css); agua.refazer(motor.q); poeira.refazer(motor.q); ceu.definir({});
  // esquenta: desenha tudo uma vez no escuro pra não engasgar depois
  motor.pos.preto = 0; vento.presente = 1; vento.vel = 8; frases.pinta('Sopro'); frases.malha.visible = true; frases.u.uE.value = 1; gotas.nasce(0, 3, -6, 0, 0, 0, .05); gotas.passo(.01); luzes.l[0].forca = luzes.l[0].acesa = 1; luzes.l[0].z = -12; luzes.l[0].y = 3; ceu.definir({ sol: 3, solForca: 1 }); motor.pos.raios = .3;
  for (let i = 0; i < 3; i++) { olhar.passo(.016); motor.quadro(.016); await new Promise((r) => setTimeout(r, 0)); }
  frases.malha.visible = false; frases.u.uE.value = 0; gotas.lista.length = 0; luzes.l[0].forca = luzes.l[0].acesa = 0; vento.presente = 0; vento.vel = 0; motor.pos.raios = 0;
  await Promise.race([sons, new Promise((r) => setTimeout(r, 9000))]);
  carregado = true; $('inicio').classList.add('pronto'); pintaMenu();
  window.SOPRO = { j, passo, comeca, U, get fim() { return fim; }, get cena() { return cena; }, get dia() { return dia; }, quadro: (dt) => { passo(dt); motor.quadro(dt); } };
  if (!busca.has('teste')) requestAnimationFrame(volta);
  if (querComecar) comeca();
})().catch((e) => { console.error(e); $('aviso').textContent = 'O vento se perdeu no caminho. Confira a internet e abra de novo.'; $('aviso').className = 'vivo'; });
