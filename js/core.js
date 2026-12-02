/* Minhas Finanças · Utilidades, datas, cores, categorias, estado e categorização */
'use strict';

// Proteção contra clickjacking: o app nunca roda dentro de um iframe de outro site
if(window.top !== window.self){ document.documentElement.style.display = 'none'; try{ window.top.location = window.self.location.href; }catch(e){} throw new Error('Minhas Finanças não pode ser aberto dentro de outro site'); }

const DEMO = new URLSearchParams(location.search).has('demo');   // ?demo abre direto com dados de exemplo (bom para portfólio)
const STORE_KEY = 'financas.demo.v5';
if(window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';

/* ---------- Utilidades ---------- */
const BRL = new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'});
const fmt = v => S.prefs.privacy ? 'R$ ••••' : BRL.format(v);
const fmtSigned = v => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));
const fmtK = v => S.prefs.privacy ? '•••' : Math.abs(v) >= 1000 ? 'R$ ' + (v/1000).toLocaleString('pt-BR', {maximumFractionDigits:1}) + ' mil' : 'R$ ' + Math.round(v);
const pct = (v, t) => { const x = t ? v/t*100 : 0; return x > 0 && x < 1 ? '<1%' : Math.round(x) + '%'; };
const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MONTHS_L = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const monthLabel = m => MONTHS[+m.slice(5,7)-1] + '/' + m.slice(2,4);
const monthLong = m => MONTHS_L[+m.slice(5,7)-1] + ' ' + m.slice(0,4);
const brDate = d => d.split('-').reverse().join('/');
const ddmm = d => brDate(d).slice(0,5);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };
const sum = (list, f = t => t.amount) => list.reduce((s, t) => s + f(t), 0);
const titleCase = s => s.toLowerCase().replace(/(^|\s|\*|-)(\S)/g, (a, b, c) => b + c.toUpperCase());
const scrollToTx = () => document.querySelector('.card[data-key="tx"]').scrollIntoView({behavior:'smooth', block:'start'});

/* ---------- Datas ---------- */
const isoOf = dt => `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return isoOf(x); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const monthEnd = m => { const [y, mm] = m.split('-').map(Number); return `${m}-${String(new Date(y, mm, 0).getDate()).padStart(2,'0')}`; };
const prevMonth = m => { let [y, mm] = m.split('-').map(Number); if(!--mm){ mm = 12; y--; } return `${y}-${String(mm).padStart(2,'0')}`; };
const nextMonth = m => { let [y, mm] = m.split('-').map(Number); if(++mm > 12){ mm = 1; y++; } return `${y}-${String(mm).padStart(2,'0')}`; };
const dataEnd = list => list.reduce((m, t) => t.date > m ? t.date : m, '0000-00-00');
const within = (d, b) => !b || (d >= b.from && d <= b.to);
const months = list => [...new Set(list.map(t => t.date.slice(0,7)))].sort();

/* ---------- Cores ---------- */
function hexToHsl(hex){ const n = parseInt(hex.slice(1), 16); const r = (n>>16&255)/255, g = (n>>8&255)/255, b = (n&255)/255; const mx = Math.max(r,g,b), mn = Math.min(r,g,b); let h = 0, s = 0; const l = (mx+mn)/2; if(mx !== mn){ const d = mx-mn; s = l > .5 ? d/(2-mx-mn) : d/(mx+mn); h = (mx === r ? (g-b)/d + (g < b ? 6 : 0) : mx === g ? (b-r)/d + 2 : (r-g)/d + 4) * 60; } return [h, s*100, l*100]; }
function hslToHex(h, s, l){ s /= 100; l /= 100; const k = n => (n + h/30) % 12, a = s * Math.min(l, 1-l); const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n)-3, 9-k(n), 1)))).toString(16).padStart(2,'0'); return '#' + f(0) + f(8) + f(4); }
function lum(hex){ const n = parseInt(hex.slice(1), 16), f = c => { c /= 255; return c <= .03928 ? c/12.92 : Math.pow((c+.055)/1.055, 2.4); }; return .2126*f(n>>16&255) + .7152*f(n>>8&255) + .0722*f(n&255); }
const ACCENTS = {azul:['Azul','#007aff'], indigo:['Índigo','#5856d6'], roxo:['Roxo','#af52de'], rosa:['Rosa','#ff2d55'], laranja:['Laranja','#ff9500'], verde:['Verde','#34c759'], menta:['Menta','#00c7be'], grafite:['Grafite','#8e8e93']};
const isDark = () => S.prefs.theme === 'dark' || (S.prefs.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
let PAL = [];   // paleta dos gráficos, derivada da cor de destaque
function chartPalette(acc, dark){
  // cores vizinhas da cor de destaque: mesma família, tons e matizes próximos
  const [h, s0, l0] = hexToHsl(acc), sat = Math.min(80, Math.max(35, s0)), L = dark ? 62 : 50;
  const clamp = v => Math.min(dark ? 80 : 72, Math.max(dark ? 45 : 36, v));
  if(S.prefs.chartColors === 'mono') return [0,1,2,3,4,5,6,7].map(i => hslToHex(h, sat * (1 - i*.05), clamp(dark ? 70 - i*5 : 38 + i*5)));
  return [[0,0],[-20,12],[22,-8],[-40,20],[42,6],[-10,-12],[12,22],[60,-2]].map(([dh, dl]) => hslToHex((h + dh + 360) % 360, sat, clamp(L + dl)));
}
const other = () => cssVar('--other');
function catColor(cat){
  if(cat === 'Outros' || cat === 'Outros recebidos' || cat === XFER) return other();
  const i = S.cats.expense.filter(c => c !== 'Outros').indexOf(cat);
  if(i >= 0) return i < 8 ? PAL[i] : other();
  const j = S.cats.income.filter(c => c !== 'Outros recebidos').indexOf(cat);
  return j >= 0 ? PAL[(5 + j) % 8] : other();
}

/* ---------- Categorias e regras padrão ---------- */
const XFER = 'Entre minhas contas';   // fica fora dos totais
const DEFAULT_CATS = {
  expense: ['Mercado','Alimentação fora','RU/UFSC','Combustível/Transporte','Compras','Assinaturas','Saúde','Pix para pessoas','Outros'],
  income:  ['Família','Rendimentos','Outros recebidos']
};
const DEFAULT_RULES = [   // a primeira que bater vence
  {k:['RENDIMENTO','REND PAGO'], cat:'Rendimentos', sign:1},
  {k:['CARLOS SOUZA','HELENA SOUZA'], cat:'Família', sign:1},
  {k:['NETFLIX','SPOTIFY','DISNEY','HBO','PRIME VIDEO','AMAZON PRIME','YOUTUBE','APPLE.COM','ICLOUD','DEEZER','GLOBOPLAY','ACADEMIA','SMART FIT','SMARTFIT','GYMPASS','WELLHUB'], cat:'Assinaturas', sign:-1},
  {k:['AMAZON','MERCADO LIVRE','MERCADOLIVRE','SHOPEE','ALIEXPRESS','MAGALU','MAGAZINE LUIZA','AMERICANAS','RENNER','RIACHUELO','ZARA','C&A','SHEIN'], cat:'Compras', sign:-1},
  {k:['DROGASIL','DROGARIA','FARMACIA','FARMÁCIA','RAIA','PANVEL','HOSPITAL','CLINICA','CLÍNICA','LABORAT'], cat:'Saúde', sign:-1},
  {k:['POSTO','UBER','99APP','99 TECNOLOGIA','ESTACIONAMENTO','PEDAGIO','PEDÁGIO','IPIRANGA','SHELL','PETROBRAS'], cat:'Combustível/Transporte', sign:-1},
  {k:['UNIVERSIDADE FEDERAL'], cat:'RU/UFSC', sign:-1},
  {k:['SUPERMERC','ANGELONI SUPER','BISTEK','HIPER SELECT','IMPERATR','MERCADO','ATACAD','GIASSI','FORT ATAC','HORTIFRUTI'], cat:'Mercado', sign:-1},
  {k:['IFOOD','RESTAURANT','ARCOS DOURADOS','MCDONALD','CAFE','CAFÉ','ACAI','AÇAI','BROWNIE','CHOCO','ALAMBIQUE','BURGER','PIZZ','LANCH','PADARIA','SUSHI','BAR '], cat:'Alimentação fora', sign:-1},
  {k:['PIX ENVIADO','PAGAMENTO DE PIX','PIX QR','TRANSFERÊNCIA ENVIADA','TRANSFERENCIA ENVIADA'], cat:'Pix para pessoas', sign:-1},
];
const BANKS = [
  ['Itaú', /ita[uú]\s*unibanco|itau\.com\.br|\bita[uú]\b/i], ['Nubank', /nu\s*pagamentos|nubank|\bnu\s*financeira/i],
  ['Inter', /banco\s*inter\b|bancointer|inter\.co/i], ['Bradesco', /bradesco/i], ['Santander', /santander/i],
  ['Caixa', /caixa\s*econ[oô]mica/i], ['Banco do Brasil', /banco\s*do\s*brasil/i], ['C6 Bank', /c6\s*bank|banco\s*c6/i],
  ['BTG', /\bbtg\b/i], ['PicPay', /picpay/i], ['Mercado Pago', /mercado\s*pago/i], ['Sicoob', /sicoob/i],
  ['Sicredi', /sicredi/i], ['XP', /banco\s*xp|xp\s*investimentos/i], ['Neon', /\bneon\b/i], ['PagBank', /pagbank|pagseguro/i],
];

/* ---------- Estado ---------- */
const DEFAULT_PREFS = {cat:'bar', bal:'line', mon:'tot', bank:'all', theme:'system', accent:'azul', customColor:'#e64980', chartColors:'harmony', density:'comfy', fsz:'M', grid:true, anim:true, privacy:false, hidden:[], layout:null, lockAfter:'5'};
const blank = () => ({tx:[], balances:{}, cats:structuredClone(DEFAULT_CATS), rules:[], imports:[], owner:'', budgets:{}, goals:[], prefs:structuredClone(DEFAULT_PREFS)});
// Dados novos, mas mantendo ajustes, conexão do Gmail e conta (usado ao sair dos dados de exemplo)
const freshState = () => Object.assign(blank(), {prefs:S.prefs, email:S.email, profile:S.profile, pdfPw:S.pdfPw, owner:S.profile ? S.owner : ''});
let S = blank();   // carregado do IndexedDB em boot()
function migrate(s){
  if(!s || !s.tx) return blank();
  s = Object.assign(blank(), s);
  s.prefs = Object.assign(structuredClone(DEFAULT_PREFS), s.prefs || {});
  if(s.prefs.accent !== 'custom' && !ACCENTS[s.prefs.accent]) s.prefs.accent = 'azul';
  if(!['light','dark','system'].includes(s.prefs.theme)) s.prefs.theme = 'system';
  if(!['harmony','mono'].includes(s.prefs.chartColors)) s.prefs.chartColors = 'harmony';
  if(!Array.isArray(s.goals)) s.goals = [];
  DEFAULT_CATS.expense.forEach(c => { if(!s.cats.expense.includes(c)) s.cats.expense.splice(Math.max(0, s.cats.expense.indexOf('Outros')), 0, c); });
  // v1: saldos e lançamentos sem banco eram todos Itaú
  const bk = Object.keys(s.balances);
  if(bk.length && /^\d{4}-\d{2}-\d{2}$/.test(bk[0])) s.balances = {'Itaú': s.balances};
  s.tx.forEach(t => { t.bank = t.bank || 'Itaú'; });
  return s;
}

/* ---------- Normalização e categorização ---------- */
function merchant(t){
  let d = (t.desc || t.type || '').toUpperCase().split(' - ')[0];
  d = d.replace(/\b(LOJA|FILIAL)\s*\d+\b/g,'').replace(/^\d[\d ]{4,}\s*/,'').replace(/\s+\d+$/,'').replace(/\s{2,}/g,' ').trim();
  return d || (t.type || '').toUpperCase();
}
function isOwn(hay){
  const w = (S.owner || '').toUpperCase().split(/\s+/).filter(x => x.length > 1);
  return w.length >= 2 && hay.includes(w[0]) && hay.includes(w[w.length-1]);
}
function categorize(t){
  const hay = (t.type + ' ' + t.desc).toUpperCase(), m = merchant(t), sign = t.amount >= 0 ? 1 : -1;
  for(const r of S.rules) if(r.sign === sign && m === r.merchant) return r.cat;
  if((/FATURA/.test(hay) && /PAG/.test(hay)) || (t.card && sign > 0 && /PAGAMENTO/.test(hay))) return XFER;   // pagamento de fatura: não contar duas vezes
  if(isOwn(hay)) return XFER;
  for(const r of DEFAULT_RULES) if(r.sign === sign && r.k.some(k => hay.includes(k))) return r.cat;
  return sign > 0 ? 'Outros recebidos' : 'Outros';
}
const counted = t => t.cat !== XFER;
