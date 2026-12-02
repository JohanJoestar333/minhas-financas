/* Minhas Finanças · Avisos e eventos da página */
'use strict';

/* ---------- Avisos ---------- */
let toastT;
function toast(msg, ms = 2600){ const t = $('toast'); t.classList.remove('act'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
function toastAct(msg, label, fn){ const t = $('toast'), b = document.createElement('button'); t.textContent = msg; b.textContent = label; b.onclick = () => { fn(); t.classList.remove('show', 'act'); }; t.append(b); t.classList.add('show', 'act'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show', 'act'), 6000); }

/* ---------- Eventos ---------- */
$('btnImport').onclick = ACTIONS.import;
$('emptyState').addEventListener('click', e => {
  const w = e.target.closest('[data-w]')?.dataset.w;
  if(w === 'import') ACTIONS.import();
  if(w === 'mail') startEmailSync(true);
  if(w === 'demo'){ const keep = freshState(); S = demoData(); Object.assign(S, {prefs:keep.prefs, email:keep.email, profile:keep.profile, pdfPw:keep.pdfPw}); S.isDemo = true; save(); curMonth = null; render(); revealAll(); }
});
$('btnRealData').onclick = () => { S = freshState(); save(); curMonth = null; applyLook(); render(); toast('Pronto! Agora importe seu primeiro extrato.'); };
$('fileIn').onchange = e => { importFiles([...e.target.files]); e.target.value = ''; };
let dragDepth = 0;
addEventListener('dragenter', e => { if(!e.dataTransfer?.types?.includes('Files')) return; e.preventDefault(); dragDepth++; $('overlay').classList.add('show'); });
addEventListener('dragleave', e => { e.preventDefault(); if(--dragDepth <= 0){ dragDepth = 0; $('overlay').classList.remove('show'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; $('overlay').classList.remove('show'); if(e.dataTransfer.files.length) importFiles([...e.dataTransfer.files]); });

$('bankChips').addEventListener('click', e => { const b = e.target.closest('[data-bank]'); if(!b) return; S.prefs.bank = b.dataset.bank; save(); txLimit = 60; render(); });
document.querySelectorAll('.seg[data-chart]').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.prefs[s.dataset.chart] = b.dataset.v; save(); render(); }));
$('monthSel').onchange = async e => {
  const v = e.target.value, prev = curMonth;
  if(v === 'range'){
    const base = scoped(), end = dataEnd(base), start = base.reduce((m, t) => t.date < m ? t.date : m, end);
    const r = await modal({title:'Escolher período', html:`<p>Mostrar só os lançamentos entre estas datas:</p><div class="radio-row"><label>De<input type="date" id="dFrom" value="${customRange?.from || addDays(end, -13)}" min="${start}" max="${end}"></label><label>Até<input type="date" id="dTo" value="${customRange?.to || end}" min="${start}" max="${end}"></label></div>`, buttons:[{label:'Cancelar', value:false}, {label:'Aplicar', value:true, primary:true}]});
    const f = r.value && r.root.querySelector('#dFrom').value, t = r.value && r.root.querySelector('#dTo').value;
    if(f && t){ customRange = f <= t ? {from:f, to:t} : {from:t, to:f}; curMonth = 'range'; } else curMonth = prev;
  } else curMonth = v;
  txLimit = 60; dayFilter = null; render();
};
$('btnBud').onclick = editBudgets;
document.querySelectorAll('.kpi[data-kpi]').forEach(k => {
  k.insertAdjacentHTML('beforeend', '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>');
  k.addEventListener('click', () => histModal(k.dataset.kpi));
});
/* barra superior: fica translúcida ao rolar e mostra o título pequeno quando o grande sai da tela */
addEventListener('scroll', () => $('top').classList.toggle('scrolled', scrollY > 4), {passive:true});
new IntersectionObserver(([e]) => $('top').classList.toggle('collapsed', !e.isIntersecting && e.boundingClientRect.top < 80 && !$('dash').classList.contains('hidden')), {rootMargin:'-60px 0px 0px 0px'}).observe($('headH'));
/* cartões aparecem suavemente ao entrar na tela */
const revealer = new IntersectionObserver(es => es.forEach(e => { if(!e.isIntersecting) return; const el = e.target; revealer.unobserve(el); el.classList.add('in'); setTimeout(() => el.classList.remove('reveal', 'in'), 800); }), {rootMargin:'0px 0px -40px 0px'});
function revealAll(){ if(!S.prefs.anim || matchMedia('(prefers-reduced-motion: reduce)').matches) return; document.querySelectorAll('.kpi, .card').forEach((el, i) => { el.classList.add('reveal'); el.style.transitionDelay = (i < 6 ? i * 50 : 0) + 'ms'; setTimeout(() => el.style.transitionDelay = '', 1200); revealer.observe(el); }); }
addEventListener('resize', () => document.querySelectorAll('.seg').forEach(moveThumb));
$('topList').addEventListener('click', e => {
  const r = e.target.closest('.toprow'); if(!r) return;
  $('q').value = r.dataset.m; drawTable(); scrollToTx();
});
$('monthTable').addEventListener('click', e => { const r = e.target.closest('tr[data-m]'); if(r){ curMonth = r.dataset.m; txLimit = 60; dayFilter = null; render(); scrollTo({top:0, behavior:'smooth'}); } });
$('recBody').addEventListener('click', e => { const b = e.target.closest('.rec-t'); if(b) openCat(b.dataset.cat); });
$('budBody').addEventListener('click', e => { if(e.target.closest('[data-editbud]')) return editBudgets(); const b = e.target.closest('.bud'); if(b) openCat(b.dataset.cat); });
['catList','incList'].forEach(id => $(id).addEventListener('click', e => { const li = e.target.closest('li[data-cat]'); if(li) openCat(li.dataset.cat); }));
$('insList').addEventListener('click', e => {
  const a = e.target.closest('a'); if(!a) return;
  if(a.dataset.cat) openCat(a.dataset.cat);
  if('odd' in a.dataset){ drawTable(null, null, '__odd'); scrollToTx(); }
});
$('calBody').addEventListener('click', e => {
  const d = e.target.closest('.cal-d'); if(!d || d.disabled) return;
  dayFilter = dayFilter === d.dataset.day ? null : d.dataset.day;
  document.querySelectorAll('.cal-d').forEach(x => x.classList.toggle('sel', x.dataset.day === dayFilter));
  drawTable();
  if(dayFilter) scrollToTx();
});
$('tblChips').addEventListener('click', e => { if(e.target.closest('[data-clear]')){ dayFilter = null; document.querySelectorAll('.cal-d.sel').forEach(x => x.classList.remove('sel')); drawTable(); } });
$('q').oninput = $('catFilter').onchange = () => drawTable();
$('btnMore').onclick = () => { txLimit += 100; drawTable(); };
$('amtMin').oninput = $('amtMax').oninput = () => drawTable();
$('txTable').addEventListener('click', e => { const d = e.target.closest('.tx-d'); if(d) openTx(decodeURIComponent(d.dataset.open)); });
$('goalBody').addEventListener('click', e => {
  const a = e.target.closest('[data-goal-add]'); if(a) return addToGoal(a.dataset.goalAdd);
  if(e.target.closest('[data-goal-new]')) return editGoal();
  const g = e.target.closest('.goal'); if(g) editGoal(g.dataset.goal);
});
$('goalBody').addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.classList.contains('goal')) editGoal(e.target.dataset.goal); });
$('btnGoal').onclick = () => editGoal();
$('btnWrap').onclick = () => openWrapped();
$('btnLock').onclick = () => lockNow();
$('btnMail').onclick = () => startEmailSync();
document.addEventListener('mouseover', e => {   // dica flutuante
  const el = e.target.closest('[data-tip]'), tip = $('tip');
  if(!el){ tip.classList.remove('show'); return; }
  tip.textContent = el.dataset.tip; tip.classList.add('show');
  const r = el.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width/2 - w/2)) + 'px';
  tip.style.top = (r.top - tip.offsetHeight - 6) + 'px';
});
document.addEventListener('scroll', () => $('tip').classList.remove('show'), {passive:true, capture:true});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if(S.prefs.theme === 'system'){ applyLook(); render(); } });
