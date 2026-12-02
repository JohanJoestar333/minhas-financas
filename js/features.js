/* Minhas Finanças · Metas, notas e tags, retrospectiva do ano */
'use strict';

/* ============================================================
   Metas (caixinhas)
   ============================================================ */
const monthsBetween = (a, b) => (+b.slice(0,4) - +a.slice(0,4)) * 12 + (+b.slice(5,7) - +a.slice(5,7));
const addMonths = (m, n) => { let y = +m.slice(0,4), mm = +m.slice(5,7) + n; y += Math.floor((mm - 1) / 12); mm = ((mm - 1) % 12 + 12) % 12 + 1; return `${y}-${String(mm).padStart(2,'0')}`; };
function goalStats(g){
  const t = isoOf(new Date()), hist = g.hist || [], saved = sum(hist, h => h.v), reg = hist.filter(h => !h.init);
  const first = reg.map(h => h.d).sort()[0];
  const span = first ? Math.max(30, Math.min(90, daysBetween(first, t) + 1)) : 90;
  const perMonth = Math.max(0, sum(reg.filter(h => h.d >= addDays(t, -90)), h => h.v)) / span * 30;
  const left = Math.max(0, g.target - saved), months = perMonth > 0 ? Math.ceil(left / perMonth) : null;
  const need = g.deadline ? left / Math.max(1, monthsBetween(t.slice(0,7), g.deadline)) : null;
  return {saved, left, perMonth, eta:months != null ? addMonths(t.slice(0,7), months) : null, need};
}
function drawGoals(){
  const G = S.goals;
  $('goalHint').textContent = G.length ? `${fmt(sum(G, g => goalStats(g).saved))} guardados em ${G.length} meta${G.length > 1 ? 's' : ''}` : 'Guarde dinheiro para o que importa';
  if(!G.length){ $('goalBody').innerHTML = `<div class="bud-empty"><p>Crie uma meta, como uma viagem ou uma reserva de emergência, e veja quando você chega lá.</p><button class="btn primary" data-goal-new>Criar meta</button></div>`; return; }
  const R = 29, C = 2 * Math.PI * R;
  $('goalBody').innerHTML = `<div class="goals">` + G.map((g, i) => {
    const st = goalStats(g), col = PAL[i % 8], p = Math.min(1, st.saved / g.target);
    const line = st.left <= 0 ? '<span class="good">Meta concluída 🎉</span>'
      : g.deadline ? (st.perMonth >= st.need ? `<span class="good">No ritmo</span> para ${monthLabel(g.deadline)}` : `Guarde <b>${fmt(st.need)}</b>/mês até ${monthLabel(g.deadline)}`)
      : st.eta ? `No ritmo atual (${fmt(st.perMonth)}/mês), chega em <b>${monthLabel(st.eta)}</b>` : 'Guarde um valor para ver a previsão';
    return `<div class="goal" data-goal="${g.id}" role="button" tabindex="0">
      <span class="gring"><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="${R}" class="rt"/><circle cx="35" cy="35" r="${R}" class="rv" transform="rotate(-90 35 35)" style="stroke:${col};stroke-dasharray:${p * C} ${C}"/></svg><span>${Math.round(st.saved / g.target * 100)}%</span></span>
      <span class="g-t"><b>${esc(g.name)}</b><span class="g-v">${fmt(st.saved)} <span class="muted">de ${fmt(g.target)}</span></span><span class="g-f">${line}</span></span>
      <button class="g-add" data-goal-add="${g.id}" aria-label="Guardar dinheiro" data-tip="Guardar ou retirar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
  }).join('') + `</div>`;
}
async function editGoal(id){
  const g = id && S.goals.find(x => x.id === id);
  const hist = g ? (g.hist || []).slice().sort((a, b) => b.d.localeCompare(a.d)).slice(0, 40).map(h => `<div class="hr two"><span><span class="muted">${brDate(h.d)}</span> · ${h.init ? 'Valor inicial' : h.v >= 0 ? 'Guardado' : 'Retirado'}</span><span class="a ${h.v >= 0 ? 'pos' : 'bad'}">${fmtSigned(h.v)}</span></div>`).join('') : '';
  const r = await modal({title:g ? esc(g.name) : 'Nova meta', html:`
    <label>Nome<input type="text" id="gName" value="${esc(g?.name || '')}" placeholder="Ex.: Viagem, Reserva de emergência"></label>
    <div class="form2"><label>Valor da meta<input type="number" inputmode="decimal" min="1" step="any" id="gTarget" value="${g?.target || ''}" placeholder="5000"></label>
    <label>Prazo (opcional)<input type="month" id="gDead" value="${g?.deadline || ''}"></label></div>
    ${g ? `<div class="sec-t">Histórico</div><div class="hlist">${hist || '<p class="muted">Nada guardado ainda.</p>'}</div>` : `<label>Já tenho guardado (opcional)<input type="number" inputmode="decimal" min="0" step="any" id="gInit" placeholder="0"></label>`}`,
    buttons:g ? [{label:'Cancelar', value:false}, {label:'Excluir meta', value:'del', danger:true}, {label:'Salvar', value:true, primary:true}] : [{label:'Cancelar', value:false}, {label:'Criar meta', value:true, primary:true}]});
  if(r.value === 'del'){ S.goals = S.goals.filter(x => x !== g); save(); drawGoals(); return toast('Meta excluída'); }
  if(!r.value) return;
  const name = r.root.querySelector('#gName').value.trim(), target = parseFloat(r.root.querySelector('#gTarget').value), dead = r.root.querySelector('#gDead').value || null;
  if(!name || !(target > 0)) return toast('Preencha o nome e o valor da meta');
  if(g) Object.assign(g, {name, target, deadline:dead});
  else {
    const init = parseFloat(r.root.querySelector('#gInit').value);
    S.goals.push({id:Date.now().toString(36), name, target, deadline:dead, hist:init > 0 ? [{d:isoOf(new Date()), v:init, init:true}] : []});
  }
  save(); drawGoals(); toast(g ? 'Meta atualizada' : 'Meta criada');
}
async function addToGoal(id){
  const g = S.goals.find(x => x.id === id); if(!g) return;
  const before = goalStats(g).left;
  const r = await modal({title:esc(g.name), html:`<div class="seg full" id="gMode"><button data-v="1" class="on">Guardar</button><button data-v="-1">Retirar</button></div>
    <label style="display:block;margin-top:14px">Valor<input type="number" inputmode="decimal" min="0.01" step="any" id="gAmt" placeholder="0,00"></label>
    <p class="hint" style="margin-top:8px">Faltam ${fmt(before)} para ${fmt(g.target)}.</p>`,
    buttons:[{label:'Cancelar', value:false}, {label:'Confirmar', value:true, primary:true}],
    onOpen: root => { const s = root.querySelector('#gMode'); s.onclick = e => { const b = e.target.closest('button'); if(!b) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); moveThumb(s); }; requestAnimationFrame(() => moveThumb(s)); }});
  if(!r.value) return;
  const v = parseFloat(r.root.querySelector('#gAmt').value), sign = +r.root.querySelector('#gMode .on').dataset.v;
  if(!(v > 0)) return;
  g.hist.push({d:isoOf(new Date()), v:v * sign});
  save(); drawGoals();
  if(before > 0 && goalStats(g).left <= 0){ confetti(); toast(`Meta "${g.name}" concluída! 🎉`, 4000); }
  else toast(sign > 0 ? `${fmt(v)} guardados` : `${fmt(v)} retirados`);
}
function confetti(){
  if(!S.prefs.anim) return;
  const box = document.createElement('div'); box.className = 'confetti';
  box.innerHTML = Array.from({length:70}, (_, i) => `<i style="--x:${Math.random() * 100}vw;--r:${Math.random() * 720 - 360}deg;--d:${(.9 + Math.random() * 1.4).toFixed(2)}s;--w:${(Math.random() * .5).toFixed(2)}s;background:${PAL[i % 8]}"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 3000);
}

/* ============================================================
   Detalhe do lançamento: nota e tags
   ============================================================ */
const normTag = s => s.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-').slice(0, 30);
async function openTx(id){
  const t = S.tx.find(x => x.id === id); if(!t) return;
  let tags = [...(t.tags || [])];
  const allTags = () => [...new Set(S.tx.flatMap(x => x.tags || []))].filter(x => !tags.includes(x)).sort();
  const sign = t.amount > 0 ? 1 : -1;
  const r = await modal({title:esc(titleCase(merchant(t))), html:`
    <div class="tx-hero"><div class="tx-amt ${t.amount > 0 ? 'pos' : ''}">${fmtSigned(t.amount)}</div><div class="muted">${brDate(t.date)} · ${esc(t.bank)}</div></div>
    <div class="kv"><div><span>No extrato</span><b>${esc([t.type, t.desc].filter(Boolean).join(' · '))}</b></div>
    <div><span>Categoria</span><span class="catpick"><span class="sw" style="background:${catColor(t.cat)}"></span><select id="tCat">${(sign > 0 ? S.cats.income : S.cats.expense).concat(XFER).map(c => `<option ${c === t.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></span></div></div>
    <label>Nota<textarea id="tNote" rows="3" placeholder="Ex.: presente da Ana, dividir com o João">${esc(t.note || '')}</textarea></label>
    <label>Tags<div class="tagbox" id="tTags"></div></label>
    <div class="tag-sug" id="tSug"></div>`,
    buttons:[{label:'Cancelar', value:false}, {label:'Salvar', value:true, primary:true}],
    onOpen: root => {
      const box = root.querySelector('#tTags'), sug = root.querySelector('#tSug');
      const draw = () => {
        box.innerHTML = tags.map(x => `<span class="tg">#${esc(x)}<button type="button" data-rm="${esc(x)}" aria-label="Remover">×</button></span>`).join('') + `<input id="tTagIn" data-noenter placeholder="${tags.length ? '' : 'Digite e aperte Enter'}">`;
        const sg = allTags().slice(0, 12);
        sug.innerHTML = sg.length ? 'Usadas: ' + sg.map(x => `<button type="button" class="tg ghost" data-add="${esc(x)}">#${esc(x)}</button>`).join('') : '';
        const inp = box.querySelector('#tTagIn');
        inp.onkeydown = e => {
          if((e.key === 'Enter' || e.key === ',') && inp.value.trim()){ e.preventDefault(); const v = normTag(inp.value); if(v && !tags.includes(v)) tags.push(v); draw(); box.querySelector('#tTagIn').focus(); }
          else if(e.key === 'Backspace' && !inp.value && tags.length){ tags.pop(); draw(); box.querySelector('#tTagIn').focus(); }
        };
      };
      root.addEventListener('click', e => {
        const rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]');
        if(rm){ tags = tags.filter(x => x !== rm.dataset.rm); draw(); }
        if(add){ tags.push(add.dataset.add); draw(); }
        if(e.target === box) box.querySelector('#tTagIn').focus();
      });
      root.querySelector('#tCat').onchange = e => root.querySelector('.kv .sw').style.background = catColor(e.target.value);
      draw();
    }});
  if(!r.value) return;
  const pending = normTag(r.root.querySelector('#tTagIn')?.value || '');
  if(pending && !tags.includes(pending)) tags.push(pending);
  const note = r.root.querySelector('#tNote').value.trim(), cat = r.root.querySelector('#tCat').value;
  if(note) t.note = note; else delete t.note;
  if(tags.length) t.tags = tags; else delete t.tags;
  if(cat !== t.cat){ t.cat = cat; t.manual = true; }
  save(); render(); toast('Lançamento atualizado');
}

/* ============================================================
   Retrospectiva do ano (estilo "stories")
   ============================================================ */
const yearsWithData = () => [...new Set(S.tx.map(t => t.date.slice(0,4)))].sort();
const WEEKDAYS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
function wrapSlides(y){
  const all = S.tx.filter(t => t.date.startsWith(y) && counted(t)), out = all.filter(t => t.amount < 0);
  if(out.length < 5) return null;
  const totOut = -sum(out), totIn = sum(all.filter(t => t.amount > 0)), ms = months(all);
  const group = (list, key) => { const g = {}; list.forEach(t => { const k = key(t); g[k] ||= {v:0, n:0}; g[k].v -= t.amount; g[k].n++; }); return Object.entries(g); };
  const cats = group(out, t => t.cat).sort((a, b) => b[1].v - a[1].v);
  const fav = group(out, merchant).sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v)[0];
  const big = out.reduce((m, t) => t.amount < m.amount ? t : m);
  const monthly = ms.map(m => [m, -sum(out.filter(t => t.date.startsWith(m)))]);
  const hi = monthly.reduce((a, b) => b[1] > a[1] ? b : a), lo = monthly.reduce((a, b) => b[1] < a[1] ? b : a), mx = hi[1] || 1;
  const perDay = {}; out.forEach(t => perDay[t.date] = (perDay[t.date] || 0) - t.amount);
  const ds = all.map(t => t.date).sort(), sumW = Array(7).fill(0), nW = Array(7).fill(0); let zero = 0;
  for(let d = ds[0]; d <= ds[ds.length-1]; d = addDays(d, 1)){ const w = new Date(d + 'T12:00:00').getDay(); sumW[w] += perDay[d] || 0; nW[w]++; if(!perDay[d]) zero++; }
  const avgW = sumW.map((s, i) => nW[i] ? s / nW[i] : 0), wd = avgW.indexOf(Math.max(...avgW));
  const rec = recurring(S.tx) || [], recYear = sum(rec, x => x.v) * 12;
  const goalsSaved = sum(S.goals, g => goalStats(g).saved), net = totIn - totOut;
  return [
    {k:'Retrospectiva', big:y, sub:`Seu ano em ${all.length} lançamentos e ${ms.length} ${ms.length > 1 ? 'meses' : 'mês'} de extrato. Toque para avançar.`},
    {k:'Seu ano em números', big:fmt(totOut), sub:'saíram das suas contas', rows:[['Entrou', fmt(totIn)], [net >= 0 ? 'Sobrou' : 'Faltou', fmt(Math.abs(net))], ['Taxa de economia', totIn ? pct(Math.max(0, net), totIn) : '—']]},
    {k:'Sua categoria nº 1', big:esc(cats[0][0]), sub:`${fmt(cats[0][1].v)}, ${pct(cats[0][1].v, totOut)} de tudo que você gastou.`, rows:cats.slice(1, 4).map(([c, o], i) => [`${i + 2}. ${esc(c)}`, fmt(o.v)])},
    {k:'Seu lugar favorito', big:esc(titleCase(fav[0])), sub:`Você foi lá ${fav[1].n} vezes e deixou ${fmt(fav[1].v)}.`},
    {k:'A maior compra', big:fmt(-big.amount), sub:`${esc(titleCase(merchant(big)))}, em ${brDate(big.date)}.`},
    {k:'Mês a mês', big:MONTHS_L[+hi[0].slice(5) - 1], sub:`foi o mês mais caro (${fmt(hi[1])}). O mais econômico foi ${MONTHS_L[+lo[0].slice(5) - 1].toLowerCase()} (${fmt(lo[1])}).`,
      bars:monthly.map(([m, v]) => `<span style="--h:${Math.max(4, v / mx * 100)}%" class="${m === hi[0] ? 'on' : ''}"><i></i><small>${MONTHS[+m.slice(5) - 1]}</small></span>`).join('')},
    {k:'Seu dia de gastar', big:WEEKDAYS[wd], sub:`Em média ${fmt(avgW[wd])} nesse dia da semana. E você passou ${zero} dia${zero === 1 ? '' : 's'} sem gastar nada.`},
    rec.length ? {k:'Contas fixas e assinaturas', big:fmt(recYear), sub:`por ano em ${rec.length} cobrança${rec.length > 1 ? 's' : ''} que se repete${rec.length > 1 ? 'm' : ''} todo mês.`, rows:rec.slice(0, 4).map(x => [esc(titleCase(x.m)), fmt(x.v) + '/mês'])} : null,
    S.goals.length ? {k:'Suas metas', big:fmt(goalsSaved), sub:`guardados em ${S.goals.length} meta${S.goals.length > 1 ? 's' : ''}.`, rows:S.goals.slice(0, 4).map(g => [esc(g.name), pct(goalStats(g).saved, g.target)])} : null,
    {k:'Até o ano que vem', big:'Obrigado!', sub:'Tudo isso foi calculado aqui no seu navegador. Seus dados nunca saíram dele.', end:true},
  ].filter(Boolean);
}
let stI = 0, stS = [];
function openWrapped(y = yearsWithData().slice(-1)[0]){
  stS = y && wrapSlides(y);
  if(!stS) return toast('Ainda não há dados suficientes para a retrospectiva');
  openDrawer(false);
  $('story').classList.remove('hidden'); document.body.classList.add('noscroll');
  showSlide(0);
}
function closeStory(){ $('story').classList.add('hidden'); document.body.classList.remove('noscroll'); }
function showSlide(i){
  if(i >= stS.length) return closeStory();
  stI = Math.max(0, i); const s = stS[stI], st = $('story');
  st.style.setProperty('--g1', PAL[(stI * 3) % 8]); st.style.setProperty('--g2', PAL[(stI * 3 + 4) % 8]);
  $('stBars').innerHTML = stS.map((_, j) => `<i class="${j < stI || (s.end && j === stI) ? 'done' : j === stI ? 'cur' : ''}"><b></b></i>`).join('');
  $('stBody').innerHTML = `<div class="st-c"><span class="st-k">${s.k}</span><div class="st-big ${String(s.big).replace(/<[^>]+>/g, '').length > 13 ? 'long' : ''}">${String(s.big).replace(/\//g, '/<wbr>')}</div><p class="st-sub">${s.sub}</p>
    ${s.rows ? `<div class="st-rows">${s.rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>` : ''}
    ${s.bars ? `<div class="st-bars-chart">${s.bars}</div>` : ''}
    ${s.end ? '<div class="st-end"><button class="btn" data-st="again">Ver de novo</button><button class="btn" data-st="close">Fechar</button></div>' : ''}</div>`;
  $('stBars').querySelector('.cur b')?.addEventListener('animationend', () => showSlide(stI + 1), {once:true});
}
$('story').addEventListener('click', e => {
  const b = e.target.closest('[data-st]');
  if(b){ e.stopPropagation(); return b.dataset.st === 'again' ? showSlide(0) : b.dataset.st === 'close' ? closeStory() : showSlide(stI + (b.dataset.st === 'next' ? 1 : -1)); }
});
$('story').addEventListener('pointerdown', e => { if(!e.target.closest('button')) $('story').classList.add('paused'); });
addEventListener('pointerup', () => $('story').classList.remove('paused'));
document.addEventListener('keydown', e => {
  if($('story').classList.contains('hidden')) return;
  if(e.key === 'ArrowRight' || e.key === ' ') showSlide(stI + 1); else if(e.key === 'ArrowLeft') showSlide(stI - 1); else if(e.key === 'Escape') closeStory(); else return;
  e.preventDefault();
});
