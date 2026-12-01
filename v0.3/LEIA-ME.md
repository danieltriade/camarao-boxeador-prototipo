# Menu v0.3 (Bate-Casca) - código-fonte

Esta pasta guarda o **código-fonte** do menu v0.3. Não é a página publicada: o `fonte/index.html` só funciona depois da build, que embute os textos e a lista de nomes.

## Conteúdo

| Caminho | O que é |
|---|---|
| `fonte/index.html` | Jogo + menu (HTML único, sem dependências além do PeerJS por CDN) |
| `build.mjs` | Build (Node 22, sem pacotes npm). Perfis `teste` e `loja` |
| `config/nomes_bloqueados.json` | Lista oficial de nomes bloqueados (Community, versão 2) |
| `licencas/OFL-*.txt` | Licenças OFL 1.1 das fontes Silkscreen e Pixelify Sans |
| `testes/*.mjs` | Testes automáticos via Chrome headless (CDP) |

## Insumos da build (todos no repositório)

- `v0.3/textos/strings_menu_v0.3.csv` e `v0.3/textos/strings_luta.csv`: cópias dos CSVs do Narrative (a fonte de verdade continua na Estúdio - Base Central; ao mudar lá, copie de novo para cá);
- `assets/` na raiz: arte v0.1, v0.2, v0.3-luta, v0.3-menu (logo e fontes com os `OFL-*.txt`) e áudio v0.1.

## Publicação (GitHub Pages)

O workflow `.github/workflows/pages.yml` roda a cada push na `main` (ou manualmente): faz a build de **loja**, confere o pacote (licenças presentes, sem `fonte/`, `testes/`, `textos/` nem "Playtest (dev)") e publica **só** essa saída pelo fluxo oficial do Pages. Não usa segredos. A build de teste nunca vai para o site.

## Como rodar localmente

```bash
# na raiz do repositório
C="--assets . --csv-menu v0.3/textos/strings_menu_v0.3.csv --csv-luta v0.3/textos/strings_luta.csv"
node v0.3/build.mjs teste --out /tmp/srv/teste $C   # com a área de dev (tela 20, regras alternativas, exportar CSV)
node v0.3/build.mjs loja  --out /tmp/srv/loja  $C   # sem a área de dev; FALHA com código 1 se sobrar vestígio
cd /tmp/srv && python3 -m http.server 8770          # abra http://127.0.0.1:8770/teste/
```

## Testes

```bash
cd /tmp/srv && python3 -m http.server 8770 &
node v0.3/testes/t_menu.mjs   http://127.0.0.1:8770/teste/ /tmp/prints pt-BR   # e en-US
node v0.3/testes/t_loja.mjs   http://127.0.0.1:8770/loja/  /tmp/prints
node v0.3/testes/t_nomes.mjs  http://127.0.0.1:8770/teste/ /tmp/prints
node v0.3/testes/t_online.mjs http://127.0.0.1:8770/teste/ /tmp/prints   # usa o servidor público do PeerJS, precisa de internet
```

Cada teste termina com `"errors": []` e `"bad": []` quando passa. Precisa do Chrome/Chromium instalado.

## Nome do jogo

O nome vem de um ponto único: a chave `menu_game_name` (`TMP` no `fonte/index.html`; se o Narrative criar a chave no CSV, o CSV vence). Ela alimenta o texto alternativo do logo em imagem (telas 01, 02 e 07) e o título da aba; a build grava o mesmo nome no `<title>`.

## Logo (v0.3.1 do Diretor de Arte)

O logo é imagem, em `assets/arte/v0.3-menu/logo/` (nesta branch, na raiz do repositório). O idioma `pt*` mostra Bate-Casca e qualquer outro mostra Shell Spat.

- A versão `pilha` (106x40 ou 94x40) aparece nas telas 01 (topo em y 120), 02 (placa de 160x74 em x 10, y 42, com o logo no topo em y 50) e 07 (placa de 152x52, com o logo no topo em y 34).
- Em telas baixas (H < 380) o Hub usa a versão `linha` (132x14 ou 124x14).
- O arquivo escolhido (`_1x`, `_x2` ou `_x4`) é o que divide a escala inteira, para ampliar em pixel exato com `image-rendering: pixelated`.
- O texto alternativo vem da chave `menu_game_name`.

## Extras em pixel art v0.4 (DEC-011)

Arte em `assets/arte/v0.4-extras/` (nota do Diretor de Arte na base): corpos com o quadro `forte_antecipa_2` (forte = [4, 10, 5, 6], golpe ainda aos 220 ms), rádio de praia como locutor (texto da engine no visor; o `#ann` fica só para leitor de tela), despertador no placar no lugar da barra do painel, retratos com 6 expressões (P1/P2) e estrelinhas no forte e no nocaute.

- **Onomatopeias:** tabela `ONOMATOPEIA` no `fonte/index.html` (golpe que acertou -> animação do `fx_onomatopeias_sheet`; golpes iguais não mostram nenhuma). Posições em `ONO_DY`; o POW! treme 1 px e fica dentro da tela.
- **Cenário animado:** 12 camadas em `cenario_animado/` (`drawArena`, objeto `ARENA`): congela na contagem e na revelação, siris pulam no POW!, fazem "ooh" no nocaute e comemoram na vitória. A opção "Reduzir movimento" (Opções) deixa tudo no quadro 0 e liga sozinha com `prefers-reduced-motion`; os textos são provisórios até o Narrative criar `menu_opt_motion` no CSV.
- **Escala dos corpos:** `CHAR_SCALE` (inteira), ponto único para o elenco redesenhado.
- **Teste:** `node v0.3/testes/t_v04.mjs http://127.0.0.1:8770/teste/ /tmp/prints` (4 oponentes até o nocaute, vigia de nada antes da revelação, FPS). O `t_online.mjs` usa o mesmo vigia (`vigia_v04.mjs`).
- **/v0.1/:** o `pages.yml` copia a pasta `v0.1/` para o site, sem build.

## Elenco v0.5 em 80 px (aprovado em 01/12/2026)

Sheets em `assets/arte/v0.5-elenco/sheets/camarao_<id>_sheet_80.*` e retratos em `assets/arte/v0.5-elenco/expressoes/expressoes_<id>_v05.*` (célula 80x80, pivô (40,79), mesmos 11 quadros e estados do v0.4; paletas P1/P2 lidas do JSON novo). `CHAR_SCALE` continua 1: tamanho e pivô vêm do JSON.

- **Arena:** pivôs em x 54 e 126 (`FIGHTER_X`), como nas telas da rodada 4 do Diretor de Arte. O avanço do golpe usa a borda da frente máxima da animação inteira e pode recuar até 6 px (forte x forte: os dois socos de 38 px não cabem nos 72 px). O vigia mede a sobreposição dos corpos (`overlap`, em px lógicos; > 0 = sobreposto).
- **Menu:** cenas de sprite com 76 px de altura, prévia do seletor em 82x80 (x2), miniaturas enquadradas pelo topo do corpo (`head` no `cv`) e ícone 16x16 recortado do retrato neutro (`FACE_ICON`).
- **Trocar um personagem:** basta substituir os 3 arquivos do sheet e os 3 dos retratos com os mesmos nomes.
- **Testes:** `t_v04.mjs` (solo, `CPU=4` para FPS), `HOST=bigodao GUEST=pistola node t_online.mjs ...` (personagens diferentes) e `t_v05_telas.mjs URL PASTA meu oponente` (prints do menu e da luta).

## Telas do menu sem rolagem (01/12/2026)

- **Altura:** `visibleHeight()` usa o menor entre `innerHeight`, a sonda `#probeh` (100dvh, com 100svh/100vh de reserva) e o `visualViewport` fora da digitação; margens seguras por `env(safe-area-inset-*)`. O rodapé (`--PH`) tem 52 px lógicos + margem segura de baixo (antes 84, com um vão vazio embaixo dos botões); o rodapé do Hub é `HUB_RP()`.
- **Compactação (`fitScreen`):** depois de montar ou atualizar cada tela, se o conteúdo não cabe (altura, ou largura de um cartão), aplica em ordem `z1` espaços menores, `z2` código da sala, prévia do seletor, cartões de bot e botões menores, `z3` Valendo e campo numa linha (e Créditos/Restaurar, Apagar/Mudar nome lado a lado), `z4` diagrama dos golpes a 75%, `z5` diagrama atrás de "Como funciona?" (texto provisório `menu_tmp_howto`). Só Licenças rola (`.cnt.scroll`), por ser texto longo.
- **Teste:** `node v0.3/testes/t_altura.mjs URL PASTA [375x553@3,...]` abre todas as telas em cada tamanho e confere `scrollHeight <= clientHeight` e nada cortado.
