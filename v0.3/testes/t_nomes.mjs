// Gerador v0.3.1 (todas as combinações contra a lista de bloqueio) e regra de 7 pontos do Community para o nome digitado.
// Uso: node t_nomes.mjs URL_DA_BUILD_DE_TESTE PASTA_DE_PRINTS
import { launch, page, sleep } from './cdp.mjs';
const BASE = process.argv[2], OUT = process.argv[3];
const C = 'window.__camarao';
const R = {};
const b = await launch(9390);
try {
  for (const lang of ['pt-BR', 'en-US']) {
    const p = await page(b, { lang });
    await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
    R[lang] = await p.eval(`(()=>{const C=${C};const g=C.genAll();
      const A=[...new Set(g.combos.map(c=>c.split(' ')[0]))];
      const partners=A.map(a=>[a,g.combos.filter(c=>c.startsWith(a+' ')).length]);
      const bad=g.combos.concat(g.fixed).filter(n=>C.nameError(n));
      const sample=[];for(let i=0;i<500;i++)sample.push(C.genName());
      return {combos:g.combos.length, fixed:g.fixed.length, min_partners:Math.min(...partners.map(x=>x[1])), worst:partners.sort((x,y)=>x[1]-y[1]).slice(0,3),
        blocked_or_invalid:bad, sample_bad:sample.filter(n=>C.nameError(n)||[...n].length>12),
        old_words_present:['Canudo','Brisa','Concha','Boia','Tranco','de Coco','Tiny','Big','Salty','Buoy','Crab','Brisa Forte','Soco de Coco','Concha Firme','Sea Breeze','High Antenna'].filter(w=>g.combos.some(c=>c.split(' ')[0]===w||c.endsWith(' '+w))||g.fixed.includes(w)),
        banned_pairs_present:['Happy Hook','Happy Shack','Rowdy Paddle','Tapa Doce','Tapa Grande','Tapa Gigante','Coice Doce','Coice Grande','Vento Doce'].filter(n=>g.combos.includes(n)),
        cfg_version:C.NAMECFG.versao}})()`);
    if (lang === 'pt-BR') {
      const cases = ['Maré do Píer', 'Pé', 'Píer', 'Puuuta', 'P.u.t.a', 'p-u_t a', '5hit', 'Fuuuck', 'Escudo', 'Pausa', 'Classe', 'Cu Doce', 'Pau Forte', 'Rosinha', 'Admin', 'Daniel', 'Danielle', 'Bate-Casca', 'Primsh 2',
        'Siri 123', 'Siri 12345', 'siri.com', 'www.siri', 'Si​ri', 'Ѕiri', 'Пётр', 'Siri 😀', 'Nimble Prawn',
        // notas do Community (v2)
        'Escudo Cu', 'Pausa Pau', 'Pu-ta Doce', 'P-u-t-a Doce', 'Pu ta', 'P u t a', 'puta2', 'Pé do Cais', 'Pé do Mar', 'Bun.da', 'Pica-pau', 'Picapau', 'Moby Dick', 'Pauzinho', 'Pica Pau Cu', 'KKK Siri', 'Kukluxklan', 'Caraiho',
        // nomes legítimos que não podem barrar
        'Disputa', 'Peacock', 'Hancock', 'Scunthorpe', 'Glass', 'Grape', 'Deputado', 'Computador', 'Reputação', 'Enviado', 'Porrada', 'Escudo', 'Cultura', 'Nigéria', 'Kian', 'Daniela', 'Paulo', 'Atwater', 'Booby', 'Siri Pinto',
        // falsos positivos aceitos pelo Community
        'Putin Jr', 'Mod Squad', 'Ana L'];
      R.filtro = await p.eval(`(()=>{const C=${C};const gen=C.t('ui.name.err.blocked');return ${JSON.stringify(cases)}.map(s=>{const e=C.nameError(s);return [s, e?(e===gen?'BLOQUEADO (msg genérica)':e):'ok', C.nameBlockReason(s)||C.nameFormatAbuse(s)||'']})})()`);
      R.rival = await p.eval(`(()=>{const C=${C};const a=[C.shownRivalName('Maré do Píer'), C.shownRivalName('Admin'), C.shownRivalName('Siri 99999'), C.shownRivalName(42)]; C.reportName('Maré do Píer'); a.push(C.shownRivalName('MARÉ DO PÍER')); return a})()`);
      // trava da ficha: 3 nomes barrados seguidos
      await p.eval(`localStorage.clear()`); await p.goto(BASE); await p.waitFor(`${C} && ${C}.NAV.top()==='titulo'`, 30000);
      await p.eval(`(()=>{const C=${C};C.ACT.editname ? 0 : 0; })()`);
      await p.eval(`${C}.NAV.reset(['ficha'])`); await sleep(100);
      await p.eval(`(()=>{const C=${C};C.FICHA.name=C.genName();C.NAV.render('ficha')})()`); await sleep(300);
      for (const s of ['Admin', 'Siri ok', 'Puuuta', 'Siri ok', 'Daniel']) { await p.eval(`(()=>{const i=document.querySelector('#namein');i.focus();i.select();})()`); await p.type(s); await sleep(150); }
      await sleep(300);
      R.trava = await p.eval(`({locked:${C}.nameLocked(), readonly:document.querySelector('#namein').readOnly, value:document.querySelector('#namein').value, hint:document.querySelector('#namehint').textContent, ok_disabled:document.querySelector('#fichaok').disabled})`);
      await p.shot(`${OUT}/06_ficha_trava_pt.png`);
    }
    R['errors_' + lang] = p.errors.slice(); R['bad_' + lang] = p.bad.slice();
  }
} catch (e) { R.exception = String(e.stack || e); }
b.close();
console.log(JSON.stringify(R, null, 1));
