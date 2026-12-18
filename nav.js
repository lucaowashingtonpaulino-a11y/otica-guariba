import { ALL, CATS, loadAdmin } from './catalogo.js';
// Luz deslizante do menu: segue o link sob o mouse/foco e volta ao link da seção atual
const nav = document.querySelector('.top__nav');
if (nav) {
  const links = [...nav.querySelectorAll('a')];
  const lime = Object.assign(document.createElement('span'), { className: 'top__lime' });
  lime.setAttribute('aria-hidden', 'true');
  nav.append(lime);
  let active = links.find(a => a.hasAttribute('aria-current'));
  const place = a => {
    nav.classList.toggle('is-lit', !!a);
    if (a) { lime.style.setProperty('--lx', `${a.offsetLeft + a.offsetWidth / 2}px`); links.forEach(l => l.classList.toggle('is-lit', l === a)); }
    else links.forEach(l => l.classList.remove('is-lit'));
  };
  for (const a of links) { a.addEventListener('pointerenter', () => place(a)); a.addEventListener('focus', () => place(a)); }
  nav.addEventListener('pointerleave', () => place(active));
  nav.addEventListener('focusout', () => place(active));
  // na página inicial, a luz acompanha a seção visível
  const spy = links.filter(a => a.hash && document.querySelector(a.hash));
  if (spy.length) {
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) active = spy.find(a => a.hash === `#${e.target.id}`);
        else if (active?.hash === `#${e.target.id}`) active = null;
      if (!nav.matches(':hover, :focus-within')) place(active);
    }, { rootMargin: '-45% 0px -45% 0px' });
    spy.forEach(a => io.observe(document.querySelector(a.hash)));
  }
  document.fonts.ready.then(() => place(active));
}

// Menu inferior do celular: barra "líquida" (adaptada do Meniscus, React → JS puro).
// A borda de cima da barra é uma superfície líquida; a seção atual é uma gota dourada que afunda nela.
// A gota segue uma mola criticamente amortecida, inclina com a velocidade e pode ser arrastada.
{
  const HOME = !!document.getElementById('oculos'), B = HOME ? '' : 'index.html';
  const ITEMS = [
    { id: 'inicio', label: 'Início', icon: '<path d="M3.5 10.6 12 3.9l8.5 6.7"/><path d="M5.7 9.2v9.1a1.6 1.6 0 0 0 1.6 1.6h9.4a1.6 1.6 0 0 0 1.6-1.6V9.2"/><path d="M9.9 19.9v-4.8a1.2 1.2 0 0 1 1.2-1.2h1.8a1.2 1.2 0 0 1 1.2 1.2v4.8"/>' },
    { id: 'oculos', label: 'Óculos', icon: '<circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 13.6c.6-.7 1.3-1 2-1s1.4.3 2 1M3 14l1.6-6.4M21 14l-1.6-6.4"/>' },
    { id: 'daltonismo', href: 'daltonismo.html', sec: HOME ? '.cvcta' : null, label: 'Daltonismo', icon: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r="1.2"/><circle cx="14.6" cy="9" r="1.2"/><circle cx="15.4" cy="14.4" r="1.2"/><circle cx="10.2" cy="15.2" r="1.2"/>' },
    { id: 'exame', label: 'Exame', icon: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>' },
    { id: 'loja', label: 'A loja', icon: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>' },
  ].map(it => ({ href: `${B}#${it.id}`, sec: HOME ? `#${it.id}` : null, ...it }));
  const here = location.pathname.split('/').pop() || 'index.html';

  if (document.querySelector('.top')) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const smooth = t => t * t * (3 - 2 * t);
    const reach = (s, rb, by) => Math.sqrt(Math.max((s + rb) ** 2 - (s - by) ** 2, 1));

    const dock = document.createElement('nav');
    dock.className = 'mn';
    dock.setAttribute('aria-label', 'Seções do site');
    dock.innerHTML = `
      <span class="mn__ground" aria-hidden="true"></span>
      <svg class="mn__plate" aria-hidden="true" focusable="false" preserveAspectRatio="none">
        <defs>
          <linearGradient id="mn-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1810" stop-opacity=".92"/><stop offset="1" stop-color="#0a0906" stop-opacity=".95"/></linearGradient>
          <linearGradient id="mn-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE08A" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
        </defs>
        <path fill="url(#mn-plate)" stroke="url(#mn-rim)" stroke-width="1"/>
      </svg>
      <span class="mn__bead" aria-hidden="true"></span>
      <div class="mn__tabs">${ITEMS.map(it => `
        <a class="mn__tab" href="${it.href}">
          <svg class="mn__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${it.icon}</svg>
          <span class="mn__label">${it.label}</span>
        </a>`).join('')}
      </div>`;
    document.body.append(dock);

    const svg = dock.querySelector('.mn__plate'), path = svg.querySelector('path'), bead = dock.querySelector('.mn__bead');
    const tabs = [...dock.querySelectorAll('.mn__tab')];
    const g = { W: 0, H: 0, R: 17, D: 56, RB: 34, S: 12, slots: [], span: 80 };
    const s = { x: 0, v: 0, target: 0, dragging: false, raf: 0, last: 0 };
    const STIFF = 140, LIQUID = 1;
    let current = 0;

    // Um único path fechado: a borda de cima tem um "encaixe" de três arcos tangentes
    // (ombro convexo, bacia côncava que abraça a gota, ombro de volta). Ombros de raios diferentes = efeito líquido.
    const socketPath = (bx, rb, sL, sR) => {
      const { W, H, R } = g, by = 0;
      const wing = (sh, side) => { const L = sh + rb, sx = bx + side * reach(sh, rb, by); return { sx, tx: sx + ((bx - sx) / L) * sh, ty: sh + ((by - sh) / L) * sh }; };
      const A = wing(sL, -1), B = wing(sR, 1);
      let sweep = ((Math.atan2(A.ty - by, A.tx - bx) - Math.atan2(B.ty - by, B.tx - bx)) * 180) / Math.PI;
      while (sweep < 0) sweep += 360;
      const n = v => v.toFixed(2);
      return `M0 ${n(R)}A${n(R)} ${n(R)} 0 0 1 ${n(R)} 0L${n(clamp(A.sx, R, W - R))} 0`
        + `A${n(sL)} ${n(sL)} 0 0 1 ${n(A.tx)} ${n(A.ty)}A${n(rb)} ${n(rb)} 0 ${sweep > 180 ? 1 : 0} 0 ${n(B.tx)} ${n(B.ty)}`
        + `A${n(sR)} ${n(sR)} 0 0 1 ${n(clamp(B.sx, R, W - R))} 0L${n(W - R)} 0A${n(R)} ${n(R)} 0 0 1 ${n(W)} ${n(R)}`
        + `L${n(W)} ${n(H - R)}A${n(R)} ${n(R)} 0 0 1 ${n(W - R)} ${n(H)}L${n(R)} ${n(H)}A${n(R)} ${n(R)} 0 0 1 0 ${n(H - R)}Z`;
    };

    const paint = () => {
      if (!g.slots.length) return;
      const q = clamp(s.v / 1100, -1, 1) * (s.dragging ? .5 : 1) * LIQUID, mag = Math.abs(q);
      const sL = clamp(g.S * (1 + .06 * mag + .4 * q), g.S * .55, g.S * 2.1);
      const sR = clamp(g.S * (1 + .06 * mag - .4 * q), g.S * .55, g.S * 2.1);
      path.setAttribute('d', socketPath(s.x, g.RB, sL, sR));
      const sx = 1 + .06 * Math.min(mag, 1); // achata a gota no sentido do movimento, mantendo o volume
      bead.style.transform = `translate3d(${s.x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${(1 / sx).toFixed(3)})`;
      g.slots.forEach((slot, i) => tabs[i].style.setProperty('--mn-t', smooth(clamp(1 - Math.abs(s.x - slot) / (g.span * .55), 0, 1)).toFixed(3)));
    };

    const loop = now => {
      s.raf = 0;
      const dt = Math.min((now - s.last) / 1000, 1 / 30); s.last = now;
      const K = s.dragging ? 900 : STIFF, C = 2 * Math.sqrt(K); // amortecimento crítico: chega sem passar do ponto
      for (let step = dt; step > 0; step -= 1 / 240) { const h = Math.min(step, 1 / 240); s.v += (-K * (s.x - s.target) - C * s.v) * h; s.x += s.v * h; }
      if (Math.abs(s.x - s.target) > .05 || Math.abs(s.v) > .6 || s.dragging) { paint(); s.raf = requestAnimationFrame(loop); }
      else { s.x = s.target; s.v = 0; paint(); }
    };
    const run = () => { if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(loop); } };
    const jumpTo = to => { s.target = to; if (reducedMotion && !s.dragging) { s.x = to; s.v = 0; paint(); } else run(); };

    const measure = () => {
      const r = dock.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
      if (W < 40 || H < 30) return false;
      g.slots = tabs.map(t => { const b = t.getBoundingClientRect(); return b.left - r.left + b.width / 2; });
      g.span = g.slots.length > 1 ? g.slots[1] - g.slots[0] : W;
      g.W = W; g.H = H; g.R = clamp(H * .2, 13, 20);
      let D = Math.min(H * .68, g.span * .78);
      const room = g.slots[0] - g.R - 6;
      for (let i = 0; i < 3; i++) { const hw = reach(D * .22, D / 2 + 6, 0); if (hw <= room) break; D *= room / hw; }
      g.D = Math.max(Math.round(D), 30); g.S = g.D * .22; g.RB = g.D / 2 + 6;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      dock.style.setProperty('--mn-bead', `${g.D}px`);
      dock.style.setProperty('--mn-rise', `${(H / 2).toFixed(1)}px`);
      return true;
    };
    const layout = () => {
      if (!measure()) return;
      cancelAnimationFrame(s.raf); s.raf = 0;
      s.x = s.target = g.slots[current]; s.v = 0; paint();
      dock.classList.add('is-ready');
    };
    new ResizeObserver(layout).observe(dock);

    const setCurrent = (i, animate = true) => {
      current = i;
      tabs.forEach((t, k) => t.toggleAttribute('aria-current', k === i));
      if (g.slots.length) animate ? jumpTo(g.slots[i]) : layout();
    };

    // Toque: leva até a seção. Enquanto a página rola até lá, a gota não segue as seções do caminho.
    let lockUntil = 0;
    const go = i => {
      setCurrent(i);
      lockUntil = performance.now() + 1400;
      const el = ITEMS[i].sec && document.querySelector(ITEMS[i].sec);
      if (el && ITEMS[i].href.includes('#')) { el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); history.replaceState(null, '', `#${ITEMS[i].id}`); }
      else if (ITEMS[i].href !== here) setTimeout(() => { location.href = ITEMS[i].href; }, reducedMotion ? 0 : 260); // deixa a gota chegar antes de trocar de página
    };
    let suppress = false;
    tabs.forEach((t, i) => t.addEventListener('click', e => { e.preventDefault(); if (!suppress) go(i); }));

    // Arrastar a gota pela barra: a superfície acompanha o dedo e encaixa ao soltar.
    let pid = -1, startX = 0;
    dock.addEventListener('pointerdown', e => { if (e.button !== 0 && e.pointerType === 'mouse') return; pid = e.pointerId; startX = e.clientX; });
    dock.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      if (!s.dragging && Math.abs(e.clientX - startX) < 7) return;
      if (!s.dragging) { s.dragging = true; suppress = true; dock.dataset.dragging = ''; try { dock.setPointerCapture(pid); } catch {} }
      e.preventDefault();
      s.target = clamp(e.clientX - dock.getBoundingClientRect().left, g.slots[0], g.slots[g.slots.length - 1]);
      run();
    });
    const release = e => {
      if (e.pointerId !== pid) return;
      pid = -1;
      if (!s.dragging) return;
      s.dragging = false; delete dock.dataset.dragging;
      let near = 0, nd = Infinity;
      g.slots.forEach((slot, i) => { const d = Math.abs(s.target - slot); if (d < nd) { nd = d; near = i; } });
      go(near);
      setTimeout(() => { suppress = false; }, 0);
    };
    dock.addEventListener('pointerup', release);
    dock.addEventListener('pointercancel', release);

    // A gota acompanha a seção visível enquanto a pessoa rola.
    const sections = ITEMS.map(it => it.sec && document.querySelector(it.sec));
    const spy = () => {
      if (!HOME || performance.now() < lockUntil) return;
      let i = 0;
      sections.forEach((sec, k) => { if (sec && sec.getBoundingClientRect().top <= innerHeight * .45) i = k; });
      if (i !== current) setCurrent(i);
    };
    addEventListener('scroll', () => { if (performance.now() < lockUntil) lockUntil = performance.now() + 250; requestAnimationFrame(spy); }, { passive: true });
    // fora da página inicial, a gota fica no item da própria página (ex.: Daltonismo)
    const own = ITEMS.findIndex(it => it.href === here);
    if (HOME) { setCurrent(0, false); spy(); } else setCurrent(Math.max(0, own), false);
  }
}

// Busca no site: botão de lupa na barra de cima abre uma janela compacta; resultados agrupados pelas seções do site.
// Atalhos no computador: Ctrl+K (ou ⌘K) e "/".
{
  const onHome = !!document.getElementById('oculos');
  const B = onHome ? '' : 'index.html';
  const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const WA = 'https://wa.me/551632319306?text=' + encodeURIComponent('Olá! Vim pelo site das Óticas Guariba.');
  const LENSES = [
    ['Monofocal', 'Um grau só, para longe ou para perto', 'miopia hipermetropia astigmatismo'],
    ['Multifocal', 'Longe, meia distância e perto na mesma lente', 'progressiva bifocal vista cansada presbiopia 40'],
    ['Antirreflexo', 'Tira os reflexos da lente, mais contraste à noite', 'reflexo noite dirigir tela'],
    ['Filtro UV', 'Bloqueia UVA e UVB; procure o UV400', 'uv400 sol proteção raios ultravioleta'],
    ['Fotossensível', 'Escurece no sol e clareia em ambientes internos', 'transitions escurece sol fotocromática'],
    ['Policarbonato', 'Leve e resistente a impacto, boa para crianças', 'criança esporte resistente leve material'],
  ];
  // [grupo, título, descrição, palavras extras, ação]
  const INDEX = [
    ['Início', 'Página inicial', 'Ver bem muda tudo.', 'home começo', { href: `${B}#inicio` }],
    ['Início', 'Experiência: você consegue enxergar?', 'Veja como a visão muda com óculos', 'foco embaçado animação', { href: `${B}#experiencia` }],
    ['Óculos', 'Armações de grau', '17 modelos da linha Receituário OG', 'armação armações óculos oculos vitrine catálogo modelos preço', { href: `${B}#oculos` }],
    ['Óculos', 'Todos os produtos', 'Armações, lentes de contato e acessórios, com filtros', 'produtos catálogo loja filtro lentes de contato acessórios mais opções', { href: 'produtos.html' }],
    ...ALL.map(p => ['Óculos', `${p.name} · Ref. ${p.id}`, brl(p.cents), `${CATS[p.cat]} armação óculos oculos receituario modelo ${p.name} ${p.id} ${brl(p.cents)}`, { product: p.id }]),
    ['Óculos', 'Sacola', 'Monte o pedido e envie pelo WhatsApp', 'carrinho pedido comprar compra', { bag: true }],
    ['Teste de daltonismo', 'Teste de daltonismo', 'Pranchas de Ishihara, cerca de 2 minutos', 'cores daltonismo daltônico ishihara teste visão de cores', { href: 'daltonismo.html' }],
    ['Exame de vista', 'Exame de vista', 'Agende pelo WhatsApp e saia com a receita', 'exame consulta receita agendar grau vista', { href: `${B}#exame` }],
    ['Exame de vista', 'Simulador de miopia', 'Arraste para ver a visão embaçada', 'miopia simular embaçado longe', { href: `${B}#exame` }],
    ['Exame de vista', 'Tiago Cabral, optometrista', 'Optometria comportamental, infantil e adulto', 'tiago optometrista optometria comportamental infantil criança adulto neurodivergências terapia visual', { href: `${B}#optometrista` }],
    ['Exame de vista', 'Agendar exame com o Tiago', 'WhatsApp (16) 99708-0278', 'agendar marcar whatsapp tiago telefone', { href: 'https://wa.me/5516997080278', ext: true }],
    ['Exame de vista', 'Consultório do Tiago', 'Av. Dr. Sobral Neto, 231 · Seg a sex e sáb de manhã', 'endereço consultório horário sobral neto', { href: `${B}#optometrista` }],
    ['Lentes', 'Tipos de lente', 'Veja o que cada lente faz', 'lente lentes tipos', { href: `${B}#lentes` }],
    ...LENSES.map(([t, d, k], i) => ['Lentes', t, d, `lente ${k}`, { href: `${B}#lentes`, lens: i }]),
    ['Avaliações', 'Avaliações no Google', 'Nota 5,0 com 771 avaliações', 'avaliações avaliacao depoimentos google nota estrelas opinião', { href: `${B}#avaliacoes` }],
    ['Avaliações', 'Instagram @oticaguariba', 'Fotos e novidades da loja', 'instagram rede social', { href: 'https://www.instagram.com/oticaguariba/', ext: true }],
    ['Avaliações', 'Instagram @tiagocabraloptometrista', 'Conteúdo do optometrista', 'instagram tiago', { href: 'https://www.instagram.com/tiagocabraloptometrista/', ext: true }],
    ['A loja', 'Endereço da loja', 'Rua Nove de Julho, 782, Centro, Guariba-SP', 'endereço mapa como chegar rota localização onde fica', { href: `${B}#loja` }],
    ['A loja', 'Horário de funcionamento', 'Seg a sex, 8h30 às 18h · Sáb, 9h às 13h', 'horário aberto abre fecha funcionamento sábado', { href: `${B}#loja` }],
    ['A loja', 'WhatsApp da loja', '(16) 3231-9306', 'whatsapp contato falar mensagem orçamento', { href: WA, ext: true }],
    ['A loja', 'Ligar para a loja', '(16) 3231-9306', 'telefone ligar contato', { href: 'tel:+551632319306' }],
    ['A loja', 'Acessibilidade', 'Acessível para cadeira de rodas', 'cadeira de rodas acessível acessibilidade', { href: `${B}#loja` }],
  ].map(([group, title, desc, keys, act]) => ({ group, title, desc, act, hay: norm(`${title} ${desc} ${keys} ${group}`), t: norm(title) }));
  function norm(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  const SUGGEST = ['Armações de grau', 'Exame de vista', 'Teste de daltonismo', 'Tipos de lente', 'Endereço da loja', 'WhatsApp da loja'];
  const GROUPS = ['Início', 'Óculos', 'Teste de daltonismo', 'Exame de vista', 'Lentes', 'Avaliações', 'A loja'];

  const top = document.querySelector('.top');
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'top__search' });
  btn.setAttribute('aria-label', 'Buscar no site');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Buscar</span>';
  top.querySelector('.bag-btn').before(btn);

  const dlg = document.createElement('dialog');
  dlg.className = 'search';
  dlg.setAttribute('aria-label', 'Buscar no site');
  dlg.innerHTML = `
    <div class="search__box">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      <input type="search" placeholder="Buscar óculos, exame, lentes, endereço…" aria-label="O que você procura?" autocomplete="off" enterkeyhint="go"
        role="combobox" aria-expanded="true" aria-controls="search-list" aria-autocomplete="list">
      <button type="button" class="search__close" aria-label="Fechar busca">Fechar</button>
    </div>
    <div class="search__list" id="search-list" role="listbox" aria-label="Resultados"></div>`;
  document.body.append(dlg);
  const input = dlg.querySelector('input'), list = dlg.querySelector('.search__list');
  let shown = [], active = 0;

  const find = q => {
    const terms = norm(q).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return SUGGEST.map(t => INDEX.find(e => e.title === t)).filter(Boolean);
    const hits = INDEX.map(e => {
      if (!terms.every(w => e.hay.includes(w))) return null;
      return { e, score: terms.reduce((s, w) => s + (e.t.includes(w) ? 2 : 0) + (e.t.startsWith(w) ? 1 : 0), 0) - (e.act.product ? 1.5 : 0) };
    }).filter(Boolean);
    // grupos na ordem do melhor resultado de cada um; dentro do grupo, do mais ao menos relevante
    const best = {}; for (const h of hits) best[h.e.group] = Math.max(best[h.e.group] ?? -9, h.score);
    hits.sort((a, b) => best[b.e.group] - best[a.e.group] || GROUPS.indexOf(a.e.group) - GROUPS.indexOf(b.e.group) || b.score - a.score);
    const per = {};
    return hits.filter(({ e }) => (per[e.group] = (per[e.group] || 0) + 1) <= (e.act.product ? 4 : 6)).map(h => h.e);
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const render = () => {
    const q = input.value;
    shown = find(q); active = 0;
    if (!shown.length) { list.innerHTML = `<p class="search__empty">Nada encontrado para “${esc(q.trim())}”. Tente “óculos”, “exame” ou “endereço”, ou <a href="${WA}" target="_blank" rel="noopener">pergunte no WhatsApp</a>.</p>`; input.removeAttribute('aria-activedescendant'); return; }
    let html = q.trim() ? '' : '<p class="search__group">Atalhos</p>', last = '';
    shown.forEach((e, i) => {
      if (q.trim() && e.group !== last) { html += `<p class="search__group">${e.group}</p>`; last = e.group; }
      html += `<a class="search__item" id="sr-${i}" role="option" href="${e.act.href || '#'}" data-i="${i}"${e.act.ext ? ' target="_blank" rel="noopener"' : ''}>
        <b>${esc(e.title)}</b><span>${esc(e.desc)}</span></a>`;
    });
    list.innerHTML = html; mark();
  };
  const mark = () => {
    list.querySelectorAll('.search__item').forEach((a, i) => a.setAttribute('aria-selected', i === active));
    input.setAttribute('aria-activedescendant', `sr-${active}`);
    list.querySelector(`#sr-${active}`)?.scrollIntoView({ block: 'nearest' });
  };

  const run = e => {
    const a = e.act;
    if (a.ext || a.href?.startsWith('tel:')) return false; // segue o link normal (nova aba / ligação)
    dlg.close();
    setTimeout(() => go(a), 30); // depois de fechar: devolver o foco ao botão interromperia a rolagem suave
    return true;
  };
  const go = a => {
    if (a.product) { const h = `#produto-${a.product}`; if (!onHome) location.href = `index.html${h}`; else if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; return true; }
    if (a.bag) { if (onHome) document.querySelector('.bag-btn').click(); else location.href = 'index.html#sacola'; return true; }
    if (a.lens !== undefined && onHome) { const dot = document.querySelectorAll('.lz__dots button')[a.lens]; if (dot) dot.click(); else document.getElementById('lentes').scrollIntoView(); return true; }
    const [page, hash] = a.href.split('#');
    if (page && page !== location.pathname.split('/').pop()) { location.href = a.href; return true; }
    const el = hash && document.getElementById(hash);
    if (el) { el.scrollIntoView(); history.replaceState(null, '', `#${hash}`); } else location.href = a.href;
    return true;
  };
  list.addEventListener('click', ev => {
    const a = ev.target.closest('.search__item'); if (!a) return;
    if (run(shown[+a.dataset.i])) ev.preventDefault();
  });
  input.addEventListener('input', render);
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (shown.length) { active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; mark(); } }
    if (ev.key === 'Enter' && shown[active]) { ev.preventDefault(); if (!run(shown[active])) list.querySelector(`#sr-${active}`).click(); }
  });
  dlg.querySelector('.search__close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); }); // clique fora da caixa fecha
  dlg.addEventListener('close', () => btn.focus({ preventScroll: true }));
  const open = () => { if (dlg.open) return; input.value = ''; render(); dlg.showModal(); input.focus(); };
  btn.addEventListener('click', open);
  addEventListener('keydown', ev => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if (((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') || (ev.key === '/' && !typing)) { ev.preventDefault(); open(); }
  });
}

// Acessibilidade: tamanho do texto. Aumenta todas as letras do site na mesma proporção (títulos grandes crescem pela metade).
// A escolha fica no localStorage (só o número, nenhum dado pessoal) e o <head> de cada página aplica antes de desenhar.
{
  const LEVELS = [1, 1.15, 1.3, 1.5], KEY = 'og-fs';
  const root = document.documentElement;
  let cur = Math.max(0, LEVELS.indexOf(+root.style.getPropertyValue('--fs') || 1));
  const top = document.querySelector('.top');
  const btn = Object.assign(document.createElement('button'), { type: 'button', className: 'top__a11y' });
  btn.setAttribute('aria-label', 'Tamanho do texto');
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'a11y');
  btn.innerHTML = '<span aria-hidden="true"><small>A</small>A</span>';
  (top.querySelector('.top__search') || top.querySelector('.bag-btn')).before(btn);

  const panel = document.createElement('div');
  panel.className = 'a11y'; panel.id = 'a11y'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Tamanho do texto');
  panel.innerHTML = `
    <p class="a11y__title">Tamanho do texto</p>
    <div class="a11y__opts" role="group" aria-label="Escolha o tamanho">
      ${LEVELS.map((z, i) => `<button type="button" data-z="${i}" aria-label="${Math.round(z * 100)}%"><b style="font-size:${16 + i * 5}px">A</b><span>${Math.round(z * 100)}%</span></button>`).join('')}
    </div>
    <p class="a11y__msg" aria-live="polite"></p>
    <button type="button" class="a11y__reset">Voltar ao tamanho padrão</button>`;
  document.body.append(panel);
  const msg = panel.querySelector('.a11y__msg'), opts = [...panel.querySelectorAll('[data-z]')];

  const apply = (i, announce) => {
    cur = i;
    if (i) root.style.setProperty('--fs', LEVELS[i]); else root.style.removeProperty('--fs');
    root.classList.toggle('fs-up', i > 0);
    try { i ? localStorage.setItem(KEY, LEVELS[i]) : localStorage.removeItem(KEY); } catch {}
    opts.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    btn.classList.toggle('is-on', i > 0);
    if (announce) msg.textContent = `Texto em ${Math.round(LEVELS[i] * 100)}%. Vale para todas as páginas do site.`;
    dispatchEvent(new Event('resize')); // carrossel, título de partículas e animações medem de novo
  };
  const open = on => {
    panel.hidden = !on; btn.setAttribute('aria-expanded', on);
    if (on) { msg.textContent = ''; (opts[cur] || opts[0]).focus(); }
  };
  opts.forEach((b, i) => b.addEventListener('click', () => apply(i, true)));
  panel.querySelector('.a11y__reset').addEventListener('click', () => apply(0, true));
  btn.addEventListener('click', () => open(panel.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false); });
  opts.forEach((b, k) => b.setAttribute('aria-pressed', k === cur));
  btn.classList.toggle('is-on', cur > 0);
}

// Textos trocados no painel do administrador (admin.html, demonstração neste navegador)
{
  const T = loadAdmin().texts || {};
  document.querySelectorAll('[data-edit]').forEach(el => { if (T[el.dataset.edit] != null) el.textContent = T[el.dataset.edit]; });
}

// Contador da sacola nas páginas sem sacola (a sacola mora na página inicial)
if (!document.getElementById('bag')) {
  let n = 0;
  try { n = (JSON.parse(localStorage.getItem('og-bag')) || []).reduce((s, i) => s + (ALL.some(p => p.id === i.id) ? i.qty : 0), 0); } catch {}
  document.querySelectorAll('.bag-count').forEach(b => { b.textContent = n; });
}

// Aviso curto no rodapé da tela (link copiado, item na sacola)
export function toast(html) {
  let t = document.querySelector('.toast');
  if (!t) { t = Object.assign(document.createElement('div'), { className: 'toast glass' }); t.setAttribute('role', 'status'); document.body.append(t); }
  t.innerHTML = html; t.classList.add('is-on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 3200);
}

// Link de cada seção: o endereço acompanha a seção visível (dá para copiar da barra a qualquer momento)
// e o título de cada seção ganha um botão que copia o link direto para ela.
{
  const secs = [...document.querySelectorAll('main section[id]')];
  if (secs.length && document.getElementById('oculos')) {
    const io = new IntersectionObserver(es => {
      for (const e of es) {
        if (!e.isIntersecting || document.querySelector('dialog[open]') || /^#produto-/.test(location.hash)) continue;
        const h = e.target.id === 'inicio' ? location.pathname + location.search : `#${e.target.id}`;
        if (h !== location.hash) history.replaceState(history.state, '', h);
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    secs.forEach(s => io.observe(s));
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  for (const s of secs) {
    const h = s.getAttribute('aria-labelledby') && document.getElementById(s.getAttribute('aria-labelledby'));
    if (!h || !/^H[12]$/.test(h.tagName)) continue;
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'sec-link', innerHTML: ICON });
    b.setAttribute('aria-label', `Copiar link da seção ${h.textContent.trim()}`);
    b.title = 'Copiar link desta seção';
    b.onclick = async () => {
      const url = `${location.origin}${location.pathname}#${s.id}`;
      try { await navigator.clipboard.writeText(url); toast('Link da seção copiado.'); }
      catch { prompt('Copie o link desta seção:', url); }
    };
    h.append(' ', b);
  }
}
