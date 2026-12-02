/* Minhas Finanças · Contas, períodos e os cartões do painel */
'use strict';

/* ---------- Bancos e saldos ---------- */
const banks = () => [...new Set(S.tx.map(t => t.bank).concat(Object.keys(S.balances)))].sort((a, b) => a === 'Itaú' ? -1 : b === 'Itaú' ? 1 : a.localeCompare(b));
const bankColor = b => PAL[banks().indexOf(b) % 8];
const selBanks = () => { const all = banks(); return S.prefs.bank === 'all' || !all.includes(S.prefs.bank) ? all : [S.prefs.bank]; };
const scoped = () => { const bs = selBanks(); return S.tx.filter(t => bs.includes(t.bank)); };

/* série de saldo com carry-forward por banco */
function balanceSeries(bs, inRange){
  const all = [...new Set(bs.flatMap(b => Object.keys(S.balances[b] || {})))].sort();
  const last = {}, per = {}, dates = [], total = [];
  bs.forEach(b => per[b] = []);
  for(const d of all){
    bs.forEach(b => { const v = (S.balances[b] || {})[d]; if(v != null) last[b] = v; });
    if(!inRange(d)) continue;
    dates.push(d);
    let s = 0, any = false;
    bs.forEach(b => { per[b].push(last[b] ?? null); if(last[b] != null){ s += last[b]; any = true; } });
    total.push(any ? s : null);
  }
  return {dates, per, total};
}

/* ---------- Períodos ---------- */
let curMonth = null, customRange = null, dayFilter = null, oddSet = new Set(), txLimit = 60;
const charts = {}, expanded = new Set();
function periodBounds(base){
  const end = dataEnd(base), p = curMonth;
  if(!p || p === 'all') return null;
  if(/^\d{4}-\d{2}$/.test(p)) return {from:p + '-01', to:monthEnd(p), month:p};
  if(p === 'last7') return {from:addDays(end, -6), to:end};
  if(p === 'last30') return {from:addDays(end, -29), to:end};
  if(p === 'year') return {from:end.slice(0,4) + '-01-01', to:end.slice(0,4) + '-12-31', year:true};
  if(p === 'range' && customRange) return {...customRange};
  return null;
}
function prevBounds(b){
  if(!b) return null;
  if(b.month){ const pm = prevMonth(b.month); return {from:pm + '-01', to:monthEnd(pm), month:pm}; }
  if(b.year){ const y = +b.from.slice(0,4) - 1; return {from:y + '-01-01', to:y + '-12-31', year:true}; }
  const n = daysBetween(b.from, b.to) + 1;
  return {from:addDays(b.from, -n), to:addDays(b.from, -1)};
}
function focusMonth(B, base){
  const end = dataEnd(base);
  if(!B) return end.slice(0,7);
  if(B.month) return B.month;
  return (B.to < end ? B.to : end).slice(0,7);
}
function periodName(B){
  if(!B) return 'Todo o histórico';
  if(B.month) return monthLong(B.month);
  if(curMonth === 'last7') return 'Últimos 7 dias';
  if(curMonth === 'last30') return 'Últimos 30 dias';
  if(B.year) return 'Ano de ' + B.from.slice(0,4);
  return ddmm(B.from) + ' a ' + brDate(B.to);
}
const delta = (cur, prev, goodWhenDown) => {
  if(!prev) return '';
  const p = (cur - prev) / prev * 100, up = p >= 0;
  if(Math.abs(p) < .5) return ' <span class="muted">= 0%</span>';
  return ` <span class="${up === !goodWhenDown ? 'good' : 'bad'}">${up ? '▲' : '▼'} ${Math.abs(p).toFixed(0)}%</span>`;
};

/* ---------- Render principal ---------- */
function render(){
  applyLayout();
  const has = S.tx.length > 0;
  $('emptyState').classList.toggle('hidden', has);
  $('dash').classList.toggle('hidden', !has);
  $('demoTag').classList.toggle('hidden', !S.isDemo);
  $('demoBar').classList.toggle('hidden', !S.isDemo);
  if(!has){ $('subtitle').textContent = ''; drawWelcome(); return; }

  const all = banks();
  if(all.length > 1){
    $('bankChips').innerHTML = `<button class="chip ${S.prefs.bank === 'all' ? 'on' : ''}" data-bank="all">Todos</button>` +
      all.map(b => `<button class="chip ${S.prefs.bank === b ? 'on' : ''}" data-bank="${esc(b)}"><span class="dot" style="background:${bankColor(b)}"></span>${esc(b)}</button>`).join('');
  } else { S.prefs.bank = 'all'; $('bankChips').innerHTML = ''; }

  const base = scoped(), ms = months(base);
  if(curMonth === null || (/^\d{4}-\d{2}$/.test(curMonth) && !ms.includes(curMonth)) || (curMonth === 'range' && !customRange)) curMonth = ms[ms.length-1] || 'all';
  $('monthSel').innerHTML = `<option value="all">Todos os meses</option><optgroup label="Meses">` + ms.slice().reverse().map(m => `<option value="${m}">${monthLong(m)}</option>`).join('') +
    `</optgroup><optgroup label="Outros períodos"><option value="last7">Últimos 7 dias</option><option value="last30">Últimos 30 dias</option><option value="year">Este ano</option><option value="range">${customRange ? brDate(customRange.from) + ' – ' + brDate(customRange.to) : 'Personalizado…'}</option></optgroup>`;
  $('monthSel').value = curMonth;

  const B = periodBounds(base), PB = prevBounds(B);
  const inP = d => within(d, B);
  const tx = base.filter(t => inP(t.date)), live = tx.filter(counted);
  const out = live.filter(t => t.amount < 0), inc = live.filter(t => t.amount > 0);
  const totOut = -sum(out), totIn = sum(inc), net = totIn - totOut;
  const dates = tx.map(t => t.date).sort(), first = dates[0], last = dates[dates.length-1];
  const bl = selBanks();
  $('subtitle').textContent = (bl.length > 1 ? `${bl.length} bancos` : bl[0]) + (first ? ` · ${ddmm(first)} a ${ddmm(last)}` : '');

  // período anterior
  const prevLabel = !B ? '' : B.month ? 'vs mês anterior' : B.year ? 'vs ano anterior' : 'vs período anterior';
  let prevOut = null, prevIn = null, prevByCat = null;
  const p = PB ? base.filter(t => within(t.date, PB) && counted(t)) : [];
  if(p.length){
    prevOut = -sum(p.filter(t => t.amount < 0)); prevIn = sum(p.filter(t => t.amount > 0)); prevByCat = {};
    for(const t of p) if(t.amount < 0) prevByCat[t.cat] = (prevByCat[t.cat] || 0) - t.amount;
  }
  countTo($('kIn'), totIn, fmt);
  $('kInD').innerHTML = `${inc.length} entrada${inc.length === 1 ? '' : 's'}` + delta(totIn, prevIn, false) + (prevIn ? ` ${prevLabel}` : '');
  countTo($('kOut'), totOut, fmt);
  const days = first ? Math.max(1, daysBetween(first, last) + 1) : 1;
  $('kOutD').innerHTML = `${fmt(totOut/days)}/dia` + delta(totOut, prevOut, true) + (prevOut ? ` ${prevLabel}` : '');
  countTo($('kNet'), net, fmtSigned);
  $('kNet').className = 'v ' + (net >= 0 ? 'pos' : 'bad');
  $('kNetD').textContent = totIn ? (net >= 0 ? `Sobrou ${pct(net, totIn)} do que entrou` : 'Saiu mais do que entrou') : '';
  const bb = bl.filter(hasBal), ser = balanceSeries(bb, inP), li = ser.total.length - 1;
  if(li >= 0){
    countTo($('kBal'), ser.total[li], fmt);
    $('kBalD').textContent = (bb.length > 1 ? `soma de ${bb.length} contas em ` : 'em ') + brDate(ser.dates[li]);
  } else { $('kBal')._v = null; $('kBal').textContent = '—'; $('kBalD').textContent = 'sem saldo informado no extrato'; }

  // resumo por categoria
  const byCat = {};
  for(const t of out) byCat[t.cat] = (byCat[t.cat] || 0) - t.amount;
  const catRows = Object.entries(byCat).sort((a, b) => b[1]-a[1]);
  $('catHint').textContent = catRows.length ? `Maior: ${catRows[0][0]} (${pct(catRows[0][1], totOut)} das saídas)` : 'Sem saídas no período';
  $('catList').innerHTML = `<li class="head"><span></span><span>Saídas</span><span class="right num">${fmt(totOut)}</span><span></span></li>` +
    catRows.map(([c, v]) => `<li data-cat="${esc(c)}"><span class="sw" style="background:${catColor(c)}"></span><span>${esc(c)}</span><span class="right num">${fmt(v)}</span><span class="right muted num">${pct(v, totOut)}</span><span class="bar"><i style="width:${v/catRows[0][1]*100}%;background:${catColor(c)}"></i></span></li>`).join('');
  const byInc = {};
  for(const t of inc) byInc[t.cat] = (byInc[t.cat] || 0) + t.amount;
  const incRows = Object.entries(byInc).sort((a, b) => b[1]-a[1]);
  $('incList').innerHTML = incRows.length ? incRows.map(([c, v]) => `<li data-cat="${esc(c)}"><span class="sw" style="background:${catColor(c)}"></span><span>${esc(c)}</span><span class="right num">${fmt(v)}</span><span class="right muted num">${pct(v, totIn)}</span></li>`).join('') +
    `<li class="head" style="padding-top:8px"><span></span><span>Total</span><span class="right num pos">${fmt(totIn)}</span><span></span></li>` : `<li><span></span><span class="muted">Nenhuma entrada</span><span></span><span></span></li>`;
  const xf = tx.filter(t => t.cat === XFER);
  $('xferNote').textContent = xf.length ? `${xf.length} movimentaç${xf.length > 1 ? 'ões' : 'ão'} entre suas contas ou pagamentos de fatura (${fmt(sum(xf, t => Math.abs(t.amount)))}) ficaram fora dos totais.` : '';

  oddSet = unusual(base);
  const fm = focusMonth(B, base);
  syncSegs();
  drawCatChart(catRows, out);
  drawBalChart(ser, live, bb);
  drawTop(out);
  drawMonths(base.filter(counted));
  drawForecast(base, fm, bb);
  drawCalendar(base, fm);
  const budStats = drawBudgets(base, fm);
  drawRecurring(base);
  drawGoals();
  const yy = yearsWithData().slice(-1)[0];
  $('btnWrap').classList.toggle('hidden', !yy || S.tx.filter(t => t.date.startsWith(yy) && t.amount < 0).length < 5);
  $('btnWrap').querySelector('span').textContent = 'Retrospectiva ' + (yy || '');
  $('headH').textContent = $('topTitle').textContent = periodName(B);
  $('headP').innerHTML = !totIn && !totOut ? 'Nenhum lançamento neste período.' : net >= 0
    ? `Entrou <b>${fmt(totIn)}</b>, saiu <b>${fmt(totOut)}</b> e sobraram <b>${fmt(net)}</b>.`
    : `Entrou <b>${fmt(totIn)}</b> e saiu <b>${fmt(totOut)}</b>: <b>${fmt(-net)}</b> a mais do que entrou.`;
  drawInsights({out, totOut, totIn, net, prevOut, prevByCat, catRows, prevLabel, B, budStats});
  drawTable(tx, all.length > 1);
}

function countTo(el, to, f){
  const from = el._v; el._v = to;
  if(!S.prefs.anim || from == null || from === to){ el.textContent = f(to); return; }
  const t0 = performance.now();
  cancelAnimationFrame(el._raf);
  const step = now => { const k = Math.min(1, (now - t0) / 500), e = 1 - Math.pow(1 - k, 3); el.textContent = f(from + (to - from) * e); if(k < 1) el._raf = requestAnimationFrame(step); };
  el._raf = requestAnimationFrame(step);
}
function syncSegs(){
  document.querySelectorAll('.seg').forEach(s => {
    const key = s.dataset.chart || s.dataset.pref;
    s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(S.prefs[key])));
    moveThumb(s);
  });
}
function moveThumb(s){
  let th = s.querySelector('.thumb');
  if(!th){ th = document.createElement('span'); th.className = 'thumb'; s.prepend(th); }
  const on = s.querySelector('button.on');
  if(!on || !s.offsetWidth){ th.style.width = '0'; return; }
  th.style.left = on.offsetLeft + 'px'; th.style.width = on.offsetWidth + 'px';
}

/* ---------- Contas fixas e assinaturas ---------- */
function recurring(base){
  const live = base.filter(counted), ms = months(live);
  if(ms.length < 2) return null;
  const g = {}, out = [], today = isoOf(new Date());
  live.filter(t => t.amount < 0).forEach(t => (g[merchant(t)] ||= []).push(t));
  for(const [m, l] of Object.entries(g)){
    const mset = new Set(l.map(t => t.date.slice(0,7)));
    if(mset.size < 2 || l.length / mset.size > 1.5) continue;
    const v = l.map(t => -t.amount).sort((a, b) => a-b), med = v[Math.floor(v.length/2)];
    if(v.some(x => Math.abs(x - med) > Math.max(3, med * .2))) continue;
    const span = ms.filter(x => x >= [...mset].sort()[0]).length;
    if(mset.size < Math.max(2, span <= 3 ? span : span - 1)) continue;
    const last = l.reduce((a, t) => t.date > a.date ? t : a), nm = nextMonth(last.date.slice(0,7));
    const next = `${nm}-${String(Math.min(+last.date.slice(8), +monthEnd(nm).slice(8))).padStart(2,'0')}`;
    if(daysBetween(today, next) < -10) continue;
    out.push({m, cat:last.cat, v:med, next});
  }
  return out.sort((a, b) => a.next.localeCompare(b.next));
}
function drawRecurring(base){
  const r = recurring(base), today = isoOf(new Date());
  $('recHint').textContent = r && r.length ? `${r.length} gasto${r.length > 1 ? 's' : ''} que se repete${r.length > 1 ? 'm' : ''} todo mês` : 'Gastos que se repetem todo mês';
  if(!r || !r.length){
    $('recBody').innerHTML = `<p class="muted">${!r ? 'Preciso de pelo menos 2 meses de extrato para encontrar gastos que se repetem (academia, streaming, aluguel…).' : 'Nenhum gasto repetido com valor parecido foi encontrado ainda.'}</p>`;
    return;
  }
  const tot = sum(r, x => x.v);
  const live = base.filter(t => counted(t) && t.amount < 0), avgM = -sum(live) / Math.max(1, months(live).length);
  const when = d => { const n = daysBetween(today, d); return n < 0 ? `previsto ${ddmm(d)}` : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`; };
  const nx = r.find(x => x.next >= today) || r[0];
  $('recBody').innerHTML = `<div class="rec"><div><div class="fc-l">Total por mês</div><div class="rec-v">${fmt(tot)}</div><div class="fc-s">${pct(tot, avgM)} do que você gasta num mês</div>
    <div class="rec-next">Próximo: <b>${esc(titleCase(nx.m))}</b>, ${fmt(nx.v)} ${when(nx.next)}</div></div>
    <div class="rec-list">${r.map(x => { const n = daysBetween(today, x.next); return `<button class="rec-t" data-cat="${esc(x.cat)}" data-tip="${esc(x.cat)} · próxima cobrança por volta de ${brDate(x.next)}"><span class="dot" style="background:${catColor(x.cat)}"></span><span class="rec-n">${esc(titleCase(x.m))}</span><span class="rec-a">${fmt(x.v)}</span><span class="rec-d ${n >= 0 && n <= 5 ? 'soon' : ''}">${n < 0 ? 'Esperado em ' + ddmm(x.next) + ', ainda não apareceu' : 'Próxima ' + ddmm(x.next) + ', ' + when(x.next)}</span></button>`; }).join('')}</div></div>`;
}

/* ---------- Gastos fora do padrão ---------- */
function unusual(base){
  const exp = base.filter(t => counted(t) && t.amount < 0), byC = {}, set = new Set();
  exp.forEach(t => (byC[t.cat] ||= []).push(-t.amount));
  for(const t of exp){
    const vals = byC[t.cat]; if(vals.length < 5) continue;
    const med = vals.slice().sort((a, b) => a-b)[Math.floor(vals.length/2)], v = -t.amount;
    if(v >= 60 && v >= med * 2.5 && v >= med + 40) set.add(t.id);
  }
  return set;
}

/* ---------- Previsão ---------- */
function drawForecast(base, fm, bl){
  const live = base.filter(t => counted(t) && t.date.startsWith(fm));
  const end = dataEnd(base), dim = +monthEnd(fm).slice(8);
  const isOpen = end.startsWith(fm) && +end.slice(8) < dim, elapsed = end.startsWith(fm) ? +end.slice(8) : dim;
  const spent = -sum(live.filter(t => t.amount < 0)), got = sum(live.filter(t => t.amount > 0));
  const avg = spent / Math.max(1, elapsed), remaining = dim - elapsed;
  const ser = balanceSeries(bl, d => d <= monthEnd(fm)), balNow = ser.total.length ? ser.total[ser.total.length-1] : null;
  const prevSpent = -sum(base.filter(t => counted(t) && t.amount < 0 && t.date.startsWith(prevMonth(fm))));
  const projSpend = isOpen ? avg * dim : spent, cmp = prevSpent ? (projSpend - prevSpent) / prevSpent * 100 : null;
  const pmName = MONTHS_L[+prevMonth(fm).slice(5)-1].toLowerCase();
  $('fcHint').textContent = isOpen ? `${monthLong(fm)} · faltam ${remaining} dia${remaining > 1 ? 's' : ''}` : `${monthLong(fm)} · mês completo`;
  $('fcBody').innerHTML = `
    <div class="fc-l">${isOpen ? 'Saldo previsto em ' + ddmm(monthEnd(fm)) : 'Saldo no fim do mês'}</div>
    <div class="fc-v">${balNow == null ? '—' : fmt(isOpen ? balNow - avg * remaining : balNow)}</div>
    <div class="fc-s">${isOpen ? `se mantiver ${fmt(avg)}/dia de gastos e não entrar mais dinheiro` : `resultado do mês: ${fmtSigned(got - spent)}`}</div>
    <div class="fc-bar"><i style="width:${elapsed/dim*100}%"></i></div><div class="fc-pl"><span>dia ${elapsed} de ${dim}</span><span>${Math.round(elapsed/dim*100)}% do mês</span></div>
    <div class="fc-rows">
      <div><span>${isOpen ? 'Gasto previsto no mês' : 'Gasto no mês'}</span><b>${fmt(projSpend)}</b></div>
      ${isOpen ? `<div><span>Gasto até agora</span><b>${fmt(spent)}</b></div>` : ''}
      ${cmp != null ? `<div><span>${isOpen ? 'Previsão' : 'Gasto'} vs ${pmName}</span><b class="${cmp >= 0 ? 'bad' : 'good'}">${cmp >= 0 ? '▲' : '▼'} ${Math.abs(cmp).toFixed(0)}%</b></div>` : ''}
    </div>`;
}

/* ---------- Calendário ---------- */
function drawCalendar(base, fm){
  const out = base.filter(t => counted(t) && t.amount < 0 && t.date.startsWith(fm));
  const end = dataEnd(base), dim = +monthEnd(fm).slice(8), by = {}, cnt = {};
  out.forEach(t => { by[t.date] = (by[t.date] || 0) - t.amount; cnt[t.date] = (cnt[t.date] || 0) + 1; });
  const vals = Object.values(by).sort((a, b) => a-b);
  const q = p => vals.length ? vals[Math.min(vals.length-1, Math.floor(p * vals.length))] : 0;
  const th = [q(.2), q(.4), q(.6), q(.8)], level = v => !v ? 0 : 1 + th.filter(x => v > x).length;
  const mix = [0, 14, 30, 48, 68, 90];
  let cells = ['D','S','T','Q','Q','S','S'].map(d => `<div class="cal-h">${d}</div>`).join('') + '<div></div>'.repeat(new Date(fm + '-01T12:00:00').getDay());
  let zero = 0;
  for(let d = 1; d <= dim; d++){
    const ds = `${fm}-${String(d).padStart(2,'0')}`, v = by[ds] || 0, L = level(v), fut = ds > end;
    if(!v && !fut) zero++;
    const tip = `${ddmm(ds)} · ` + (v ? `${fmt(v)} em ${cnt[ds]} gasto${cnt[ds] > 1 ? 's' : ''}` : fut ? 'ainda não chegou' : 'sem gastos');
    cells += `<button class="cal-d ${fut ? 'fut' : ''} ${L >= 4 ? 'hi' : ''} ${dayFilter === ds ? 'sel' : ''}" ${fut ? 'disabled' : ''} data-day="${ds}" style="--m:${mix[L]}%" data-tip="${tip}">${d}</button>`;
  }
  const maxD = Object.entries(by).sort((a, b) => b[1]-a[1])[0];
  $('calHint').textContent = `${monthLong(fm)} · clique num dia para ver os gastos`;
  $('calBody').innerHTML = `<div class="cal">${cells}</div><div class="cal-f"><span>${maxD ? `Dia mais caro: <b>${ddmm(maxD[0])}</b> (${fmt(maxD[1])})` : 'Sem gastos neste mês'}${zero ? ` · ${zero} dia${zero > 1 ? 's' : ''} sem gastos` : ''}</span><span class="cal-leg">Menos ${[1,2,3,4,5].map(l => `<i style="--m:${mix[l]}%"></i>`).join('')} Mais</span></div>`;
}

/* ---------- Limites ---------- */
function drawBudgets(base, fm){
  const BG = S.budgets || {}, cats = S.cats.expense.filter(c => BG[c] > 0);
  if(!cats.length){
    $('budHint').textContent = 'Nenhum limite definido ainda';
    $('budBody').innerHTML = `<div class="bud-empty"><p>Defina um limite mensal por categoria e acompanhe aqui quanto já usou.</p><button class="btn primary" data-editbud>Definir limites</button></div>`;
    return [];
  }
  const out = base.filter(t => counted(t) && t.amount < 0 && t.date.startsWith(fm));
  const end = dataEnd(base), dim = +monthEnd(fm).slice(8), pace = (end.startsWith(fm) ? +end.slice(8) : dim) / dim;
  const R = 21, C = 2 * Math.PI * R, stats = [];
  let tot = 0, totL = 0, over = 0;
  const tiles = cats.map(c => {
    const spent = -sum(out.filter(t => t.cat === c)), lim = BG[c], p = spent / lim;
    tot += spent; totL += lim; if(p >= 1) over++;
    const st = p >= 1 ? 'crit' : p >= .8 ? 'warn' : pace < 1 && p > pace + .12 ? 'pace' : 'ok';
    stats.push({c, p, st});
    const col = st === 'crit' ? 'var(--neg)' : st === 'warn' ? 'var(--warn)' : catColor(c);
    const label = st === 'crit' ? `Estourou ${fmt(spent - lim)}` : st === 'warn' ? `${Math.round(p*100)}% usado` : st === 'pace' ? 'Acima do ritmo do mês' : `Sobram ${fmt(lim - spent)}`;
    const ang = (-90 + pace * 360) * Math.PI / 180, pt = r => `${26 + r*Math.cos(ang)} ${26 + r*Math.sin(ang)}`;
    const tick = pace < 1 ? `<path d="M${pt(R-4)}L${pt(R+4)}" stroke="var(--text-3)" stroke-width="2" stroke-linecap="round"/>` : '';
    return `<button class="bud" data-cat="${esc(c)}" data-tip="O tracinho marca onde você deveria estar hoje"><svg viewBox="0 0 52 52" class="ring"><circle cx="26" cy="26" r="${R}" class="rt"/><circle cx="26" cy="26" r="${R}" class="rv" transform="rotate(-90 26 26)" style="stroke:${col};stroke-dasharray:${Math.min(1, p)*C} ${C}"/>${tick}</svg><span class="bud-p">${Math.round(p*100)}%</span><span class="bud-n">${esc(c)}</span><span class="bud-v">${fmt(spent)} <span class="muted">de ${fmt(lim)}</span></span><span class="bud-s ${st}">${label}</span></button>`;
  });
  $('budHint').textContent = `${monthLong(fm)} · ${fmt(tot)} de ${fmt(totL)} (${pct(tot, totL)})` + (over ? ` · ${over} estourado${over > 1 ? 's' : ''}` : '');
  $('budBody').innerHTML = `<div class="buds">${tiles.join('')}</div>`;
  return stats;
}
async function editBudgets(){
  const base = scoped().filter(counted), ms = months(base);
  const avg = c => ms.length ? -sum(base.filter(t => t.cat === c && t.amount < 0)) / ms.length : 0;
  const rows = S.cats.expense.map(c => { const a = avg(c); return `<div class="rule-row"><span class="sw" style="background:${catColor(c)}"></span><span>${esc(c)}<span class="tag">média de ${fmt(a)}/mês</span></span><input type="number" min="0" step="10" class="bud-in" data-c="${esc(c)}" value="${S.budgets[c] || ''}" placeholder="${a ? 'ex.: ' + Math.ceil(a/50)*50 : 'sem limite'}"></div>`; }).join('');
  const r = await modal({title:'Limites mensais por categoria', html:`<p>Deixe em branco a categoria que não quer acompanhar.</p>${rows}`, buttons:[{label:'Cancelar', value:false}, {label:'Salvar limites', value:true, primary:true}]});
  if(!r.value) return;
  S.budgets = {};
  r.root.querySelectorAll('.bud-in').forEach(i => { const v = parseFloat(i.value); if(v > 0) S.budgets[i.dataset.c] = v; });
  save(); render(); toast('Limites salvos');
}

/* ---------- Resumo do período ---------- */
function drawInsights(c){
  const items = [], add = (color, html) => items.push({color, html});
  const catA = k => `<a data-cat="${esc(k)}">${esc(k)}</a>`;
  if(c.prevOut){
    const d = (c.totOut - c.prevOut) / c.prevOut * 100;
    add(d <= 0 ? 'var(--pos)' : 'var(--neg)', `Você gastou <b>${fmt(c.totOut)}</b>, ${Math.abs(d).toFixed(0)}% ${d <= 0 ? 'a menos' : 'a mais'} ${c.prevLabel.replace('vs ', 'que no ')}.`);
  } else if(c.totOut) add(PAL[0], `Você gastou <b>${fmt(c.totOut)}</b> em ${c.out.length} saídas neste período.`);
  if(c.prevByCat && c.catRows.length){
    const cur = Object.fromEntries(c.catRows);
    const deltas = [...new Set([...Object.keys(cur), ...Object.keys(c.prevByCat)])].map(k => [k, (cur[k] || 0) - (c.prevByCat[k] || 0)]).sort((a, b) => b[1]-a[1]);
    const up = deltas[0], dn = deltas[deltas.length-1];
    if(up && up[1] > 10) add(catColor(up[0]), `${catA(up[0])} foi o que mais subiu: <b>+${fmt(up[1])}</b>.`);
    if(dn && dn[1] < -10) add(catColor(dn[0]), `${catA(dn[0])} caiu <b>${fmt(-dn[1])}</b>.`);
  } else if(c.catRows.length) add(catColor(c.catRows[0][0]), `${catA(c.catRows[0][0])} foi sua maior categoria: <b>${pct(c.catRows[0][1], c.totOut)}</b> das saídas.`);
  if(c.totIn) add(c.net >= 0 ? 'var(--pos)' : 'var(--neg)', c.net >= 0 ? `Você guardou <b>${pct(c.net, c.totIn)}</b> do que entrou (${fmt(c.net)}).` : `Saiu <b>${fmt(-c.net)}</b> a mais do que entrou.`);
  if(c.out.length >= 8){   // dia da semana mais caro
    const perDay = {}; c.out.forEach(t => perDay[t.date] = (perDay[t.date] || 0) - t.amount);
    const ds = Object.keys(perDay).sort(), sumW = Array(7).fill(0), nW = Array(7).fill(0);
    for(let d = ds[0]; d <= ds[ds.length-1]; d = addDays(d, 1)){ const w = new Date(d + 'T12:00:00').getDay(); sumW[w] += perDay[d] || 0; nW[w]++; }
    const avgW = sumW.map((s, i) => nW[i] ? s / nW[i] : 0), w = avgW.indexOf(Math.max(...avgW));
    add(PAL[6], `Você gasta mais ${['aos <b>domingos</b>','às <b>segundas</b>','às <b>terças</b>','às <b>quartas</b>','às <b>quintas</b>','às <b>sextas</b>','aos <b>sábados</b>'][w]}: média de ${fmt(avgW[w])} por dia.`);
  }
  const odd = c.out.filter(t => oddSet.has(t.id)).sort((a, b) => a.amount-b.amount);
  if(odd.length) add('var(--warn)', `<a data-odd>${odd.length} gasto${odd.length > 1 ? 's' : ''} fora do padrão</a>, como ${esc(titleCase(merchant(odd[0])))} (${fmt(-odd[0].amount)}).`);
  (c.budStats || []).filter(b => b.p >= .8).sort((a, b) => b.p-a.p).slice(0, 2).forEach(b =>
    add(b.p >= 1 ? 'var(--neg)' : 'var(--warn)', b.p >= 1 ? `${catA(b.c)} passou do limite do mês (${Math.round(b.p*100)}%).` : `${catA(b.c)} já usou <b>${Math.round(b.p*100)}%</b> do limite do mês.`));
  $('insHint').textContent = c.B ? periodName(c.B) : 'Todo o histórico';
  $('insList').innerHTML = items.slice(0, 6).map(i => `<li style="--c:${i.color}"><span>${i.html}</span></li>`).join('') || '<li style="--c:var(--text-3)"><span>Importe mais extratos para ver comparações.</span></li>';
}
