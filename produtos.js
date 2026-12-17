// Página de produtos: lista com filtros (categoria, busca, preço, ordem).
// Os filtros ficam no endereço (?cat=…&max=…), então cada combinação tem um link próprio.
import { ALL, CATS } from './catalogo.js';
import { toast } from './nav.js';

const $ = (s, r = document) => r.querySelector(s);
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const WA = '551632319306';

const form = $('.pp__filters'), grid = $('.pp__grid'), empty = $('.pp__empty'), count = $('.pp__count');

// categorias: "Todos" + as três, cada uma com a quantidade
$('.pp__cats').insertAdjacentHTML('beforeend', [['', 'Todos', ALL.length], ...Object.entries(CATS).map(([k, t]) => [k, t, ALL.filter(p => p.cat === k).length])]
  .map(([k, t, n]) => `<label class="chip"><input type="radio" name="cat" value="${k}"><span>${t} <small>${n}</small></span></label>`).join(''));

// faixas de preço a partir dos preços reais, de R$ 50 em R$ 50
const top = Math.ceil(Math.max(0, ...ALL.map(p => p.cents)) / 5000) * 5000;
const steps = []; for (let v = Math.ceil(Math.min(...ALL.map(p => p.cents)) / 5000) * 5000; v < top; v += 5000) steps.push(v);
form.max.innerHTML = `<option value="">Qualquer preço</option>` + steps.map(v => `<option value="${v}">Até ${brl(v)}</option>`).join('');

// estado inicial vem do endereço
const qs = new URLSearchParams(location.search);
const setCat = v => { for (const r of form.cat) r.checked = r.value === v; }; // .value = '' não marca o rádio "Todos"
setCat(CATS[qs.get('cat')] ? qs.get('cat') : '');
form.q.value = qs.get('q') || '';
form.max.value = steps.includes(+qs.get('max')) ? qs.get('max') : '';
form.ordem.value = ['menor', 'maior'].includes(qs.get('ordem')) ? qs.get('ordem') : '';

function render() {
  const cat = form.cat.value, q = form.q.value.trim().toLowerCase(), max = +form.max.value || Infinity, ordem = form.ordem.value;
  let list = ALL.filter(p => (!cat || p.cat === cat) && p.cents <= max && (!q || `${p.name} ${p.id} ${CATS[p.cat]}`.toLowerCase().includes(q)));
  if (ordem) list = [...list].sort((a, b) => ordem === 'menor' ? a.cents - b.cents : b.cents - a.cents);

  const url = new URLSearchParams(Object.entries({ cat, q, max: form.max.value, ordem }).filter(([, v]) => v));
  history.replaceState(null, '', url.size ? `?${url}` : location.pathname);

  count.textContent = list.length === 1 ? '1 produto' : `${list.length} produtos`;
  grid.innerHTML = list.map(p => `
    <li class="pp__card">
      <a class="pp__pic" href="index.html#produto-${p.id}" aria-label="Ver detalhes: ${esc(p.name)}, ref. ${p.id}">
        <img src="${esc(p.imgs[0])}" alt="" loading="lazy">${p.imgs[1] ? `<img src="${esc(p.imgs[1])}" alt="" loading="lazy">` : ''}
      </a>
      <p class="pp__cat">${CATS[p.cat]}</p>
      <h2>${esc(p.name)} <small>Ref. ${p.id}</small></h2>
      <p class="pp__price">${brl(p.cents)}</p>
      <button class="btn btn--gold" type="button" data-add="${p.id}">Colocar na sacola</button>
    </li>`).join('');

  empty.hidden = list.length > 0;
  if (!list.length) {
    const none = cat && !ALL.some(p => p.cat === cat);
    const what = none ? CATS[cat].toLowerCase() : 'produtos com esses filtros';
    empty.innerHTML = `<p>${none ? `Ainda não há ${what} no site.` : 'Nenhum produto com esses filtros.'} Pergunte à equipe pelo WhatsApp o que a loja tem.</p>
      <div class="pp__empty-actions">
        <a class="btn btn--gold" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(`Olá! Vim pelo site e queria saber sobre ${none ? what : 'os produtos da loja'}.`)}">Perguntar no WhatsApp</a>
        <button class="btn btn--line" type="button" data-clear>Limpar filtros</button>
      </div>`;
  }
}

form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
empty.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { form.reset(); setCat(''); render(); } });

// a sacola mora na página inicial; aqui só somamos o item e atualizamos o contador
grid.addEventListener('click', e => {
  const b = e.target.closest('[data-add]'); if (!b) return;
  let items = [];
  try { items = JSON.parse(localStorage.getItem('og-bag')) || []; } catch {}
  const it = items.find(i => i.id === b.dataset.add);
  it ? it.qty++ : items.push({ id: b.dataset.add, qty: 1 });
  localStorage.setItem('og-bag', JSON.stringify(items));
  document.querySelectorAll('.bag-count').forEach(n => { n.textContent = items.reduce((s, i) => s + i.qty, 0); });
  toast('Item na sacola. <a href="index.html#sacola">Ver sacola e enviar pedido</a>');
});

render();
