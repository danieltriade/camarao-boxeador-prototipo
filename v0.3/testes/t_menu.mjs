// v0.3: primeiro acesso (Título > Tutorial > Ficha > Hub), todas as telas, luta solo, sair pelo II, voltar do Android/navegador.
// Uso: node t_menu.mjs URL_DA_BUILD_DE_TESTE PASTA_DE_PRINTS pt-BR|en-US
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
const BASE = process.argv[2], OUT = process.argv[3], LANG = process.argv[4] || 'pt-BR';
const tag = LANG.startsWith('pt') ? 'pt' : 'en';
fs.mkdirSync(OUT, { recursive: true });
const R = { lang: LANG, screens: {}, overflow: {}, steps: [] };
const b = await launch(9350 + (tag === 'pt' ? 0 : 1));
const C = 'window.__camarao';
// Textos que vazam da caixa (largura) ou da tela; conteúdo que precisa rolar
const OVF = `(()=>{const st=document.querySelector('#stage').getBoundingClientRect(),out=[];
  document.querySelectorAll('#ui .scr.show *, #ui .sheet *').forEach(e=>{ if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) return;
    const r=e.getBoundingClientRect(); if(!r.width) return;
    if(e.scrollWidth>e.clientWidth+1 && getComputedStyle(e).overflowX!=='auto') out.push('larg:'+e.textContent.trim().slice(0,40));
    if(r.left<st.left-1||r.right>st.right+1) out.push('fora:'+e.textContent.trim().slice(0,40)); });
  const c=document.querySelector('#ui .scr.show .cnt'); const scroll=c?c.scrollHeight>c.clientHeight+1:false; return {out,scroll};})()`;
async function shot(p, name) { await sleep(450); await p.shot(`${OUT}/${name}_${tag}.png`); R.screens[name] = await p.eval(`${C}.NAV.top()`); const o = await p.eval(OVF); if (o.out.length || o.scroll) R.overflow[name] = o; }
const act = async (p, a) => { await sleep(260); await p.tapSel(`#ui [data-a="${a}"]`); }; // espera a transição de 160 ms
const waitTop = (p, id, ms = 8000) => p.waitFor(`${C}.NAV.top()===${JSON.stringify(id)} && !${C}.G.mode`, ms);
try {
  const p = await page(b, { lang: LANG });
  await p.goto(BASE);
  await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
  R.first_access = await p.eval(`!${C}.PROF`);
  await shot(p, '02_titulo');
  // ---- Tutorial ----
  await p.tap(195, 500);
  await p.waitFor(`${C}.G.mode==='tut' && ${C}.TUT.step===1 && ${C}.G.phase==='choose'`, 10000);
  await sleep(300); await p.shot(`${OUT}/03_tutorial_passo1_${tag}.png`);
  R.tut_s1 = await p.eval(`({plate:document.querySelector('#tutplate').textContent, hl:[...document.querySelectorAll('.mv.hl')].map(b=>b.dataset.m), balloon:${C}.TUT.balloon})`);
  await p.tapSel('.mv[data-m=forte]');
  await p.waitFor(`${C}.TUT.step===2 && ${C}.G.phase==='choose'`, 10000);
  await p.tapSel('.mv[data-m=bloqueio]'); // erro de propósito: forte vence bloqueio
  await p.waitFor(`${C}.TUT.step===2 && ${C}.TUT.tries===1 && ${C}.G.phase==='choose'`, 10000);
  await sleep(200); await p.shot(`${OUT}/03_tutorial_repeticao_${tag}.png`);
  R.tut_retry = await p.eval(`({plate:document.querySelector('#tutplate').textContent, dim:[...document.querySelectorAll('.mv.dim')].map(b=>b.dataset.m), hp:${C}.G.P.map(p=>p.hp)})`);
  await p.tapSel('.mv[data-m=forte]'); await sleep(200); // desligado: não pode valer
  R.tut_disabled_ignored = await p.eval(`!${C}.G.P[0].ready`);
  await p.tapSel('.mv[data-m=fraco]');
  await p.waitFor(`${C}.TUT.step===3 && ${C}.G.phase==='choose'`, 10000);
  await p.tapSel('.mv[data-m=bloqueio]');
  await p.waitFor(`document.querySelector('#tutcard')`, 10000); await sleep(300); await p.shot(`${OUT}/03_tutorial_cartao_${tag}.png`);
  await p.waitFor(`${C}.TUT.step===4 && ${C}.G.phase==='choose'`, 10000);
  await sleep(500); await p.shot(`${OUT}/03_tutorial_passo4_${tag}.png`);
  await p.waitFor(`${C}.TUT.step===5 && ${C}.G.phase==='choose'`, 15000);
  for (let i = 0; i < 6 && await p.eval(`${C}.G.mode==='tut' && ${C}.G.phase!=='tutend'`); i++) {
    await p.waitFor(`${C}.G.phase==='choose' || ${C}.G.phase==='tutend' || ${C}.F[1].ko`, 15000);
    if (await p.eval(`${C}.G.phase==='choose'`)) { await p.tapSel('.mv[data-m=forte]'); await sleep(1500); }
  }
  await waitTop(p, 'tutfim', 1).catch(() => {});
  await p.waitFor(`${C}.NAV.top()==='tutfim'`, 15000);
  R.tut_s5_rounds = await p.eval(`${C}.TUT.s5`); R.tut_hp = await p.eval(`${C}.G.P.map(p=>p.hp)`);
  await shot(p, '04_tutorial_fim');
  await act(p, 'tutbora');
  await waitTop(p, 'ficha');
  R.ficha_prefill = await p.eval(`document.querySelector('#namein').value`);
  R.ficha_has_skip = await p.eval(`/pular|skip/i.test(document.querySelector('#ui .scr.show').textContent)`);
  await shot(p, '05_ficha');
  await act(p, 'reroll'); await sleep(100);
  R.ficha_reroll = await p.eval(`document.querySelector('#namein').value`);
  // gerador: 300 sorteios, todos válidos e com até 12
  R.gen = await p.eval(`(()=>{const C=${C};const a=[];for(let i=0;i<300;i++)a.push(C.genName());const bad=a.filter(n=>C.nameError(n)||[...n].length>12);return {n:a.length, unique:new Set(a).size, bad:bad.slice(0,5), ex:a.slice(0,6)}})()`);
  // acentos no campo
  const typeName = async (s) => { await p.eval(`(()=>{const i=document.querySelector('#namein');i.focus();i.select();})()`); await p.type(s); await sleep(150); return p.eval(`({value:document.querySelector('#namein').value, hint:document.querySelector('#namehint').textContent, disabled:document.querySelector('#fichaok').disabled, count:document.querySelector('#namecount').textContent})`); };
  R.accent = {};
  for (const s of ['Pé', 'Maré', 'Píer', 'Maré do Píer', 'Açaí Ágil', 'João-Siri_2', 'Pé́', 'Mé do Píer']) R.accent[JSON.stringify(s)] = await typeName(s);
  R.reject = {};
  for (const s of ['A', '123', 'Siri 😀', 'Siri<b>', 'Abcdefghijklmn']) R.reject[s] = await typeName(s);
  await p.shot(`${OUT}/06_ficha_erro_${tag}.png`);
  await typeName('Maré do Píer');
  await p.shot(`${OUT}/06_ficha_editando_${tag}.png`);
  await p.tapSel('#ui [data-a=fichachar][data-id=rosinha]'); await sleep(200);
  await act(p, 'fichaok');
  await waitTop(p, 'hub');
  R.profile = await p.eval(`${C}.PROF`);
  await shot(p, '07_hub');
  // ---- Telas ----
  await act(p, 'goplay'); await waitTop(p, 'jogar'); await shot(p, '08_jogar');
  await act(p, 'gocpu'); await waitTop(p, 'bot'); await shot(p, '14_contra_bot');
  await p.eval('history.back()'); await waitTop(p, 'jogar'); R.steps.push('voltar do navegador: bot -> jogar ok');
  await act(p, 'gojoin'); await waitTop(p, 'entrar'); await p.eval(`document.querySelector('#codein').focus()`); await p.type('K7P'); await sleep(200); await shot(p, '11_entrar_codigo');
  await act(p, 'back'); await waitTop(p, 'jogar');
  await act(p, 'back'); await waitTop(p, 'hub');
  await act(p, 'gochar'); await waitTop(p, 'camarao'); await p.tapSel('#ui [data-a=prevchar][data-id=bigodao]'); await shot(p, '15_personagem');
  await act(p, 'selchar'); await waitTop(p, 'hub'); R.char_after_select = await p.eval(`${C}.MY_CHAR`);
  await act(p, 'goprofile'); await waitTop(p, 'perfil'); await shot(p, '16_perfil_vazio');
  await act(p, 'gohist'); await waitTop(p, 'hist'); await shot(p, '17_historico_vazio');
  await p.eval('history.back()'); await waitTop(p, 'perfil'); await p.eval('history.back()'); await waitTop(p, 'hub');
  await act(p, 'goopts'); await waitTop(p, 'opcoes'); await shot(p, '18_opcoes');
  await act(p, 'optshake'); await sleep(100); R.shake_on = await p.eval(`document.body.classList.contains('still')`); await act(p, 'optshake');
  await act(p, 'gocred'); await waitTop(p, 'creditos'); await shot(p, '19_creditos');
  await act(p, 'golic'); await waitTop(p, 'licencas'); await sleep(800); await shot(p, '19b_licencas');
  R.licenses = await p.eval(`[...document.querySelectorAll('pre.lic')].map(e=>({len:e.textContent.length, head:e.textContent.slice(0,60), ofl:/SIL OPEN FONT LICENSE Version 1.1/.test(e.textContent)}))`);
  R.licenses_title = await p.eval(`document.querySelector('#ui .ttl').textContent`);
  await act(p, 'back'); await waitTop(p, 'creditos');
  await p.hold('#verline', 2300); await sleep(300);
  R.dev_after_hold = await p.eval(`${C}.NAV.top()`);
  if (R.dev_after_hold === 'dev') { await shot(p, '20_dev_playtest'); await act(p, 'back'); await waitTop(p, 'creditos'); }
  await act(p, 'back'); await waitTop(p, 'opcoes'); await act(p, 'back'); await waitTop(p, 'hub');
  // Hub: voltar pede para sair
  await p.eval('history.back()'); await sleep(250); R.hub_back_sheet = await p.eval(`!!document.querySelector('#ui .sheet') && document.querySelector('#ui .sheet').textContent`);
  await p.shot(`${OUT}/07_hub_sair_${tag}.png`); await p.tapSel('#ui [data-a=sheetno]'); await sleep(150);
  // ---- Luta solo (Bigodão) até o fim ----
  await act(p, 'goplay'); await waitTop(p, 'jogar'); await act(p, 'gocpu'); await waitTop(p, 'bot');
  await sleep(300); await p.tapSel('#ui [data-a=pickcpu][data-id=bigodao]'); await sleep(400); await act(p, 'fightcpu');
  let n = 0, shotDone = false; const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const ph = await p.eval(`${C}.G.phase`);
    if (ph === 'result') break;
    if (ph === 'choose' && !(await p.eval(`${C}.G.P[0].ready`))) { if (!shotDone) { await p.shot(`${OUT}/luta_solo_escolha_${tag}.png`); shotDone = true; } await p.tapSel(`.mv[data-m=${['forte', 'fraco', 'bloqueio'][n++ % 3]}]`); }
    await sleep(80);
  }
  await sleep(1200); await p.shot(`${OUT}/luta_solo_resultado_${tag}.png`);
  R.solo = await p.eval(`({phase:${C}.G.phase, hp:${C}.G.P.map(p=>p.hp), names:${C}.G.P.map(p=>p.name), hist0:${C}.HIST[0], stats:${C}.STATS})`);
  await p.tapSel('#result [data-act=menu]'); await sleep(300);
  if (await p.eval(`!!document.querySelector('#rating.show')`)) { await p.shot(`${OUT}/luta_solo_nota_dev_${tag}.png`); await p.tapSel('[data-rate=skip]'); }
  await waitTop(p, 'jogar');
  // ---- Sair pelo II conta como derrota; voltar do Android na luta pede confirmação ----
  await act(p, 'gocpu'); await waitTop(p, 'bot'); await act(p, 'fightcpu');
  await p.waitFor(`${C}.G.phase==='choose'`, 8000);
  await p.eval('history.back()'); await sleep(250);
  R.fight_back_sheet = await p.eval(`document.querySelector('#ui .sheet') && document.querySelector('#ui .sheet').textContent`);
  await p.shot(`${OUT}/luta_voltar_confirmacao_${tag}.png`);
  await p.tapSel('#ui [data-a=sheetno]'); await sleep(150);
  const before = await p.eval(`({lutas:${C}.STATS.lutas, d:${C}.STATS.d})`);
  await p.hold('#pause', 800); await sleep(400);
  if (await p.eval(`!!document.querySelector('#rating.show')`)) await p.tapSel('[data-rate=skip]');
  await waitTop(p, 'jogar');
  R.quit_II = { before, after: await p.eval(`({lutas:${C}.STATS.lutas, d:${C}.STATS.d, seq:${C}.STATS.seq})`), hist0: await p.eval(`${C}.HIST[0].resultado`) };
  await act(p, 'back'); await waitTop(p, 'hub'); await shot(p, '07_hub_com_lutas');
  await act(p, 'goprofile'); await waitTop(p, 'perfil'); await shot(p, '16_perfil');
  R.perfil = await p.eval(`[...document.querySelectorAll('#ui .scr.show .kv')].map(e=>e.innerText.replace(/\\n/g,' = '))`);
  R.perfil_stats = await p.eval(`({decididas:${C}.STATS.v+${C}.STATS.d, rodadas:${C}.STATS.rodadas})`);
  await act(p, 'gohist'); await waitTop(p, 'hist'); await shot(p, '17_historico');
  R.hist_text = await p.eval(`[...document.querySelectorAll('#ui .hist')].map(e=>e.innerText.replace(/\\n/g,' | '))`);
  // Praticar pelo Hub e Pular (sem confirmação) volta ao Hub
  await p.eval('history.back()'); await waitTop(p, 'perfil'); await p.eval('history.back()'); await waitTop(p, 'hub');
  R.badge_before = await p.eval(`!!document.querySelector('#ui [data-a=gotut]') && ${C}.PROF.tutorial`);
  await act(p, 'gotut'); await p.waitFor(`${C}.G.mode==='tut'`, 5000); await sleep(500); await p.tapSel('#tutskip'); await waitTop(p, 'hub');
  R.practice_skip = await p.eval(`${C}.PROF.tutorial`);
  R.errors = p.errors.slice(); R.bad = p.bad.slice();
} catch (e) { R.exception = String(e.stack || e); }
b.close();
console.log(JSON.stringify(R, null, 1));
