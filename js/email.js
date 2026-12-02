/* Minhas Finanças · Importar faturas e extratos direto do Gmail
   Segurança:
   - Login pelo próprio Google (OAuth). O app pede só leitura (gmail.readonly) e nunca guarda o token:
     ele vive apenas na memória durante a sincronização e é revogado no final.
   - O código do Google volta na URL (#access_token) e é apagado da barra de endereço na mesma hora.
   - Só são buscados e-mails dos remetentes escolhidos; só os anexos (PDF/OFX/CSV) são baixados.
   - Tudo é processado no aparelho. A Content-Security-Policy da página só permite falar com a API do Gmail. */
'use strict';

const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const LOGIN_SCOPES = 'openid email profile ' + GMAIL_SCOPE;   // nome e e-mail só para mostrar "Olá, Fulano"
const OAUTH_KEY = 'financas.oauth';
const EMAIL_SOURCES = [
  {id:'nubank', name:'Nubank · fatura do cartão', q:'from:todomundo@nubank.com.br subject:fatura', def:true},
  {id:'bb', name:'Banco do Brasil · fatura Ourocard', q:'from:faturaourocard.com.br', def:true},
  {id:'itau', name:'Itaú · fatura do cartão', q:'from:itau.com.br subject:fatura', def:false},
  {id:'inter', name:'Inter · fatura do cartão', q:'(from:inter.co OR from:bancointer.com.br) subject:fatura', def:false},
];
const emailCfg = () => (S.email ||= {clientId:'', sources:Object.fromEntries(EMAIL_SOURCES.map(s => [s.id, s.def])), months:6, lastSync:null, done:[]});
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');
const gmailClientId = () => CONFIG.googleClientId || S.email?.clientId || '';

/* ---------- Link de convite (?g=ID): guarda o ID do Google e limpa a URL ---------- */
let inviteId = null;
(() => {
  const u = new URL(location.href), g = u.searchParams.get('g');
  if(!g) return;
  // No iPhone, o app instalado guarda dados separados do Safari. Então, no Safari, o convite fica no endereço
  // para o ícone da tela de início já abrir com ele; no app instalado, a URL é limpa.
  if(matchMedia('(display-mode: standalone)').matches || navigator.standalone === true){
    u.searchParams.delete('g');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  if(/^[\w-]+\.apps\.googleusercontent\.com$/.test(g)) inviteId = g;
})();
async function applyInvite(){
  if(!inviteId || CONFIG.googleClientId) return;
  const cfg = emailCfg();
  if(cfg.clientId && cfg.clientId !== inviteId){
    const r = await modal({title:'Trocar a conexão do Gmail?', html:'<p>Este link de convite usa outra configuração do Google. Só aceite se veio de alguém em quem você confia.</p>', buttons:[{label:'Manter a atual', value:false}, {label:'Usar o convite', value:true, primary:true}]});
    if(!r.value) return;
  }
  cfg.clientId = inviteId; save();
}

/* ---------- Retorno do login do Google: lê e apaga o token da URL imediatamente ---------- */
let pendingAuth = null;
(() => {
  if(!location.hash.includes('access_token=') && !location.hash.includes('error=')) return;
  const p = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  let saved = null;
  try{ saved = JSON.parse(localStorage.getItem(OAUTH_KEY)); localStorage.removeItem(OAUTH_KEY); }catch(e){}
  const fresh = saved && Date.now() - saved.t < 10 * 60 * 1000;
  if(p.get('error')) pendingAuth = {error:p.get('error')};
  else if(!fresh || !p.get('state') || p.get('state') !== saved.state) pendingAuth = {error:'state'};   // proteção contra CSRF
  else if(!(p.get('scope') || '').includes('gmail.readonly')) pendingAuth = {error:'scope'};
  else pendingAuth = {token:p.get('access_token'), exp:Date.now() + (+p.get('expires_in') || 3600) * 1000};
})();

async function startEmailSync(fromLogin){
  const cfg = emailCfg();
  if(!gmailClientId()) return emailSetup();
  if(fromLogin) cfg.intro = true;   // a tela de login já explica tudo
  if(!cfg.intro){   // primeira vez: explica o que vai acontecer e quais bancos procurar
    if(!await emailPrefs(true)) return;
    cfg.intro = true; save();
  }
  if(!navigator.onLine) return toast('Sem internet agora. Tente de novo quando estiver online.');
  const state = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(OAUTH_KEY, JSON.stringify({state, t:Date.now()}));
  flush().finally(() => {
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id:gmailClientId(), redirect_uri:redirectUri(), response_type:'token', scope:LOGIN_SCOPES, state, include_granted_scopes:'false',
      ...(S.profile?.email ? {login_hint:S.profile.email} : {prompt:'select_account'}),
    }));
  });
}

// Chamado depois que o app abre (e depois do PIN, se houver)
async function resumeEmailSync(){
  const a = pendingAuth; pendingAuth = null;
  if(!a) return;
  if(a.error) return toast(a.error === 'access_denied' ? 'Acesso ao Gmail cancelado' : 'Não foi possível confirmar o login do Google. Tente de novo.', 4000);
  await runEmailSync(a.token);
}

async function gmail(token, path){
  const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, {headers:{Authorization:'Bearer ' + token}, cache:'no-store', referrerPolicy:'no-referrer'});
  if(!r.ok) throw new Error('gmail ' + r.status);
  return r.json();
}
const b64 = s => { const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const out = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const MAX_ATTACH = 15e6;   // anexos maiores que 15 MB são ignorados
function attachmentsOf(part, out = []){
  if(part.filename && part.body?.attachmentId && /\.(pdf|ofx|qfx|csv)$/i.test(part.filename) && (part.body.size || 0) <= MAX_ATTACH) out.push({name:part.filename, type:part.mimeType, id:part.body.attachmentId});
  (part.parts || []).forEach(p => attachmentsOf(p, out));
  return out;
}

async function runEmailSync(token){
  const cfg = emailCfg(), done = new Set(cfg.done);
  const srcs = EMAIL_SOURCES.filter(s => cfg.sources[s.id]);
  if(!srcs.length){ revoke(token); return toast('Escolha pelo menos um banco nos ajustes do e-mail'); }
  const since = cfg.lastSync ? addDays(cfg.lastSync, -3) : addDays(isoOf(new Date()), -30 * (cfg.months || 6));
  const q = `(${srcs.map(s => `(${s.q})`).join(' OR ')}) has:attachment after:${since.replace(/-/g, '/')}`;
  toast('Procurando faturas no seu e-mail…', 8000);
  try{   // nome e e-mail da conta (para a saudação e para reconhecer transferências entre suas contas)
    const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {headers:{Authorization:'Bearer ' + token}, cache:'no-store', referrerPolicy:'no-referrer'});
    if(r.ok){ const u = await r.json(); S.profile = {name:u.name || '', given:u.given_name || '', email:u.email || ''}; if(!S.owner && u.name) S.owner = u.name; save(); render(); }
  }catch(e){}
  const files = [], found = []; let skipped = 0;
  try{
    let page = '', msgs = [];
    do{
      const r = await gmail(token, `messages?maxResults=100&q=${encodeURIComponent(q)}${page ? '&pageToken=' + page : ''}`);
      msgs = msgs.concat(r.messages || []); page = r.nextPageToken || '';
    } while(page && msgs.length < 300);
    for(const m of msgs.filter(m => !done.has(m.id))){
      const full = await gmail(token, `messages/${m.id}?format=full`);
      const hdr = n => (full.payload.headers || []).filter(h => h.name.toLowerCase() === n).map(h => h.value).join(' ');
      const subject = hdr('subject');
      // Anti-falsificação: só aceita e-mails que o Gmail confirmou como enviados de verdade pelo domínio do banco
      if(!/\b(dkim=pass|dmarc=pass)/i.test(hdr('authentication-results') + ' ' + hdr('arc-authentication-results'))){ skipped++; done.add(m.id); continue; }
      for(const a of attachmentsOf(full.payload)){
        const data = await gmail(token, `messages/${m.id}/attachments/${a.id}`);
        files.push(new File([b64(data.data)], a.name, {type:a.type || 'application/octet-stream', lastModified:+full.internalDate}));
      }
      found.push({id:m.id, subject, date:new Date(+full.internalDate).toISOString().slice(0, 10)});
    }
  }catch(e){
    console.error(e);
    revoke(token);
    return toast('Não consegui ler o Gmail. Confira os ajustes do e-mail e tente de novo.', 5000);
  }
  revoke(token);   // o token não é mais necessário: revoga já, antes de processar os arquivos
  token = null;
  if(!files.length){
    cfg.lastSync = isoOf(new Date()); save();
    return toast((found.length ? 'Nenhum anexo novo nos e-mails encontrados' : 'Nenhuma fatura nova no e-mail') + (skipped ? ` · ${skipped} e-mail${skipped > 1 ? 's' : ''} ignorado${skipped > 1 ? 's' : ''} por não ter${skipped > 1 ? 'em' : ''} remetente confirmado` : ''), 5000);
  }
  const r = await modal({title:'Encontrei no seu e-mail', html:`<p>${files.length} arquivo${files.length > 1 ? 's' : ''} em ${found.length} e-mail${found.length > 1 ? 's' : ''}. Cada um passa pela conferência antes de entrar.${skipped ? ` ${skipped} e-mail${skipped > 1 ? 's' : ''} sem remetente confirmado ${skipped > 1 ? 'foram ignorados' : 'foi ignorado'}.` : ''}</p>
    <div class="hlist">${found.sort((a, b) => b.date.localeCompare(a.date)).map(f => `<div class="hr two"><span>${esc(f.subject || 'Sem assunto')}</span><span class="muted">${brDate(f.date)}</span></div>`).join('')}</div>`,
    buttons:[{label:'Agora não', value:false}, {label:'Importar', value:true, primary:true}]});
  if(!r.value) return;
  await importFiles(files);
  found.forEach(f => done.add(f.id));
  cfg.done = [...done].slice(-600);
  cfg.lastSync = isoOf(new Date());
  save();
}
function revoke(token){
  if(!token) return;
  fetch('https://oauth2.googleapis.com/revoke', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:'token=' + encodeURIComponent(token), referrerPolicy:'no-referrer'}).catch(() => {});
}

function signOut(){
  openDrawer(false);
  delete S.profile; if(S.email) S.email.intro = false; save(); applyLook(); render();
  toast('Você saiu da conta Google neste app');
}

/* Tela inicial (sem dados): vira uma tela de login quando o Gmail está disponível */
function drawWelcome(){
  const id = !!gmailClientId(), P = S.profile;
  ['wMail', 'wMailNote', 'wOr'].forEach(k => $(k).classList.toggle('hidden', !id));
  $('wImport').classList.toggle('primary', !id);
  $('wTitle').textContent = P ? `Olá, ${P.given || P.name.split(' ')[0] || ''}!` : id ? 'Entre para começar' : 'Minhas Finanças';
  $('wSub').textContent = P
    ? 'Ainda não há faturas novas no seu e-mail. Busque de novo depois que a próxima fatura chegar, ou importe um extrato (OFX ou CSV) do app do seu banco.'
    : id ? 'Entre com sua conta Google e o app traz sozinho as faturas que seus bancos mandam por e-mail. Tudo fica só neste aparelho.'
    : 'Seus extratos e faturas organizados. Tudo fica só neste aparelho: nada é enviado para servidor nenhum.';
  $('wMailT').textContent = P ? 'Buscar faturas de novo' : 'Continuar com Google';
}

/* Convite: link com o ID do Google para amigos só precisarem fazer login */
async function inviteFriends(){
  openDrawer(false);
  const id = gmailClientId(); if(!id) return emailSetup();
  const link = redirectUri() + '?g=' + encodeURIComponent(id);
  const r = await modal({title:'Convidar amigos', html:`
    <p>Mande este link. Quem abrir só precisa tocar em <b>Continuar com Google</b>. Os dados de cada pessoa ficam só no aparelho dela: você não vê nada de ninguém.</p>
    <span class="copy" style="display:flex"><code style="flex:1">${esc(link)}</code><button type="button" class="btn sm" data-copy="${esc(link)}">Copiar</button></span>
    <div class="sec-t">Antes de mandar</div>
    <p>Enquanto o app não passa pela verificação do Google, só e-mails da lista de teste conseguem entrar. Adicione o Gmail do seu amigo em <b>Google Cloud → Google Auth Platform → Público-alvo → Usuários de teste</b> (até 100 pessoas).</p>`,
    buttons:[{label:'Fechar', value:false}, ...(navigator.share ? [{label:'Compartilhar', value:'share', primary:true}] : [])],
    onOpen: root => root.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if(b) navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar', 1500); }); })});
  if(r.value === 'share') navigator.share({title:'Minhas Finanças', text:'Organize seus extratos e faturas. Entre com o Google e pronto:', url:link}).catch(() => {});
}

/* ---------- Configuração (uma vez) ---------- */
async function emailSetup(){
  openDrawer(false);
  if(CONFIG.googleClientId) return emailPrefs(false);
  const cfg = emailCfg(), origin = location.origin, redir = redirectUri();
  const canUse = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const copy = v => `<span class="copy"><code>${esc(v)}</code><button type="button" class="btn sm" data-copy="${esc(v)}">Copiar</button></span>`;
  const r = await modal({title:'Buscar faturas no Gmail', wide:true, html:`
    ${canUse ? '' : '<p class="bad"><b>Abra o app pelo endereço do GitHub Pages (https) para usar esta função.</b></p>'}
    <p>Configuração única e gratuita. Você cria sua própria chave do Google, então nenhum servidor de terceiros participa: seu celular fala direto com o Gmail, só com permissão de leitura.</p>
    <ol class="steps small">
      <li>Abra <b>console.cloud.google.com</b> e crie um projeto (grátis, não precisa de cartão).</li>
      <li>Em <b>APIs e serviços → Biblioteca</b>, ative a <b>Gmail API</b>.</li>
      <li>Em <b>Google Auth Platform</b> (tela de consentimento): tipo <b>Externo</b>, nome "Minhas Finanças". Em <b>Público-alvo</b>, adicione o seu Gmail como <b>usuário de teste</b> e deixe o app em modo <b>Teste</b>.</li>
      <li>Em <b>Clientes → Criar cliente</b>: tipo <b>Aplicativo da Web</b>.<br>Origem JavaScript autorizada: ${copy(origin)}<br>URI de redirecionamento autorizado: ${copy(redir)}</li>
      <li>Cole abaixo o <b>ID do cliente</b> (termina em <code>.apps.googleusercontent.com</code>).</li>
    </ol>
    <label>ID do cliente<input type="text" id="eCid" value="${esc(cfg.clientId)}" placeholder="123456-abc.apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
    <div class="sec-t">Onde procurar</div>
    <div class="kv">${EMAIL_SOURCES.map(s => `<div><span>${esc(s.name)}</span><label class="switch"><input type="checkbox" data-src="${s.id}" ${cfg.sources[s.id] ? 'checked' : ''}><span></span></label></div>`).join('')}</div>
    <label>Na primeira busca, olhar até<select class="sel" id="eMonths" style="display:block;width:100%;margin-top:6px">${[3, 6, 12, 24].map(m => `<option value="${m}" ${cfg.months == m ? 'selected' : ''}>${m} meses atrás</option>`).join('')}</select></label>
    <p class="hint" style="margin-top:12px">Na primeira vez o Google avisa que o app "não foi verificado". É esperado: o app é seu e só você está na lista de teste. Toque em <b>Continuar</b>.</p>`,
    buttons:[{label:'Cancelar', value:false}, ...(cfg.clientId ? [{label:'Desconectar', value:'off', danger:true}] : []), {label:'Salvar', value:true, primary:true}],
    onOpen: root => root.addEventListener('click', e => {
      const b = e.target.closest('[data-copy]'); if(!b) return;
      navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar', 1500); });
    })});
  if(r.value === 'off'){ delete S.email; save(); applyLook(); return toast('Gmail desconectado deste app'); }
  if(!r.value) return;
  const cid = r.root.querySelector('#eCid').value.trim();
  if(cid && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(cid)) return toast('Esse ID do cliente não parece certo');
  cfg.clientId = cid;
  r.root.querySelectorAll('[data-src]').forEach(c => cfg.sources[c.dataset.src] = c.checked);
  cfg.months = +r.root.querySelector('#eMonths').value;
  save(); applyLook();
  if(cid) toastAct('Gmail configurado', 'Convidar amigos', inviteFriends);
}

/* Quando o app já vem com o ID do Google: só escolher os bancos */
async function emailPrefs(first){
  openDrawer(false);
  const cfg = emailCfg();
  const r = await modal({title:first ? 'Buscar faturas no Gmail' : 'Ajustes do e-mail', html:`
    ${first ? `<ol class="steps small"><li>Você entra com sua conta Google e autoriza <b>somente leitura</b>.</li><li>O app procura apenas e-mails dos bancos abaixo e baixa as faturas anexas.</li><li>Tudo é lido aqui no aparelho. O acesso é cancelado assim que a busca termina.</li></ol>
    <p class="hint">Se o Google avisar que o app "não foi verificado", toque em <b>Avançado → Continuar</b>. É um app pessoal, ainda sem a verificação do Google.</p>` : ''}
    <div class="sec-t">Onde procurar</div>
    <div class="kv">${EMAIL_SOURCES.map(s => `<div><span>${esc(s.name)}</span><label class="switch"><input type="checkbox" data-src="${s.id}" ${cfg.sources[s.id] ? 'checked' : ''}><span></span></label></div>`).join('')}</div>
    <label>Na primeira busca, olhar até<select class="sel" id="eMonths" style="display:block;width:100%;margin-top:6px">${[3, 6, 12, 24].map(m => `<option value="${m}" ${cfg.months == m ? 'selected' : ''}>${m} meses atrás</option>`).join('')}</select></label>
    ${!first && cfg.lastSync ? `<p class="hint" style="margin-top:12px">Última busca: ${brDate(cfg.lastSync)}.</p>` : ''}`,
    buttons:[{label:'Cancelar', value:false}, ...(!first && cfg.lastSync ? [{label:'Buscar tudo de novo', value:'reset'}] : []), {label:first ? 'Entrar com Google' : 'Salvar', value:true, primary:true}]});
  if(!r.value) return false;
  r.root.querySelectorAll('[data-src]').forEach(c => cfg.sources[c.dataset.src] = c.checked);
  cfg.months = +r.root.querySelector('#eMonths').value;
  if(r.value === 'reset'){ cfg.lastSync = null; cfg.done = []; toast('A próxima busca vai olhar todo o período escolhido'); }
  save();
  return true;
}

/* ---------- Senha de PDF (ex.: Banco do Brasil = 5 primeiros dígitos do CPF) ---------- */
const pdfKey = name => name.toLowerCase().replace(/\.pdf$/, '').replace(/[\d_\-\s]+/g, ' ').trim();
async function askPdfPassword(name, wrong){
  const bb = /ourocard|banco do brasil|\bbb\b/i.test(name);
  const r = await modal({title:'PDF protegido', html:`
    <p><b>${esc(name)}</b> tem senha.${bb ? ' Na fatura do Banco do Brasil, a senha são os <b>5 primeiros números do seu CPF</b>.' : ''}</p>
    ${wrong ? '<p class="bad">Senha incorreta. Tente de novo.</p>' : ''}
    <label>Senha<input type="password" id="pPw" autocomplete="off" ${bb ? 'inputmode="numeric"' : ''}></label>
    <label class="opt-row" style="margin-top:12px"><span>Lembrar neste aparelho${Vault.key ? '' : ' <span class="muted">(ative o PIN para poder salvar)</span>'}</span><span class="switch"><input type="checkbox" id="pRem" ${Vault.key ? '' : 'disabled'}><span></span></span></label>`,
    buttons:[{label:'Pular', value:false}, {label:'Abrir', value:true, primary:true}],
    onOpen: root => setTimeout(() => root.querySelector('#pPw').focus(), 50)});
  const pw = r.value ? r.root.querySelector('#pPw').value : '';
  if(!pw) return null;
  if(r.root.querySelector('#pRem').checked && Vault.key){ (S.pdfPw ||= {})[pdfKey(name)] = pw; save(); }
  return pw;
}
