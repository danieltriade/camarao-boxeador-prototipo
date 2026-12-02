// Build da v0.3 do protótipo (Node 22, sem dependências).
//   node build.mjs teste [--out DIR] [--assets RAIZ_COM_assets/] [--build N]
//   node build.mjs loja  [--out DIR] [--assets RAIZ_COM_assets/] [--build N]
// - Embute os textos dos CSVs do Narrative (fonte única dos textos PT-BR/EN).
// - Perfil "teste": DEV_TOOLS = true (tela 20, toque longo na versão, regras alternativas, export/apagar CSV, nota de sessão).
// - Perfil "loja": DEV_TOOLS = false e os blocos DEV:INICIO..DEV:FIM SAEM DO ARQUIVO (remoção em tempo de build).
//   Falha (código 1) se sobrar qualquer vestígio da área de dev no pacote. Só esta saída pode ir para a Google Play e para a web publicada.
// - Com --assets, copia para OUT/assets só o que o jogo usa, inclusive os OFL-*.txt das fontes (obrigação da OFL 1.1).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const profile = args[0];
if (!['teste', 'loja'].includes(profile)) { console.error('uso: node build.mjs teste|loja [--out DIR] [--assets RAIZ] [--build N]'); process.exit(2); }
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(opt('out', path.join(HERE, 'dist', profile)));
const ASSETS = opt('assets', null);
const BUILD_N = parseInt(opt('build', '1'), 10) || 1;
// CSVs: por padrão, os da base (prototipos/camarao-web-v0.3 fica dois níveis abaixo de files/)
const BASE = path.resolve(HERE, '..', '..');
const CSV_MENU = opt('csv-menu', path.join(BASE, 'Narrative Designer - Strings Menu v0.3.csv'));
const CSV_OLD = opt('csv-luta', path.join(BASE, 'Narrative Designer - Strings Camarão Boxeador.csv'));

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const STR = {};
let nMenu = 0, nOld = 0, skipped = 0;
for (const r of parseCSV(fs.readFileSync(CSV_OLD, 'utf8'))) { if (!r.id) continue; STR[r.id] = [r.pt_BR, r.en || r.pt_BR]; nOld++; }
for (const r of parseCSV(fs.readFileSync(CSV_MENU, 'utf8'))) {
  if (!r.id) continue;
  if (r.tipo === 'ref' || /^(FORA DE USO|MIGRADA)/.test(r.nota || '')) { skipped++; delete STR[r.id]; continue; } // linhas de referência e fora de uso: ignoradas
  STR[r.id] = [r.pt_BR, r.en || r.pt_BR]; nMenu++;
}

let src = fs.readFileSync(path.join(HERE, 'fonte', 'index.html'), 'utf8');
const dev = profile === 'teste';
const put = (marker, value) => { const re = new RegExp('/\\*@' + marker + '\\*/[\\s\\S]*?/\\*@\\*/'); if (!re.test(src)) throw new Error('marcador ausente: ' + marker); src = src.replace(re, value); };
put('DEV_TOOLS', String(dev));
put('BUILD', String(BUILD_N));
put('STR', JSON.stringify(STR).replace(/</g, '\\u003c'));
// Lista de bloqueio de nomes (regra de 7 pontos do Community): embutida e também copiada como arquivo, para ser trocada sem nova versão na web
const NAMES_FILE = path.join(HERE, 'config', 'nomes_bloqueados.json');
const NAMES = JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8'));
put('NAMES', JSON.stringify(NAMES).replace(/</g, '\\u003c'));
if (!dev) {
  const before = src.length;
  src = src.replace(/\/\*DEV:INICIO\*\/[\s\S]*?\/\*DEV:FIM\*\//g, '').replace(/<!--DEV:INICIO-->[\s\S]*?<!--DEV:FIM-->/g, '');
  console.log(`loja: ${before - src.length} caracteres da área de dev removidos`);
} else {
  src = src.replace(/\/\*DEV:(INICIO|FIM)\*\//g, '').replace(/<!--DEV:(INICIO|FIM)-->/g, '');
}
// Nome do jogo: vem da chave menu_game_name (CSV se existir, senão o padrão em TMP no index.html). Ponto único da troca.
const GAME_NAME = (STR.menu_game_name && STR.menu_game_name[0]) || (src.match(/menu_game_name: \['([^']*)'/) || [])[1];
if (!GAME_NAME) { console.error('ERRO: chave menu_game_name não encontrada'); process.exit(1); }
src = src.replace(/<title>[^<]*<\/title>/, `<title>${GAME_NAME} - v0.3 (${dev ? 'teste' : 'loja'})</title>`);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), src);
fs.mkdirSync(path.join(OUT, 'config'), { recursive: true });
fs.copyFileSync(NAMES_FILE, path.join(OUT, 'config', 'nomes_bloqueados.json'));

if (ASSETS) {
  const root = path.resolve(ASSETS);
  const want = [
    'assets/arte/v0.1/ringue_balde.json', 'assets/arte/v0.1/ringue_balde.png', 'assets/arte/v0.1/ui_sheet.json', 'assets/arte/v0.1/ui_sheet.png',
    'assets/arte/v0.1/fx_sheet.json', 'assets/arte/v0.1/fx_sheet.png', 'assets/arte/v0.1/camarao_sheet.json', 'assets/arte/v0.1/camarao_sheet.png', 'assets/arte/v0.1/camarao_sheet_p2.png',
    'assets/arte/v0.3-luta/marcador_chao.json', 'assets/arte/v0.3-luta/marcador_chao.png',
    'assets/arte/v0.3-menu/fontes/Silkscreen-Regular.ttf', 'assets/arte/v0.3-menu/fontes/Silkscreen-Bold.ttf', 'assets/arte/v0.3-menu/fontes/PixelifySans.ttf',
    'assets/arte/v0.3-menu/fontes/OFL-Silkscreen.txt', 'assets/arte/v0.3-menu/fontes/OFL-PixelifySans.txt',
    'assets/audio/v0.1/manifest.json',
  ];
  // Logo em arte (v0.6 final, direção A): pilha e linha, PT e EN, nas três escalas, e a folha de animação do título
  for (const id of ['bate-casca', 'shell-spat']) { for (const v of ['pilha', 'linha']) for (const sc of ['1x', 'x2', 'x4']) want.push(`assets/arte/v0.6-logo/final/logo/logo_${id}_${v}_${sc}.png`); want.push(`assets/arte/v0.6-logo/final/animacao/logo_${id}_titulo_folha_1x.png`); }
  want.push('assets/arte/v0.6-logo/final/animacao/logo_animacao.json');
  // v0.4 (DEC-011): corpos com forte_antecipa_2, retratos do placar, rádio, despertador e onomatopeias
  for (const id of ['padrao', 'rosinha', 'bigodao', 'pistola']) for (const s of ['.json', '.png', '_p2.png']) { want.push(`assets/arte/v0.5-elenco/sheets/camarao_${id}_sheet_80${s}`); want.push(`assets/arte/v0.5-elenco/expressoes/expressoes_${id}_v05${s}`); }
  for (const s of ['ui_extras_sheet', 'fx_extras_sheet']) for (const e of ['.json', '.png']) want.push(`assets/arte/v0.4-extras/${s}${e}`);
  for (const e of ['.json', '.png']) want.push(`assets/arte/v0.4-extras/fx_onomatopeias_sheet${e}`);
  // cenário animado (nota v0.4, seção 6): 12 camadas
  for (const f of fs.readdirSync(path.join(root, 'assets/arte/v0.4-extras/cenario_animado'))) if (/^camada_.*\.(png|json)$/.test(f)) want.push('assets/arte/v0.4-extras/cenario_animado/' + f);
  for (const d of ['assets/audio/v0.1/sfx', 'assets/audio/v0.1/music']) for (const f of fs.readdirSync(path.join(root, d))) want.push(d + '/' + f);
  let n = 0;
  for (const w of want) { const from = path.join(root, w); if (!fs.existsSync(from)) { console.warn('asset ausente:', w); continue; } const to = path.join(OUT, w); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); n++; }
  // Licenças das fontes (OFL 1.1, cláusula 2): também em licencas/, visíveis pela tela Créditos > Licenças
  fs.mkdirSync(path.join(OUT, 'licencas'), { recursive: true });
  for (const f of ['OFL-Silkscreen.txt', 'OFL-PixelifySans.txt']) { fs.copyFileSync(path.join(root, 'assets/arte/v0.3-menu/fontes', f), path.join(OUT, 'licencas', f)); n++; }
  console.log(`assets copiados: ${n}`);
}

// Conferência da build de loja: nada da área de dev pode estar no pacote
if (!dev) {
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(html|js|mjs|css|json)$/i.test(e.name)) files.push(p); } };
  walk(OUT);
  const bad = [/Playtest \(dev\)/, /DEV:INICIO|DEV:FIM/, /DEV_TOOLS\s*=\s*\/\*@DEV_TOOLS\*\/true|DEV_TOOLS\s*=\s*true/, /exportcsv|toCSV|camarao_v03_dev_regras|Fim da sessão/];
  const hits = [];
  for (const f of files) { const s = fs.readFileSync(f, 'utf8'); for (const re of bad) if (re.test(s)) hits.push(`${path.relative(OUT, f)}: ${re}`); }
  if (hits.length) { console.error('BUILD DE LOJA RECUSADA: a área de dev está no pacote:\n  ' + hits.join('\n  ')); process.exit(1); }
  console.log('conferência da loja: ok (sem "Playtest (dev)" nem código de dev no pacote)');
}
console.log(`${profile}: ${path.join(OUT, 'index.html')} | textos: ${nMenu} do menu + ${nOld} da luta (${skipped} linhas ref/fora de uso ignoradas)`);
