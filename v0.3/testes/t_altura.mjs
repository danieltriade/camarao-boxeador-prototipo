// Altura das telas do menu: em cada tamanho de área visível, abre todas as telas e confere que nada rola
// (scrollHeight <= clientHeight em todo elemento com rolagem) e que nenhum texto ou botão fica cortado
// (fora do palco, fora de um ancestral que corta, ou com texto maior que a própria caixa).
// Uso: node t_altura.mjs URL PASTA [L1xA1,L2xA2...]   (prints em PASTA/<tela>_<LxA>.png)
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
const [BASE, OUT, SZ] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const SIZES = (SZ || '375x553@3,390x664@3,393x659@3,360x640@3,412x780@2.625').split(',').map(s => { const [wh, d] = s.split('@'); const [w, h] = wh.split('x').map(Number); return { w, h, dpr: Number(d || 3) }; });
const C = 'window.__camarao';
const MEASURE = `(() => {
  const root = document.querySelector('#ui .sheet') || [...document.querySelectorAll('#ui .scr.show')].pop() || document.querySelector('.panel.show');
  if (!root) return { err: 'sem tela' };
  const st = document.querySelector('#stage').getBoundingClientRect();
  const name = e => (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '') || e.tagName;
  const vis = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
  const out = { scroll: [], cut: [], doc: document.scrollingElement.scrollHeight > innerHeight + 1 ? [document.scrollingElement.scrollHeight, innerHeight] : 0, stageH: Math.round(st.height), stageBottomGap: Math.round(innerHeight - st.bottom) };
  [root, ...root.querySelectorAll('*')].forEach(e => {
    if (!vis(e)) return; const cs = getComputedStyle(e);
    if (/(auto|scroll|hidden)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1 && e.tagName !== 'INPUT') out.scroll.push(name(e) + ' ' + e.scrollHeight + '>' + e.clientHeight);
  });
  root.querySelectorAll('button,input,canvas,svg,img,.lb,.lg,.t13,.logo,.ttl,.b,.plate,.tri,.lb').forEach(e => {
    if (!vis(e)) return; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
    const bad = [];
    if (r.top < st.top - 0.5 || r.bottom > st.bottom + 0.5 || r.left < st.left - 0.5 || r.right > st.right + 0.5) bad.push('fora do palco');
    for (let p = e.parentElement; p && p !== root.parentElement; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = p.getBoundingClientRect(); if (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5 || r.left < q.left - 0.5 || r.right > q.right + 0.5) { bad.push('cortado por ' + name(p)); break; } } }
    if (e.children.length === 0 && e.tagName !== 'INPUT' && e.tagName !== 'CANVAS' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && getComputedStyle(e).overflow !== 'visible') bad.push('texto maior que a caixa');
    if (bad.length) out.cut.push(name(e) + ' [' + (e.textContent || '').trim().slice(0, 24) + '] ' + bad.join(', ') + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom));
  });
  return out;
})()`;
const R = {};
const b = await launch(9431);
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); };
const top = (p, id, ms = 15000) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)}`, ms);
try {
  for (const S of SIZES) {
    const key = `${S.w}x${S.h}`, res = R[key] = {};
    const p = await page(b, { w: S.w, h: S.h, dpr: S.dpr, lang: 'pt-BR' });
    const m = async (id, shot = true) => { await sleep(450); res[id] = await p.eval(MEASURE); if (shot) await p.shot(`${OUT}/${id}_${key}.png`); };
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(500);
    res.L = await p.eval(`({k:${C}.L.k,u:${C}.L.u,H:${C}.L.H})`);
    await m('titulo');
    // ficha (primeira vez, sem perfil)
    await p.tap(Math.round(S.w / 2), Math.round(S.h * 0.6)); await sleep(900);
    const t0 = await p.eval(`${C}.NAV.top()`); if (t0 === 'ficha') await m('ficha');
    await p.eval(`localStorage.setItem('camarao_perfil_v1', ${JSON.stringify(JSON.stringify({ versao: 1, nome: 'Maré do Píer', camarao: 'bigodao', tutorial: 'completo' }))})`);
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(400);
    await p.tap(Math.round(S.w / 2), Math.round(S.h * 0.6)); await top(p, 'hub'); await m('hub');
    for (const id of ['jogar', 'entrar', 'convite', 'bot', 'camarao', 'perfil', 'hist', 'opcoes', 'creditos', 'licencas', 'tutfim', 'ficha']) {
      await p.eval(`${C}.NAV.go('${id}')`); await m(id); await p.eval(`${C}.NAV.reset(['hub'])`); await sleep(200);
    }
    if (await p.eval(`!!${C}.SCR && !!${C}.SCR.dev`).catch(() => false)) { await p.eval(`${C}.NAV.go('dev')`); await m('dev'); await p.eval(`${C}.NAV.reset(['hub'])`); }
    // sala aberta de verdade (código do servidor)
    await act(p, 'goplay'); await top(p, 'jogar'); await act(p, 'mkroom'); await top(p, 'sala');
    await p.waitFor(`/^[A-Z0-9]{4}$/.test(document.querySelector('#roomcode').textContent)`, 25000).catch(() => {});
    await m('sala');
    // folha de confirmação (fechar a sala)
    await p.tapSel('#ui .scr.show .rp .bk'); await sleep(400); await m('sala_confirmar');
    await p.tapSel('#ui .sheet [data-a]').catch(() => {}); await sleep(300);
    await p.eval(`${C}.NAV.reset(['hub'])`); await sleep(300);
    // luta contra o computador até o resultado
    await act(p, 'goplay'); await top(p, 'jogar'); await act(p, 'gocpu'); await top(p, 'bot');
    await act(p, 'fightcpu'); await p.waitFor(`${C}.G.phase==='choose'`, 10000);
    const t1 = Date.now();
    while (Date.now() - t1 < 150000) { const st = await p.eval(`({ph:${C}.G.phase, r:${C}.G.P[0].ready})`); if (st.ph === 'result') break; if (st.ph === 'choose' && !st.r) await p.tapSel('.mv[data-m=forte]'); await sleep(60); }
    await sleep(1500); await m('resultado');
    await p.tapSel('#result [data-act=menu]'); await sleep(500);
    if (await p.eval(`!!document.querySelector('#rating.show')`)) await m('avaliacao');
    await p.close?.();
  }
} catch (e) { R.exception = String(e.stack || e); }
b.close();
const resumo = {};
for (const [k, v] of Object.entries(R)) if (k !== 'exception') { resumo[k] = { L: v.L }; for (const [id, r] of Object.entries(v)) if (id !== 'L') { if (r.scroll?.length || r.cut?.length || r.doc || r.err) resumo[k][id] = r; } resumo[k].gap = Object.fromEntries(Object.entries(v).filter(([id]) => id !== 'L').map(([id, r]) => [id, r.stageBottomGap])).hub; }
console.log(JSON.stringify({ resumo, exception: R.exception }, null, 1));
fs.writeFileSync(OUT + '/altura.json', JSON.stringify(R, null, 1));
