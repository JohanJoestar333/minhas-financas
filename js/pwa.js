/* Minhas Finanças · App instalável (PWA): offline, instalação e atualizações */
'use strict';

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installEvt = null, updating = false;

// No iPhone, o seletor de arquivos deixa .ofx/.csv cinza quando há filtro de tipo
if(isIOS) $('fileIn').removeAttribute('accept');

if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if(w.state === 'installed' && navigator.serviceWorker.controller)
          toastAct('Nova versão disponível', 'Atualizar', () => { updating = true; w.postMessage('skipWaiting'); });
      });
    });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(e => console.warn('Service worker não registrado', e));
  // recarrega só quando a pessoa tocou em "Atualizar" (não na primeira instalação)
  navigator.serviceWorker.addEventListener('controllerchange', () => { if(updating){ updating = false; location.reload(); } });
}

// Android / Chrome: o navegador oferece o próprio botão de instalar
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('installRow').classList.remove('hidden'); });
addEventListener('appinstalled', () => { installEvt = null; $('installRow').classList.add('hidden'); toast('App instalado'); });

/* ---------- Tutorial de instalação (primeiro acesso no celular) ---------- */
const GUIDE_KEY = 'financas.installGuide';
const UA = navigator.userAgent;
const iosMajor = () => Math.max(+(UA.match(/OS (\d+)_/) || [])[1] || 0, +(UA.match(/Version\/(\d+)/) || [])[1] || 0);
const isAndroid = /android/i.test(UA), inApp = /FBAN|FBAV|Instagram|Line\/|Twitter|TikTok|Snapchat|GSA\//i.test(UA);
const IC = {
  dots:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>',
  add:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  toggle:'<svg viewBox="0 0 34 20"><rect width="34" height="20" rx="10" fill="#34c759"/><circle cx="24" cy="10" r="8" fill="#fff"/></svg>',
  app:'<img src="icons/apple-touch-icon.png" alt="">',
  menu:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
};
const GUIDES = {
  ios26:[[IC.dots, 'Toque em <b>⋯</b> (três pontinhos) na barra do Safari'], [IC.share, 'Toque em <b>Compartilhar</b>'], [IC.add, 'Role a lista e toque em <b>Adicionar à Tela de Início</b>'], [IC.toggle, 'Deixe <b>Abrir como App Web</b> ligado e toque em <b>Adicionar</b>'], [IC.app, 'Pronto! Abra o <b>Finanças</b> pelo ícone na tela de início']],
  ios:[[IC.share, 'Toque em <b>Compartilhar</b> na barra de baixo do Safari'], [IC.add, 'Role a lista e toque em <b>Adicionar à Tela de Início</b>'], [IC.add, 'Toque em <b>Adicionar</b>, no canto de cima'], [IC.app, 'Pronto! Abra o <b>Finanças</b> pelo ícone na tela de início']],
  chromeios:[[IC.share, 'Toque em <b>Compartilhar</b>, ao lado do endereço'], [IC.add, 'Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>'], [IC.app, 'Pronto! Abra o <b>Finanças</b> pelo ícone na tela de início']],
  android:[[IC.menu, 'Toque em <b>⋮</b>, no canto de cima do navegador'], [IC.add, 'Toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>)'], [IC.app, 'Pronto! Abra o <b>Finanças</b> pelo ícone']],
};
function showInstallGuide(force){
  if(isStandalone() || !location.protocol.startsWith('http') || (!isIOS && !isAndroid && !force)) return false;
  openDrawer(false);
  let variant = isAndroid ? 'android' : /CriOS/.test(UA) ? 'chromeios' : iosMajor() >= 26 ? 'ios26' : 'ios';
  const el = $('guide');
  const draw = () => {
    $('gSteps').innerHTML = GUIDES[variant].map(([ic, t], i) => `<li style="--i:${i}"><span class="g-n">${i + 1}</span><span class="g-ic">${ic}</span><span>${t}</span></li>`).join('');
    $('gAlt').classList.toggle('hidden', !isIOS || variant === 'chromeios');
    $('gAlt').textContent = variant === 'ios26' ? 'Não tem ⋯? Ver o jeito do iOS antigo' : 'Tem ⋯ em vez de Compartilhar? Ver o jeito do iOS 26';
    $('gInstall').classList.toggle('hidden', !installEvt);
    $('gOpenSafari').classList.toggle('hidden', !isIOS);
    $('gOpenSafari').classList.toggle('warn', inApp);
    $('gTitle').textContent = isIOS ? 'Instale no seu iPhone' : 'Instale no seu celular';
  };
  draw();
  $('gAlt').onclick = () => { variant = variant === 'ios26' ? 'ios' : 'ios26'; draw(); };
  $('gInstall').onclick = async () => { if(!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; close(); };
  const close = () => { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 300); document.body.classList.remove('noscroll'); try{ localStorage.setItem(GUIDE_KEY, String(Date.now())); }catch(e){} };
  el.querySelectorAll('[data-g=close]').forEach(b => b.onclick = close);
  el.classList.remove('hidden', 'out'); document.body.classList.add('noscroll');
  return true;
}
const installApp = () => showInstallGuide(true) || modal({title:'Instalar o app', html:'<p>No navegador do celular, abra este endereço e escolha <b>Adicionar à Tela de Início</b> (iPhone) ou <b>Instalar app</b> (Android). No computador, use o ícone de instalar na barra de endereço do Chrome ou Edge.</p>', buttons:[{label:'Entendi', value:true, primary:true}]});
// Primeiro acesso no celular: mostra o tutorial (de novo só depois de 3 dias, se a pessoa dispensar)
function maybeShowInstallHint(){
  if(DEMO) return;   // link de demonstração (portfólio): não interrompe
  let last = 0; try{ last = +localStorage.getItem(GUIDE_KEY) || 0; }catch(e){}
  if(Date.now() - last < 3 * 864e5) return;
  setTimeout(() => { if(!document.querySelector('.modal-bg') && $('lock').classList.contains('hidden')) showInstallGuide(false); }, 900);
}

// Indicador "Offline" na barra superior
const syncOnline = () => $('offTag').classList.toggle('hidden', navigator.onLine);
addEventListener('online', syncOnline); addEventListener('offline', syncOnline);
