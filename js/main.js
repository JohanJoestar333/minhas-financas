/* Minhas Finanças · Inicialização */
'use strict';

/* ---------- Início ---------- */
async function boot(){
  let rec = null;
  try{ rec = await DB.get('state'); }
  catch(e){ console.warn('IndexedDB indisponível; usando localStorage', e); useLS = true; }
  if(!rec){   // migra a versão antiga, que guardava tudo no localStorage
    try{ const old = JSON.parse(localStorage.getItem(STORE_KEY)); if(old?.tx){ rec = {enc:false, data:old}; if(!useLS){ await DB.set('state', rec); localStorage.removeItem(STORE_KEY); } } }catch(e){}
  }
  if(rec?.enc){
    try{ Object.assign(S.prefs, JSON.parse(localStorage.getItem(UI_KEY)) || {}); }catch(e){}
    applyLook();
    S = migrate(await unlock(rec));
  } else S = migrate(rec?.data);
  await applyInvite();
  if(!S.tx.length && DEMO){ const keep = freshState(); S = demoData(); Object.assign(S, {prefs:keep.prefs, email:keep.email, profile:keep.profile, pdfPw:keep.pdfPw}); S.isDemo = true; save(); }
  navigator.storage?.persist?.().catch(() => {});
  applyLook();
  syncOnline();
  maybeShowInstallHint();
  if(!window.pdfjsLib || !window.Chart){
    $('emptyState').classList.remove('hidden');
    $('emptyState').innerHTML = '<h2>Faltam as bibliotecas do app</h2><p>Os gráficos e o leitor de PDF ficam na pasta <code>vendor/</code>. Rode <code>sh scripts/vendor.sh</code> uma vez para baixá-los. Seus dados continuam salvos.</p>';
    return;
  }
  Chart.register(crosshair);
  render();
  revealAll();
  resumeEmailSync();
}
boot();
