// Build da loja: área de dev ausente (tela 20, toque longo, regras alternativas, CSV, nota de sessão); licenças presentes.
// Uso: node t_loja.mjs URL_DA_BUILD_DE_LOJA PASTA_DE_PRINTS
import { launch, page, sleep } from './cdp.mjs';
const BASE = process.argv[2], OUT = process.argv[3];
const C = 'window.__camarao';
const R = {};
const b = await launch(9380);
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); };
const top = (p, id) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)}`, 10000);
try {
  const p = await page(b, { lang: 'pt-BR' });
  const html = await (await fetch(BASE)).text();
  R.files = {}; for (const f of ['licencas/OFL-Silkscreen.txt', 'licencas/OFL-PixelifySans.txt', 'config/nomes_bloqueados.json', 'assets/arte/v0.3-menu/fontes/OFL-Silkscreen.txt']) R.files[f] = (await fetch(BASE + f)).status;
  R.html_has = { playtest_dev: html.includes('Playtest (dev)'), dev_marker: /DEV:(INICIO|FIM)/.test(html), toCSV: html.includes('toCSV'), rating: html.includes('Fim da sessão'), licencas: html.includes('SCR.licencas') };
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
  await p.eval(`localStorage.setItem('camarao_perfil_v1', JSON.stringify({versao:1,nome:'Pé',camarao:'padrao',tutorial:'completo'}))`);
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(300);
  R.flags = await p.eval(`({DEV_TOOLS:${C}.DEV_TOOLS, dev_screen:'dev' in Object.getOwnPropertyDescriptors(${C}.NAV) , acts:['exportcsv','copycsv','clearcsv','devrule'].filter(k=>k in ${C}.ACT), rules:${C}.S})`);
  await p.tap(195, 500); await top(p, 'hub');
  await act(p, 'goopts'); await top(p, 'opcoes'); await act(p, 'gocred'); await top(p, 'creditos');
  await p.hold('#verline', 2500); await sleep(400);
  R.after_long_press = await p.eval(`${C}.NAV.top()`);
  await p.shot(`${OUT}/loja_19_creditos_sem_dev.png`);
  await act(p, 'golic'); await top(p, 'licencas'); await sleep(800);
  R.licenses = await p.eval(`[...document.querySelectorAll('pre.lic')].map(e=>e.textContent.length)`);
  await p.shot(`${OUT}/loja_19b_licencas.png`);
  await act(p, 'back'); await top(p, 'creditos'); await act(p, 'back'); await top(p, 'opcoes'); await act(p, 'back'); await top(p, 'hub');
  await act(p, 'goplay'); await top(p, 'jogar'); await act(p, 'gocpu'); await top(p, 'bot'); await act(p, 'fightcpu');
  await p.waitFor(`${C}.G.phase==='choose'`, 8000);
  await p.hold('#pause', 800); await sleep(500);
  R.after_quit = { rating_panel: await p.eval(`!!document.querySelector('#rating.show')`), top: await p.eval(`${C}.NAV.top()`), log_rows: await p.eval(`${C}.LOG.length`), storage_log: await p.eval(`localStorage.getItem('camarao_v03_log')`), hist0: await p.eval(`${C}.HIST[0] && ${C}.HIST[0].resultado`) };
  R.errors = p.errors; R.bad = p.bad;
} catch (e) { R.exception = String(e.stack || e); }
b.close();
console.log(JSON.stringify(R, null, 1));
