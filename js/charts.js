/* Minhas Finanças · Gráficos (Chart.js) */
'use strict';

/* ---------- Gráficos ---------- */
const FS = () => ({S:.92, M:1, L:1.1}[S.prefs.fsz] || 1);
function baseOpts(){
  Object.assign(Chart.defaults.font, {family:getComputedStyle(document.body).fontFamily, size:Math.round(12 * FS())});
  Chart.defaults.color = cssVar('--text-2');
  const grid = {display:S.prefs.grid, color:cssVar('--grid'), drawTicks:false};
  return {
    responsive:true, maintainAspectRatio:false, resizeDelay:80, animation: S.prefs.anim ? {duration:750, easing:'easeOutQuart'} : false, hover:{mode:'nearest', intersect:true},
    plugins:{legend:{display:false}, tooltip:{backgroundColor:isDark() ? 'rgba(44,44,46,.96)' : 'rgba(255,255,255,.97)', titleColor:cssVar('--text'), bodyColor:cssVar('--text-2'), footerColor:cssVar('--text'), borderColor:cssVar('--line'), borderWidth:1, padding:12, cornerRadius:14, caretSize:0, caretPadding:8, boxPadding:5, usePointStyle:true, titleFont:{weight:'600'}, bodyFont:{weight:'500'}, footerFont:{weight:'600'}}},
    scales:{x:{grid:{...grid, display:false}, border:{display:false}, ticks:{padding:8, maxRotation:0, autoSkipPadding:14}}, y:{grid:{...grid}, border:{display:false, dash:[3,4]}, ticks:{padding:8, maxTicksLimit:6, callback:v => fmtK(v)}}}
  };
}
const legendBottom = () => ({display:true, position:'bottom', labels:{boxWidth:8, boxHeight:8, usePointStyle:true, pointStyle:'circle', padding:14}});
const cursor = o => { o.onHover = (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; }; };
function mk(id, cfg){
  const ch = charts[id], sig = cfg.type + '|' + (cfg.options.indexAxis || 'x') + '|' + (cfg.plugins || []).map(p => p.id);
  if(ch && ch._sig === sig && S.prefs.anim){
    const old = ch.data.datasets;
    ch.data.labels = cfg.data.labels;
    ch.data.datasets = cfg.data.datasets.map(d => { const o = old.find(x => x.label === d.label); return o ? Object.assign(o, d) : d; });
    ch.options = cfg.options; ch.update(); return;
  }
  ch?.destroy();
  charts[id] = new Chart($(id), cfg); charts[id]._sig = sig;
}
const crosshair = {id:'crosshair', afterDatasetsDraw(ch){
  const a = ch.config.type === 'line' && ch.tooltip?.getActiveElements();
  if(!a || !a.length) return;
  const x = a[0].element.x, {top, bottom} = ch.chartArea, ctx = ch.ctx;
  ctx.save(); ctx.strokeStyle = cssVar('--text-3'); ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
}};
const centerText = {id:'centerText', afterDraw(c, args, o){
  if(!o || !o.text) return;
  const {ctx, chartArea:a} = c, x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2, f = Chart.defaults.font.family;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = cssVar('--text-2'); ctx.font = `12px ${f}`; ctx.fillText(o.label, x, y - 12);
  ctx.fillStyle = cssVar('--text'); ctx.font = `700 20px ${f}`; ctx.fillText(o.text, x, y + 8);
  ctx.restore();
}};
const barValue = {id:'barValue', afterDatasetsDraw(ch, a, opts){
  const i = opts?.index, el = i >= 0 && ch.getDatasetMeta(0).data[i]; if(!el) return;
  const ctx = ch.ctx, txt = fmtK(ch.data.datasets[0].data[i]);
  ctx.save(); ctx.font = `600 ${Math.round(12 * FS())}px ${Chart.defaults.font.family}`;
  const w = ctx.measureText(txt).width + 16, hh = 22, x = el.x - w/2, y = el.y - hh - 6;
  ctx.fillStyle = cssVar('--text'); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, 11) : ctx.rect(x, y, w, hh); ctx.fill();
  ctx.fillStyle = cssVar('--bg'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, el.x, y + hh/2 + .5);
  ctx.restore();
}};
// barras do período em foco na cor de destaque, as outras em tom claro
const focusBars = (keys, focus, col = cssVar('--accent')) => ({backgroundColor:keys.map(k => k === focus ? col : rgba(col, .25)), hoverBackgroundColor:keys.map(k => k === focus ? col : rgba(col, .45))});

function drawCatChart(rows, out){
  const o = baseOpts(), mode = S.prefs.cat, open = i => rows[i] && openCat(rows[i][0]);
  if(mode === 'donut'){
    delete o.scales;
    const tot = sum(rows, r => r[1]);
    Object.assign(o, {cutout:'74%', layout:{padding:6}, onClick:(e, els) => els[0] && open(els[0].index)});
    cursor(o);
    o.plugins.legend = {...legendBottom(), position:'right'};
    o.plugins.tooltip.callbacks = {label: c => ` ${c.label}: ${fmt(c.raw)} (${pct(c.raw, tot)})`};
    o.plugins.centerText = {label:'Total', text:fmt(tot)};
    mk('chCat', {type:'doughnut', plugins:[centerText], data:{labels:rows.map(r => r[0]), datasets:[{data:rows.map(r => r[1]), backgroundColor:rows.map(r => catColor(r[0])), borderColor:cssVar('--surface'), borderWidth:3, borderRadius:6, spacing:1, hoverOffset:10}]}, options:o});
  } else if(mode === 'daily'){
    const days = [...new Set(out.map(t => t.date))].sort(), cats = rows.map(r => r[0]);
    o.scales.x.stacked = o.scales.y.stacked = true;
    o.scales.x.grid.display = false;
    o.plugins.legend = legendBottom();
    o.interaction = {mode:'index', intersect:false};
    o.onClick = (e, els) => els[0] && openCat(cats[els[0].datasetIndex]);
    o.plugins.tooltip.filter = i => i.raw > 0;
    o.plugins.tooltip.callbacks = {title: i => brDate(days[i[0].dataIndex]), label: c => ` ${c.dataset.label}: ${fmt(c.raw)}`, footer: i => 'Total do dia: ' + fmt(sum(i, x => x.raw))};
    mk('chCat', {type:'bar', data:{labels:days.map(ddmm), datasets:cats.map(c => ({label:c, data:days.map(d => -sum(out.filter(t => t.date === d && t.cat === c))), backgroundColor:catColor(c), borderColor:cssVar('--surface'), borderWidth:1, borderRadius:5, borderSkipped:false, maxBarThickness:24}))}, options:o});
  } else {
    o.onClick = (e, els) => els[0] && open(els[0].index);
    cursor(o);
    o.indexAxis = 'y';
    o.scales.y.grid.display = false;
    o.scales.x.ticks.callback = v => fmtK(v);
    // Mostra o nome de todas as categorias (o padrão do eixo pulava uma sim, uma não)
    o.scales.y.ticks = {...o.scales.y.ticks, autoSkip:false, maxTicksLimit:undefined, callback(v){ return this.getLabelForValue(v); }};
    o.plugins.tooltip.callbacks = {label: c => ' ' + fmt(c.raw)};
    mk('chCat', {type:'bar', data:{labels:rows.map(r => r[0]), datasets:[{data:rows.map(r => r[1]), backgroundColor:rows.map(r => catColor(r[0])), borderRadius:10, borderSkipped:false, maxBarThickness:18}]}, options:o});
  }
}

function drawBalChart(ser, live, bl){
  const o = baseOpts(), mode = S.prefs.bal, acc = cssVar('--accent');
  o.interaction = {mode:'index', intersect:false};
  o.scales.x.grid.display = false;
  if(mode === 'flow'){
    $('balHint').textContent = 'Entradas menos saídas de cada dia';
    const days = [...new Set(live.map(t => t.date))].sort(), net = days.map(d => sum(live.filter(t => t.date === d)));
    o.plugins.tooltip.callbacks = {title: i => brDate(days[i[0].dataIndex]), label: c => (c.raw >= 0 ? ' Sobrou ' : ' Faltou ') + fmt(Math.abs(c.raw))};
    o.plugins.tooltip.displayColors = false;
    mk('chBal', {type:'bar', data:{labels:days.map(ddmm), datasets:[{data:net, backgroundColor:net.map(v => v >= 0 ? acc : cssVar('--neg')), borderRadius:6, borderSkipped:false, maxBarThickness:18}]}, options:o});
    return;
  }
  const multi = bl.length > 1, area = mode === 'area', tension = .35;
  $('balHint').textContent = multi ? (area ? 'Saldo somado, empilhado por banco' : 'Saldo de cada banco no fim do dia') : 'Saldo no fim de cada dia';
  const line = {borderWidth:2.5, pointRadius:0, pointHoverRadius:6, pointHoverBorderWidth:2, pointHoverBorderColor:cssVar('--surface'), tension, cubicInterpolationMode:'monotone', spanGaps:true};
  let datasets;
  if(multi){
    datasets = bl.map(b => ({...line, label:b, data:ser.per[b], borderColor:bankColor(b), pointHoverBackgroundColor:bankColor(b), backgroundColor:area ? rgba(bankColor(b), .3) : bankColor(b), fill:area ? 'stack' : false}));
    if(area) o.scales.y.stacked = true;
    o.plugins.legend = legendBottom();
    o.plugins.tooltip.callbacks = {label: c => ` ${c.dataset.label}: ${fmt(c.raw ?? 0)}`, footer: i => 'Total: ' + fmt(sum(i, x => x.raw || 0))};
  } else {
    const grad = ctx => { const a = ctx.chart.chartArea; if(!a) return rgba(acc, .15); const g = ctx.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, rgba(acc, .25)); g.addColorStop(1, rgba(acc, 0)); return g; };
    datasets = [{...line, label:'Saldo', data:ser.total, borderColor:acc, pointHoverBackgroundColor:acc, backgroundColor:area ? grad : acc, fill:area ? 'origin' : false}];
    o.plugins.tooltip.callbacks = {label: c => ' Saldo: ' + fmt(c.raw)};
    o.plugins.tooltip.displayColors = false;
  }
  mk('chBal', {type:'line', data:{labels:ser.dates.map(ddmm), datasets}, options:o});
}

function drawTop(out){
  const g = {};
  for(const t of out){ const m = merchant(t); g[m] ||= {v:0, n:0, cat:t.cat}; g[m].v -= t.amount; g[m].n++; }
  const top = Object.entries(g).sort((a, b) => b[1].v-a[1].v).slice(0, 8);
  if(!top.length){ $('topList').innerHTML = '<div class="empty">Sem saídas no período</div>'; return; }
  const max = top[0][1].v;
  $('topList').innerHTML = `<table>` + top.map(([m, o], i) => `<tr class="toprow" data-m="${esc(m)}" title="Ver todos os lançamentos daqui"><td class="num muted" style="width:24px;padding-right:6px;vertical-align:top">${i+1}</td><td>${esc(titleCase(m))}<span class="tag">${o.n}× · ${esc(o.cat)}</span><span class="bar-in" style="width:${Math.max(4, o.v/max*100)}%;background:${catColor(o.cat)}"></span></td><td class="num">${fmt(o.v)}</td></tr>`).join('') + `</table>`;
}

function drawMonths(list){
  const ms = months(list), o = baseOpts(), mode = S.prefs.mon;
  const outOf = m => -sum(list.filter(t => t.date.startsWith(m) && t.amount < 0)), inOf = m => sum(list.filter(t => t.date.startsWith(m) && t.amount > 0));
  o.scales.x.grid.display = false;
  o.interaction = {mode:'nearest', intersect:true};
  o.plugins.legend = legendBottom();
  o.plugins.tooltip.callbacks = {title: i => i[0] ? monthLong(ms[i[0].dataIndex]) : '', label: c => ` ${c.dataset.label}: ${fmt(c.raw || 0)}`};
  if(mode === 'tot'){
    const out = ms.map(outOf), fm = ms.includes(curMonth) ? curMonth : ms[ms.length-1];
    $('monHint').textContent = `Total gasto por mês · média de ${fmt(out.length ? sum(out, v => v) / out.length : 0)}`;
    o.layout = {padding:{top:32}};
    o.plugins.legend = {display:false};
    o.plugins.tooltip.displayColors = false;
    o.plugins.barValue = {index:ms.indexOf(fm)};
    o.onClick = (e, els) => { if(els[0]){ curMonth = ms[els[0].index]; txLimit = 60; dayFilter = null; render(); } };
    cursor(o);
    mk('chMonth', {type:'bar', plugins:[barValue], data:{labels:ms.map(monthLabel), datasets:[{label:'Saídas', data:out, ...focusBars(ms, fm), borderRadius:12, borderSkipped:false, maxBarThickness:48}]}, options:o});
  } else if(mode === 'io'){
    $('monHint').textContent = 'Quanto entrou e quanto saiu em cada mês';
    mk('chMonth', {type:'bar', data:{labels:ms.map(monthLabel), datasets:[
      {label:'Entradas', data:ms.map(inOf), backgroundColor:PAL[0], borderRadius:8, borderSkipped:false, maxBarThickness:32},
      {label:'Saídas', data:ms.map(outOf), backgroundColor:PAL[3], borderRadius:8, borderSkipped:false, maxBarThickness:32}]}, options:o});
  } else {
    const stack = mode === 'stack', data = {};
    $('monHint').textContent = stack ? 'Saídas de cada mês, divididas por categoria' : 'Cada categoria lado a lado, mês a mês';
    for(const t of list){ if(t.amount >= 0) continue; const m = t.date.slice(0,7); data[m] ||= {}; data[m][t.cat] = (data[m][t.cat] || 0) - t.amount; }
    const used = S.cats.expense.filter(c => c !== 'Outros').concat('Outros').filter(c => ms.some(m => data[m]?.[c]));
    o.scales.x.stacked = o.scales.y.stacked = stack;
    mk('chMonth', {type:'bar', data:{labels:ms.map(monthLabel), datasets:used.map(c => ({label:c, data:ms.map(m => data[m]?.[c] || 0), backgroundColor:catColor(c), borderColor:cssVar('--surface'), borderWidth:stack ? 2 : 0, borderRadius:stack ? 6 : 6, borderSkipped:false, maxBarThickness:stack ? 48 : 14}))}, options:o});
  }
  // tabela de comparação
  const rows = ms.map(m => ({m, i:inOf(m), s:outOf(m)})).reverse();
  $('monthTable').innerHTML = `<thead><tr><th>Mês</th><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">vs anterior</th></tr></thead><tbody>` +
    rows.map((r, idx) => { const prev = rows[idx+1]; return `<tr data-m="${r.m}" class="${r.m === curMonth ? 'cur' : ''}" title="Ver este mês"><td>${monthLong(r.m)}</td><td class="num pos">${fmt(r.i)}</td><td class="num">${fmt(r.s)}</td><td class="num">${prev && prev.s > 0 ? delta(r.s, prev.s, true) : '<span class="muted">—</span>'}</td></tr>`; }).join('') + '</tbody>' +
    (rows.length < 2 ? `<tfoot><tr><td colspan="4" class="muted" style="font-size:.857rem;border:0;padding-top:12px">A comparação aparece quando você importar o extrato do próximo mês.</td></tr></tfoot>` : '');
}
