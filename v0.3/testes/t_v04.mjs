// v0.4 (extras em pixel art, DEC-011): luta contra o computador com os 4 camarões até o nocaute, conferindo
// - nenhum som de golpe, pose de golpe, onomatopeia, impacto ou expressão de reação antes da revelação;
// - forte com 4 quadros [4, 10, 5, 6] e início do golpe em 220 ms;
// - onomatopeia por golpe (tabela ONOMATOPEIA), estrelinhas, retratos, despertador tocando e rádio falando;
// e tira os prints v04_ em 390x844.
// Uso: node t_v04.mjs URL_DA_BUILD PASTA_DE_PRINTS
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const C = 'window.__camarao';
const R = { fights: [], prints: [] };
const b = await launch(9381);
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); };
const top = (p, id, ms = 15000) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)}`, ms);
// vigia por quadro, dentro da página
import { WATCH } from './vigia_v04.mjs';
try {
  const p = await page(b, { lang: 'pt-BR' });
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
  await p.eval(`localStorage.setItem('camarao_perfil_v1', ${JSON.stringify(JSON.stringify({ versao: 1, nome: 'Maré do Píer', camarao: 'padrao', tutorial: 'completo' }))})`);
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(400);
  R.title = await p.eval('document.title');
  R.strikeStart = await p.eval(`Object.fromEntries(Object.entries(${C}.SHEETS).map(([k, s]) => [k, { fraco: ${C}.strikeStart(s, 'fraco'), forte: ${C}.strikeStart(s, 'forte'), seqForte: s.anim.forte.frames, total: s.anim.forte.frames.reduce((a, n) => a + s.frames[n].ms, 0) - s.frames[s.anim.forte.frames.at(-1)].ms }]))`);
  R.faces_loaded = await p.eval(`Object.keys(${C}.FACES).filter(k => ${C}.FACES[k])`);
  R.onomatopeia = await p.eval(`${C}.ONOMATOPEIA`);
  await p.tap(195, 500); await top(p, 'hub');
  // menu com o seletor (Ramacão selecionado)
  await act(p, 'gochar'); await top(p, 'camarao'); await sleep(300);
  await p.tapSel('#ui [data-a=prevchar][data-id=padrao]'); await sleep(500);
  await p.shot(`${OUT}/v04_menu_seletor.png`); R.prints.push('v04_menu_seletor.png');
  R.seletor_texto = await p.eval(`document.querySelector('#ui .scr.show').innerText.replace(/\\n+/g, ' | ')`);
  await act(p, 'back'); await top(p, 'hub'); await sleep(300);
  await p.eval(WATCH);
  // 4 oponentes: os 3 do menu + o Ramacão (pelo gancho de teste, o menu v0.3 só lista 3 bots)
  const opps = ['rosinha', 'bigodao', 'pistola', 'padrao'];
  let shotPa = false, shotKo = false;
  for (const [fi, opp] of opps.entries()) {
    await act(p, 'goplay'); await top(p, 'jogar'); await act(p, 'gocpu'); await top(p, 'bot'); await sleep(300);
    await p.eval(`${C}.ACT.pickcpu({ dataset: { id: '${opp}' } })`); await sleep(300);
    await act(p, 'fightcpu');
    await p.waitFor(`${C}.G.phase==='choose'`, 10000);
    const fight = { opp, chars: await p.eval(`${C}.G.chars`), names: await p.eval(`${C}.G.P.map(p=>p.name)`), rounds: 0 };
    const seq = fi % 2 ? ['fraco', 'forte', 'bloqueio'] : ['forte', 'bloqueio', 'fraco'];
    let n = 0; const t0 = Date.now();
    while (Date.now() - t0 < 120000) {
      const st = await p.eval(`({ph:${C}.G.phase, ready:${C}.G.P[0].ready, ono:${C}.FX.filter(x=>x.kind==='ono').map(x=>[x.key,Math.round(x.t)]), faces:${C}.F.map(f=>f.face)})`);
      if (!shotPa && st.ono.length && st.ono[0][1] > 40 && st.ono[0][1] < 300) { await p.shot(`${OUT}/v04_luta_onomatopeia.png`); shotPa = true; R.prints.push('v04_luta_onomatopeia.png'); R.print_ono = st; }
      if (st.ph === 'result') break;
      if (!shotKo && st.faces.includes('nocaute')) { await sleep(250); await p.shot(`${OUT}/v04_placar_expressoes.png`); shotKo = true; R.prints.push('v04_placar_expressoes.png'); R.print_ko_faces = await p.eval(`${C}.F.map(f=>f.face)`); }
      if (st.ph === 'choose' && !st.ready) { await p.tapSel(`.mv[data-m=${seq[n++ % 3]}]`); fight.rounds++; }
      await sleep(40);
    }
    fight.end = await p.eval(`({phase:${C}.G.phase, hp:${C}.G.P.map(p=>p.hp), faces:${C}.F.map(f=>f.face)})`);
    R.fights.push(fight);
    await sleep(1200);
    await p.tapSel('#result [data-act=menu]'); await sleep(400);
    if (await p.eval(`!!document.querySelector('#rating.show')`)) await p.tapSel('[data-rate=skip]');
    await top(p, 'jogar'); await act(p, 'back'); await top(p, 'hub');
  }
  R.watch = await p.eval(`(() => { const W = window.__v04; return { viol: W.viol.slice(0, 20), nviol: W.viol.length, kinds: W.viol.reduce((a, v) => (a[v.k + ":" + (v.pose || v.face || v.kind)] = (a[v.k + ":" + (v.pose || v.face || v.kind)] || 0) + 1, a), {}), ono: W.ono, faces: W.faces, forteFrames: Object.fromEntries(Object.entries(W.forteFrames).map(([k, v]) => [k, Object.keys(v).map(Number)])), ringing: W.ringing, fps: (() => { const d = W.dts.slice().sort((a, b) => a - b), avg = d.reduce((a, b) => a + b, 0) / d.length; return { quadros: d.length, media_fps: +(1000 / avg).toFixed(1), p95_ms: +d[Math.floor(d.length * 0.95)].toFixed(1), acima_33ms: d.filter(x => x > 33.4).length }; })(), talking: W.talking, tonto: W.tonto }; })()`);
  R.audio = await p.eval(`(() => { const L = ${C}.A.log; const out = []; let rev = {}; for (const e of L) { if (e.k === 'mark' && e.ev === 'reveal') rev[e.round] = 1; if (e.k === 'mark' && e.ev === 'lockin') rev[e.round] = 0; if (e.k === 'play' && /^fight\\/(swing|hit|block|clash|whiff)/.test(e.ev) && !rev[e.round]) out.push(e); } return { blocked: L.filter(e => e.k === 'blocked').length, antes: out, plays: L.filter(e => e.k === 'play').length }; })()`);
  R.errors = p.errors; R.bad = p.bad;
} catch (e) { R.exception = String(e.stack || e); }
b.close();
console.log(JSON.stringify(R, null, 1));
