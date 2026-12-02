// Gera as imagens do README em docs/screenshots usando os dados de demonstração.
// Uso: npm install --no-save playwright && npx playwright install chromium && node scripts/screenshots.mjs
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const URL = 'file://' + resolve('index.html') + '?demo';
const OUT = 'docs/screenshots';
const VIDEO = 'tmp-video';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const wait = ms => new Promise(r => setTimeout(r, ms));

// Só para testes sem as bibliotecas reais: CHART_STUB=caminho/do/stub.js substitui vendor/chart.umd.min.js
async function newPage(options) {
  const ctx = await browser.newContext(options);
  if (process.env.CHART_STUB) {
    const stub = readFileSync(process.env.CHART_STUB, 'utf8');
    await ctx.route('**/vendor/*.js', r => r.fulfill({ body: r.request().url().includes('chart') ? stub : 'window.pdfjsLib={GlobalWorkerOptions:{}}', contentType: 'text/javascript' }));
  }
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForFunction(() => typeof S !== 'undefined' && S.tx.length > 0);
  return { ctx, page };
}
const setLook = (page, prefs) => page.evaluate(p => { Object.assign(S.prefs, p); applyLook(); render(); }, prefs);

async function still(name, { theme = 'light', width = 1280, height = 860, scale = 2, prepare } = {}) {
  const { ctx, page } = await newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: theme });
  await setLook(page, { theme, anim: false });
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach(el => el.classList.remove('reveal')));
  await wait(600);
  if (prepare) await prepare(page);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await ctx.close();
  console.log('✓', name);
}

await still('light');
await still('dark', { theme: 'dark' });
await still('mobile-light', { width: 390, height: 844, scale: 3 });
await still('mobile-dark', { theme: 'dark', width: 390, height: 844, scale: 3 });
await still('goals', { prepare: p => p.locator('.card[data-key="goal"]').scrollIntoViewIfNeeded() });
await still('menu', { prepare: async p => { await p.click('#btnMenu'); await wait(700); } });
await still('retrospectiva', { theme: 'dark', prepare: async p => { await p.click('#btnWrap'); await p.click('.st-nav [data-st="next"]'); await p.click('.st-nav [data-st="next"]'); await wait(900); } });

// GIF curto: rolagem, troca de gráfico, cor de destaque, tema e retrospectiva
{
  rmSync(VIDEO, { recursive: true, force: true });
  const size = { width: 1200, height: 760 };
  const { ctx, page } = await newPage({ viewport: size, recordVideo: { dir: VIDEO, size }, colorScheme: 'light' });
  await setLook(page, { theme: 'light' });
  await wait(1500);
  await page.hover('.kpi[data-kpi="out"]'); await wait(700);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 120); await wait(90); }
  await wait(500);
  await page.click('.seg[data-chart="cat"] [data-v="donut"]'); await wait(1300);
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, -120); await wait(70); }
  await wait(400);
  await page.click('#btnMenu'); await wait(800);
  await page.click('[data-acc="roxo"]'); await wait(700);
  await page.click('.seg[data-pref="theme"] [data-v="dark"]'); await wait(900);
  await page.click('#drawerX'); await wait(900);
  await page.click('#btnWrap'); await wait(1600);
  await page.click('.st-nav [data-st="next"]'); await wait(1600);
  await page.click('.st-nav [data-st="next"]'); await wait(1800);
  await ctx.close();
  const video = readdirSync(VIDEO).find(f => f.endsWith('.webm'));
  execSync(`ffmpeg -y -loglevel error -i ${VIDEO}/${video} -vf "fps=10,scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" ${OUT}/demo.gif`);
  rmSync(VIDEO, { recursive: true, force: true });
  console.log('✓ demo.gif');
}

await browser.close();
