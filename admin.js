// Painel do administrador (modo demonstração).
// Login: a senha nunca fica escrita no site. Guardamos só um código PBKDF2-SHA256 (sal aleatório, 310 mil rodadas)
// e comparamos com o código da senha digitada. Depois de 5 erros, o login trava por 5 minutos.
// shortcut: sem servidor, a verificação e as mudanças ficam neste navegador; com um backend (ex.: Supabase Auth),
// o login passa a ser verificado no servidor e as mudanças valem para todos os visitantes.
import { BASE, CATS, ADMIN_KEY, loadAdmin } from './catalogo.js';

const CRED = {"user":"tiago.cabral","salt":"bzf2QL+KrAisxePie9ETsQ==","hash":"kHQ4jpoCwVt2BVGA0OLEpx8D42M4bXt6eQrXW58ebbw=","iter":310000};
const $ = (s, r = document) => r.querySelector(s);
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const SESSION = 'og-admin-session', LOCK = 'og-admin-lock';

async function pbkdf2(pass, saltB64, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(atob(saltB64), c => c.charCodeAt(0));
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
// comparação em tempo constante: não revela quantos caracteres batem
const same = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

// ---------- Login ----------
const login = $('.adm-login'), panel = $('.adm'), msg = $('.adm-login__msg');
const lock = () => { try { return JSON.parse(localStorage.getItem(LOCK)) || { n: 0, until: 0 }; } catch { return { n: 0, until: 0 }; } };

login.addEventListener('submit', async e => {
  e.preventDefault();
  const l = lock();
  if (Date.now() < l.until) { msg.textContent = `Muitas tentativas. Tente de novo em ${Math.ceil((l.until - Date.now()) / 60000)} min.`; return; }
  const btn = $('button', login); btn.disabled = true; msg.textContent = 'Verificando…';
  const ok = login.user.value.trim().toLowerCase() === CRED.user && same(await pbkdf2(login.pass.value, CRED.salt, CRED.iter), CRED.hash);
  btn.disabled = false; login.pass.value = '';
  if (!ok) {
    const n = l.n + 1;
    localStorage.setItem(LOCK, JSON.stringify(n >= 5 ? { n: 0, until: Date.now() + 5 * 60000 } : { n, until: 0 }));
    msg.textContent = n >= 5 ? 'Muitas tentativas. O login fica travado por 5 minutos.' : 'Usuário ou senha incorretos.';
    login.pass.focus(); return;
  }
  localStorage.removeItem(LOCK);
  sessionStorage.setItem(SESSION, '1');
  start();
});

$('[data-sair]').onclick = () => { sessionStorage.removeItem(SESSION); location.reload(); };

// ---------- Dados ----------
let A = loadAdmin();
const save = () => {
  try { localStorage.setItem(ADMIN_KEY, JSON.stringify(A)); flash('Salvo. Abra o site neste navegador para ver.'); return true; }
  catch { flash('Não coube no navegador: use fotos menores ou menos produtos.'); return false; }
};
const flash = t => { const s = $('.adm__status'); s.textContent = t; clearTimeout(s._h); s._h = setTimeout(() => { s.textContent = ''; }, 4000); };

// ---------- Produtos ----------
function renderProducts() {
  const hidden = new Set(A.hidden || []);
  const rows = [...BASE.map(p => ({ ...p, base: true })), ...(A.products || [])];
  $('.adm-prod tbody').innerHTML = rows.map(p => {
    const cents = A.prices?.[p.id] ?? p.cents;
    return `<tr data-id="${p.id}">
      <td><img src="${esc(p.imgs[0])}" alt=""></td>
      <td><b>${esc(p.name)}</b><small>${CATS[p.cat]} · Ref. ${p.id}${p.base ? ' · vitrine' : ''}</small></td>
      <td><label><span class="sr">Preço de ${esc(p.name)} ${p.id}, em reais</span><input class="adm-price" inputmode="decimal" value="${(cents / 100).toFixed(2).replace('.', ',')}"></label></td>
      <td><label class="adm-show"><input type="checkbox" ${hidden.has(p.id) ? '' : 'checked'}> No site</label></td>
      <td>${p.base ? '' : `<button class="btn btn--line adm-del" type="button">Excluir</button>`}</td>
    </tr>`;
  }).join('');
}
const toCents = v => { const n = Number(String(v).replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

$('.adm-prod').addEventListener('change', e => {
  const tr = e.target.closest('tr'); if (!tr) return;
  const id = tr.dataset.id, base = BASE.find(p => p.id === id), extra = A.products?.find(p => p.id === id);
  if (e.target.matches('.adm-price')) {
    const c = toCents(e.target.value);
    if (!c) { flash('Preço inválido. Use, por exemplo, 249,90.'); return renderProducts(); }
    if (extra) extra.cents = c;
    else { A.prices = { ...A.prices }; c === base.cents ? delete A.prices[id] : A.prices[id] = c; }
  }
  if (e.target.matches('.adm-show input')) {
    const h = new Set(A.hidden || []); e.target.checked ? h.delete(id) : h.add(id); A.hidden = [...h];
  }
  save(); renderProducts();
});
$('.adm-prod').addEventListener('click', e => {
  if (!e.target.closest('.adm-del')) return;
  const id = e.target.closest('tr').dataset.id, p = A.products.find(x => x.id === id);
  if (!confirm(`Excluir "${p.name}" (ref. ${id})? Não dá para desfazer.`)) return;
  A.products = A.products.filter(x => x.id !== id); A.hidden = (A.hidden || []).filter(x => x !== id);
  save(); renderProducts();
});

// foto: reduz para no máximo 900 px e JPEG, para caber no armazenamento do navegador
const shrink = file => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', .82));
  };
  img.onerror = () => no(new Error('foto'));
  img.src = URL.createObjectURL(file);
});

const addForm = $('.adm-add');
addForm.cat.innerHTML = Object.entries(CATS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
addForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = addForm, name = f.nome.value.trim().replace(/[<>]/g, ''), cents = toCents(f.preco.value), file = f.foto.files[0];
  const err = !name ? 'Escreva o nome do produto.' : !cents ? 'Preço inválido. Use, por exemplo, 249,90.' : !file ? 'Escolha uma foto do produto.' : !file.type.startsWith('image/') ? 'O arquivo precisa ser uma imagem.' : '';
  if (err) return flash(err);
  let img; try { img = await shrink(file); } catch { return flash('Não consegui abrir essa foto. Tente outra.'); }
  const id = 'N' + Date.now().toString(36).toUpperCase();
  A.products = [...(A.products || []), { id, name, cents, cat: f.cat.value, desc: f.desc.value.trim().replace(/[<>]/g, ''), imgs: [img] }];
  if (save()) { f.reset(); renderProducts(); } else A.products.pop();
});

// ---------- Promoções e notícias (seção #novidades do site) ----------
const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD no fuso do navegador
const dmy = d => d.split('-').reverse().join('/');
function renderNews() {
  const list = A.news || [];
  $('.adm-news').innerHTML = list.length ? list.map(n => `
    <li data-id="${n.id}">
      ${n.img ? `<img src="${esc(n.img)}" alt="">` : '<span class="adm-news__noimg" aria-hidden="true"></span>'}
      <div><small>${n.kind === 'promo' ? 'Promoção' : 'Notícia'}${n.until ? ` · até ${dmy(n.until)}${n.until < today() ? ' · <b>vencida, fora do site</b>' : ''}` : ''}</small>
      <b>${esc(n.title)}</b><p>${esc(n.text)}</p></div>
      <button class="btn btn--line adm-del" type="button">Excluir</button>
    </li>`).join('') : '<li class="adm-news__empty">Nenhuma ainda. Enquanto a lista estiver vazia, a seção não aparece no site.</li>';
}
const newsForm = $('.adm-news-add');
newsForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = newsForm, title = f.titulo.value.trim(), text = f.texto.value.trim(), file = f.foto.files[0];
  const err = !title ? 'Escreva o título.' : !text ? 'Escreva o texto.' : file && !file.type.startsWith('image/') ? 'O arquivo precisa ser uma imagem.' : f.ate.value && f.ate.value < today() ? 'A data de validade já passou.' : '';
  if (err) return flash(err);
  let img = ''; if (file) { try { img = await shrink(file); } catch { return flash('Não consegui abrir essa foto. Tente outra.'); } }
  const item = { id: 'V' + Date.now().toString(36).toUpperCase(), kind: f.tipo.value, title, text, until: f.ate.value || '', img };
  A.news = [item, ...(A.news || [])];
  if (save()) { f.reset(); renderNews(); } else A.news.shift();
});
$('.adm-news').addEventListener('click', e => {
  if (!e.target.closest('.adm-del')) return;
  const id = e.target.closest('li').dataset.id, n = A.news.find(x => x.id === id);
  if (!confirm(`Excluir "${n.title}"? Não dá para desfazer.`)) return;
  A.news = A.news.filter(x => x.id !== id); save(); renderNews();
});

// ---------- Textos (marcados com data-edit nas páginas) ----------
async function renderTexts() {
  const defaults = new Map();
  for (const page of ['index.html', 'daltonismo.html']) {
    const doc = new DOMParser().parseFromString(await (await fetch(page, { cache: 'no-store' })).text(), 'text/html');
    doc.querySelectorAll('[data-edit]').forEach(el => defaults.has(el.dataset.edit) || defaults.set(el.dataset.edit, el.textContent.trim().replace(/\s+/g, ' ')));
  }
  const T = A.texts || {};
  $('.adm-texts').innerHTML = [...defaults].map(([k, d], i) => `
    <div class="adm-text" data-k="${esc(k)}">
      <label for="t${i}">${esc(k)}</label>
      <textarea id="t${i}" rows="2" maxlength="400" data-default="${esc(d)}">${esc(T[k] ?? d)}</textarea>
      <button class="adm-link" type="button" data-reset ${T[k] == null ? 'hidden' : ''}>Voltar ao texto original</button>
    </div>`).join('');
}
$('.adm-texts').addEventListener('change', e => {
  const box = e.target.closest('.adm-text'), ta = $('textarea', box), v = ta.value.trim();
  A.texts = { ...A.texts };
  !v || v === ta.dataset.default ? delete A.texts[box.dataset.k] : A.texts[box.dataset.k] = v;
  save(); $('[data-reset]', box).hidden = A.texts[box.dataset.k] == null;
});
$('.adm-texts').addEventListener('click', e => {
  if (!e.target.closest('[data-reset]')) return;
  const box = e.target.closest('.adm-text'), ta = $('textarea', box);
  delete A.texts[box.dataset.k]; ta.value = ta.dataset.default; save(); e.target.hidden = true;
});

$('[data-zerar]').onclick = () => {
  if (!confirm('Desfazer todas as mudanças de produtos, promoções, notícias e textos feitas neste navegador?')) return;
  A = {}; localStorage.removeItem(ADMIN_KEY); renderProducts(); renderNews(); renderTexts(); flash('Tudo voltou ao original.');
};

function start() {
  login.hidden = true; panel.hidden = false;
  renderProducts(); renderNews(); renderTexts();
  $('h1', panel).focus();
}
if (sessionStorage.getItem(SESSION) === '1') start();
