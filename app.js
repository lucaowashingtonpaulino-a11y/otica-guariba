// Óticas Guariba: experiência do foco, catálogo real (vitrine SSÓtica), sacola → pedido no WhatsApp, liquid glass.
const WA = '551632319306';
import { PRODUCTS, ALL, CATS, loadAdmin } from './catalogo.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const backOut = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

$$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });

/* ---------- Promoções e notícias do painel (seção #novidades); vencidas saem sozinhas ---------- */
{
  const today = new Date().toLocaleDateString('sv');
  const items = (loadAdmin().news || []).filter(n => !n.until || n.until >= today);
  const sec = $('#novidades');
  if (sec && items.length) {
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text != null ? { textContent: text } : {});
    $('.news__list', sec).append(...items.map(n => {
      const card = el('article', 'news__card glass'), body = el('div', 'news__body');
      if (n.img) { const img = el('img'); img.src = n.img; img.alt = ''; img.loading = 'lazy'; card.append(img); }
      body.append(el('span', 'news__tag', n.kind === 'promo' ? 'Promoção' : 'Notícia'), el('h3', '', n.title), el('p', '', n.text));
      if (n.until) body.append(el('p', 'news__until', `Válida até ${n.until.split('-').reverse().join('/')}`));
      if (n.kind === 'promo') {
        const a = el('a', 'btn btn--gold', 'Quero essa promoção');
        Object.assign(a, { href: waLink(`Olá! Vi no site a promoção "${n.title}" e quero saber mais.`), target: '_blank', rel: 'noopener' });
        body.append(a);
      }
      card.append(body); return card;
    }));
    sec.classList.toggle('news--one', items.length === 1);
    sec.hidden = false;
  }
}

/* ---------- Hero: parallax e reflexo nas lentes seguem o cursor ---------- */
const photo = $('.hero__photo');
// vídeo de fundo: dois players alternam com fusão de 1.2s perto do fim, para o loop não ter corte visível.
// Os vídeos ficam por baixo de um <canvas> que copia os quadros: alguns navegadores de iPhone desenham um botão
// de play/pausa por cima de qualquer <video> visível, e esse botão não some com CSS. No canvas ele não existe.
const vids = $$('.hero__video'), media = $('.hero__media');
const cv = Object.assign(document.createElement('canvas'), { className: 'hero__canvas' });
cv.setAttribute('aria-hidden', 'true'); media.append(cv);
const cx = cv.getContext('2d'), poster = Object.assign(new Image(), { src: vids[0].getAttribute('poster') });
let cur = 0, fadeAt = -1e9, heroOn = true;
function fitHero() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); }
new ResizeObserver(() => { fitHero(); paintHero(); }).observe(cv);
function coverHero(src, w, h, alpha) { // mesmo enquadramento do object-fit: cover; object-position: 78% 40%
  if (!w || !h) return;
  const k = Math.max(cv.width / w, cv.height / h), dw = w * k, dh = h * k;
  cx.globalAlpha = alpha; cx.drawImage(src, (cv.width - dw) * .78, (cv.height - dh) * .4, dw, dh);
}
function paintHero() {
  const v = vids[cur], prev = vids[1 - cur], t = Math.min(1, (performance.now() - fadeAt) / 1200);
  if (v.readyState < 2 && (t >= 1 || prev.readyState < 2)) return coverHero(poster, poster.naturalWidth, poster.naturalHeight, 1);
  if (t < 1 && prev.readyState >= 2) coverHero(prev, prev.videoWidth, prev.videoHeight, 1);
  if (v.readyState >= 2) coverHero(v, v.videoWidth, v.videoHeight, t < 1 ? t : 1);
}
poster.onload = paintHero;
if (reduced) vids.forEach(v => { v.pause(); v.removeAttribute('autoplay'); });
else {
  // iPhone em Modo de Pouca Energia bloqueia o autoplay: o pôster fica no lugar e o vídeo começa no primeiro toque
  const kick = () => { if (vids[cur].paused) vids[cur].play().catch(() => {}); };
  kick(); addEventListener('touchstart', kick, { once: true, passive: true });
  vids.forEach((v, i) => v.addEventListener('timeupdate', () => {
    if (i !== cur || !v.duration || v.currentTime < v.duration - 1.4) return;
    const next = vids[1 - i];
    next.currentTime = 0;
    next.play().catch(() => {});
    cur = 1 - i; fadeAt = performance.now();
    setTimeout(() => v.pause(), 1500);
  }));
  new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; }).observe(media);
  (function loop() { if (heroOn) paintHero(); requestAnimationFrame(loop); })();
}
if (!reduced) {
  addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    photo.style.setProperty('--mx', `${-x * 18}px`);
    photo.style.setProperty('--my', `${-y * 12}px`);  }, { passive: true });
}

/* ---------- Experiência do foco (estados 02–06) ---------- */
const focus = $('.focus'), stage = $('.focus__stage');
const lenses = $$('.lens'), bubbleQ = $('.bubble--q'), bubbleA = $('.bubble--a'), end = $('.focus__end');
const sharp = $('.focus__text--sharp'), blurText = $('.focus__text--blur');

function renderFocus(p) {
  const s = stage.style;
  // texto estático: só o desfoque muda. Começa embaçado e clareia enquanto os óculos encaixam.
  const clear = span(p, .56, .76);
  s.setProperty('--p', p);
  // filtro e máscara vão prontos no elemento: o Safari do iPhone não redesenha filter/mask quando só a variável CSS muda
  blurText.style.filter = `blur(${14 * (1 - clear * clear * (3 - 2 * clear))}px)`;

  const g = backOut(span(p, .36, .66)), out = span(p, .8, .9);
  s.setProperty('--sc', lerp(3.5, 1, g) + out * 2.2);
  s.setProperty('--sy', `${(1 - g) * 60}vh`);
  s.setProperty('--rot', `${-14 * (1 - g)}deg`);
  s.setProperty('--so', span(p, .36, .46) * (1 - out));
  s.setProperty('--sb', `${8 * (1 - span(p, .36, .58))}px`);

  // a área nítida fica exatamente dentro das lentes e depois se abre para a tela toda
  const st = sharp.getBoundingClientRect(); // a máscara usa a caixa do próprio texto
  const visible = p > .4;
  const [l1, l2] = lenses.map(l => l.getBoundingClientRect());
  const ell = (l, i) => `radial-gradient(${visible ? l.width / 2 : 0}px ${visible ? l.height / 2 : 0}px at ${l.left + l.width / 2 - st.left}px ${l.top + l.height / 2 - st.top}px, #000 94%, transparent 100%)`;
  // dentro das lentes já é nítido; fora, o desfoque some gradualmente (sem máscara que se abre)
  sharp.style.webkitMaskImage = sharp.style.maskImage = [l1, l2].map(ell).join(', ');
  sharp.style.visibility = visible ? 'visible' : 'hidden';

  bubbleQ.classList.toggle('on', p > .08 && p < .52);
  bubbleA.classList.toggle('on', p > .74);
  end.classList.toggle('on', p > .88);
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const r = focus.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) renderFocus(clamp(-r.top / (r.height - innerHeight)));
    photo.style.setProperty('--sy', `${Math.min(scrollY, innerHeight) * .25}px`);
  });
}
if (reduced) renderFocus(1);
else { addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll(); }

// lentes com o formato exato do aro: preenche o interior de cada aro na imagem e usa como máscara
// (a imagem é 512×512 e a armação ocupa a faixa y 150–360, como no CSS)
(async () => {
  const im = new Image();
  im.src = $('.specs__frame').src;
  await im.decode();
  const N = 512, Y0 = 150, BAND = 210;
  const cv = Object.assign(document.createElement('canvas'), { width: N, height: N });
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(im, 0, 0, N, N);
  const d = cx.getImageData(0, 0, N, N).data;
  const rim = (i, j) => { const k = (j * N + i) * 4; return d[k + 3] > 100 && d[k] < 160; };
  [[lenses[0], 140], [lenses[1], 372]].forEach(([el, sx]) => {
    const inside = new Uint8Array(N * N), stack = [[sx, 260]];
    let x0 = N, x1 = 0, y0 = N, y1 = 0;
    while (stack.length) {
      const [i, j] = stack.pop();
      if (i < 0 || j < 0 || i >= N || j >= N || inside[j * N + i] || rim(i, j)) continue;
      inside[j * N + i] = 1;
      x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j);
      stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    if (x1 - x0 > N * .6) return; // o preenchimento vazou (imagem diferente): fica a forma do CSS
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const m = Object.assign(document.createElement('canvas'), { width: w, height: h }), mx = m.getContext('2d');
    const out = mx.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside[(j + y0) * N + i + x0]) out.data[(j * w + i) * 4 + 3] = 255;
    mx.putImageData(out, 0, 0);
    const url = `url(${m.toDataURL()})`;
    Object.assign(el.style, {
      left: `${x0 / N * 100}%`, top: `${(y0 - Y0) / BAND * 100}%`, width: `${w / N * 100}%`, height: `${h / BAND * 100}%`,
      borderRadius: '0', maskImage: url, webkitMaskImage: url, maskSize: '100% 100%', webkitMaskSize: '100% 100%',
    });
    delete el.dataset.gsize;
  });
  glassUp();
})();

/* ---------- Catálogo: carrossel automático com lente de vidro líquido (WebGL) ---------- */
// Fotos locais (cópia das fotos da vitrine): WebGL só lê imagens do mesmo domínio.
$('[data-count]').textContent = PRODUCTS.length;
const rail = $('.shop__stage'), info = $('.shop__info');
const N = PRODUCTS.length;
const pics = PRODUCTS.map(p => Object.assign(new Image(), { src: p.imgs[0] }));
const src = document.createElement('canvas'), g2 = src.getContext('2d');
const glc = $('.shop__gl');
let W = 1, H = 1, dpr = 1, PH = 1, PW = 1, slot = 1;
let GAP = 14;
let scroll = 0, target = 0, prev = 0, energy = 0, shopIdx = -1;
let hover = false, dragging = false, visible = false, lastAuto = performance.now();
const AUTO_MS = 3200;

function size() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = rail.clientWidth; H = rail.clientHeight;
  for (const c of [src, glc]) { c.width = W * dpr; c.height = H * dpr; }
  const k = slot > 1 ? scroll / slot : 0;
  // tela em pé (celular): modelos menores, vizinhos à vista e bolha em pé só em volta do modelo do centro
  const tall = W < 700 && W / H < 1.8;
  GAP = tall ? 28 : 14;
  PH = Math.round(H * (tall ? .72 : .64)); PW = Math.round(PH * .75); slot = PW + GAP;
  if (gl) { gl.uniform1f(U.uRot, tall ? 0 : 1.1345); gl.uniform2f(U.uAx, ...(tall ? [.5, .66] : [.565, 1])); gl.uniform1f(U.uWarp, tall ? .3 : 1); }
  scroll = target = Math.round(k) * slot;
  gl?.viewport(0, 0, glc.width, glc.height);
}

function paint() {
  g2.setTransform(dpr, 0, 0, dpr, 0, 0);
  g2.fillStyle = '#000'; g2.fillRect(0, 0, W, H);
  const s = 1 - .25 * energy, w = PW * s, h = PH * s, total = N * slot;
  for (let i = 0; i < N; i++) {
    let x = ((i * slot - scroll) % total + total * 1.5) % total - total / 2;
    if (Math.abs(x) > W / 2 + PW) continue;
    const L = W / 2 + x - w / 2, T = H / 2 - h / 2;
    g2.save(); g2.beginPath(); g2.roundRect(L, T, w, h, 12); g2.clip();
    g2.fillStyle = '#e9e9e7'; g2.fillRect(L, T, w, h);
    if (pics[i].complete && pics[i].naturalWidth) g2.drawImage(pics[i], L, T, w, h);
    g2.restore();
  }
}

/* lente: adaptação do shader de referência (elipse girada 65°, borda fluida, dispersão de cor, anel com brilho) */
let gl = null, U = {};
try {
  gl = glc.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
  const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `precision highp float;
varying vec2 vUv; uniform sampler2D uTex; uniform float uAspect, uTime, uFx, uRot, uWarp; uniform vec3 uRing; uniform vec2 uPx, uAx;
// desfoque fora da bolha: 3 anéis x 8 direções
vec3 soft(vec2 uv){ vec3 c = texture2D(uTex, uv).rgb; float n = 1.;
  for (int r = 1; r <= 3; r++) for (int k = 0; k < 8; k++) { float a = float(k) * .785 + float(r) * .4;
    c += texture2D(uTex, uv + vec2(cos(a), sin(a)) * uPx * float(r) * 3.5).rgb; n += 1.; }
  return c / n; }
void main(){
  vec3 sharp = texture2D(uTex, vUv).rgb;
  vec2 off = vUv - .5, p = off; p.x *= uAspect;
  float ca = cos(uRot), sa = sin(uRot); p = mat2(ca, -sa, sa, ca) * p;
  float nd = length(p / uAx);
  vec3 base = mix(sharp, soft(vUv) * .78, smoothstep(.82, 1.02, nd)); // dentro nítido, fora embaçado e um pouco mais escuro
  if (nd > 1.) { gl_FragColor = vec4(base, 1.); return; }
  vec2 rd = normalize(off + 1e-6), td = vec2(-rd.y, rd.x);
  float ang = atan(p.y, p.x);
  float rim = smoothstep(.578, 1., nd);
  vec2 uv = vUv + td * (sin(ang * 2.) * .55 + sin(ang) * .25) * rim * .7825 * .6 * uFx * uWarp;
  vec2 dd = off * .044 * smoothstep(.55, 1., nd) * uFx;
  vec3 col = vec3(0.), wt = vec3(0.);
  for (int i = 0; i < 16; i++) { float t = float(i) / 15.;
    vec3 w = vec3(exp(-pow(t / .38, 2.)), exp(-pow((t - .5) / .38, 2.)), exp(-pow((t - 1.) / .38, 2.)));
    col += texture2D(uTex, uv + dd * (t - .5)).rgb * w; wt += w; }
  col /= wt;
  col *= mix(.91, 1., smoothstep(0., .38, nd));
  float r2 = nd * nd * .25, gs = .1512;
  col += vec3((exp(-r2 / gs) + exp(-r2 / (gs * 7.)) * .18) * .0682 * uFx);
  float dC = nd * .5;
  float ring = exp(-pow((dC - .49) / .014, 2.)) * .55 * (sin(ang * 12. + uTime * 3.5) * .25 + .75);
  float aura = exp(-pow((dC - .49) / .084, 2.)) * .06;
  col += uRing * (ring + aura) * uFx;
  col += vec3(exp(-pow((dC - .488) / .003, 2.)) * .5) * uFx;
  gl_FragColor = vec4(mix(base, col, smoothstep(1., .82, nd)), 1.);
}`));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const k of ['uAspect', 'uTime', 'uFx', 'uRing', 'uPx', 'uRot', 'uAx', 'uWarp']) U[k] = gl.getUniformLocation(prog, k);
  gl.uniform3f(U.uRing, 1, .66, .05); // anel dourado da marca no lugar do azul
  gl.uniform1f(U.uFx, .4);
} catch (e) {
  // sem WebGL: mostra o carrossel sem a lente
  gl = null; src.className = 'shop__gl'; glc.replaceWith(src);
}

function showInfo(i) {
  const p = PRODUCTS[i];
  $('[data-i]', info).textContent = `${String(i + 1).padStart(2, '0')}/${N}`;
  $('[data-ref]', info).textContent = `Ref. ${p.id}`;
  $('[data-price]', info).textContent = brl(p.cents);
  info.dataset.id = p.id;
}
const at = () => ((Math.round(scroll / slot) % N) + N) % N;
const go = d => { target = (Math.round(target / slot) + d) * slot; lastAuto = performance.now(); };

let raf = 0;
function tick(now) {
  raf = 0;
  if (!visible || document.hidden) return;
  if (!reduced && !hover && !dragging && !dlg.open && now - lastAuto > AUTO_MS) go(1);
  if (!dragging) scroll += (target - scroll) * (reduced ? .35 : .06);
  const v = Math.min(1, Math.abs(scroll - prev) / 60); prev = scroll;
  energy += (v - energy) * (v > energy ? .25 : .06);
  const i = at(); if (i !== shopIdx) showInfo(shopIdx = i);
  paint();
  if (gl) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.uniform1f(U.uAspect, W / H); gl.uniform2f(U.uPx, 1 / W, 1 / H); gl.uniform1f(U.uTime, reduced ? 0 : now / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  raf = requestAnimationFrame(tick);
}
const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { lastAuto = performance.now(); start(); } }).observe(rail);
document.addEventListener('visibilitychange', start);
new ResizeObserver(() => { size(); start(); }).observe(rail);
size();

// arrastar (dedo ou mouse), clicar no modelo do centro abre os detalhes, clicar num lateral traz ele pro centro
let dx0 = 0, moved = 0;
rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
rail.addEventListener('pointerleave', () => { hover = false; });
rail.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  dragging = true; dx0 = e.clientX; moved = 0; rail.setPointerCapture(e.pointerId);
});
rail.addEventListener('pointermove', e => {
  if (!dragging) return;
  const d = e.clientX - dx0; dx0 = e.clientX; moved += Math.abs(d);
  scroll -= d; target = scroll;
});
const drop = e => {
  if (!dragging) return;
  dragging = false; lastAuto = performance.now();
  target = Math.round(scroll / slot) * slot;
  if (moved > 6) return;
  const x = e.clientX - rail.getBoundingClientRect().left - W / 2;
  if (Math.abs(x) <= PW / 2) openProduct(PRODUCTS[at()]);
  else target += Math.round(x / slot) * slot;
};
rail.addEventListener('pointerup', drop);
rail.addEventListener('pointercancel', drop);
rail.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); }
  if (e.key === 'Enter') openProduct(PRODUCTS[at()]);
});
rail.addEventListener('focusin', () => { hover = true; });
rail.addEventListener('focusout', () => { hover = false; });
$('.rail-btn--prev').onclick = () => go(-1);
$('.rail-btn--next').onclick = () => go(1);
info.addEventListener('click', e => {
  const p = PRODUCTS.find(x => x.id === info.dataset.id);
  if (e.target.closest('[data-add]')) add(p);
  if (e.target.closest('[data-open]')) openProduct(p);
});

/* ---------- Produto ---------- */
const dlg = $('.product'), DESC = $('.product__desc').textContent;
let current = null;
function openProduct(p) {
  current = p;
  $('.product__pics', dlg).innerHTML = p.imgs.map((s, i) => `<img src="${s}" alt="${i ? '' : `${p.name}, modelo ${p.id}`}">`).join('');
  $('h3', dlg).textContent = p.name;
  $('.product__desc', dlg).textContent = p.desc || (p.cat === 'armacoes' ? DESC : 'Produto das Óticas Guariba. A equipe confirma disponibilidade, uso e pagamento com você pelo WhatsApp.');
  $('.product__ref', dlg).textContent = `${p.cat === 'armacoes' ? '' : CATS[p.cat] + ' · '}Ref. ${p.id}`;
  $('.product__price', dlg).textContent = brl(p.cents);
  dlg.showModal();
}
$('[data-add]', dlg).onclick = () => { add(current); dlg.close(); };
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- Sacola (fica no aparelho) → pedido no WhatsApp ---------- */
const bag = $('#bag'), scrim = $('.scrim'), bagBtn = $('.bag-btn');
let items = [];
try { items = JSON.parse(localStorage.getItem('og-bag')) || []; } catch { items = []; }
items = items.filter(i => ALL.some(p => p.id === i.id) && i.qty > 0);

function save() { localStorage.setItem('og-bag', JSON.stringify(items)); renderBag(); }
function add(p) {
  const it = items.find(i => i.id === p.id);
  it ? it.qty++ : items.push({ id: p.id, qty: 1 });
  save();
  const n = $('.bag-count'); n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
  openBag(true);
}
function total() { return items.reduce((s, i) => s + ALL.find(p => p.id === i.id).cents * i.qty, 0); }
function renderBag() {
  $('.bag-count').textContent = items.reduce((s, i) => s + i.qty, 0);
  $('.bag__items').innerHTML = items.map(i => {
    const p = ALL.find(x => x.id === i.id);
    return `<li><img src="${p.imgs[0]}" alt=""><div>${p.name}<small>Ref. ${p.id} · ${brl(p.cents)}</small></div>
      <div class="qty"><button type="button" data-q="-1" data-id="${p.id}" aria-label="Tirar um">−</button><span>${i.qty}</span><button type="button" data-q="1" data-id="${p.id}" aria-label="Pôr mais um">+</button></div></li>`;
  }).join('');
  $('.bag__empty').hidden = items.length > 0;
  $('.bag__form').hidden = items.length === 0;
  $('.bag__total b').textContent = brl(total());
}
$('.bag__items').addEventListener('click', e => {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  const it = items.find(i => i.id === b.dataset.id);
  it.qty += +b.dataset.q;
  items = items.filter(i => i.qty > 0);
  save();
});
function openBag(open) {
  bag.hidden = !open; scrim.hidden = !open;
  bagBtn.setAttribute('aria-expanded', open);
  if (open) glassUp();
}
bagBtn.onclick = () => openBag(bag.hidden);
scrim.onclick = $('[data-close]', bag).onclick = () => openBag(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && !bag.hidden) openBag(false); });
$('.bag__form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const lines = items.map(i => {
    const p = ALL.find(x => x.id === i.id);
    return `• ${p.name} (ref. ${p.id}) x${i.qty}: ${brl(p.cents * i.qty)}`;
  });
  const msg = `Olá! Quero fazer um pedido pelo site:\n\n${lines.join('\n')}\n\nTotal: ${brl(total())}\nRecebimento: ${f.get('ship')}\nNome: ${String(f.get('nome')).trim()}\n\nPodem me ajudar com lentes e receita?`;
  open(waLink(msg), '_blank', 'noopener');
});
renderBag();

/* ---------- Simulador ilustrativo ---------- */
const chart = $('.chart');
const simCta = $('.exam .cta');
$('[data-sim]').addEventListener('input', e => {
  chart.style.filter = `blur(${e.target.value}px)`;
  if (e.target.value >= 6) simCta.hidden = false; // aparece no embaçado forte e fica
});

/* ---------- Liquid glass: refração real no Chromium (backdrop-filter com mapa de deslocamento) ---------- */
// shortcut: só Chromium aceita url() em backdrop-filter; os outros ficam com o vidro fosco do CSS.
const chromium = navigator.userAgentData?.brands?.some(b => /Chromium/.test(b.brand));
const svg = document.body.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';

// mapa: o centro não desloca; perto da borda os pixels são puxados para dentro, como a borda de uma lente
function displacementMap(w, h, radius, bezel) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  const hx = w / 2 - radius, hy = h / 2 - radius;
  const sdf = (x, y) => {
    const qx = Math.abs(x - w / 2) - hx, qy = Math.abs(y - h / 2) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, depth = -sdf(x, y);
    let r = 128, g = 128;
    if (depth > 0 && depth < bezel) {
      const gx = sdf(x + 1, y) - sdf(x - 1, y), gy = sdf(x, y + 1) - sdf(x, y - 1), n = Math.hypot(gx, gy) || 1;
      const m = (1 - depth / bezel) ** 2;
      r = 128 - 127 * m * gx / n; g = 128 - 127 * m * gy / n;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = 128; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL();
}

let gid = 0;
function glassUp() {
  if (!chromium) return;
  for (const el of $$('[data-glass]')) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h || el.dataset.gsize === `${w}x${h}`) continue;
    el.dataset.gsize = `${w}x${h}`;
    const round = 'glassRound' in el.dataset;
    const radius = round ? Math.min(w, h) / 2 : Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
    const bezel = round ? Math.min(w, h) * .22 : Math.min(28, h / 2);
    const id = el.dataset.gid || (el.dataset.gid = `lg${gid++}`);
    svg.querySelector(`#${id}`)?.remove();
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${displacementMap(w, h, radius, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${round ? 40 : 46}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    const bf = round ? `url(#${id}) saturate(1.3)` : `url(#${id}) blur(10px) saturate(1.7)`;
    el.style.backdropFilter = bf;
    el.style.webkitBackdropFilter = bf;
    el.classList.add('glass');
  }
}
glassUp();
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(glassUp, 200); });
new MutationObserver(glassUp).observe(dlg, { attributes: true, attributeFilter: ['open'] });

// link "Sacola" vindo de outras páginas (ex.: daltonismo.html) abre a sacola
if (location.hash === '#sacola') openBag(true);
// busca: "#produto-REF" abre a ficha do modelo (também quando vem de outra página)
const openFromHash = () => {
  const m = location.hash.match(/^#produto-(\w+)$/), p = m && ALL.find(x => x.id === m[1]);
  if (p) { $('#oculos').scrollIntoView({ behavior: 'instant' }); openProduct(p); }
};
addEventListener('hashchange', openFromHash); openFromHash();

/* ---------- Chamada do Teste de Daltonismo: prancha decorativa inspirada em Ishihara (não é prancha de teste) ---------- */
const cvc = $('.cvcta canvas');
if (cvc) (async () => {
  await document.fonts.ready;
  const S = cvc.width, ctx = cvc.getContext('2d'), R = S * .46, C = S / 2;
  // máscara do "?" em canvas fora da tela
  const m = document.createElement('canvas'); m.width = m.height = S;
  const mx = m.getContext('2d'); mx.font = `900 ${S * .78}px Archivo, sans-serif`; mx.textAlign = 'center'; mx.textBaseline = 'middle';
  mx.fillText('?', C, C * 1.06);
  const mask = mx.getImageData(0, 0, S, S).data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // pseudoaleatório estável
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const BG = ['#4a4636', '#5b5440', '#6b6248', '#52503f', '#7a6f4e', '#3f3d33'].map(hex);
  const FG = ['#FFB300', '#F59E0B', '#FFC94D', '#E08A00', '#FFD873'].map(hex);
  const dots = [];
  for (let k = 0; k < 9000 && dots.length < 900; k++) {
    const r = S * (.008 + rnd() * .017), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (R - r);
    const x = C + Math.cos(a) * d, y = C + Math.sin(a) * d;
    if (dots.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r + S * .003)) continue;
    const g = mask[(Math.round(y) * S + Math.round(x)) * 4 + 3] > 128;
    dots.push({ x, y, r, g, bg: BG[dots.length % BG.length], fg: FG[dots.length % FG.length], ph: rnd() * 6.28 });
  }
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  let t = reduced ? 1 : .12, target = t, raf = 0;
  function draw(now) {
    t += (target - t) * .04;
    ctx.clearRect(0, 0, S, S);
    for (const o of dots) {
      const pulse = reduced ? 1 : 1 + .05 * Math.sin(now / 900 + o.ph);
      ctx.fillStyle = o.g ? mix(o.bg, o.fg, t) : (o.bgs ||= mix(o.bg, o.bg, 0));
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * pulse, 0, 6.2832); ctx.fill();
    }
    raf = reduced ? 0 : requestAnimationFrame(draw);
  }
  draw(0);
  if (reduced) return;
  // revela o "?" aos poucos quando a seção aparece; o cursor por cima deixa mais nítido
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) { target = .85; raf = requestAnimationFrame(draw); } else { t = target = .12; }
  }, { threshold: .35 }).observe(cvc);
  const sec = $('.cvcta');
  sec.addEventListener('pointerenter', () => target = 1);
  sec.addEventListener('pointerleave', () => target = .85);
})();

/* ---------- Tipos de lente: a rolagem troca o passo, a lente fica fixa ---------- */
{
  const lz = $('.lz__track'), lzStage = $('.lz__stage'), lzSteps = $$('.lz__steps li'), lzDots = $('.lz__dots');
  const n = lzSteps.length;
  lzDots.innerHTML = lzSteps.map(li => `<button type="button" aria-label="${li.querySelector('h3').textContent}"></button>`).join('');
  const dots = $$('button', lzDots);
  const range = () => lz.offsetHeight - innerHeight;
  let cur = -1;
  const setStep = i => {
    if (i === cur) return; cur = i;
    lzStage.dataset.step = i;
    lzSteps.forEach((li, k) => li.classList.toggle('is-on', k === i));
    dots.forEach((d, k) => k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'));
  };
  const onScroll = () => setStep(Math.min(n - 1, Math.floor(clamp(-lz.getBoundingClientRect().top / range()) * n)));
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  dots.forEach((d, k) => d.onclick = () => {
    const to = () => lz.getBoundingClientRect().top + scrollY + (k + .5) / n * range();
    scrollTo({ top: to(), behavior: reduced ? 'auto' : 'smooth' });
    // imagens que carregam no caminho mudam a altura da página: corrige o destino ao fim da rolagem
    addEventListener('scrollend', () => { if (Math.abs(scrollY - to()) > 4) scrollTo({ top: to(), behavior: 'instant' }); }, { once: true });
  });
  onScroll();
}

/* ---------- Transições em parallax: cada camada anda data-d % da altura da faixa (positivo = fundo, mais lento; negativo = frente, mais rápido) enquanto a faixa cruza a tela ---------- */
if (!reduced) {
  const bands = $$('.plx').map(el => ({ el, layers: $$('.plx__l', el).map(l => [l, +l.dataset.d, l.classList.contains('plx__front')]) }));
  const run = () => {
    for (const { el, layers } of bands) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height)) - .5; // -0.5 entrando, +0.5 saindo
      for (const [l, d, center] of layers) l.style.transform = `${center ? 'translateX(-50%) ' : ''}translate3d(0, ${p * d * r.height / 100}px, 0)`;
    }
  };
  addEventListener('scroll', () => requestAnimationFrame(run), { passive: true });
  addEventListener('resize', run);
  run();
}

/* ---------- Avaliações em túnel: cada cartão viaja do fundo (z longe) até passar pela tela, em ângulo áureo ---------- */
{
  const tun = $('.tun');
  if (tun && !reduced) {
    const title = $('.tun__title', tun);
    const cards = $$('.tun__card', tun).map((el, i) => {
      const a = i * 137.5 * Math.PI / 180;
      return { el, i, cos: Math.cos(a), sin: Math.sin(a), rx: .28 + (i % 3) * .08, ry: .26 + (i % 2) * .09, rz: (i % 2 ? -1 : 1) * (3 + (i % 5) * 2) };
    });
    const SPAN = .55, n = cards.length;
    let p = 0, sp = 0, px = 0, py = 0, mx = 0, my = 0, on = false;
    addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
    const frame = () => {
      if (!on) return;
      // texto ampliado (botão de acessibilidade): o túnel vira lista parada, sem cartões passando por cima do título
      if (document.documentElement.classList.contains('fs-up')) {
        for (const c of cards) c.el.style.opacity = c.el.style.transform = '';
        title.style.opacity = title.style.transform = '';
        return requestAnimationFrame(frame);
      }
      const r = tun.getBoundingClientRect();
      p = clamp(-r.top / (r.height - innerHeight));
      sp += (p - sp) * .12; px += (mx - px) * .06; py += (my - py) * .06;
      const W = innerWidth, H = innerHeight, mob = W < 768, far = mob ? -1200 : -1700, near = mob ? 350 : 500, pan = mob ? 20 : 45, sx = mob ? 1.45 : 1, sy = mob ? 1.15 : 1;
      for (const c of cards) {
        const start = c.i / n * (1 - SPAN), t = clamp((sp - start) / SPAN);
        const z = lerp(far, near, t);
        c.el.style.opacity = t < .18 ? t / .18 : t > .82 ? Math.max(0, (.98 - t) / .16) : 1;
        c.el.style.transform = `translate3d(calc(-50% + ${c.cos * W * c.rx * sx - px * pan}px), calc(-50% + ${c.sin * H * c.ry * sy - py * pan}px), ${z}px) rotateZ(${c.rz}deg)`;
      }
      const s = sp < .5 ? lerp(.7, 1, sp / .5) : lerp(1, 1.12, (sp - .5) / .5);
      title.style.transform = `scale(${s})`;
      title.style.opacity = sp < .12 ? lerp(.25, 1, sp / .12) : 1;
      requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(tun);
  }
}

/* ---------- Título do hero em partículas: o texto vira poeira dourada e se junta de novo (6 estilos em rodízio) ----------
   Adaptado do ParticleTitle (React) para JS puro. O <h1> continua no DOM para leitores de tela e buscadores. */
{
  const h1 = $('.hero__title'), hero = $('.hero');
  if (h1 && !reduced) {
    const MODES = ['smoke', 'vortex', 'sand', 'burst', 'sweep', 'absorb'];
    const TIMING = { hold: 6500, field: 450, travel: 3600 }; // título fica mais tempo inteiro: é a frase principal do site
    const PAL = { ink: [247, 246, 242], page: [120, 80, 10], blobs: [
      { rgb: [255, 179, 0], a: .95, fx: .04, fy: .08, fw: .62, fh: .78 },
      { rgb: [255, 224, 138], a: .8, fx: .44, fy: .22, fw: .54, fh: .7 },
      { rgb: [255, 200, 90], a: .6, fx: .3, fy: .44, fw: .44, fh: .56 },
    ] };
    const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const mix = lerp, smooth = t => { const c = clamp(t); return c * c * (3 - 2 * c); };
    const ease = t => { const c = clamp(t); return c < .5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
    const bagRand = rng(Date.now() & 0xffff); let bag = [], last = null;
    const nextMode = () => {
      if (!bag.length) {
        bag = MODES.slice();
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(bagRand() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
        if (bag[bag.length - 1] === last) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      return last = bag.pop();
    };
    const glowAt = (A, x, y) => {
      let [r, g, b] = PAL.page, vis = 0;
      const rr = Math.hypot((x - (A.x + A.w / 2)) / (A.w / 2), (y - (A.y + A.h / 2)) / (A.h / 2));
      const m = rr < .55 ? 1 : rr >= 1 ? 0 : 1 - (rr - .55) / .45;
      for (const bl of PAL.blobs) {
        const bw = bl.fw * A.w, bh = bl.fh * A.h, cx = A.x + bl.fx * A.w + bw / 2, cy = A.y + bl.fy * A.h + bh / 2;
        const s = Math.max(0, 1 - Math.hypot((x - cx) / (bw / 2), (y - cy) / (bh / 2))) * bl.a * m;
        r = mix(r, bl.rgb[0], s); g = mix(g, bl.rgb[1], s); b = mix(b, bl.rgb[2], s); vis = Math.max(vis, s);
      }
      return { c: [r, g, b], s: vis };
    };
    const plan = (mode, p, W, H) => {
      switch (mode) {
        case 'smoke': return { delay: (1 - clamp(p.ny)) * .35 + p.r3 * .25, bend: (p.r1 - .5) * 150 };
        case 'vortex': return { delay: Math.hypot(p.hx - W / 2, p.hy - H / 2) / Math.max(1, W) * .9 + p.r3 * .15, bend: (p.r2 > .5 ? 1 : -1) * (90 + p.r1 * 140) };
        case 'sand': return { delay: p.nx * .6 + p.r3 * .18, bend: (p.r1 - .5) * 60 };
        case 'burst': return { delay: p.r3 * .1, bend: (p.r2 - .5) * 26 };
        case 'sweep': return { delay: (1 - p.nx) * .6 + p.r3 * .18, bend: -(60 + p.r1 * 90) };
        default: return { delay: p.r1 * .55, bend: (p.r2 - .5) * 100 };
      }
    };
    const bowAt = (a, b, bend, t) => {
      const e = ease(t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, bow = Math.sin(e * Math.PI) * bend;
      return [mix(a[0], b[0], e) + (-dy / L) * bow, mix(a[1], b[1], e) + (dx / L) * bow, e];
    };
    const rgbStr = (a, b, t) => `rgb(${[0, 1, 2].map(i => Math.round(mix(a[i], b[i], t))).join(',')})`;

    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), textCv = document.createElement('canvas');
    cv.className = 'hero__dust'; cv.setAttribute('aria-hidden', 'true');
    hero.append(cv);
    let W = 0, H = 0, dpr = 1, box, field, parts = [], phase = 'gathering', mode = nextMode(), phaseStart = 0, raf = 0, timer = 0, intro = true, active = true;

    const reroll = () => { const r = rng(Math.random() * 1e9 | 0); for (const p of parts) {
      let best = null;
      for (let k = 0; k < 4; k++) { const a = r() * 6.2832, q = Math.pow(r(), .6), x = field.cx + Math.cos(a) * field.rx * q, y = field.cy + Math.sin(a) * field.ry * q, g = glowAt(box, x, y); if (!best || g.s > best.s) best = { x, y, c: g.c, s: g.s }; }
      p.fx = best.x; p.fy = best.y; p.fc = best.c;
    } };

    function build() {
      // a tela cobre o título com folga para a poeira se espalhar
      const hr = hero.getBoundingClientRect(), cs = getComputedStyle(h1), rg = document.createRange(); rg.selectNodeContents(h1); const tr = rg.getBoundingClientRect();
      const px = tr.width * .35, py = tr.height * .7;
      const L = Math.max(0, tr.left - hr.left - px), T = Math.max(0, tr.top - hr.top - py);
      W = Math.min(hr.width, tr.right - hr.left + px) - L; H = Math.min(hr.height, tr.bottom - hr.top + py) - T;
      Object.assign(cv.style, { left: L + 'px', top: T + 'px', width: W + 'px', height: H + 'px' });
      dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = textCv.width = Math.max(1, Math.round(W * dpr)); cv.height = textCv.height = Math.max(1, Math.round(H * dpr));
      const fs = parseFloat(cs.fontSize);
      box = { x: 0, y: 0, w: W, h: H };
      field = { cx: tr.left - hr.left - L + tr.width / 2, cy: tr.top - hr.top - T + tr.height / 2, rx: Math.min(W / 2, tr.width * .62), ry: Math.min(H / 2, tr.height * .9) };
      // desenha cada linha do <h1> exatamente onde o navegador a colocou
      const o = textCv.getContext('2d');
      o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, W, H);
      o.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      if ('fontStretch' in o) o.fontStretch = 'semi-expanded';
      if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing;
      o.textBaseline = 'middle'; o.fillStyle = `rgb(${PAL.ink})`;
      for (const n of h1.childNodes) if (n.nodeType === 3 && n.textContent.trim()) {
        rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
        o.fillText(n.textContent.trim(), r.left - hr.left - L, r.top - hr.top - T + r.height / 2);
      }
      const d = o.getImageData(0, 0, cv.width, cv.height).data;
      let c = Math.max(2, Math.round(3 * dpr)), pts;
      for (;;) {
        pts = [];
        for (let y = 0; y < cv.height; y += c) for (let x = 0; x < cv.width; x += c) {
          const w = Math.min(c, cv.width - x), h = Math.min(c, cv.height - y); let hit = false;
          for (let yy = y; yy < y + h && !hit; yy++) for (let xx = x; xx < x + w; xx++) if (d[(yy * cv.width + xx) * 4 + 3] > 0) { hit = true; break; }
          if (hit) pts.push([x, y, w, h]);
        }
        if (pts.length <= 2600) break;
        c++;
      }
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const p of pts) { p[4] = (p[0] + p[2] / 2) / dpr; p[5] = (p[1] + p[3] / 2) / dpr; minX = Math.min(minX, p[4]); maxX = Math.max(maxX, p[4]); minY = Math.min(minY, p[5]); maxY = Math.max(maxY, p[5]); }
      const r = rng(7);
      parts = pts.map(p => { const u = r(), size = u < .62 ? .9 + r() * .8 : u < .9 ? 1.8 + r() * 1.4 : 3.4 + r() * 3.2;
        return { rx: p[0], ry: p[1], rw: p[2], rh: p[3], hx: p[4], hy: p[5], nx: (p[4] - minX) / Math.max(1, maxX - minX), ny: (p[5] - minY) / Math.max(1, maxY - minY),
          r1: r(), r2: r(), r3: r(), size, fx: 0, fy: 0, fc: [0, 0, 0], lt: 0, bend: 0, pa: 0 }; });
      reroll();
    }
    const clear = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); };
    const drawText = () => { clear(); ctx.globalAlpha = 1; ctx.drawImage(textCv, 0, 0); };

    function frame(now) {
      raf = 0;
      const prog = clamp((now - phaseStart) / TIMING.travel + (intro && phase === 'gathering' ? .08 : 0)), out = phase === 'dissolving';
      clear();
      for (const p of parts) {
        const pl = plan(mode, p, W, H), lt = clamp((prog - pl.delay * .55) / .45);
        p.lt = lt; p.bend = pl.bend; p.pa = out ? 1 - smooth(lt / .18) : smooth((lt - .82) / .18);
        if (p.pa <= .002) continue;
        ctx.globalAlpha = p.pa; ctx.drawImage(textCv, p.rx, p.ry, p.rw, p.rh, p.rx, p.ry, p.rw, p.rh);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const p of parts) {
        const lt = p.lt; if (lt <= 0 || lt >= 1) continue;
        const a = out ? [p.hx, p.hy] : [p.fx, p.fy], b = out ? [p.fx, p.fy] : [p.hx, p.hy];
        const q = bowAt(a, b, out ? p.bend : -p.bend, lt), e = out ? q[2] : 1 - q[2];
        let al = .1 + .9 * (1 - smooth((e - .45) / .55));
        al *= out ? 1 - smooth((lt - .85) / .15) : smooth(lt / .15) * (1 - p.pa);
        if (al <= .004) continue;
        ctx.globalAlpha = Math.min(1, al); ctx.fillStyle = rgbStr(PAL.ink, p.fc, smooth(e / .6));
        ctx.beginPath(); ctx.arc(q[0], q[1], p.size * mix(1, 1.7, smooth(e)) / 2, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (prog < 1) raf = requestAnimationFrame(frame); else advance();
    }
    const stop = () => { clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; };
    function enter(next) {
      phase = next; phaseStart = performance.now(); stop();
      if (!active) return;
      if (next === 'text') { intro = false; drawText(); timer = setTimeout(advance, TIMING.hold); }
      else if (next === 'field') { clear(); timer = setTimeout(advance, TIMING.field); }
      else { if (next === 'dissolving') { mode = nextMode(); reroll(); } frame(performance.now()); }
    }
    const advance = () => enter(phase === 'text' ? 'dissolving' : phase === 'dissolving' ? 'field' : phase === 'field' ? 'gathering' : 'text');

    document.fonts.ready.then(() => {
      h1.classList.add('is-dust');
      build(); enter('gathering');
      let visible = true;
      const sync = () => { const on = visible && !document.hidden; if (on === active) return; active = on; on ? enter(phase) : stop(); };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(hero);
      document.addEventListener('visibilitychange', sync);
      let rz = 0, size = innerWidth + 'x' + innerHeight;
      addEventListener('resize', () => { const s = innerWidth + 'x' + innerHeight; if (s === size) return; size = s; clearTimeout(rz);
        rz = setTimeout(() => { stop(); build(); active ? enter(phase) : phase === 'text' && drawText(); }, 200); });
    });
  }
}

/* ---------- Fundo: gradiente líquido dourado (shader do "flow gradient", em WebGL puro, sem three.js).
   Manchas douradas se movem sobre o preto; o mouse deixa um rastro que deforma o gradiente; grão de filme por cima.
   Fica fixo atrás da página: seções claras e faixas com foto cobrem ele. ---------- */
{
  const cv = document.createElement('canvas');
  cv.className = 'bg-dust'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (gl) {
    document.body.prepend(cv);

    // textura do toque: 64x64, cada ponto do rastro guarda direção (r,g) e força (b)
    const T = 64, tc = document.createElement('canvas'); tc.width = tc.height = T;
    const tx = tc.getContext('2d'); tx.fillStyle = '#000'; tx.fillRect(0, 0, T, T);
    const trail = []; let lastP = null;
    const MAX_AGE = 64, RADIUS = .1 * T, SPEED = 1 / 64;
    const addTouch = (x, y) => {
      let force = 0, vx = 0, vy = 0;
      if (lastP) {
        const dx = x - lastP.x, dy = y - lastP.y; if (!dx && !dy) return;
        const d = Math.hypot(dx, dy); vx = dx / d; vy = dy / d; force = Math.min((dx * dx + dy * dy) * 20000, 2);
      }
      lastP = { x, y }; trail.push({ x, y, age: 0, force, vx, vy });
    };
    const updateTouch = () => {
      tx.fillStyle = '#000'; tx.fillRect(0, 0, T, T);
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i], f = p.force * SPEED * (1 - p.age / MAX_AGE);
        p.x += p.vx * f; p.y += p.vy * f; p.age++;
        if (p.age > MAX_AGE) { trail.splice(i, 1); continue; }
        const k = (p.age - MAX_AGE * .3) / (MAX_AGE * .7);
        const it = (p.age < MAX_AGE * .3 ? Math.sin(p.age / (MAX_AGE * .3) * Math.PI / 2) : -((1 - k) * ((1 - k) - 2))) * p.force;
        // desenha só a sombra borrada (o círculo fica fora da tela)
        tx.shadowOffsetX = tx.shadowOffsetY = T * 5; tx.shadowBlur = RADIUS;
        tx.shadowColor = `rgba(${(p.vx + 1) / 2 * 255},${(p.vy + 1) / 2 * 255},${it * 255},${.2 * it})`;
        tx.beginPath(); tx.fillStyle = 'red'; tx.arc(p.x * T - T * 5, (1 - p.y) * T - T * 5, RADIUS, 0, 6.2832); tx.fill();
      }
    };

    const VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
    const FS = `precision mediump float;
      uniform float uTime, uSpeed, uIntensity, uGrain, uSize, uW1, uW2;
      uniform vec2 uRes; uniform vec3 uC1, uC2, uBase; uniform sampler2D uTouch; varying vec2 vUv;
      float grain(vec2 uv, float t){ return fract(sin(dot(uv * uRes * .5 + t, vec2(12.9898, 78.233))) * 43758.5453) * 2. - 1.; }
      float blob(vec2 uv, vec2 c){ return 1. - smoothstep(0., uSize, length(uv - c)); }
      vec3 grad(vec2 uv, float t){
        float s = t * uSpeed;
        vec3 col = vec3(0.);
        col += uC1 * blob(uv, vec2(.5 + sin(s*.4)*.4,  .5 + cos(s*.5)*.4))  * (.55 + .45*sin(s))     * uW1;
        col += uC2 * blob(uv, vec2(.5 + cos(s*.6)*.5,  .5 + sin(s*.45)*.5)) * (.55 + .45*cos(s*1.2)) * uW2;
        col += uC1 * blob(uv, vec2(.5 + sin(s*.35)*.45,.5 + cos(s*.55)*.45))* (.55 + .45*sin(s*.8))  * uW1;
        col += uC2 * blob(uv, vec2(.5 + cos(s*.5)*.4,  .5 + sin(s*.4)*.4))  * (.55 + .45*cos(s*1.3)) * uW2;
        col += uC1 * blob(uv, vec2(.5 + sin(s*.7)*.35, .5 + cos(s*.6)*.35)) * (.55 + .45*sin(s*1.1)) * uW1;
        col += uC2 * blob(uv, vec2(.5 + cos(s*.45)*.5, .5 + sin(s*.65)*.5)) * (.55 + .45*cos(s*.9))  * uW2;
        col = clamp(col, 0., 1.) * uIntensity;
        float lum = dot(col, vec3(.299, .587, .114));
        col = pow(max(mix(vec3(lum), col, 1.35), 0.), vec3(.92));
        return mix(uBase, col, max(length(col) * 1.2, .15));
      }
      void main(){
        vec2 uv = vUv; vec4 tt = texture2D(uTouch, uv);
        uv -= (tt.rg * 2. - 1.) * .8 * tt.b;
        uv += vec2(sin(length(uv - .5) * 20. - uTime * 3.) * .04 * tt.b);
        vec3 col = grad(uv, uTime) + grain(uv, uTime) * uGrain;
        gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); console.warn('liquid bg:', gl.getProgramInfoLog(pr)); }
    else {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const U = n => gl.getUniformLocation(pr, n);
      // paleta da marca: ouro (#FFB300) sobre um preto levemente quente
      gl.uniform3f(U('uC1'), .85, .52, .05); gl.uniform3f(U('uC2'), .12, .07, .01); gl.uniform3f(U('uBase'), .012, .008, .002);
      gl.uniform1f(U('uSpeed'), 1.2); gl.uniform1f(U('uIntensity'), .62); gl.uniform1f(U('uGrain'), .05); // intensidade: o original usa 1.8; aqui é baixa para ficar sutil e o texto legível
      gl.uniform1f(U('uSize'), .45); gl.uniform1f(U('uW1'), .5); gl.uniform1f(U('uW2'), 1.8);
      const uTime = U('uTime'), uRes = U('uRes');
      // desenha em 1/4 da resolução: a ampliação + blur do CSS deixa o efeito borrado e poupa a GPU
      const size = () => { const s = .25; cv.width = innerWidth * s; cv.height = innerHeight * s; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uRes, cv.width, cv.height); };
      size(); addEventListener('resize', size);
      let t = 0, last = 0, raf = 0;
      const render = () => { updateTouch(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.uniform1f(uTime, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const loop = now => { t += Math.min(.1, (now - (last || now)) / 1000); last = now; render(); raf = requestAnimationFrame(loop); };
      if (reduced) { t = 4; render(); }
      else {
        addEventListener('pointermove', e => addTouch(e.clientX / innerWidth, 1 - e.clientY / innerHeight), { passive: true });
        document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden) raf = requestAnimationFrame(loop); });
        raf = requestAnimationFrame(loop);
      }
    }
  }
}

/* ---------- Animações longas (óculos, lentes, avaliações): rolam sozinhas, devagar.
   Qualquer rolagem, toque ou tecla da pessoa pausa; depois de 1,5 s parada, a rolagem automática continua. ---------- */
{
  const tracks = $$('.focus, .lz__track, .tun');
  const hints = $$('.scroll-hint').map(el => [el, el.closest('.focus, .lz__track, .tun')]).filter(([, t]) => t);
  const speed = t => t.matches('.focus') ? .45 : .3; // telas por segundo: óculos ~11 s, lentes e avaliações ~14 s
  let lastInput = 0, last = 0, acc = 0, expectY = scrollY;
  const touched = () => { lastInput = performance.now(); };
  for (const ev of ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown']) addEventListener(ev, touched, { passive: true });
  const progress = t => { const r = t.getBoundingClientRect(); return -r.top / Math.max(1, r.height - innerHeight); };
  const hintRun = () => { for (const [el, t] of hints) { const p = progress(t); el.classList.toggle('is-off', p > .22 || p < -.5); } };
  addEventListener('scroll', () => requestAnimationFrame(hintRun), { passive: true }); hintRun();
  if (!reduced) {
    const loop = now => {
      const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
      // página se movendo sem ser por nós (rolagem suave de link, busca, menu): espera em vez de interromper
      if (Math.abs(scrollY - expectY) > 1) lastInput = now;
      const busy = now - lastInput < 1500 || document.hidden || $('.top.is-open') || $('#bag:not([hidden]), dialog[open]');
      // só anda quando uma das seções está presa na tela e ainda não chegou ao fim
      const t = !busy && tracks.find(t => { if (t.matches('.fs-up .tun')) return false; const p = progress(t); return p >= 0 && p < .995; });
      if (t) {
        acc += innerHeight * speed(t) * dt;
        const step = Math.floor(acc);
        if (step) { acc -= step; scrollBy({ top: step, behavior: 'instant' }); }
      } else acc = 0;
      expectY = scrollY;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

/* ---------- Mapa da loja: o Google desenha o mapa no tamanho que o quadro tinha ao carregar.
   Se a caixa muda de tamanho (janela redimensionada, celular girado, texto ampliado), recarrega no tamanho novo. ---------- */
{
  const frame = $('.store__map iframe');
  if (frame) {
    let w0 = 0, t = 0;
    new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      if (w0 && Math.abs(w - w0) > 24) { clearTimeout(t); t = setTimeout(() => { frame.src = frame.src; }, 400); }
      w0 = w;
    }).observe(frame.parentElement);
  }
}

/* ---------- Promoções: o pedido de entrada na lista vai para o WhatsApp da loja ---------- */
{
  const f = $('.promo__form'), err = $('.promo__err', f);
  f.addEventListener('submit', e => {
    e.preventDefault();
    const nome = f.nome.value.trim();
    const msg = !nome ? 'Escreva seu nome.' : !f.ok.checked ? 'Marque que aceita receber as promoções.' : '';
    err.textContent = msg; err.hidden = !msg;
    if (msg) return (nome ? f.ok : f.nome).focus();
    open(waLink(`Olá! Sou ${nome} e quero receber as promoções exclusivas das Óticas Guariba neste WhatsApp.`), '_blank', 'noopener');
  });
}
