// Catálogo compartilhado entre a vitrine (app.js) e a busca (nav.js).
const IMG = 'https://static.ipe.digital/superstore/q7WZMq/produtos/imagens/';
// shortcut: catálogo copiado da vitrine em 17/12/2026, sem API; trocar por feed do SSÓtica/CMS quando o cliente topar.
const FRAMES = [
  ['BObWpb', 24990, 'Wt51TMOBvc9IaCCN', 'SigTEPUfxV1XbyMM'], ['WxWqjK', 26990, 'MmnlrpenIYGBDT1p', 'tsyD1YZHrIUGWreC'],
  ['YWARoK', 26990, 'AoGU5OMu41xIhQxE', '0aAbDEKVF5pSr1qN'], ['pGGJkJ', 24990, 'S3EJO1RZqrJk4vQZ', 'RmAQU0izM9xtz05z'],
  ['wgArdR', 24990, 'iCDj61gbe2eb2xMU', 'zmcCz1ownm46NUbO'], ['ZozqXb', 26990, 'C2OxmBAhLnKvJoAA', 'daHLG8uxXBUFQ7N3'],
  ['xgGVjp', 26990, '7zf5Kiskb1hQ7dcJ', 'oDC3JwnZpzGQz3YD'], ['pGwpwX', 26990, 'nZxzoLHfzp9lhnhf', 'MazxFrCKgcKwU8i2'],
  ['pGdpmm', 26990, 'DeJMbnrybgH9DMOS', 'DINTduCa44a0GUgo'], ['DXzWAX', 23000, 'VvyduuklwL9fnyhH', 'R471yZAIKD2Qd3xA'],
  ['QdQwzn', 24990, 'PSSWfahlt6BIT3fC', '0O1970NEQY9jE7Pa'], ['vgxmBn', 24990, 'SiIKZs1CLDPc5W58', 'HihPYaqhOdWwZEuh'],
  ['KOWdYq', 24990, 'N8D3l9DV3hJURlrZ', 'cwMTqZ4IHYxYIxZ2'], ['WxXbQK', 26990, '9rJaXIoHRIPwyEb2', '7D5MZHrEJEJaxZHS'],
  ['wglwgm', 26990, 'zfnSUf6ozsFPFgES', 'X1Imey8jM5dfL7ti'], ['YRVvny', 24990, '6AYvJHNMT51o1EgF', 'oKT4SYBFmD7XjR0m'],
  ['JzVmKb', 21000, 'aXdM4ItT0QBSasKc', 'dObkBzfA6VksYD32'],
].map(([id, cents, a, b]) => ({ id, cents, cat: 'armacoes', name: 'Receituário OG', imgs: [`assets/oculos/${id}_${a}.jpg`, `${IMG}${id}_${b}.jpg`] }));

export const CATS = { armacoes: 'Armações de grau', contato: 'Lentes de contato', acessorios: 'Acessórios' };

/* Painel do administrador (admin.html, modo demonstração): as mudanças ficam no localStorage deste navegador.
   shortcut: sem servidor, cada navegador vê só as próprias mudanças; trocar por banco (ex.: Supabase) quando o site for ao ar. */
export const ADMIN_KEY = 'og-admin';
export function loadAdmin() { try { return JSON.parse(localStorage.getItem(ADMIN_KEY)) || {}; } catch { return {}; } }
const A = loadAdmin(), hidden = new Set(A.hidden || []);
export const BASE = FRAMES; // catálogo original da vitrine, para o painel
const shown = FRAMES.filter(p => !hidden.has(p.id)).map(p => ({ ...p, cents: A.prices?.[p.id] ?? p.cents }));
// o carrossel 3D só usa as armações da vitrine (fotos locais); se todas forem ocultadas, mostra o original
export const PRODUCTS = shown.length ? shown : FRAMES;
export const EXTRA = (A.products || []).filter(p => !hidden.has(p.id));
export const ALL = [...PRODUCTS, ...EXTRA];
