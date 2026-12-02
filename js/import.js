/* Minhas Finanças · Importação de OFX, CSV e PDF */
'use strict';

/* ============================================================
   Importação de OFX e CSV
   ============================================================ */
const BANK_CODES = {'001':'Banco do Brasil','033':'Santander','077':'Inter','104':'Caixa','208':'BTG','237':'Bradesco','260':'Nubank','290':'PagBank','323':'Mercado Pago','336':'C6 Bank','341':'Itaú','380':'PicPay','748':'Sicredi','756':'Sicoob','102':'XP','655':'Neon'};
const acctName = (bank, card) => card ? `${bank} · Cartão` : bank;
const hasBal = b => Object.keys(S.balances[b] || {}).length > 0;
const detectBankText = t => (BANKS.find(([, re]) => re.test(t)) || [])[0] || null;
const FILE_BANKS = [['Nubank', /nubank|^nu[_-]/i], ['Inter', /\binter\b|inter[_-]/i], ['Itaú', /ita[uú]/i], ['Bradesco', /bradesco/i], ['Santander', /santander/i], ['C6 Bank', /\bc6\b/i], ['PicPay', /picpay/i], ['Caixa', /caixa/i], ['Banco do Brasil', /\bbb\b|banco.?do.?brasil/i], ['Mercado Pago', /mercado.?pago/i]];
const bankFromFile = n => detectBankText(n) || (FILE_BANKS.find(([, re]) => re.test(n)) || [])[0] || null;
const normH = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
async function readText(file){
  const buf = await file.arrayBuffer();
  let t = new TextDecoder('utf-8').decode(buf);
  if(t.includes('�')) t = new TextDecoder('windows-1252').decode(buf);   // muitos bancos exportam em Latin-1
  return t.replace(/^﻿/, '');
}
// "Compra no débito - PADARIA X" → tipo "Compra no débito", descrição "PADARIA X"
function splitDesc(d){
  const m = d.match(/^(compra no d[ée]bito|compra no cr[ée]dito|transfer[êe]ncia (?:enviada|recebida)(?: pelo pix)?|pix (?:enviado|recebido)|pagamento de boleto(?: efetuado)?|pagamento de fatura|resgate|aplica[çc][ãa]o|dep[óo]sito recebido(?: por boleto)?|estorno)\s*-\s*(.+)$/i);
  return m ? {type:m[1], desc:m[2].trim()} : {type:'', desc:d.trim()};
}
function parseOFX(text){
  if(!/<OFX>/i.test(text)) return null;
  const tag = (s, n) => { const m = s.match(new RegExp('<' + n + '>\\s*([^<\\r\\n]*)', 'i')); return m ? m[1].trim() : ''; };
  const ofxDate = d => /^\d{8}/.test(d) ? `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}` : '';
  const code = n => BANK_CODES[String(n).replace(/\D/g, '').padStart(3, '0').slice(-3)];
  const card = /<CCSTMTRS>/i.test(text);
  const bank = code(tag(text, 'BANKID')) || code(tag(text, 'FID')) || detectBankText(tag(text, 'ORG')) || (tag(text, 'ORG') ? titleCase(tag(text, 'ORG')) : null);
  const tx = [];
  for(const blk of text.split(/<STMTTRN>/i).slice(1)){
    const b = blk.split(/<\/STMTTRN>/i)[0];
    const amount = parseFloat(tag(b, 'TRNAMT').replace(',', '.')), date = ofxDate(tag(b, 'DTPOSTED'));
    if(!date || !amount) continue;
    const name = tag(b, 'NAME'), memo = tag(b, 'MEMO');
    const sd = splitDesc(memo && name && !memo.toUpperCase().includes(name.toUpperCase()) ? `${name} - ${memo}` : memo || name);
    tx.push({date, type:sd.type || (tag(b, 'TRNTYPE') === 'CREDIT' ? 'Crédito' : tag(b, 'TRNTYPE') === 'DEBIT' ? 'Débito' : ''), desc:sd.desc, amount:Math.round(amount * 100) / 100, fitid:tag(b, 'FITID')});
  }
  const balances = {}, bal = text.match(/<LEDGERBAL>[\s\S]*?<\/LEDGERBAL>|<LEDGERBAL>[\s\S]*?<DTASOF>[^<\r\n]*/i);
  if(bal && !card){ const v = parseFloat(tag(bal[0], 'BALAMT').replace(',', '.')), d = ofxDate(tag(bal[0], 'DTASOF')); if(d && !isNaN(v)) balances[d] = v; }
  const ds = tx.map(t => t.date).sort();
  return {tx, balances, bank, card, period:ds.length ? [ds[0], ds[ds.length-1]] : null, preview:!bank, note:'arquivo OFX'};
}
function csvRows(text, sep){
  const rows = []; let row = [], cell = '', q = false;
  for(let i = 0; i < text.length; i++){
    const c = text[i];
    if(q){ if(c === '"'){ if(text[i+1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
    else if(c === '"') q = true;
    else if(c === sep){ row.push(cell); cell = ''; }
    else if(c === '\n' || c === '\r'){ if(c === '\r' && text[i+1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if(cell || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
function parseNum(s){
  s = String(s).trim();
  const neg = /^-|^\(.*\)$|-$|\sD$/i.test(s.replace(/R\$\s*/, ''));
  s = s.replace(/[^\d.,]/g, '');
  s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  const v = parseFloat(s);
  return isNaN(v) ? null : neg ? -v : v;
}
function parseDateAny(s){
  s = String(s).trim(); let m;
  if((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  return null;
}
function parseCSV(text, fname){
  const first = text.split(/\r?\n/).find(l => l.trim()) || '';
  const sep = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1]-a[1])[0][0];
  const rows = csvRows(text, sep), hi = rows.findIndex(r => r.some(c => /^(data|date)/.test(normH(c))));
  if(hi < 0) return null;
  const H = rows[hi].map(normH), col = (...res) => { for(const re of res){ const i = H.findIndex((h, j) => re.test(h) && j !== cDate0); if(i >= 0) return i; } return -1; }, cDate0 = H.findIndex(h => /^data|^date/.test(h));
  const cDate = cDate0, cVal = col(/^valor|^amount|^value|^quantia/), cDesc = col(/descri|hist/, /^title|^titulo|memo|estabelecimento/, /lancamento/);
  const cBal = col(/^saldo|balance/), cId = col(/identificador|^id$/), cCat = col(/^categoria|^category/);
  if(cDate < 0 || cVal < 0) return null;
  // fatura do Nubank: "date,title,amount" com compras positivas
  const nuCard = H.includes('title') && H.includes('amount') && cId < 0;
  const tx = [], balances = {};
  for(const r of rows.slice(hi + 1)){
    const date = parseDateAny(r[cDate] || ''), v = parseNum(r[cVal] || '');
    if(!date || !v) continue;
    const sd = splitDesc(cDesc >= 0 ? r[cDesc] || '' : '');
    tx.push({date, type:sd.type || (cCat >= 0 ? r[cCat] : ''), desc:sd.desc || 'Sem descrição', amount:nuCard ? -v : v, fitid:cId >= 0 && r[cId] ? r[cId].trim() : undefined});
    if(cBal >= 0){ const b = parseNum(r[cBal] || ''); if(b != null) balances[date] = b; }
  }
  const ds = tx.map(t => t.date).sort(), bank = bankFromFile(fname) || (nuCard ? 'Nubank' : null);
  return {tx, balances, bank, card:nuCard || /fatura|cart[aã]o|card/i.test(fname), period:ds.length ? [ds[0], ds[ds.length-1]] : null, preview:true, note:'arquivo CSV'};
}
async function importPdf(f){
  const pages = await readPdf(f);
  if(!pages.some(p => p.length)) return {error:`${f.name} parece ser uma imagem escaneada (sem texto)`};
  const bank = detectBank(pages), txt = pagesText(pages), card = /fatura/i.test(txt) && /vencimento/i.test(txt);
  const isItau = pages.some(p => p.some(i => /^Valor \(R\$\)/.test(i.s))) && pages.some(p => p.some(i => /^Saldo \(R\$\)/.test(i.s)));
  if(isItau && !card && (bank === 'Itaú' || !bank)) return {...parseItau(pages), bank:'Itaú', period:findPeriod(pages)};
  return {...parseGeneric(pages, bank || 'Outro banco', card), bank, card, period:findPeriod(pages), preview:true, note:card ? 'fatura em PDF, leitura genérica' : 'PDF em leitura genérica'};
}
async function importFiles(files){
  const summary = [];
  if(S.isDemo){ S = freshState(); summary.push('dados de exemplo removidos'); }   // dados reais substituem o exemplo
  for(const f of files){
    if(f.size > 25e6){ summary.push(`${f.name}: arquivo grande demais (máx. 25 MB)`); continue; }
    const ext = ((f.name.match(/\.(\w+)$/) || [])[1] || '').toLowerCase();
    let res, src;
    try{
      if(ext === 'ofx' || ext === 'qfx'){ src = 'ofx'; res = parseOFX(await readText(f)); if(res && !res.bank) res.bank = bankFromFile(f.name); }
      else if(ext === 'csv' || ext === 'txt'){ src = 'csv'; res = parseCSV(await readText(f), f.name); }
      else if(ext === 'pdf' || f.type === 'application/pdf'){ src = 'pdf'; res = await importPdf(f); }
      else { summary.push(`formato não suportado: ${f.name}`); continue; }
    }catch(e){ console.error(e); summary.push(`não consegui ler ${f.name}`); continue; }
    if(!res){ summary.push(`${f.name}: não reconheci o formato`); continue; }
    if(res.error){ summary.push(res.error); continue; }
    if(res.preview){
      const ok = await previewImport(f.name, res);
      if(!ok){ summary.push(`${f.name}: importação cancelada`); continue; }
      Object.assign(res, ok);
    }
    if(!res.tx.length){ summary.push(`${f.name}: nenhum lançamento encontrado`); continue; }
    const acct = acctName(res.bank || 'Outro banco', res.card), seen = {};
    (res.flipped || []).forEach(i => { res.tx[i].amount = -res.tx[i].amount; });
    res.tx.forEach(t => {
      t.bank = acct; t.src = src; if(res.card) t.card = true;
      if(!(src === 'pdf' && acct === 'Itaú')){   // ids do Itaú em PDF continuam iguais aos da v1
        const base = t.fitid || [t.date, t.type, t.desc, t.amount.toFixed(2)].join('|');
        seen[base] = (seen[base] || 0) + 1;
        t.id = acct + '|' + (src === 'pdf' ? '' : src + '|') + base + '|' + seen[base];
      }
      delete t.fitid;
    });
    // evita duplicar quando a mesma conta já foi importada por outro formato (PDF + OFX, por exemplo)
    const ids = new Set(S.tx.map(t => t.id)), other = {};
    S.tx.forEach(t => { if(t.bank === acct && (t.src || 'pdf') !== src){ const k = t.date + '|' + t.amount.toFixed(2); other[k] = (other[k] || 0) + 1; } });
    let n = 0, dup = 0;
    for(const t of res.tx){
      const k = t.date + '|' + t.amount.toFixed(2);
      if(ids.has(t.id)){ dup++; continue; }
      if(other[k] > 0){ other[k]--; dup++; continue; }
      t.cat = categorize(t); S.tx.push(t); n++;
    }
    if(!res.card && res.balances && Object.keys(res.balances).length) S.balances[acct] = Object.assign(S.balances[acct] || {}, res.balances);
    if(res.owner && !S.owner) S.owner = res.owner;
    S.imports.push({file:f.name, bank:acct, period:res.period || null, added:n, at:new Date().toISOString()});
    summary.push(`${acct}: ${n} novo${n === 1 ? '' : 's'}` + (dup ? ` · ${dup} já existia${dup === 1 ? '' : 'm'}` : ''));
  }
  S.tx.sort((a, b) => b.date.localeCompare(a.date));
  save(); curMonth = null; render();
  toast(summary.join(' — '), 5000);
}
async function previewImport(fname, res){
  const tx = res.tx, inc = sum(tx.filter(t => t.amount > 0)), out = -sum(tx.filter(t => t.amount < 0));
  const rows = tx.slice(0, 80).map((t, i) => `<tr><td><input type="checkbox" data-flip="${i}" aria-label="Inverter sinal"></td><td style="white-space:nowrap">${ddmm(t.date)}</td><td>${esc((t.type ? t.type + ' · ' : '') + t.desc).slice(0, 56)}</td><td class="num ${t.amount > 0 ? 'pos' : ''}">${fmtSigned(t.amount)}</td></tr>`).join('');
  const r = await modal({
    title:'Conferir importação', wide:true,
    html:`<p><b>${esc(fname)}</b> · ${esc(res.note || '')}. Confira antes de importar.</p>
      <div class="form2"><label>Banco<input type="text" id="mBank" value="${esc(res.bank || '')}" placeholder="Ex.: Nubank"></label>
      <label>Tipo de conta<select class="sel" id="mKind"><option value="acct">Conta corrente</option><option value="card" ${res.card ? 'selected' : ''}>Cartão de crédito</option></select></label></div>
      <p class="hint" id="mCardHint" ${res.card ? '' : 'hidden'}>Faturas viram uma conta separada (ex.: "Nubank · Cartão"). Pagamentos de fatura ficam fora dos totais para não contar o mesmo gasto duas vezes.</p>
      <p style="margin-top:12px"><b>${tx.length}</b> lançamentos · entradas <b class="pos">${fmt(inc)}</b> · saídas <b>${fmt(out)}</b></p>
      ${tx.length ? `<div class="prev-h"><span>Marque os que estiverem com o sinal trocado.</span><button class="btn sm" type="button" id="mFlipAll">Inverter todos</button></div>
      <div class="hlist" style="max-height:300px"><table><tr><th>±</th><th>Data</th><th>Descrição</th><th class="num">Valor</th></tr>${rows}</table></div>
      ${tx.length > 80 ? `<p class="hint">…e mais ${tx.length - 80}. "Inverter todos" vale para todos.</p>` : ''}` : '<p>Não encontrei lançamentos neste arquivo.</p>'}`,
    buttons:[{label:'Cancelar', value:false}, ...(tx.length ? [{label:'Importar', value:true, primary:true}] : [])],
    onOpen: root => {
      root.querySelector('#mKind').onchange = e => root.querySelector('#mCardHint').hidden = e.target.value !== 'card';
      const fa = root.querySelector('#mFlipAll');
      if(fa) fa.onclick = () => { fa.dataset.all = fa.dataset.all ? '' : '1'; root.querySelectorAll('[data-flip]').forEach(c => c.checked = !!fa.dataset.all); };
    }
  });
  if(!r.value) return null;
  const all = r.root.querySelector('#mFlipAll')?.dataset.all;
  return {bank:r.root.querySelector('#mBank').value.trim() || 'Outro banco', card:r.root.querySelector('#mKind').value === 'card',
    flipped: all ? tx.map((_, i) => i).filter(i => i >= 80 || r.root.querySelector(`[data-flip="${i}"]`).checked) : [...r.root.querySelectorAll('[data-flip]:checked')].map(c => +c.dataset.flip)};
}
