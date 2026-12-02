/* Minhas Finanças · Histórico dos totais, detalhe da categoria, tabela de lançamentos e modal */
'use strict';

/* ---------- Histórico detalhado dos KPIs ---------- */
function histModal(kind){
  const all = scoped(), base = all.filter(counted), B = periodBounds(all), PB = prevBounds(B);
  const inP = base.filter(t => within(t.date, B)), ms = months(base), fm = focusMonth(B, all);
  const kp = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
  const nothing = '<div class="hr two"><span class="muted">Nada no período</span><span></span></div>';
  const row = t => `<div class="hr click" data-cat="${esc(t.cat)}"><span class="d">${ddmm(t.date)}</span><span>${esc(titleCase(merchant(t)))} <span class="muted">· ${esc(t.cat)}</span>${oddSet.has(t.id) ? ' <span class="odd-tag">⚠</span>' : ''}</span><span class="a ${t.amount > 0 ? 'pos' : ''}">${fmtSigned(t.amount)}</span></div>`;
  const catRows = (list, sign) => {
    const g = {}; list.forEach(t => g[t.cat] = (g[t.cat] || 0) + t.amount * sign);
    const tot = sum(Object.values(g), v => v), r = Object.entries(g).sort((a, b) => b[1]-a[1]), mx = r[0] ? r[0][1] : 1;
    return r.map(([c, v]) => `<div class="hr two click" data-cat="${esc(c)}"><span><span class="sw" style="background:${catColor(c)};margin-right:7px"></span>${esc(c)} <span class="muted">${pct(v, tot)}</span><div class="hbar"><i style="width:${v/mx*100}%;background:${catColor(c)}"></i></div></span><span class="a">${fmt(v)}</span></div>`).join('') || nothing;
  };
  const monthly = f => ms.map(m => sum(base.filter(t => t.date.startsWith(m)), f));
  const barChart = (vals, label) => ({type:'bar', labels:ms.map(monthLabel), datasets:[{label, data:vals, ...focusBars(ms, fm), borderRadius:10, borderSkipped:false, maxBarThickness:42}], tip:fmt});
  let title, kpis, left, right, chart;
  if(kind === 'in' || kind === 'out'){
    const isIn = kind === 'in', sign = isIn ? 1 : -1, pick = t => isIn ? t.amount > 0 : t.amount < 0;
    const l = inP.filter(pick).sort((a, b) => b.date.localeCompare(a.date)), tot = sum(l, t => t.amount * sign);
    const prev = PB ? sum(base.filter(t => within(t.date, PB) && pick(t)), t => t.amount * sign) : 0;
    const bySize = l.slice().sort((a, b) => (b.amount - a.amount) * sign), big = bySize[0];
    title = isIn ? 'Entradas' : 'Saídas';
    kpis = kp('No período', fmt(tot)) + kp(isIn ? 'Entradas' : 'Saídas', l.length) + kp(isIn ? 'Maior entrada' : 'Maior gasto', big ? fmt(Math.abs(big.amount)) : '—') + kp('vs período anterior', prev ? delta(tot, prev, !isIn) : '—');
    chart = barChart(monthly(t => pick(t) ? t.amount * sign : 0), title);
    left = `<h4>${isIn ? 'Por origem' : 'Por categoria'}</h4><div class="hlist">${catRows(l, sign)}</div>`;
    const byBig = histModal.sort === 'big';
    right = `<h4>Lançamentos <span class="seg" id="histSort"><button data-v="date" class="${byBig ? '' : 'on'}">Recentes</button><button data-v="big" class="${byBig ? 'on' : ''}">Maiores</button></span></h4><div class="hlist">${(byBig ? bySize : l).slice(0, 80).map(row).join('') || nothing}</div>`;
  } else if(kind === 'net'){
    const inc = monthly(t => Math.max(0, t.amount)), out = monthly(t => Math.max(0, -t.amount)), net = inc.map((v, i) => v - out[i]);
    const n = sum(inP), ti = sum(inP.filter(t => t.amount > 0));
    const best = net.length ? ms[net.indexOf(Math.max(...net))] : null, worst = net.length ? ms[net.indexOf(Math.min(...net))] : null;
    title = 'Resultado';
    kpis = kp('Resultado no período', `<span class="${n >= 0 ? 'pos' : 'bad'}">${fmtSigned(n)}</span>`) + kp('Taxa de economia', ti ? pct(Math.max(0, n), ti) : '—') + kp('Melhor mês', best ? monthLabel(best) : '—') + kp('Pior mês', worst ? monthLabel(worst) : '—');
    const pos = cssVar('--pos'), neg = cssVar('--neg');
    chart = {type:'bar', labels:ms.map(monthLabel), datasets:[{label:'Resultado', data:net, backgroundColor:ms.map((m, i) => { const c = net[i] >= 0 ? pos : neg; return m === fm ? c : rgba(c, .35); }), borderRadius:10, borderSkipped:false, maxBarThickness:42}], tip:fmtSigned};
    left = `<h4>Mês a mês</h4><div class="hlist">${ms.map((m, i) => `<div class="hr two click" data-month="${m}"><span>${monthLong(m)}<div class="muted" style="font-size:.857rem">entrou ${fmt(inc[i])} · saiu ${fmt(out[i])}</div></span><span class="a ${net[i] >= 0 ? 'pos' : 'bad'}">${fmtSigned(net[i])}</span></div>`).reverse().join('')}</div>`;
    right = `<h4>Para onde foi o dinheiro</h4><div class="hlist">${catRows(inP.filter(t => t.amount < 0), -1)}</div>`;
  } else {
    const bl = selBanks().filter(hasBal), ser = balanceSeries(bl, d => within(d, B)), tv = ser.total.map(v => v ?? 0), last = tv.length - 1;
    const mn = last >= 0 ? tv.indexOf(Math.min(...tv)) : -1, mx = last >= 0 ? tv.indexOf(Math.max(...tv)) : -1;
    const at = i => i >= 0 ? `${fmt(tv[i])} <span class="muted" style="font-size:.6em">${ddmm(ser.dates[i])}</span>` : '—';
    title = 'Saldo';
    kpis = kp('Saldo atual', last >= 0 ? fmt(tv[last]) : '—') + kp('Variação no período', last > 0 ? fmtSigned(tv[last] - tv[0]) : '—') + kp('Menor saldo', at(mn)) + kp('Maior saldo', at(mx));
    const acc = cssVar('--accent'), ln = {fill:true, tension:.35, pointRadius:0, pointHoverRadius:4, borderWidth:2};
    chart = {type:'line', labels:ser.dates.map(ddmm), tip:fmt, datasets: bl.length > 1
      ? bl.map(b => ({...ln, label:b, data:ser.per[b], borderColor:bankColor(b), backgroundColor:rgba(bankColor(b), .08)}))
      : [{...ln, label:'Saldo', data:tv, borderColor:acc, backgroundColor:rgba(acc, .1)}]};
    left = `<h4>Por banco</h4><div class="hlist">${bl.map(b => { const v = ser.per[b]?.[ser.per[b].length-1]; return `<div class="hr two"><span><span class="sw" style="background:${bankColor(b)};margin-right:7px"></span>${esc(b)}</span><span class="a">${v == null ? '—' : fmt(v)}</span></div>`; }).join('')}</div>`;
    right = `<h4>Dia a dia</h4><div class="hlist">${ser.dates.map((d, i) => { const dv = i ? tv[i] - tv[i-1] : 0; return `<div class="hr click" data-day="${d}"><span class="d">${ddmm(d)}</span><span>${fmt(tv[i])}</span><span class="a ${dv > 0 ? 'pos' : dv < 0 ? 'bad' : 'muted'}" style="font-weight:500">${dv ? fmtSigned(dv) : '·'}</span></div>`; }).reverse().join('')}</div>`;
  }
  modal({title:`${title} <span class="muted" style="font-weight:400;font-size:.8em">· ${periodName(B)}</span>`, wide:true, buttons:[{label:'Fechar', value:true, primary:true}],
    html:`<div class="dk">${kpis}</div><div style="position:relative;height:200px"><canvas id="chHist"></canvas></div><div class="dcols"><div>${left}</div><div>${right}</div></div>`,
    onOpen:(root, close) => {
      const o = baseOpts(), multi = chart.datasets.length > 1;
      o.scales.x.grid.display = false;
      o.plugins.tooltip.displayColors = multi;
      o.plugins.tooltip.callbacks = {label: c => ' ' + (multi ? c.dataset.label + ': ' : '') + chart.tip(c.raw)};
      if(chart.type === 'line'){ o.interaction = {mode:'index', intersect:false}; if(multi) o.plugins.legend = legendBottom(); }
      else { cursor(o); o.onClick = (e, els) => { if(els[0]){ curMonth = ms[els[0].index]; close(true); render(); setTimeout(() => histModal(kind), 50); } }; }
      charts.hist = new Chart(root.querySelector('#chHist'), {type:chart.type, data:{labels:chart.labels, datasets:chart.datasets}, options:o});
      root.addEventListener('click', e => {
        const sb = e.target.closest('#histSort button');
        if(sb){ histModal.sort = sb.dataset.v; close(true); setTimeout(() => histModal(kind), 50); return; }
        const r = e.target.closest('.hr.click'); if(!r) return;
        close(true);
        if(r.dataset.month){ curMonth = r.dataset.month; render(); }
        else if(r.dataset.day){ dayFilter = r.dataset.day; drawTable(); scrollToTx(); }
        else if(r.dataset.cat) setTimeout(() => openCat(r.dataset.cat), 50);
      });
    }
  }).then(() => { charts.hist?.destroy(); delete charts.hist; });
}

/* ---------- Detalhe da categoria ---------- */
function openCat(cat){
  const all = scoped(), base = all.filter(counted), B = periodBounds(all), inP = base.filter(t => within(t.date, B));
  const isInc = S.cats.income.includes(cat), sign = isInc ? 1 : -1;
  const list = inP.filter(t => t.cat === cat).sort((a, b) => b.date.localeCompare(a.date));
  const tot = sum(list, t => t.amount * sign), totAll = sum(inP.filter(t => isInc ? t.amount > 0 : t.amount < 0), t => t.amount * sign);
  const ms = months(base), serie = ms.map(m => sum(base.filter(t => t.cat === cat && t.date.startsWith(m)), t => t.amount * sign));
  const mer = {}; list.forEach(t => { const m = merchant(t); mer[m] ||= {v:0, n:0}; mer[m].v += t.amount * sign; mer[m].n++; });
  const topM = Object.entries(mer).sort((a, b) => b[1].v-a[1].v).slice(0, 8), col = catColor(cat), fm = focusMonth(B, all);
  const none = '<div class="hr two"><span class="muted">Nada no período</span><span></span></div>';
  modal({title:`<span class="sw" style="background:${col};width:10px;height:10px;margin-right:8px"></span>${esc(cat)}`, wide:true,
    html:`<div class="dk">
      <div><span>No período</span><b>${fmt(tot)}</b></div><div><span>${isInc ? 'Das entradas' : 'Das saídas'}</span><b>${pct(tot, totAll)}</b></div>
      <div><span>${isInc ? 'Entradas' : 'Compras'}</span><b>${list.length}</b></div><div><span>Média por mês</span><b>${fmt(ms.length ? sum(serie, v => v) / ms.length : 0)}</b></div></div>
      <div style="position:relative;height:180px"><canvas id="chDrill"></canvas></div>
      <div class="dcols">
        <div><h4>Onde</h4><div class="hlist">${topM.map(([m, o]) => `<div class="hr two"><span>${esc(titleCase(m))} <span class="muted">${o.n}×</span></span><span class="a">${fmt(o.v)}</span></div>`).join('') || none}</div></div>
        <div><h4>Lançamentos</h4><div class="hlist">${list.slice(0, 40).map(t => `<div class="hr"><span class="d">${ddmm(t.date)}</span><span>${esc(titleCase(merchant(t)))}${oddSet.has(t.id) ? ' <span class="odd-tag">⚠</span>' : ''}</span><span class="a">${fmt(Math.abs(t.amount))}</span></div>`).join('') || none}</div></div>
      </div>`,
    buttons:[{label:'Ver na lista de lançamentos', value:'list'}, {label:'Fechar', value:true, primary:true}],
    onOpen: root => {
      const o = baseOpts();
      o.scales.x.grid.display = false;
      o.plugins.tooltip.callbacks = {title: i => monthLong(ms[i[0].dataIndex]), label: c => ' ' + fmt(c.raw)};
      o.plugins.tooltip.displayColors = false;
      charts.drill = new Chart(root.querySelector('#chDrill'), {type:'bar', data:{labels:ms.map(monthLabel), datasets:[{data:serie, ...focusBars(ms, fm, col), borderRadius:10, borderSkipped:false, maxBarThickness:40}]}, options:o});
    }
  }).then(r => {
    charts.drill?.destroy(); delete charts.drill;
    if(r.value === 'list'){ drawTable(null, null, cat); scrollToTx(); }
  });
}

/* ---------- Tabela de lançamentos ---------- */
const catOptions = (sign, sel) => (sign > 0 ? S.cats.income : S.cats.expense).concat(XFER).map(c => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('') + `<option value="__new">+ Nova categoria…</option>`;
let lastTx = [], lastShowBank = false;
function drawTable(tx, showBank, forceCat){
  if(tx){ lastTx = tx; lastShowBank = showBank; } else { tx = lastTx; showBank = lastShowBank; }
  const q = $('q').value.trim().toUpperCase(), cf = forceCat || $('catFilter').value || 'all';
  const mn = parseFloat($('amtMin').value), mx = parseFloat($('amtMax').value), tags = [...new Set(S.tx.flatMap(t => t.tags || []))].sort();
  $('catFilter').innerHTML = `<option value="all">Todas as categorias</option><option value="__odd">⚠ Fora do padrão</option><option value="__note">Com nota</option><optgroup label="Categorias">` + S.cats.expense.concat(S.cats.income, XFER).map(c => `<option>${esc(c)}</option>`).join('') + '</optgroup>' +
    (tags.length ? `<optgroup label="Tags">${tags.map(x => `<option value="#${esc(x)}">#${esc(x)}</option>`).join('')}</optgroup>` : '');
  $('catFilter').value = cf; if($('catFilter').value !== cf) $('catFilter').value = 'all';
  $('tblChips').innerHTML = dayFilter ? `<button class="tbl-chip" data-clear="day">Dia ${ddmm(dayFilter)} ✕</button>` : '';
  const okCat = t => cf === 'all' || (cf === '__odd' ? oddSet.has(t.id) : cf === '__note' ? !!t.note : cf[0] === '#' ? (t.tags || []).includes(cf.slice(1)) : t.cat === cf);
  const okAmt = t => { const a = Math.abs(t.amount); return (isNaN(mn) || a >= mn) && (isNaN(mx) || a <= mx); };
  const hay = t => (t.type + ' ' + t.desc + ' ' + t.bank + ' ' + (t.note || '') + ' ' + (t.tags || []).map(x => '#' + x).join(' ')).toUpperCase();
  const rows = tx.filter(t => okCat(t) && okAmt(t) && (!dayFilter || t.date === dayFilter) && (!q || hay(t).includes(q)));
  $('btnMore').classList.toggle('hidden', rows.length <= txLimit);
  $('btnMore').textContent = `Mostrar mais (${rows.length - txLimit} restantes)`;
  if(!rows.length){ $('txTable').innerHTML = '<tr><td class="empty">Nenhum lançamento encontrado</td></tr>'; return; }
  const NOTE = '<svg class="nicon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Tem nota"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
  $('txTable').innerHTML = `<thead><tr><th>Data</th><th>Descrição</th>${showBank ? '<th>Conta</th>' : ''}<th>Categoria</th><th class="num">Valor</th></tr></thead><tbody>` +
    rows.slice(0, txLimit).map(t => `<tr class="${t.cat === XFER ? 'excluded' : ''}"><td class="muted num" style="white-space:nowrap">${ddmm(t.date)}</td><td class="tx-d" data-open="${encodeURIComponent(t.id)}"><span class="tx-n">${esc(titleCase(merchant(t)))}</span>${t.note ? NOTE : ''}${(t.tags || []).map(x => `<span class="ttag">#${esc(x)}</span>`).join('')}<span class="tag">${esc(t.type || '')}${t.manual ? (t.type ? ' · ' : '') + 'ajustado por você' : ''}${t.note ? ' · ' + esc(t.note.slice(0, 60)) : ''}${oddSet.has(t.id) ? ' · <span class="odd-tag">⚠ fora do padrão</span>' : ''}</span></td>${showBank ? `<td><span class="bank-tag"><span class="dot" style="background:${bankColor(t.bank)}"></span>${esc(t.bank)}</span></td>` : ''}<td><span class="catpick"><span class="sw" style="background:${catColor(t.cat)}"></span><select data-id="${encodeURIComponent(t.id)}" aria-label="Categoria">${catOptions(t.amount > 0 ? 1 : -1, t.cat)}</select></span></td><td class="num ${t.amount > 0 ? 'pos' : ''}">${fmtSigned(t.amount)}</td></tr>`).join('') + '</tbody>';
}

/* ---------- Modal ---------- */
function modal({title, html, buttons, onOpen, wide}){
  return new Promise(res => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><h2>${title}</h2><div class="body">${html}</div><div class="actions">${buttons.map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''} ${b.danger ? 'danger' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
    document.body.appendChild(bg);
    const root = bg.querySelector('.modal');
    let done = false;
    const close = v => { if(done) return; done = true; document.removeEventListener('keydown', key); res({value:v, root}); bg.remove(); };
    const key = e => { if(e.key === 'Escape') close(buttons[0].value); if(e.key === 'Enter' && e.target.tagName === 'INPUT' && !('noenter' in e.target.dataset)){ const p = buttons.find(b => b.primary); if(p) close(p.value); } };
    document.addEventListener('keydown', key);
    bg.addEventListener('click', e => { if(e.target === bg) close(buttons[0].value); });
    root.querySelectorAll('.actions button').forEach(b => b.onclick = () => close(buttons[+b.dataset.i].value));
    onOpen?.(root, close);
    (root.querySelector('input[type=text],input[type=number]') || root.querySelector('.btn.primary') || root.querySelector('.btn'))?.focus();
  });
}
