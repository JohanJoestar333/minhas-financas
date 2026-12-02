/* Minhas Finanças · Leitura de extratos em PDF (Itaú e leitor genérico) */
'use strict';

/* ---------- Leitura de PDF ---------- */
const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/;
const toNum = s => parseFloat(s.replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'));
const isoDate = s => { const [d, m, y] = s.split('/'); return `${y.length === 2 ? '20' + y : y}-${m}-${d}`; };
const pagesText = (pages, sep = ' ') => pages.map(p => p.map(i => i.s).join(sep)).join(' ');

async function readPdf(file){
  const task = pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()), isEvalSupported:false});
  // PDFs protegidos (ex.: fatura do Banco do Brasil): tenta a senha salva, depois pergunta
  let triedSaved = false;
  task.onPassword = async (update, reason) => {
    const saved = S.pdfPw?.[pdfKey(file.name)];
    if(saved && !triedSaved){ triedSaved = true; return update(saved); }
    const pw = await askPdfPassword(file.name, reason === pdfjsLib.PasswordResponses?.INCORRECT_PASSWORD || triedSaved);
    if(pw == null) task.destroy(); else update(pw);
  };
  const pdf = await task.promise;
  const pages = [];
  for(let p = 1; p <= pdf.numPages; p++){
    const c = await (await pdf.getPage(p)).getTextContent();
    pages.push(c.items.filter(i => i.str && i.str.trim()).map(i => ({s:i.str, x:i.transform[4], y:i.transform[5], w:i.width})));
  }
  return pages;
}
function detectBank(pages){
  const txt = pagesText(pages); let best = null;
  for(const [name, re] of BANKS){ const m = txt.match(re); if(m && (!best || m.index < best.i)) best = {name, i:m.index}; }
  return best && best.name;
}
function findPeriod(pages){
  const m = pagesText(pages, '').match(/(\d{2}\/\d{2}\/\d{4})\s*(?:até|a|-)\s*(\d{2}\/\d{2}\/\d{4})/i);
  return m ? [isoDate(m[1]), isoDate(m[2])] : null;
}
function joinParts(parts){
  parts.sort((a, b) => Math.abs(a.y-b.y) < 3 ? a.x-b.x : b.y-a.y);
  let out = '', prev = null;
  for(const p of parts){
    out += prev && Math.abs(prev.y-p.y) < 3 && p.x <= prev.x + prev.w + 1 ? p.s : (out ? ' ' : '') + p.s;
    prev = p;
  }
  return out.replace(/\s+/g,' ').trim();
}

/* Leitor específico do Itaú (layout de colunas) */
function parseItau(pages){
  const rows = []; let ended = false;
  const top = pages[0].slice().sort((a, b) => b.y-a.y)[0];   // titular: canto superior da 1ª página
  const owner = top && !/\d/.test(top.s) ? top.s.trim() : '';
  pages.forEach((items, pi) => {
    if(ended) return;
    const hdrValor = items.find(i => /^Valor \(R\$\)/.test(i.s)), hdrSaldo = items.find(i => /^Saldo \(R\$\)/.test(i.s));
    if(!hdrValor || !hdrSaldo) return;
    const hdrY = hdrValor.y, onHdr = re => items.find(i => Math.abs(i.y-hdrY) < 3 && re.test(i.s));
    const hdrLanc = onHdr(/^Lançamentos/), hdrDesc = onHdr(/^Descri/);
    const xLanc = hdrLanc ? hdrLanc.x : 100, xDesc = hdrDesc ? hdrDesc.x : 256, xVal = hdrValor.x - 20, xSaldo = hdrSaldo.x - 10;
    const endItem = items.find(i => /^Posi/.test(i.s) && i.y < hdrY), endY = endItem ? endItem.y : -1e9;
    if(endItem) ended = true;
    const body = items.filter(i => i.y < hdrY - 5 && i.y > endY + 5);
    const anchors = body.filter(i => i.x < xLanc - 5 && DATE_RE.test(i.s.trim())).sort((a, b) => a.y-b.y);
    const groups = anchors.map(a => ({a, parts:[]}));
    for(const it of body){
      if(anchors.includes(it)) continue;
      const g = groups.find(gr => gr.a.y >= it.y - 6);
      if(g) g.parts.push(it);
    }
    for(const g of groups){
      const col = (lo, hi) => joinParts(g.parts.filter(i => i.x >= lo && i.x < hi));
      const val = col(xVal, xSaldo), sal = col(xSaldo, 1e9);
      rows.push({date:isoDate(g.a.s.trim()), type:col(xLanc-5, xDesc-5), desc:col(xDesc-5, xVal), amount: val ? toNum(val) : null, saldo: sal ? toNum(sal) : null, y:g.a.y, page:pi});
    }
  });
  rows.sort((a, b) => a.page-b.page || b.y-a.y);
  return finishRows(rows, 'Itaú', owner, true);
}

/* Leitor genérico: linhas com data + valor (para outros bancos) */
const MON = {JAN:1,FEV:2,FEB:2,MAR:3,ABR:4,APR:4,MAI:5,MAY:5,JUN:6,JUL:7,AGO:8,AUG:8,SET:9,SEP:9,OUT:10,OCT:10,NOV:11,DEZ:12,DEC:12};
const MONEY_G = /(?:(?:-|−)\s*)?(?:R\$\s*)?(?:-|−)?\s*\d{1,3}(?:\.\d{3})*,\d{2}(?:\s*[DC]\b)?/g;
function parseGeneric(pages, bank, card){
  const period = findPeriod(pages), ym = pagesText(pages).match(/\d{2}\/\d{2}\/(\d{4})/);
  const yearGuess = period ? period[1].slice(0,4) : ym ? ym[1] : String(new Date().getFullYear());
  const rows = []; let cur = null;
  pages.forEach((items, pi) => {
    const lines = [];
    items.slice().sort((a, b) => b.y-a.y || a.x-b.x).forEach(it => {
      const L = lines.find(l => Math.abs(l.y - it.y) < 2.5);
      L ? L.parts.push(it) : lines.push({y:it.y, parts:[it]});
    });
    for(const L of lines){
      let t = joinParts(L.parts), m;
      if((m = t.match(/^(\d{2})\/(\d{2})(?:\/(\d{2,4}))?\b\s*(.*)$/))){
        cur = `${m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : yearGuess}-${m[2]}-${m[1]}`; t = m[4];
      } else if((m = t.match(/^(\d{1,2})\s+(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)[A-Z]*\.?(?:\s+(\d{4}))?\b\s*(.*)$/i))){
        cur = `${m[3] || yearGuess}-${String(MON[m[2].toUpperCase()]).padStart(2,'0')}-${m[1].padStart(2,'0')}`; t = m[4];
      }
      if(!cur) continue;
      const money = t.match(MONEY_G);
      if(!money) continue;
      const desc = t.replace(MONEY_G,'').replace(/\s{2,}/g,' ').trim();
      const saldo = money.length > 1 ? signed(money[money.length-1], '') : null;
      if(/saldo/i.test(desc)){ rows.push({date:cur, type:'', desc, amount:null, saldo:signed(money[money.length-1], ''), y:L.y, page:pi}); continue; }
      if(/total|resumo|limite|per[ií]odo|emitido|fatura|dispon[ií]vel/i.test(desc) || desc.length < 2) continue;
      rows.push({date:cur, type:'', desc, amount:signed(money[0], desc, card), saldo, y:L.y, page:pi});
    }
  });
  rows.sort((a, b) => a.page-b.page || b.y-a.y);
  return finishRows(rows, bank, '', false);
}
function signed(tok, desc, card){
  const v = Math.abs(toNum(tok));
  if(card) return /[-−]/.test(tok) || /pagamento|estorno|cr[eé]dito|reembolso/i.test(desc) ? v : -v;   // fatura: compras são saídas
  if(/[-−]/.test(tok) || /\sD$/.test(tok)) return -v;
  if(/\sC$/.test(tok) || !desc) return v;
  if(/recebid|cr[eé]dito|dep[oó]sito|rendiment|estorno|reembolso|resgate/i.test(desc)) return v;
  return -v;   // padrão: saída (confira na prévia)
}
function finishRows(rows, bank, owner, newestFirst){
  const tx = [], balances = {}, seen = {};
  for(const r of rows){
    if(r.saldo != null && !isNaN(r.saldo) && (!newestFirst || !(r.date in balances))) balances[r.date] = r.saldo;
    if(r.amount != null && !isNaN(r.amount) && r.amount !== 0){
      const base = [r.date, r.type, r.desc, r.amount.toFixed(2)].join('|');
      seen[base] = (seen[base] || 0) + 1;
      const id = (bank === 'Itaú' ? '' : bank + '|') + base + '|' + seen[base];   // ids do Itaú compatíveis com a v1
      tx.push({id, date:r.date, type:r.type, desc:r.desc, amount:r.amount, bank});
    }
  }
  return {tx, balances, owner};
}
