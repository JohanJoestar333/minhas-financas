/* Minhas Finanças · Dados fictícios para a demonstração */
'use strict';

/* ---------- Dados fictícios para demonstração ---------- */
function demoData(){
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)], val = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
  const D = blank();
  D.owner = 'Alex Demo Souza';
  D.budgets = {'Mercado':600, 'Alimentação fora':650, 'RU/UFSC':120, 'Combustível/Transporte':450, 'Outros':900};
  D.prefs = S ? S.prefs : D.prefs;
  S = D;   // categorize() lê S
  const raw = [], add = (bank, date, type, desc, amount) => raw.push({bank, date, type, desc, amount});
  const dd = (m, d) => `${m}-${String(d).padStart(2,'0')}`;
  const ms = [['2026-08',31],['2026-09',30],['2026-10',31],['2026-11',27]];
  for(const [m, last] of ms){
    add('Itaú', dd(m,5), 'PIX RECEBIDO', 'CARLOS SOUZA', 2000);
    add('Itaú', dd(m,Math.min(last,28)), 'RENDIMENTOS', 'REND PAGO APLIC AUT', val(1.5, 4));
    if(rnd() > .4) add('Itaú', dd(m, 8 + Math.floor(rnd()*15)), 'PIX RECEBIDO', 'JOAO PEREIRA', pick([80, 120, 150, 200]));
    add('Itaú', dd(m,6), 'PIX ENVIADO', 'ALEX DEMO SOUZA', -450);   // entre as próprias contas
    add('Nubank', dd(m,6), '', 'Transferência recebida pelo Pix ALEX DEMO SOUZA', 450);
    for(let d = 1; d <= last; d++){
      const dt = dd(m,d), wd = new Date(dt + 'T12:00').getDay();
      if(wd >= 1 && wd <= 5 && rnd() > .3) add('Itaú', dt, 'COMPRA DÉBITO', 'UNIVERSIDADE FEDERAL - RU CAMPUS', -pick([4.5, 4.5, 1.5]));
      if(rnd() > .82) add('Itaú', dt, 'COMPRA DÉBITO', pick(['ANGELONI SUPER LOJA 18','BISTEK SUPERMERCADOS','HIPER SELECT']), -val(35, 160));
      if(rnd() > .72) add(rnd() > .5 ? 'Nubank' : 'Itaú', dt, 'COMPRA DÉBITO', pick(['IFOOD *RESTAURANTE','CAFE DO CAMPUS','PIZZARIA BELLA NAPOLI','ACAI DA ILHA','PADARIA PAO QUENTE']), -val(12, 68));
      if(rnd() > .9) add('Itaú', dt, 'COMPRA DÉBITO', pick(['POSTO SHELL BEIRA MAR','AUTO POSTO IPIRANGA']), -val(90, 180));
      if(rnd() > .9) add('Nubank', dt, 'COMPRA DÉBITO', 'UBER *TRIP', -val(11, 32));
      if(rnd() > .94) add('Itaú', dt, 'PIX ENVIADO', pick(['MARIA SOUZA','PEDRO ALMEIDA','LUCAS FERREIRA']), -pick([20, 35, 50, 80]));
      if(rnd() > .95) add(rnd() > .5 ? 'Nubank' : 'Itaú', dt, 'COMPRA DÉBITO', pick(['LIVRARIA CENTRAL','FARMACIA POPULAR','CINEMA SHOPPING','LOJA ESPORTIVA']), -val(25, 140));
    }
    if(m !== '2026-08') add('Itaú', dd(m,12), 'PAGAMENTO DE FATURA', 'NUBANK', -420);
    add('Nubank', dd(m,10), 'COMPRA DÉBITO', 'ACADEMIA FIT', -99.9);
    add('Nubank', dd(m,15), 'COMPRA DÉBITO', 'SPOTIFY', -21.9);
  }
  add('Itaú', '2026-11-14', 'COMPRA DÉBITO', 'LOJA DE ELETRONICOS', -489.9);
  add('Nubank', '2026-11-21', 'COMPRA DÉBITO', 'IFOOD *RESTAURANTE', -142.6);
  add('Itaú', '2026-10-18', 'COMPRA DÉBITO', 'POSTO SHELL BEIRA MAR', -385.4);
  raw.sort((a, b) => a.date.localeCompare(b.date));
  const bal = {'Itaú':640, 'Nubank':420}, seen = {};
  D.balances = {'Itaú':{'2026-07-31':640}, 'Nubank':{'2026-07-31':420}};
  for(const r of raw){
    const base = [r.date, r.type, r.desc, r.amount.toFixed(2)].join('|'), k = r.bank + base;
    seen[k] = (seen[k] || 0) + 1;
    const t = {id:r.bank + '|' + base + '|' + seen[k], date:r.date, type:r.type, desc:r.desc, amount:r.amount, bank:r.bank};
    t.cat = categorize(t);
    D.tx.push(t);
    D.balances[r.bank][r.date] = bal[r.bank] = Math.round((bal[r.bank] + r.amount) * 100) / 100;
  }
  // fatura do cartão (conta separada) com o pagamento vindo do Itaú
  const cardAcct = 'Nubank · Cartão', cseen = {};
  const cardTx = (date, desc, amount) => { const base = [date, '', desc, amount.toFixed(2)].join('|'); cseen[base] = (cseen[base] || 0) + 1; const t = {id:`${cardAcct}|csv|${base}|${cseen[base]}`, date, type:'', desc, amount, bank:cardAcct, card:true, src:'csv'}; t.cat = categorize(t); D.tx.push(t); };
  for(const [m, last] of ms){
    cardTx(dd(m, 3), 'NETFLIX.COM', -55.9);
    for(let i = 0; i < 7; i++) cardTx(dd(m, 1 + Math.floor(rnd() * last)), pick(['AMAZON MARKETPLACE','MERCADO LIVRE','RENNER','DROGASIL','SHOPEE','IFOOD *RESTAURANTE','ZARA']), -val(25, 210));
    if(m !== '2026-08') cardTx(dd(m, 12), 'Pagamento recebido', 420);
  }
  const note = (desc, n, tags) => { const t = D.tx.find(x => x.desc === desc && x.amount < -300); if(t){ t.note = n; t.tags = tags; } };
  note('LOJA DE ELETRONICOS', 'Fone de ouvido novo', ['eletronicos']);
  note('POSTO SHELL BEIRA MAR', 'Viagem para Garopaba com a família', ['viagem']);
  const gh = (init, v, ds) => [{d:'2026-08-05', v:init, init:true}, ...ds.map(d => ({d, v}))];
  D.goals = [
    {id:'g1', name:'Viagem para o Chile', target:6000, deadline:'2027-07', hist:gh(1500, 400, ['2026-09-05','2026-10-05','2026-11-05'])},
    {id:'g2', name:'Reserva de emergência', target:10000, deadline:null, hist:gh(3200, 300, ['2026-09-06','2026-10-06','2026-11-06'])},
    {id:'g3', name:'Notebook novo', target:4500, deadline:'2027-03', hist:gh(600, 250, ['2026-10-10','2026-11-10'])},
  ];
  D.tx.sort((a, b) => b.date.localeCompare(a.date));
  D.imports = ms.map(([m]) => ({file:`extrato-demo-${m}.pdf`, bank:'Itaú', period:[m + '-01', m + '-28'], added:0, at:new Date().toISOString()}));
  return D;
}
