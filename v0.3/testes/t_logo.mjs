// Logo v0.6 (direção A): título, carregando, hub e créditos nos 5 tamanhos, em PT e EN, mais "Reduzir movimento".
// Confere posições (em px lógicos do palco), variante do logo, ausência de rolagem, a animação do título (entrada + brilho a cada 4 s),
// que o timer para ao sair do título e que, com "Reduzir movimento" (opção do jogo ou do sistema), não há entrada, brilho nem timer.
// Uso: node t_logo.mjs URL PASTA_PRINTS [L1xA1@dpr,...]
// Prints: PASTA/v06_logo_<tela>_<pt|en>_<LxA>.png só em 390x664 e 375x553 (os outros tamanhos só medem).
import { launch, page, sleep } from './cdp.mjs';
import fs from 'node:fs';
const [BASE, OUT, SZ] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const SIZES = (SZ || '375x553@3,390x664@3,393x659@3,360x640@3,412x780@2.625').split(',').map(s => { const [wh, d] = s.split('@'); const [w, h] = wh.split('x').map(Number); return { w, h, dpr: Number(d || 3) }; });
const SHOT = new Set(['390x664', '375x553']);
const C = 'window.__camarao';
const PERFIL = JSON.stringify(JSON.stringify({ versao: 1, nome: 'Maré do Píer', camarao: 'padrao', tutorial: 'completo' }));
// caixa de um elemento em px lógicos do palco
const BOX = (sel, ref = '#stage') => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const s = document.querySelector('${ref}').getBoundingClientRect(), u = ${C}.L.u, r = e.getBoundingClientRect();
  const q = v => Math.round(v * 100) / 100; return { x: q((r.left - s.left) / u), y: q((r.top - s.top) / u), w: q(r.width / u), h: q(r.height / u), b: q((r.bottom - s.top) / u), vis: getComputedStyle(e).visibility, src: e.src ? e.src.split('/').pop() : '' }; })()`;
// rolagem: documento e qualquer elemento visível com overflow que rola
const SCROLL = root => `(() => { const out = []; const R = document.querySelector(${JSON.stringify(root)}); if (!R) return ['sem ' + ${JSON.stringify(root)}];
  if (document.scrollingElement.scrollHeight > innerHeight + 1) out.push('documento ' + document.scrollingElement.scrollHeight + '>' + innerHeight);
  [R, ...R.querySelectorAll('*')].forEach(e => { const cs = getComputedStyle(e); if (cs.display === 'none') return; if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 1) out.push((e.id || e.className) + ' ' + e.scrollHeight + '>' + e.clientHeight); });
  const s = document.querySelector('#stage').getBoundingClientRect(); [...R.querySelectorAll('img,.plate,canvas,.lg,.lb,.t13,.b')].forEach(e => { if (getComputedStyle(e).visibility === 'hidden' || e.id === 'titleanim') return; /* o quadro da entrada começa acima da tela de propósito (o logo cai do alto) */ const r = e.getBoundingClientRect(); if (r.height && (r.bottom > s.bottom + 0.5 || r.top < s.top - 0.5)) out.push('fora do palco: ' + (e.id || e.className) + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom)); });
  return out; })()`;
const R = { tamanhos: {}, reduzir: {}, bad: [] };
const fail = (k, m) => R.bad.push(k + ': ' + m);
const b = await launch(9441);
try {
  for (const S of SIZES) for (const lang of ['pt-BR', 'en-US']) {
    const lg = lang.slice(0, 2), key = `${S.w}x${S.h}`, id = `${key} ${lg}`, res = (R.tamanhos[id] = {});
    const shot = async t => { if (SHOT.has(key)) await p.shot(`${OUT}/v06_logo_${t}_${lg}_${key}.png`); };
    const p = await page(b, { w: S.w, h: S.h, dpr: S.dpr, lang });
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
    const t0 = Date.now();
    const L = res.L = await p.eval(`({k:${C}.L.k,H:${C}.L.H,ST:${C}.L.ST,SB:${C}.L.SB,lang:${C}.LANG})`);
    const want = lg === 'pt' ? 'bate-casca' : 'shell-spat';
    const [pw, ph] = await p.eval(`${C}.logoDim('pilha')`), [lw, lh] = await p.eval(`${C}.logoDim('linha')`);
    // ---- 02 Título: logo pilha em ST+14, tarja 5 px abaixo, animação
    await sleep(120);
    const a0 = await p.eval(`({run:${C}.TITLE_ANIM.running(), ...${C}.TITLE_ANIM.stats})`);
    await sleep(Math.max(0, 1900 - (Date.now() - t0)));
    const a1 = await p.eval(`({run:${C}.TITLE_ANIM.running(), ...${C}.TITLE_ANIM.stats})`);
    const T = res.titulo = { logo: await p.eval(BOX('#titlelogo')), anim: await p.eval(BOX('#titleanim')), tarja: await p.eval(BOX('#titletag')), toque: await p.eval(BOX('#ui .scr.show .blink')), scroll: await p.eval(SCROLL('#ui .scr.show')), a0, a1 };
    if (!T.logo || !T.logo.src.includes(`logo_${want}_pilha_`)) fail(id, 'título sem o logo pilha ' + want + ' ' + JSON.stringify(T.logo));
    else {
      if (Math.abs(T.logo.y - (L.ST + 14)) > 0.05) fail(id, 'logo do título fora de ST+14: ' + T.logo.y);
      if (Math.abs(T.logo.x - Math.floor((180 - pw) / 2)) > 0.05 || Math.abs(T.logo.w - pw) > 0.05 || Math.abs(T.logo.h - ph) > 0.05) fail(id, 'logo do título com caixa errada ' + JSON.stringify(T.logo));
      if (Math.abs(T.tarja.y - (T.logo.b + 5)) > 0.05 || Math.abs(T.tarja.h - 13) > 0.05) fail(id, 'tarja fora do lugar ' + JSON.stringify(T.tarja));
      if (T.tarja.b > T.toque.y) fail(id, 'tarja encosta no "toque para começar"');
      if (!T.anim || Math.abs(T.anim.y + 28 - T.logo.y) > 0.05 || Math.abs(T.anim.x - T.logo.x) > 0.05) fail(id, 'quadro da animação fora da âncora ' + JSON.stringify(T.anim));
    }
    if (!(a0.entradas === 1 && a1.entradas === 1 && a1.brilhos >= 1 && a1.run)) fail(id, 'animação do título não rodou: ' + JSON.stringify({ a0, a1 }));
    if (T.scroll.length) fail(id, 'título rola: ' + T.scroll.join('; '));
    // brilho a cada 4 s: espera o 2º brilho começar (1,34 s + 4 s) e para num momento parado para o print
    if (SHOT.has(key)) {
      await p.waitFor(`${C}.TITLE_ANIM.stats.brilhos >= 2`, 6000).catch(() => fail(id, '2º brilho não veio em 4 s'));
      const t2 = Date.now(); res.titulo.brilho2_ms = t2 - t0;
      await sleep(900); // depois dos 700 ms do brilho: logo parado (PNG)
      res.titulo.parado = await p.eval(`[getComputedStyle(document.querySelector('#titlelogo')).visibility, getComputedStyle(document.querySelector('#titleanim')).visibility]`);
      if (res.titulo.parado.join() !== 'visible,hidden') fail(id, 'entre brilhos o PNG parado deveria aparecer: ' + res.titulo.parado);
      await shot('titulo');
    }
    // ---- 01 Carregando: topo = ST + max(12, min(120, H - 8 - h - 164)), sem rolar
    await p.eval(`(${C}.loadingScreen(), ${C}.paintLoading(), 1)`); await sleep(400);
    const dicaH = await p.eval(`(()=>{const c=document.querySelector('#loading .cnt'), u=${C}.L.u; return (c.lastElementChild.getBoundingClientRect().bottom - document.querySelector('#loadlogo').getBoundingClientRect().top)/u - ${ph}})()`);
    const topo = L.ST + Math.max(12, Math.min(120, Math.floor(L.H - 8 - ph - dicaH))); // regra da nota com a coluna medida (164 na nota)
    const Ld = res.carregando = { logo: await p.eval(BOX('#loadlogo', '#ldstage')), dica: await p.eval(BOX('#loading .cnt > .plate:last-child', '#ldstage')), palco: await p.eval(`[document.querySelector('#ldstage').getBoundingClientRect().left, document.querySelector('#stage').getBoundingClientRect().left]`), scroll: await p.eval(SCROLL('#loading')), topo_esperado: topo };
    if (!Ld.logo || !Ld.logo.src.includes(`logo_${want}_pilha_`)) fail(id, 'carregando sem o logo pilha');
    else {
      if (Math.abs(Ld.logo.y - topo) > 0.05) fail(id, `carregando: topo ${Ld.logo.y} != ${topo}`);
      if (Math.abs(Ld.logo.x - Math.floor((180 - pw) / 2)) > 0.05) fail(id, 'carregando: logo fora do centro em pixel inteiro ' + Ld.logo.x);
    }
    Ld.abaixo_do_logo = Math.round(dicaH * 100) / 100;
    if (Math.abs(Ld.palco[0] - Ld.palco[1]) > 0.01) fail(id, 'palco do carregando fora do palco do jogo ' + Ld.palco);
    if (Ld.dica && Ld.dica.b > L.H - 8 + 0.05) fail(id, 'carregando: coluna passa de H-8: ' + Ld.dica.b);
    if (Ld.scroll.length) fail(id, 'carregando rola: ' + Ld.scroll.join('; '));
    await shot('carregando');
    await p.eval(`document.querySelector('#loading').style.display='none'`);
    // ---- 07 Hub (com perfil): timer do título para ao sair
    await p.eval(`localStorage.setItem('camarao_perfil_v1', ${PERFIL})`);
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(300);
    await p.tap(Math.round(S.w / 2), Math.round(S.h * 0.6));
    await p.waitFor(`${C}.NAV.top()==='hub'`, 15000);
    const q1 = await p.eval(`${C}.TITLE_ANIM.stats.quadros`); await sleep(1500); const q2 = await p.eval(`${C}.TITLE_ANIM.stats.quadros`);
    const tall = L.H - L.ST >= 380, v = tall ? 'pilha' : 'linha', vh = tall ? ph : lh;
    const gy = L.H - (114 + L.SB) - 320 + 286;
    const Hb = res.hub = { variante: v, logo: await p.eval(BOX('#hublogo')), placa: await p.eval(BOX('#hubplate')), nome: await p.eval(BOX('#ui .scr.show .nameplate')), scroll: await p.eval(SCROLL('#ui .scr.show')), timer_parado: !(await p.eval(`${C}.TITLE_ANIM.running()`)) && q1 === q2 };
    if (!Hb.timer_parado) fail(id, 'timer do título continua depois de sair: ' + q1 + ' -> ' + q2);
    if (!Hb.logo || !Hb.logo.src.includes(`logo_${want}_${v}_`)) fail(id, 'hub sem o logo ' + v + ' ' + JSON.stringify(Hb.logo));
    else {
      if (Math.abs(Hb.logo.y - (L.ST + (tall ? 6 : 8))) > 0.05) fail(id, 'hub: logo fora do topo ' + Hb.logo.y);
      if (Math.abs(Hb.placa.y - (Hb.logo.b + (tall ? 4 : 5))) > 0.05) fail(id, 'hub: placa fora do lugar ' + Hb.placa.y);
      Hb.folga = Math.round((gy - 56 - Hb.placa.b) * 100) / 100; // 56 = altura visível do camarão acima do chão (medida do Diretor de Arte)
      if (Hb.folga < 0) fail(id, 'hub: placa encosta no camarão, folga ' + Hb.folga);
    }
    if (Hb.scroll.length) fail(id, 'hub rola: ' + Hb.scroll.join('; '));
    await shot('hub');
    // ---- Créditos: logo em linha
    await p.eval(`${C}.NAV.go('creditos')`); await sleep(400);
    const Cr = res.creditos = { logo: await p.eval(BOX('#credlogo')), scroll: await p.eval(SCROLL('#ui .scr.show')) };
    if (!Cr.logo || !Cr.logo.src.includes(`logo_${want}_linha_`) || Math.abs(Cr.logo.x - Math.floor((180 - lw) / 2)) > 0.05) fail(id, 'créditos sem o logo em linha centrado ' + JSON.stringify(Cr.logo));
    if (Cr.scroll.length) fail(id, 'créditos rolam: ' + Cr.scroll.join('; '));
    res.erros_js = p.errors.slice(); res.http_ruim = p.bad.slice();
    if (p.errors.length) fail(id, 'erros JS: ' + p.errors.join(' | '));
    if (p.bad.length) fail(id, 'HTTP: ' + p.bad.join(' | '));
    await p.s('Target.closeTarget', { targetId: (await p.s('Target.getTargetInfo')).targetInfo.targetId }).catch(() => {});
  }
  // ---- Reduzir movimento: opção do jogo e do sistema (390x664, PT e EN)
  for (const modo of ['opcao', 'sistema']) for (const lang of ['pt-BR', 'en-US']) {
    const id = `${modo} ${lang.slice(0, 2)}`;
    const p = await page(b, { w: 390, h: 664, dpr: 3, lang });
    if (modo === 'sistema') await p.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    else { await p.goto(BASE); await p.eval(`localStorage.setItem('camarao_v03_conforto', JSON.stringify({ motion: true }))`); }
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000); await sleep(2500);
    const r = R.reduzir[id] = { motion: await p.eval(`${C}.COMFORT.motion`), canvas: await p.eval(`!!document.querySelector('#titleanim')`), run: await p.eval(`${C}.TITLE_ANIM.running()`), stats: await p.eval(`({...${C}.TITLE_ANIM.stats})`), logo: await p.eval(BOX('#titlelogo')) };
    if (!r.motion || r.canvas || r.run || r.stats.quadros || r.stats.entradas || !r.logo || r.logo.vis !== 'visible') fail('reduzir ' + id, JSON.stringify(r));
    if (modo === 'opcao' && lang === 'pt-BR') await p.shot(`${OUT}/v06_logo_titulo_reduzir_movimento_pt_390x664.png`);
    if (p.errors.length) fail('reduzir ' + id, 'erros JS: ' + p.errors.join(' | '));
  }
} catch (e) { R.exception = String(e.stack || e); }
b.close();
const resumo = Object.fromEntries(Object.entries(R.tamanhos).map(([k, v]) => [k, { k: v.L?.k, H: v.L?.H, titulo_logo_y: v.titulo?.logo?.y, tarja_y: v.titulo?.tarja?.y, anim: v.titulo?.a1, carregando_topo: v.carregando?.logo?.y, fim_coluna: v.carregando?.dica?.b, hub: v.hub?.variante, hub_folga: v.hub?.folga, rolagem: [v.titulo?.scroll, v.carregando?.scroll, v.hub?.scroll, v.creditos?.scroll].flat().filter(Boolean) }]));
console.log(JSON.stringify({ resumo, reduzir: R.reduzir, bad: R.bad, exception: R.exception }, null, 1));
fs.writeFileSync(OUT + '/logo.json', JSON.stringify(R, null, 1));
