// v0.3 online: dois clientes isolados (anfitrião em PT, convidado em EN), nomes com acento, Valendo travando e destravando,
// convidado recusa e depois topa, luta igual nos dois lados, histórico com o nome do rival e o Valendo, queda = interrompida.
// Uso: node t_online.mjs URL_DA_BUILD PASTA_DE_PRINTS
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
import { WATCH } from './vigia_v04.mjs';
const BASE = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const C = 'window.__camarao';
const R = { rounds: [] };
const b = await launch(9370);
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); };
const top = (p, id, ms = 15000) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)}`, ms);
async function boot(p, prof) {
  await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
  await p.eval(`localStorage.setItem('camarao_perfil_v1', ${JSON.stringify(JSON.stringify(prof))})`);
}
try {
  const h = await page(b, { lang: 'pt-BR' }), g = await page(b, { lang: 'en-US' });
  await boot(h, { versao: 1, nome: 'Maré do Píer', camarao: process.env.HOST || 'bigodao', tutorial: 'completo' });
  await boot(g, { versao: 1, nome: 'Píer Ágil', camarao: process.env.GUEST || 'bigodao', tutorial: 'nunca' });
  await h.goto(BASE); await h.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(300);
  await h.tap(195, 500); await top(h, 'hub');
  await act(h, 'goplay'); await top(h, 'jogar'); await act(h, 'mkroom'); await top(h, 'sala');
  await h.waitFor(`/^[A-Z0-9]{4}$/.test(document.querySelector('#roomcode').textContent)`, 25000);
  const code = await h.eval(`document.querySelector('#roomcode').textContent`); R.code = code;
  await h.eval(`(()=>{const i=document.querySelector('#stakein');i.focus();})()`); await h.type('lava a louça');
  await sleep(500); await h.shot(`${OUT}/online_10_sala_aguardando_anfitriao.png`);
  R.host_stake_editable = await h.eval(`!document.querySelector('#stakein').disabled`);
  // convidado entra pelo link
  await g.goto(BASE + '?sala=' + code); await g.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(300);
  await g.tap(195, 500);
  await top(g, 'convite', 25000); await sleep(500);
  await h.waitFor(`${C}.ROOM.locked`, 10000); await sleep(400);
  R.locked = await h.eval(`({disabled:document.querySelector('#stakein').disabled, dice:document.querySelector('[data-a=stakedice]').disabled, status:document.querySelector('#roomstatus').textContent, hint:document.querySelector('#stakehint').textContent})`);
  await h.shot(`${OUT}/online_10_valendo_travado_anfitriao.png`);
  R.guest_sees = await g.eval(`document.querySelector('#ui .scr.show').innerText.replace(/\\n+/g,' | ')`);
  await g.shot(`${OUT}/online_12_convidado_desafio.png`);
  // recusa: sala segue aberta e o campo destrava
  await act(g, 'decline'); await top(g, 'jogar');
  await h.waitFor(`!${C}.ROOM.locked`, 10000); await sleep(400);
  R.after_decline = await h.eval(`({disabled:document.querySelector('#stakein').disabled, value:document.querySelector('#stakein').value, status:document.querySelector('#roomstatus').textContent, hint:document.querySelector('#stakehint').textContent})`);
  await h.shot(`${OUT}/online_10_recusou_destravado_anfitriao.png`);
  // anfitrião troca o Valendo; convidado entra com o código e topa
  await h.eval(`(()=>{const i=document.querySelector('#stakein');i.focus();i.select();})()`); await h.type('paga o café');
  await act(g, 'gojoin'); await top(g, 'entrar'); await g.eval(`document.querySelector('#codein').focus()`); await g.type(code); await sleep(300);
  await act(g, 'joinok');
  await top(g, 'convite', 25000); await sleep(400);
  R.guest_sees_2 = await g.eval(`document.querySelector('#ui .scr.show').innerText.replace(/\\n+/g,' | ')`);
  await act(g, 'accept');
  await h.waitFor(`${C}.G.phase==='choose'`, 25000); await g.waitFor(`${C}.G.phase==='choose'`, 10000);
  R.names = { host: await h.eval(`${C}.G.P.map(p=>p.name)`), guest: await g.eval(`${C}.G.P.map(p=>p.name)`) };
  R.skins = { host: await h.eval(`${C}.SKIN.map(s=>[s.sh.id,s.pal])`), guest: await g.eval(`${C}.SKIN.map(s=>[s.sh.id,s.pal])`) };
  await h.eval(WATCH); await g.eval(WATCH);
  R.stake = { host: await h.eval(`${C}.G.stake`), guest: await g.eval(`${C}.G.stake`) };
  const plan = [['forte', 'bloqueio'], ['fraco', 'forte'], ['bloqueio', 'fraco'], ['forte', 'forte'], ['fraco', null], ['forte', 'bloqueio'], ['forte', 'bloqueio']];
  for (let r = 0; r < plan.length; r++) {
    await h.waitFor(`${C}.G.phase==='choose' && ${C}.G.round===${r + 1}`, 15000);
    await g.waitFor(`${C}.G.phase==='choose' && ${C}.G.round===${r + 1}`, 15000);
    if (r === 0) { await h.shot(`${OUT}/online_luta_anfitriao.png`); await g.shot(`${OUT}/online_luta_convidado.png`); }
    await h.tapSel(`.mv[data-m=${plan[r][0]}]`); await sleep(250);
    if (plan[r][1]) await g.tapSel(`.mv[data-m=${plan[r][1]}]`);
    await h.waitFor(`${C}.G.phase!=='choose' && ${C}.G.phase!=='count'`, 8000);
    await g.waitFor(`${C}.G.phase!=='choose' && ${C}.G.phase!=='count'`, 8000);
    const hs = await h.eval(`${C}.G.P.map(p=>p.hp)`), gs = await g.eval(`${C}.G.P.map(p=>p.hp)`);
    R.rounds.push({ round: r + 1, moves: plan[r], host_hp: hs, guest_hp: gs, equal: JSON.stringify(hs) === JSON.stringify(gs) });
    await sleep(200);
    if (hs.includes(0)) break;
  }
  await h.waitFor(`${C}.G.phase==='result'`, 8000); await g.waitFor(`${C}.G.phase==='result'`, 8000); await sleep(800);
  await h.shot(`${OUT}/online_resultado_anfitriao.png`); await g.shot(`${OUT}/online_resultado_convidado.png`);
  R.result_text = { host: await h.eval(`document.querySelector('#result').innerText.replace(/\\n+/g,' | ')`), guest: await g.eval(`document.querySelector('#result').innerText.replace(/\\n+/g,' | ')`) };
  R.hist = { host: await h.eval(`${C}.HIST[0]`), guest: await g.eval(`${C}.HIST[0]`) };
  const W = `(() => { const W = window.__v04, A = window.__camarao.A.log; return { viol: W.viol.length, overlap: W.overlap, ono: W.ono, blocked: A.filter(e => e.k === 'blocked').length }; })()`;
  R.v04 = { host: await h.eval(W), guest: await g.eval(W) };
  // revanche e queda do convidado no meio da luta: interrompida para o anfitrião
  await h.tapSel('#result [data-act=rematch]');
  await h.waitFor(`${C}.G.phase==='choose'`, 15000); await g.waitFor(`${C}.G.phase==='choose'`, 15000);
  await g.goto('about:blank');
  await h.waitFor(`!!document.querySelector('#ui .sheet')`, 15000); await sleep(400);
  R.drop_sheet = await h.eval(`document.querySelector('#ui .sheet').innerText.replace(/\\n+/g,' | ')`);
  await h.shot(`${OUT}/online_13_erro_rival_saiu_anfitriao.png`);
  R.hist_after_drop = await h.eval(`${C}.HIST.slice(0,2).map(e=>[e.resultado,e.oponente_nome,e.valendo,e.revanche])`);
  await act(h, 'errhome'); await sleep(400);
  if (await h.eval(`!!document.querySelector('#rating.show')`)) await h.tapSel('[data-rate=skip]');
  await top(h, 'hub'); await act(h, 'goprofile'); await top(h, 'perfil'); await act(h, 'gohist'); await top(h, 'hist'); await sleep(400);
  R.hist_screen = await h.eval(`[...document.querySelectorAll('#ui .hist')].map(e=>e.innerText.replace(/\\n/g,' | '))`);
  await h.shot(`${OUT}/online_17_historico_anfitriao.png`);
  R.errors = { host: h.errors, guest: g.errors, bad: h.bad.concat(g.bad) };
} catch (e) { R.exception = String(e.stack || e); }
b.close();
console.log(JSON.stringify(R, null, 1));
