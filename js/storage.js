/* Minhas Finanças · Armazenamento (IndexedDB), criptografia com PIN e tela de bloqueio */
'use strict';

/* ============================================================
   Armazenamento: IndexedDB (sem o limite de ~5 MB do localStorage)
   + criptografia opcional com PIN (AES-GCM, chave derivada por PBKDF2)
   ============================================================ */
const DB = {
  p:null,
  open(){ return this.p ||= new Promise((res, rej) => { const r = indexedDB.open('financas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async run(mode, fn){ const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('kv', mode), r = fn(tx.objectStore('kv')); tx.oncomplete = () => res(r.result); tx.onerror = () => rej(tx.error); }); },
  get(k){ return this.run('readonly', s => s.get(k)); },
  set(k, v){ return this.run('readwrite', s => s.put(v, k)); },
  del(k){ return this.run('readwrite', s => s.delete(k)); },
};
const KDF_ITER = 600000;   // PBKDF2-SHA256: valor recomendado pela OWASP
async function deriveKey(secret, salt, iterations){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);
}
const Vault = {
  key:null, salt:null, it:KDF_ITER, mode:'pin',
  ok: !!(window.isSecureContext && window.crypto && crypto.subtle),
  async setPin(secret, mode = 'pin'){ this.salt = crypto.getRandomValues(new Uint8Array(16)); this.it = KDF_ITER; this.mode = mode; this.key = await deriveKey(secret, this.salt, this.it); },
  async seal(obj){ const iv = crypto.getRandomValues(new Uint8Array(12)); return {enc:true, mode:this.mode, it:this.it, salt:this.salt, iv, ct:await crypto.subtle.encrypt({name:'AES-GCM', iv}, this.key, new TextEncoder().encode(JSON.stringify(obj)))}; },
  async unseal(rec, secret){
    const it = rec.it || 250000, key = await deriveKey(secret, rec.salt, it), pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:rec.iv}, key, rec.ct);
    this.key = key; this.salt = rec.salt; this.it = it; this.mode = rec.mode || 'pin';
    return JSON.parse(new TextDecoder().decode(pt));
  },
  async check(pin){ try{ await this.unseal(await DB.get('state'), pin); return true; }catch(e){ return false; } },
};
const UI_KEY = 'financas.ui';
let saveT = null, useLS = false;
function save(){ clearTimeout(saveT); saveT = setTimeout(flush, 120); saveUi(); }
async function flush(){
  clearTimeout(saveT); saveT = null;
  try{
    if(useLS) localStorage.setItem(STORE_KEY, JSON.stringify(S));
    else await DB.set('state', Vault.key ? await Vault.seal(S) : {enc:false, data:S});
  }catch(e){ console.error(e); toast('Não consegui salvar. Exporte um backup pelo menu ☰'); }
}
function saveUi(){   // só aparência, para a tela de bloqueio já abrir no tema certo
  const P = S.prefs;
  try{ localStorage.setItem(UI_KEY, JSON.stringify({theme:P.theme, accent:P.accent, customColor:P.customColor, fsz:P.fsz, chartColors:P.chartColors})); }catch(e){}
}
addEventListener('pagehide', () => { if(saveT) flush(); });

/* ============================================================
   Tela de bloqueio (teclado numérico estilo iOS)
   ============================================================ */
const PIN_LEN = 6;
$('keypad').innerHTML = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['',''],['0',''],['del','']]
  .map(([k, s]) => !k ? '<span></span>' : k === 'del'
    ? '<button data-k="del" class="kdel" aria-label="Apagar"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-6 6M11 9l6 6"/></svg></button>'
    : `<button data-k="${k}"><b>${k}</b><small>${s}</small></button>`).join('');
function pinPad({title, sub, altLabel, onAlt, onPin, mode = 'pin', minLen = 8}){
  return new Promise(resolve => {
    const L = $('lock'), D = $('pinDots'), pass = mode === 'pass';
    let pin = '', busy = false;
    L.classList.toggle('pass', pass); $('passIn').value = '';
    $('lockT').textContent = title; $('lockS').textContent = sub || '';
    $('lockAlt').textContent = altLabel || ''; $('lockAlt').classList.toggle('hidden', !altLabel);
    const dots = () => D.innerHTML = Array.from({length:PIN_LEN}, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('');
    const done = v => { cleanup(); L.classList.add('out'); L._hideT = setTimeout(() => L.classList.add('hidden'), 300); resolve(v); };
    const press = async k => {
      if(busy) return;
      if(k === 'del'){ pin = pin.slice(0, -1); return dots(); }
      if(!/^\d$/.test(k) || pin.length >= PIN_LEN) return;
      pin += k; dots();
      if(pin.length < PIN_LEN) return;
      busy = true; L.classList.add('busy');
      const r = await onPin(pin);
      busy = false; L.classList.remove('busy');
      if(r === false || r == null){ D.classList.remove('shake'); void D.offsetWidth; D.classList.add('shake'); navigator.vibrate?.(60); pin = ''; setTimeout(dots, 350); }
      else done(r);
    };
    const submitPass = async e => {
      e?.preventDefault(); if(busy) return;
      const v = $('passIn').value;
      if(v.length < minLen){ $('lockS').textContent = `Use pelo menos ${minLen} caracteres`; return; }
      busy = true; L.classList.add('busy');
      const r = await onPin(v);
      busy = false; L.classList.remove('busy');
      if(r === false || r == null){ $('passIn').value = ''; $('passBox').classList.remove('shake'); void L.offsetWidth; $('passBox').classList.add('shake'); }
      else done(r);
    };
    const click = e => { const b = e.target.closest('[data-k]'); if(b) press(b.dataset.k); };
    const key = e => {
      if(document.querySelector('.modal-bg')) return;
      if(pass){ if(e.key === 'Escape' && altLabel === 'Cancelar'){ e.preventDefault(); done(null); } return; }
      if(/^\d$/.test(e.key)) press(e.key); else if(e.key === 'Backspace') press('del');
      else if(e.key === 'Escape' && altLabel === 'Cancelar') done(null); else return;
      e.preventDefault(); e.stopPropagation();
    };
    const alt = async () => { const r = await onAlt(); if(r !== undefined) done(r); };
    function cleanup(){ $('keypad').removeEventListener('click', click); document.removeEventListener('keydown', key, true); $('lockAlt').onclick = null; $('passBox').onsubmit = null; }
    $('keypad').addEventListener('click', click); document.addEventListener('keydown', key, true);
    $('lockAlt').onclick = alt; $('passBox').onsubmit = submitPass;
    clearTimeout(L._hideT);   // se outra tela de PIN acabou de fechar, não deixa ela esconder esta
    dots(); L.classList.remove('hidden', 'out');
    if(pass) setTimeout(() => $('passIn').focus(), 50);
  });
}
async function forgotPin(){
  const r = await modal({title:'Esqueceu o PIN?', html:'<p>Seus dados ficam criptografados com o PIN, então não dá para abri-los sem ele. Você pode apagar tudo e começar de novo (e depois restaurar um backup, se tiver).</p>', buttons:[{label:'Voltar', value:false}, {label:'Apagar e recomeçar', value:true, danger:true}]});
  if(!r.value) return undefined;
  await DB.del('state'); location.reload();
}
// Limita tentativas: depois de 5 erros, espera 30 s, 1 min, 2 min… (até 1 h)
const FAIL_KEY = 'financas.fails';
const fails = () => { try{ return JSON.parse(localStorage.getItem(FAIL_KEY)) || {n:0, until:0}; }catch(e){ return {n:0, until:0}; } };
async function unlock(rec){
  document.body.classList.add('locked');
  const mode = rec?.mode || Vault.mode || 'pin', word = mode === 'pass' ? 'senha' : 'PIN';
  const r = await pinPad({title:'Minhas Finanças', sub:mode === 'pass' ? 'Digite sua senha' : 'Digite seu PIN', altLabel:mode === 'pass' ? 'Esqueci a senha' : 'Esqueci o PIN', onAlt:forgotPin, mode, minLen:1,
    onPin: async pin => {
      const f = fails();
      if(Date.now() < f.until){ $('lockS').textContent = `Muitas tentativas. Tente de novo em ${Math.ceil((f.until - Date.now()) / 1000)} s`; return false; }
      let ok;
      try{ ok = rec ? await Vault.unseal(rec, pin) : (await Vault.check(pin)) || false; }catch(e){ ok = false; }
      if(ok){ localStorage.removeItem(FAIL_KEY); return ok; }
      f.n++; if(f.n >= 5) f.until = Date.now() + Math.min(3600e3, 30e3 * 2 ** (f.n - 5));
      localStorage.setItem(FAIL_KEY, JSON.stringify(f));
      $('lockS').textContent = f.n >= 5 ? `${word === 'PIN' ? 'PIN incorreto' : 'Senha incorreta'}. Aguarde ${Math.ceil((f.until - Date.now()) / 1000)} s` : `${word === 'PIN' ? 'PIN incorreto' : 'Senha incorreta'} (${f.n} de 5)`;
      return false;
    }});
  document.body.classList.remove('locked', 'veil');
  return r;
}
async function lockNow(){
  if(!Vault.key || document.body.classList.contains('locked')) return;
  openDrawer(false); await flush(); await unlock(null);
}
async function enablePin(){
  const c = await modal({title:'Como você quer bloquear?', html:`
    <div class="kv"><div><span><b>PIN de 6 números</b><br><small class="muted">Rápido de digitar. Protege bem contra quem pega o celular.</small></span></div>
    <div><span><b>Senha</b> <span class="good">mais segura</span><br><small class="muted">Letras e números, 8+ caracteres. Protege mesmo se alguém copiar os dados do aparelho.</small></span></div></div>`,
    buttons:[{label:'Cancelar', value:false}, {label:'Senha', value:'pass'}, {label:'PIN', value:'pin', primary:true}]});
  if(!c.value) return false;
  const mode = c.value, w = mode === 'pass' ? 'senha' : 'PIN';
  const p1 = await pinPad({title:mode === 'pass' ? 'Criar senha' : 'Criar PIN', sub:mode === 'pass' ? 'Pelo menos 8 caracteres. Misture letras e números.' : `Escolha ${PIN_LEN} números`, mode, altLabel:'Cancelar', onAlt:async () => null,
    onPin:async p => mode === 'pin' && /^(\d)\1+$|^(012345|123456|234567|345678|456789|987654|654321)$/.test(p) ? ($('lockS').textContent = 'Esse PIN é fácil de adivinhar. Escolha outro.', false) : p});
  if(!p1) return false;
  const p2 = await pinPad({title:mode === 'pass' ? 'Confirme a senha' : 'Confirme o PIN', sub:`Digite ${mode === 'pass' ? 'a mesma senha' : 'o mesmo PIN'} de novo`, mode, altLabel:'Cancelar', onAlt:async () => null, onPin:async p => p === p1 ? p : false});
  if(!p2) return false;
  await Vault.setPin(p1, mode); await flush();
  toast(`${mode === 'pass' ? 'Senha ativada' : 'PIN ativado'}: seus dados agora ficam criptografados`);
  return true;
}
const askCurrentPin = title => pinPad({title, sub:Vault.mode === 'pass' ? 'Digite a senha atual' : 'Digite o PIN atual', mode:Vault.mode, minLen:1, altLabel:'Cancelar', onAlt:async () => null, onPin:p => Vault.check(p)});
async function disablePin(){
  if(!await askCurrentPin('Desativar PIN')) return;
  Vault.key = null; delete S.pdfPw;   // senhas de PDF só ficam salvas com criptografia
  await flush(); toast('PIN desativado. Senhas de PDF salvas foram apagadas.');
}
async function changePin(){ if(await askCurrentPin('Alterar PIN')) await enablePin(); }
let hiddenAt = 0, lastActive = Date.now();
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastActive = Date.now(); }, {passive:true, capture:true}));
setInterval(() => {   // também bloqueia se o app ficar aberto e parado
  const m = +S.prefs.lockAfter;
  if(Vault.key && m >= 0 && Date.now() - lastActive > (m > 0 ? m : 5) * 60000) lockNow();
}, 20000);
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ if(saveT) flush(); }
  if(!Vault.key) return;
  if(document.hidden){ hiddenAt = Date.now(); document.body.classList.add('veil'); return; }
  const m = +S.prefs.lockAfter;
  if(m >= 0 && Date.now() - hiddenAt >= m * 60000) lockNow(); else document.body.classList.remove('veil');
});

/* ---------- Backup criptografado com senha ---------- */
const toB64 = u8 => btoa(String.fromCharCode(...new Uint8Array(u8)));
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function encryptBackup(obj, password){
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, KDF_ITER);
  const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify(obj)));
  return {app:'minhas-financas', v:1, enc:'AES-GCM', kdf:'PBKDF2-SHA256', it:KDF_ITER, salt:toB64(salt), iv:toB64(iv), ct:toB64(ct)};
}
async function decryptBackup(file, password){
  const key = await deriveKey(password, fromB64(file.salt), file.it);
  const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:fromB64(file.iv)}, key, fromB64(file.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
