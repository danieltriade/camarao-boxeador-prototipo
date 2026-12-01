// v0.5 (elenco em 80 px): prints das telas do menu com sprites e de uma luta parada e no golpe.
// Uso: node t_v05_telas.mjs URL PASTA [meu_camarao] [oponente]
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
const [BASE, OUT, ME = 'bigodao', OPP = 'pistola'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const C = 'window.__camarao', R = {};
const b = await launch(9399);
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); };
const top = (p, id, ms = 15000) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)}`, ms);
try {
  const p = await page(b, { lang: 'pt-BR' });
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
  await p.eval(`localStorage.setItem('camarao_perfil_v1', ${JSON.stringify(JSON.stringify({ versao: 1, nome: 'Maré do Píer', camarao: ME, tutorial: 'completo' }))})`);
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(400);
  await p.tap(195, 500); await top(p, 'hub'); await sleep(600); await p.shot(`${OUT}/hub.png`);
  await act(p, 'gochar'); await top(p, 'camarao'); await sleep(600); await p.shot(`${OUT}/seletor.png`);
  for (const id of ['padrao', 'rosinha', 'bigodao', 'pistola']) { await p.tapSel(`#ui [data-a=prevchar][data-id=${id}]`); await sleep(400); await p.shot(`${OUT}/seletor_${id}.png`); }
  await p.tapSel(`#ui [data-a=prevchar][data-id=${ME}]`); await sleep(300);
  await act(p, 'back'); await top(p, 'hub'); await sleep(300);
  await act(p, 'goprofile'); await sleep(600); await p.shot(`${OUT}/perfil.png`); await act(p, 'back'); await top(p, 'hub');
  await act(p, 'goplay'); await top(p, 'jogar'); await sleep(400); await p.shot(`${OUT}/jogar.png`);
  await act(p, 'gocpu'); await top(p, 'bot'); await sleep(400); await p.shot(`${OUT}/bot.png`);
  await p.eval(`${C}.ACT.pickcpu({ dataset: { id: '${OPP}' } })`); await sleep(300);
  await act(p, 'fightcpu'); await p.waitFor(`${C}.G.phase==='choose'`, 10000); await sleep(400);
  await p.shot(`${OUT}/luta_parados.png`);
  R.chars = await p.eval(`${C}.G.chars`);
  const got = {};
  const seq = ['forte', 'fraco', 'bloqueio']; let n = 0; const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const st = await p.eval(`({ph:${C}.G.phase, ready:${C}.G.P[0].ready, poses:${C}.F.map(f=>f.pose), ono:${C}.FX.filter(x=>x.kind==='ono').map(x=>[x.key,Math.round(x.t)])})`);
    const o = st.ono[0];
    if (o && !got[o[0]] && o[1] > 60 && o[1] < 200) { got[o[0]] = st.poses.join('-'); await p.shot(`${OUT}/luta_${o[0]}.png`); }
    if (st.ph === 'result') break;
    if (st.ph === 'choose' && !st.ready) await p.tapSel(`.mv[data-m=${seq[n++ % 3]}]`);
    await sleep(30);
  }
  R.got = got; R.errors = p.errors; R.bad = p.bad;
} catch (e) { R.exception = String(e.stack || e); }
b.close(); console.log(JSON.stringify(R));
