/* Teste de Daltonismo (triagem). Pranchas e respostas: Ishihara, edição completa de 1937 (ver 02-teste-daltonismo.md). */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// typical = leitura da visão típica; rg = leitura da alteração vermelho-verde (null = não lê nada)
const PLATES = [
  { n: 1, typical: '12', rg: '12' },  // demonstração
  { n: 2, typical: '8', rg: '3' },
  { n: 3, typical: '6', rg: '5' },
  { n: 4, typical: '29', rg: '70' },
  { n: 5, typical: '57', rg: '35' },
  { n: 6, typical: '5', rg: '2' },
  { n: 7, typical: '3', rg: '5' },
  { n: 8, typical: '15', rg: '17' },
  { n: 9, typical: '74', rg: '21' },
  { n: 10, typical: '2', rg: null },
  { n: 11, typical: '6', rg: null },
  { n: 12, typical: '97', rg: null },
];
const src = n => `assets/ishihara/placa-${String(n).padStart(2, '0')}.jpg`;

// resposta: string de dígitos ou null ("não consigo identificar")
export function classify(plate, answer) {
  const a = answer == null ? null : String(Number(answer));
  if (a === plate.typical) return 'typical';
  if (plate.rg && a === plate.rg) return 'rg';
  return 'other';
}

// regra de triagem conservadora do site (não é do manual de 1937; ver documento de metodologia)
export function verdict(answers) {
  const scored = answers.filter(x => x.plate.n !== 1).map(x => classify(x.plate, x.answer));
  const typical = scored.filter(c => c === 'typical').length, rg = scored.filter(c => c === 'rg').length;
  const demoOk = answers.some(x => x.plate.n === 1 && classify(x.plate, x.answer) === 'typical');
  let kind = 'unclear';
  if (rg >= 2) kind = 'rg';
  else if (typical >= 10 && rg === 0) kind = 'ok';
  else if (typical <= 7) kind = 'some';
  return { kind, typical, total: scored.length, demoOk };
}

// autoverificação rápida da regra
{
  const all = (f) => PLATES.map(p => ({ plate: p, answer: f(p) }));
  console.assert(verdict(all(p => p.typical)).kind === 'ok', 'tudo típico → ok');
  console.assert(verdict(all(p => p.rg)).kind === 'rg', 'padrão vermelho-verde → rg');
  console.assert(verdict(all(() => null)).kind === 'some' && !verdict(all(() => null)).demoOk, 'nada lido → some');
  console.assert(classify(PLATES[3], '029') === 'typical', 'zeros à esquerda');
}

const TEXT = {
  ok: ['Percepção de cores dentro do esperado', 'Nas condições deste teste, suas respostas coincidem com a leitura esperada para a percepção típica de cores. Mesmo assim, uma avaliação visual periódica é a melhor forma de cuidar da sua visão.'],
  rg: ['Possível dificuldade na distinção entre vermelho e verde', 'Algumas respostas seguem o padrão que essas pranchas associam a uma dificuldade na distinção entre tons de vermelho e verde. Isso não é um diagnóstico: recomendamos uma avaliação profissional para confirmar e entender o que ela significa no seu dia a dia.'],
  some: ['Possível dificuldade na distinção de algumas cores', 'Você não identificou várias pranchas como esperado. Isso pode ter relação com a percepção de cores ou com as condições da tela e do ambiente. Recomendamos uma avaliação profissional complementar.'],
  unclear: ['Resultado inconclusivo', 'Suas respostas não permitem uma conclusão clara nas condições deste teste. Recomendamos uma avaliação profissional complementar, que usa materiais impressos e iluminação controlada.'],
};

const WA = '551632319306';
const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const screens = Object.fromEntries($$('[data-screen]').map(s => [s.dataset.screen, s]));
const img = $('.cv__plate img'), input = $('#cv-input'), confirm = $('[data-confirm]'), form = $('.cv__answer');
const bar = $('.cv__bar'), count = $('#cv-q'), stage = $('.cv__stage');
let order = [], answers = [], i = 0;

// carrinho da página inicial: só mostra a contagem
try { $('.bag-count').textContent = (JSON.parse(localStorage.getItem('og-bag')) || []).reduce((s, x) => s + (x.qty || 1), 0); } catch {}
$('[data-wa]').href = waLink('Olá! Fiz o teste de percepção de cores no site e gostaria de agendar uma avaliação visual.');
$('[data-wa]').target = '_blank'; $('[data-wa]').rel = 'noopener';

function show(name) {
  for (const [k, s] of Object.entries(screens)) s.hidden = k !== name;
  scrollTo({ top: 0 });
}

function start() {
  // demonstração primeiro; as demais em ordem embaralhada, como recomenda o manual
  const rest = PLATES.slice(1);
  for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
  order = [PLATES[0], ...rest]; answers = []; i = 0;
  show('test'); render();
}

function render() {
  const p = order[i];
  img.src = src(p.n);
  img.alt = `Prancha ${i + 1} de ${order.length}: círculo formado por pontos coloridos`;
  count.textContent = `Pergunta ${i + 1} de ${order.length}`;
  bar.setAttribute('aria-valuenow', i + 1);
  bar.style.setProperty('--p', (i + 1) / order.length);
  input.value = ''; confirm.disabled = true;
  stage.classList.remove('is-in'); void stage.offsetWidth; stage.classList.add('is-in');
  // no celular o teclado cobriria a prancha: só foca sozinho com mouse
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  const next = order[i + 1]; if (next) new Image().src = src(next.n); // pré-carrega a próxima
}

function answer(value) {
  answers.push({ plate: order[i], answer: value });
  if (++i < order.length) render(); else result();
}

function result() {
  const v = verdict(answers);
  const [title, text] = TEXT[v.kind];
  $('[data-r-title]').textContent = title;
  $('[data-r-text]').textContent = text;
  $('[data-r-score]').textContent = `Você leu ${v.typical} de ${v.total} pranchas da forma esperada para a percepção típica de cores.`;
  $('[data-r-demo]').hidden = v.demoOk;
  show('result');
  screens.result.focus({ preventScroll: true });
}

input.addEventListener('input', () => {
  input.value = input.value.replace(/\D/g, '').slice(0, 2);
  confirm.disabled = !input.value;
});
form.addEventListener('submit', e => { e.preventDefault(); if (input.value) answer(input.value); });
$('[data-none]').onclick = () => answer(null);
$('[data-start]').onclick = start;
$$('[data-restart]').forEach(b => b.onclick = start);
