/* Minhas Finanças · Regras, menu ☰, aparência e organização dos cartões */
'use strict';

/* ---------- Troca de categoria e regras ---------- */
$('txTable').addEventListener('change', async e => {
  const sel = e.target.closest('select'); if(!sel) return;
  const t = S.tx.find(x => x.id === decodeURIComponent(sel.dataset.id)); if(!t) return;
  const sign = t.amount > 0 ? 1 : -1;
  let cat = sel.value;
  if(cat === '__new' && !(cat = await newCategory(sign))){ sel.value = t.cat; return; }
  t.cat = cat; t.manual = true;
  const m = merchant(t), others = S.tx.filter(x => x !== t && merchant(x) === m && (x.amount > 0 ? 1 : -1) === sign);
  const r = await modal({
    title: 'Lembrar esta escolha?',
    html: `<p>Sempre classificar <b>${esc(titleCase(m))}</b> como <b>${esc(cat)}</b>?</p><p>${others.length ? `Isso também muda ${others.length} outro${others.length > 1 ? 's' : ''} lançamento${others.length > 1 ? 's' : ''} já importado${others.length > 1 ? 's' : ''} e vale para os próximos extratos.` : 'Vale para os próximos extratos também.'}</p>`,
    buttons: [{label:'Só este', value:false}, {label:'Sempre', value:true, primary:true}]
  });
  if(r.value){
    S.rules = S.rules.filter(x => !(x.merchant === m && x.sign === sign));
    S.rules.unshift({merchant:m, cat, sign});
    others.forEach(x => { x.cat = cat; });
  }
  save(); render();
});
async function newCategory(sign){
  const r = await modal({
    title: 'Nova categoria',
    html: `<label>Nome<input type="text" id="mCat" placeholder="Ex.: Lazer, Presentes, Assinaturas"></label>` +
      (sign ? '' : `<div class="radio-row"><label><input type="radio" name="k" value="-1" checked> Gasto</label><label><input type="radio" name="k" value="1"> Entrada</label></div>`),
    buttons: [{label:'Cancelar', value:false}, {label:'Criar', value:true, primary:true}]
  });
  const name = r.value && r.root.querySelector('#mCat').value.trim();
  if(!name) return null;
  const kind = sign || +r.root.querySelector('input[name=k]:checked').value, list = kind > 0 ? S.cats.income : S.cats.expense;
  if(!list.includes(name)) list.splice(list.indexOf(kind > 0 ? 'Outros recebidos' : 'Outros'), 0, name);
  save();
  return name;
}
function showRules(){
  const list = () => S.rules.length ? S.rules.map((r, i) => `<div class="rule-row"><span><b>${esc(titleCase(r.merchant))}</b> → ${esc(r.cat)}</span><button class="btn ghost sm" data-del="${i}">Remover</button></div>`).join('') : '<p>Nenhuma regra ainda. Quando você troca a categoria de um lançamento e escolhe <b>Sempre</b>, a regra aparece aqui.</p>';
  modal({title:'Regras aprendidas', html:`<div id="rl">${list()}</div>`, buttons:[{label:'Fechar', value:true, primary:true}], onOpen: root => root.addEventListener('click', e => {
    const i = e.target.dataset.del; if(i == null) return;
    S.rules.splice(+i, 1);
    S.tx.forEach(t => { if(!t.manual) t.cat = categorize(t); });
    save(); render(); root.querySelector('#rl').innerHTML = list();
  })});
}
function showBanks(){
  const html = banks().map(b => `<div class="rule-row"><span class="bank-tag"><span class="dot" style="background:${bankColor(b)}"></span><b>${esc(b)}</b></span><span class="muted">${S.tx.filter(t => t.bank === b).length} lançamentos</span><button class="btn ghost sm" data-ren="${esc(b)}">Renomear</button><button class="btn ghost sm bad" data-rm="${esc(b)}">Remover</button></div>`).join('') +
    `<div class="sec-t" style="margin-top:18px">Importações</div>` +
    S.imports.slice(-30).reverse().map(i => `<div class="rule-row" style="font-size:.93rem"><span>${esc(i.bank || 'Itaú')} · ${esc(i.file)}<span class="tag">${new Date(i.at).toLocaleString('pt-BR')}${i.period ? ' · período ' + brDate(i.period[0]) + ' a ' + brDate(i.period[1]) : ''} · ${i.added} novos</span></span></div>`).join('');
  modal({title:'Bancos e importações', html, buttons:[{label:'Fechar', value:true, primary:true}], onOpen: (root, close) => root.addEventListener('click', async e => {
    const ren = e.target.dataset.ren, rm = e.target.dataset.rm;
    if(ren){
      close(true);
      const r = await modal({title:`Renomear ${esc(ren)}`, html:`<label>Novo nome<input type="text" id="mN" value="${esc(ren)}"></label><p style="font-size:.857rem">Se o nome já existir, os dois bancos serão unidos.</p>`, buttons:[{label:'Cancelar', value:false}, {label:'Salvar', value:true, primary:true}]});
      const nn = r.value && r.root.querySelector('#mN').value.trim();
      if(!nn || nn === ren) return;
      S.tx.forEach(t => { if(t.bank === ren){ t.bank = nn; if(nn !== 'Itaú' && !t.id.startsWith(nn + '|')) t.id = nn + '|' + (t.id.startsWith(ren + '|') ? t.id.slice(ren.length + 1) : t.id); } });
      S.balances[nn] = Object.assign(S.balances[nn] || {}, S.balances[ren] || {}); delete S.balances[ren];
      S.imports.forEach(i => { if(i.bank === ren) i.bank = nn; });
      if(S.prefs.bank === ren) S.prefs.bank = nn;
      save(); render(); toast('Banco renomeado');
    }
    if(rm){
      close(true);
      const r = await modal({title:`Remover ${esc(rm)}?`, html:`<p>Apaga todos os lançamentos e saldos de <b>${esc(rm)}</b>. Os outros bancos não são afetados.</p>`, buttons:[{label:'Cancelar', value:false}, {label:'Remover', value:true, danger:true}]});
      if(r.value){ S.tx = S.tx.filter(t => t.bank !== rm); delete S.balances[rm]; S.prefs.bank = 'all'; save(); curMonth = null; render(); toast(`${rm} removido`); }
    }
  })});
}

/* ---------- Ações do menu ☰ ---------- */
function download(name, content, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], {type}));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const today = () => new Date().toISOString().slice(0,10);
const ACTIONS = {
  import: () => $('fileIn').click(),
  backup: async () => {
    const r = await modal({title:'Exportar backup', html:`<p>Proteja o arquivo com uma senha. Sem ela, qualquer pessoa que pegar o arquivo consegue ver suas finanças.</p>
      <label>Senha do backup<input type="password" id="bPw" autocomplete="new-password" placeholder="Pelo menos 8 caracteres"></label>
      <label>Confirme a senha<input type="password" id="bPw2" autocomplete="new-password"></label>
      <p class="hint" style="margin-top:10px">Guarde essa senha: sem ela o backup não abre.</p>`,
      buttons:[{label:'Cancelar', value:false}, {label:'Sem senha', value:'plain'}, {label:'Exportar protegido', value:true, primary:true}]});
    if(!r.value) return;
    const data = {...S, pdfPw:undefined};   // senhas de PDF nunca vão para o backup
    if(r.value === 'plain'){
      const ok = await modal({title:'Exportar sem senha?', html:'<p>O arquivo fica legível para qualquer pessoa. Prefira proteger com senha.</p>', buttons:[{label:'Voltar', value:false}, {label:'Exportar mesmo assim', value:true, danger:true}]});
      if(ok.value) download(`financas-backup-${today()}.json`, JSON.stringify(data, null, 1), 'application/json');
      return;
    }
    const pw = r.root.querySelector('#bPw').value;
    if(pw.length < 8) return toast('Use uma senha com pelo menos 8 caracteres');
    if(pw !== r.root.querySelector('#bPw2').value) return toast('As senhas não são iguais');
    toast('Criptografando…');
    download(`financas-backup-${today()}.json`, JSON.stringify(await encryptBackup(data, pw)), 'application/json');
    toast('Backup protegido exportado');
  },
  restore: () => $('backupIn').click(),
  csv: () => {
    const cell = v => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [['data','banco','tipo','descricao','categoria','valor'].join(';')].concat(S.tx.map(t => [brDate(t.date), t.bank, t.type, t.desc, t.cat, t.amount.toFixed(2).replace('.', ',')].map(cell).join(';')));
    download(`lancamentos-${today()}.csv`, '﻿' + lines.join('\n'), 'text/csv');
  },
  print: () => setTimeout(() => window.print(), 300),
  budgets: editBudgets,
  newcat: async () => { const n = await newCategory(0); if(n){ toast(`Categoria "${n}" criada`); render(); } },
  rules: showRules,
  banks: showBanks,
  wrapped: () => openWrapped(),
  email: () => startEmailSync(),
  invite: () => inviteFriends(),
  signout: () => signOut(),
  emailsetup: () => emailSetup(),
  install: () => installApp(),
  changepin: () => changePin(),
  lock: () => lockNow(),
  layout: () => { S.prefs.layout = null; save(); applyLayout(); resizeCharts(); toast('Tamanho e ordem restaurados'); },
  wipe: async () => {
    const r = await modal({title:'Apagar tudo?', html:'<p>Isso remove <b>todos</b> os lançamentos, saldos, regras e categorias deste app. Exporte um backup antes se quiser guardar.</p>', buttons:[{label:'Cancelar', value:false}, {label:'Apagar tudo', value:true, danger:true}]});
    if(!r.value) return;
    const prefs = S.prefs;
    Vault.key = null;
    S = blank(); S.prefs = prefs; save(); curMonth = null; applyLook(); render();
    toast('Dados apagados');
  },
};
$('backupIn').onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  e.target.value = '';
  if(f.size > 50e6) return toast('Arquivo grande demais para ser um backup');
  let d;
  try{ d = JSON.parse(await f.text()); }catch(_){ return toast('Esse arquivo não parece um backup deste app'); }
  if(d && d.app === 'minhas-financas' && d.ct){
    for(let tries = 0; ; tries++){
      const r = await modal({title:'Backup protegido', html:`${tries ? '<p class="bad">Senha incorreta.</p>' : ''}<label>Senha do backup<input type="password" id="rPw" autocomplete="off"></label>`, buttons:[{label:'Cancelar', value:false}, {label:'Abrir', value:true, primary:true}], onOpen: root => setTimeout(() => root.querySelector('#rPw').focus(), 50)});
      if(!r.value) return;
      try{ d = await decryptBackup(d, r.root.querySelector('#rPw').value); break; }catch(_){ await new Promise(res => setTimeout(res, 800 * (tries + 1))); }
    }
  }
  if(!d || !Array.isArray(d.tx)) return toast('Esse arquivo não parece um backup deste app');
  const ok = await modal({title:'Restaurar backup?', html:`<p>Isso substitui os dados atuais por <b>${d.tx.length}</b> lançamentos do backup.</p>`, buttons:[{label:'Cancelar', value:false}, {label:'Restaurar', value:true, primary:true}]});
  if(!ok.value) return;
  const prefs = S.prefs; S = migrate(d); S.prefs = Object.assign(prefs, {layout:S.prefs.layout, hidden:S.prefs.hidden});
  save(); curMonth = null; applyLook(); render(); toast(`Backup restaurado: ${S.tx.length} lançamentos`);
};

/* ---------- Aparência ---------- */
function applyLook(){
  const P = S.prefs, root = document.documentElement, dark = isDark();
  root.dataset.theme = dark ? 'dark' : 'light';
  const [h, s, l] = hexToHsl(P.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(P.customColor) ? P.customColor : (ACCENTS[P.accent] || ACCENTS.azul)[1]);
  const acc = hslToHex(h, s, dark ? Math.max(l, 60) : Math.min(l, 50));   // contraste ok nos dois temas
  root.style.setProperty('--accent', acc);
  root.style.setProperty('--accent-soft', rgba(acc, dark ? .18 : .1));
  root.style.setProperty('--on-accent', lum(acc) > .4 ? '#111' : '#fff');
  root.style.setProperty('--fs', FS());
  PAL = chartPalette(acc, dark);
  document.body.classList.toggle('compact', P.density === 'compact');
  $('btnLock').classList.toggle('hidden', !Vault.key);
  $('btnMail').classList.toggle('hidden', !gmailClientId());
  $('wMail').classList.toggle('hidden', !gmailClientId());
  document.body.classList.toggle('noanim', !P.anim);
  document.querySelectorAll('.card[data-key]').forEach(c => c.classList.toggle('hidden', P.hidden.includes(c.dataset.key)));
}
const CARD_NAMES = {ins:'Resumo do período', fc:'Previsão do mês', cat:'Gastos por categoria', sum:'Resumo', bal:'Saldo ao longo do tempo', top:'Onde você mais gasta', mon:'Mês a mês', cmp:'Comparação mensal', cal:'Calendário de gastos', bud:'Limites do mês', goal:'Metas', rec:'Contas fixas e assinaturas', tx:'Lançamentos'};
function buildDrawer(){
  const P = S.prefs;
  $('swatches').innerHTML = Object.entries(ACCENTS).map(([k, [name, c]]) => `<button class="swatch ${P.accent === k ? 'on' : ''}" data-acc="${k}" title="${name}" style="background:${c}"></button>`).join('') +
    (P.accent === 'custom' ? `<button class="swatch on" data-acc="custom" title="Sua cor" style="background:${P.customColor}"></button>` : '') +
    `<label class="swatch custom" title="Escolher qualquer cor"><input type="color" id="pickColor" value="${P.customColor}"></label>`;
  $('palPrev').innerHTML = PAL.map(c => `<i style="background:${c}"></i>`).join('');
  buildOrder();
  $('pinSw').checked = !!Vault.key; $('pinSw').disabled = !Vault.ok;
  document.querySelectorAll('.pin-on').forEach(el => el.classList.toggle('hidden', !Vault.key));
  $('lockAfter').value = P.lockAfter;
  if((isIOS || isAndroid) && !isStandalone() && location.protocol.startsWith('http')) $('installRow').classList.remove('hidden');
  document.querySelector('[data-act="emailsetup"]').textContent = CONFIG.googleClientId ? 'Ajustes do e-mail' : 'Configurar Gmail';
  const P2 = S.profile; $('acctRow').classList.toggle('hidden', !P2);
  if(P2){ $('acctAv').textContent = (P2.given || P2.name || P2.email || '?')[0].toUpperCase(); $('acctName').textContent = P2.name || 'Conta Google'; $('acctMail').textContent = P2.email || ''; }
  $('inviteRow').classList.toggle('hidden', !gmailClientId());
  $('mailFoot').textContent = S.email?.lastSync ? `Última busca: ${brDate(S.email.lastSync)}. Só leitura, direto do seu aparelho para o Gmail.` : 'Importa as faturas que os bancos mandam por e-mail. Só leitura, direto do seu aparelho para o Gmail.';
  $('wrapRow').textContent = 'Retrospectiva ' + (yearsWithData().slice(-1)[0] || 'do ano');
  navigator.storage?.estimate?.().then(e => $('storeInfo').textContent = `${(e.usage / 1048576).toFixed(1)} MB usados`).catch(() => {});
  document.querySelectorAll('#drawer input[data-pref]').forEach(i => i.checked = !!P[i.dataset.pref]);
  syncSegs();
}
const ORD_ICON = {grip:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 9h14M5 15h14"/></svg>', up:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>', down:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'};
function buildOrder(){
  const o = layout().order, n = o.length;
  $('orderList').innerHTML = o.map((k, i) => `<div class="row ord ${S.prefs.hidden.includes(k) ? 'off' : ''}" draggable="true" data-k="${k}"><span class="hd">${ORD_ICON.grip}</span><span class="lbl">${CARD_NAMES[k]}</span><span class="mv"><button data-mv="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${ORD_ICON.up}</button><button data-mv="1" aria-label="Descer" ${i < n-1 ? '' : 'disabled'}>${ORD_ICON.down}</button></span><label class="switch"><input type="checkbox" data-vis="${k}" ${S.prefs.hidden.includes(k) ? '' : 'checked'}><span></span></label></div>`).join('');
}
function moveCard(k, to){   // to = chave de destino ou deslocamento (+1/-1)
  const o = layout().order, i = o.indexOf(k);
  const j = typeof to === 'number' ? i + to : o.indexOf(to);
  if(j < 0 || j >= o.length || i === j) return;
  o.splice(i, 1); o.splice(j, 0, k);
  save(); applyLayout(); buildOrder(); resizeCharts();
}
let ordDrag = null;
$('orderList').addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if(b) moveCard(b.closest('.ord').dataset.k, +b.dataset.mv); });
$('orderList').addEventListener('dragstart', e => { const r = e.target.closest('.ord'); if(!r) return; ordDrag = r.dataset.k; r.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ordDrag); });
$('orderList').addEventListener('dragover', e => { if(!ordDrag) return; e.preventDefault(); const r = e.target.closest('.ord'); document.querySelectorAll('.ord.over').forEach(x => x !== r && x.classList.remove('over')); r?.classList.add('over'); });
$('orderList').addEventListener('drop', e => { e.preventDefault(); const r = e.target.closest('.ord'); if(r && ordDrag) moveCard(ordDrag, r.dataset.k); });
$('orderList').addEventListener('dragend', () => { ordDrag = null; document.querySelectorAll('.ord.drag,.ord.over').forEach(x => x.classList.remove('drag', 'over')); });
function openDrawer(open){
  $('drawer').classList.toggle('open', open); $('drawerBg').classList.toggle('open', open);
  $('drawer').setAttribute('aria-hidden', !open); $('btnMenu').setAttribute('aria-expanded', open);
  if(open){ buildDrawer(); requestAnimationFrame(syncSegs); }
}
const resizeCharts = () => setTimeout(() => Object.values(charts).forEach(c => c.resize()), 60);
const restyle = () => { save(); applyLook(); render(); };
$('btnMenu').onclick = () => openDrawer(true);
$('drawerX').onclick = $('drawerBg').onclick = () => openDrawer(false);
document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('drawer').classList.contains('open')) openDrawer(false); });
$('drawer').addEventListener('click', e => {
  const act = e.target.closest('[data-act]');
  if(act){ openDrawer(false); ACTIONS[act.dataset.act](); return; }
  const sw = e.target.closest('[data-acc]');
  if(sw){ S.prefs.accent = sw.dataset.acc; restyle(); buildDrawer(); return; }
  const sb = e.target.closest('.seg[data-pref] button');
  if(sb){ S.prefs[sb.parentElement.dataset.pref] = sb.dataset.v; restyle(); buildDrawer(); if(sb.parentElement.dataset.pref === 'fsz') resizeCharts(); }
});
$('drawer').addEventListener('change', e => {
  const t = e.target;
  if(t.id === 'pinSw'){ t.checked = !t.checked; openDrawer(false); (Vault.key ? disablePin() : enablePin()).then(() => applyLook()); return; }
  if(t.id === 'lockAfter'){ S.prefs.lockAfter = t.value; save(); return; }
  if(t.dataset.pref){ S.prefs[t.dataset.pref] = t.checked; restyle(); }
  if(t.id === 'pickColor'){ S.prefs.accent = 'custom'; S.prefs.customColor = t.value; restyle(); buildDrawer(); }
  if(t.dataset.vis){
    const h = new Set(S.prefs.hidden); t.checked ? h.delete(t.dataset.vis) : h.add(t.dataset.vis);
    S.prefs.hidden = [...h]; restyle(); buildOrder(); resizeCharts();
  }
});
$('drawer').addEventListener('input', e => {   // prévia ao vivo enquanto arrasta no seletor de cor
  if(e.target.id !== 'pickColor') return;
  S.prefs.accent = 'custom'; S.prefs.customColor = e.target.value;
  clearTimeout(window._ct); window._ct = setTimeout(() => { applyLook(); render(); $('palPrev').innerHTML = PAL.map(c => `<i style="background:${c}"></i>`).join(''); }, 60);
});

/* ---------- Tamanho e ordem dos cartões ---------- */
const SLOTS = [['r0',8],['r0',4],['r1',7],['r1',5],['r2',8],['r2',4],['r3',7],['r3',5],['r4',5],['r4',7],['r5',12],['r6',12],['r7',12]];
const DEFAULT_ORDER = ['ins','fc','cat','sum','bal','top','mon','cmp','cal','bud','goal','rec','tx'];
const ROW_H = {r0:300, r1:380, r2:320, r3:300, r4:300, r5:260, r6:260, r7:640};
const cardEl = k => document.querySelector(`.card[data-key="${k}"]`);
const cardsOf = row => [...document.querySelectorAll(`.card[data-key][data-row="${row}"]`)];
const isHidden = c => S.prefs.hidden.includes(c.dataset.key);
function layout(){
  let L = S.prefs.layout;
  if(!L || L.v !== 2) L = S.prefs.layout = {v:2, spans:{}, heights:{}, order:DEFAULT_ORDER.slice()};
  L.order = L.order.filter(k => DEFAULT_ORDER.includes(k));
  DEFAULT_ORDER.forEach((k, i) => { if(!L.order.includes(k)) L.order.splice(Math.min(i, L.order.length), 0, k); });
  return L;
}
function applyLayout(){
  const L = layout();
  L.order.forEach((k, i) => { const c = cardEl(k); const [row, def] = SLOTS[i]; Object.assign(c.dataset, {slot:i, row, span:def}); c.style.order = i; });
  document.querySelectorAll('.card[data-key]').forEach(c => {
    const row = c.dataset.row, mates = cardsOf(row).filter(o => o !== c && !isHidden(o));
    const rowExp = cardsOf(row).some(o => expanded.has(o.dataset.key) && !isHidden(o)), isExp = expanded.has(c.dataset.key);
    c.style.setProperty('--span', mates.length && !rowExp ? (L.spans['s' + c.dataset.slot] || +c.dataset.span) : 12);
    c.style.setProperty('--h', Math.round((L.heights[row] || ROW_H[row]) * (isExp ? 1.45 : 1)) + 'px');
    c.querySelector('.grip')?.classList.toggle('v', !mates.length);
  });
}
function dragWith(el, onMove, onUp){
  el.addEventListener('pointerdown', e => {
    if(e.button !== 0) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const ctx = onMove.start ? onMove.start(e) : {};
    const move = ev => onMove(ev, ctx), up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); onUp(ctx); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
const ICON = {
  grip:'<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M11 5L5 11M11 9L9 11"/></svg>',
  expand:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
  hide:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
};
document.querySelectorAll('.card[data-key]').forEach(card => {
  card.querySelector('.card-h').insertAdjacentHTML('beforeend', `<div class="cact"><button data-cact="expand" data-tip="Expandir / recolher" aria-label="Expandir">${ICON.expand}</button><button data-cact="hide" data-tip="Ocultar cartão" aria-label="Ocultar">${ICON.hide}</button></div>`);
  // redimensionar pelo canto
  const g = document.createElement('span');
  g.className = 'grip'; g.title = 'Arraste para ajustar o tamanho · duplo clique restaura'; g.innerHTML = ICON.grip;
  card.appendChild(g);
  g.addEventListener('dblclick', () => { const L = layout(), row = card.dataset.row; cardsOf(row).forEach(c => delete L.spans['s' + c.dataset.slot]); delete L.heights[row]; save(); applyLayout(); resizeCharts(); });
  const resize = (ev, c) => {
    const h = Math.round(Math.min(c.defH * 1.4, Math.max(c.defH * .8, c.h0 + ev.clientY - c.y0)));
    c.L.heights[c.row] = h;
    let span = c.span0;
    if(c.partner){
      span = Math.min(c.def + 2, 8, Math.max(c.def - 2, 4, c.span0 + Math.round((ev.clientX - c.x0) / c.unit)));
      c.L.spans['s' + card.dataset.slot] = span; c.L.spans['s' + c.partner.dataset.slot] = 12 - span;
    }
    c.tip.textContent = `${Math.round(h / c.defH * 100)}% altura` + (c.partner ? ` · ${span}/12 largura` : '');
    applyLayout();
  };
  resize.start = e => {
    const L = layout(), row = card.dataset.row, def = +card.dataset.span, grid = card.parentElement;
    const tip = document.createElement('span'); tip.className = 'size-tip'; card.appendChild(tip);
    document.body.classList.add('resizing');
    return {L, row, def, defH:ROW_H[row], tip, x0:e.clientX, y0:e.clientY, span0:L.spans['s' + card.dataset.slot] || def, h0:L.heights[row] || ROW_H[row],
      partner:cardsOf(row).find(c => c !== card && !isHidden(c)), unit:(grid.clientWidth + (parseFloat(getComputedStyle(grid).columnGap) || 12)) / 12};
  };
  dragWith(g, resize, c => { document.body.classList.remove('resizing'); c.tip.remove(); save(); resizeCharts(); });
  // arrastar pelo título para trocar de lugar
  const h3 = card.querySelector('h3');
  h3.title = 'Arraste para trocar este cartão de lugar';
  const drag = (ev, c) => {
    if(innerWidth <= 900) return;
    if(!c.on && Math.hypot(ev.clientX - c.x0, ev.clientY - c.y0) < 6) return;
    if(!c.on){ c.on = true; card.classList.add('dragging'); document.body.classList.add('reordering'); }
    card.style.transform = `translate(${ev.clientX - c.x0}px, ${ev.clientY - c.y0}px)`;
    const el = document.elementsFromPoint(ev.clientX, ev.clientY).map(x => x.closest?.('.card[data-key]')).find(x => x && x !== card);
    if(el !== c.target){ c.target?.classList.remove('drop-target'); c.target = el; el?.classList.add('drop-target'); }
  };
  drag.start = e => ({x0:e.clientX, y0:e.clientY});
  dragWith(h3, drag, c => {
    document.body.classList.remove('reordering');
    if(!c.on) return;
    card.classList.remove('dragging'); card.style.transform = '';
    if(c.target){ c.target.classList.remove('drop-target'); swapCards(card.dataset.key, c.target.dataset.key); }
  });
});
function swapCards(a, b){
  const L = layout(), before = new Map([...document.querySelectorAll('.card[data-key]')].map(c => [c, c.getBoundingClientRect()]));
  const i = L.order.indexOf(a), j = L.order.indexOf(b);
  [L.order[i], L.order[j]] = [L.order[j], L.order[i]];
  save(); applyLayout();
  if(S.prefs.anim) before.forEach((r, c) => {
    const n = c.getBoundingClientRect(), dx = r.left - n.left, dy = r.top - n.top;
    if(Math.abs(dx) > 1 || Math.abs(dy) > 1) c.animate([{transform:`translate(${dx}px, ${dy}px)`}, {transform:'none'}], {duration:300, easing:'ease-out'});
  });
  resizeCharts();
}
document.querySelector('.grid').addEventListener('click', e => {
  const b = e.target.closest('[data-cact]'); if(!b) return;
  const k = b.closest('.card').dataset.key;
  $('tip').classList.remove('show');
  if(b.dataset.cact === 'hide'){
    S.prefs.hidden = [...new Set([...S.prefs.hidden, k])]; expanded.delete(k); save(); applyLook(); applyLayout(); resizeCharts();
    toastAct(`"${CARD_NAMES[k]}" foi ocultado`, 'Desfazer', () => { S.prefs.hidden = S.prefs.hidden.filter(x => x !== k); restyle(); resizeCharts(); });
  } else {
    expanded.has(k) ? expanded.delete(k) : expanded.add(k);
    applyLayout(); resizeCharts();
  }
});
