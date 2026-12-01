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

## Dependências que ficam fora do repositório

A build lê da **Estúdio - Base Central** (`files/`):

- os CSVs de textos do Narrative (`Narrative Designer - Strings Menu v0.3.csv` e `Narrative Designer - Strings Camarão Boxeador.csv`);
- os assets do jogo, incluindo `assets/arte/v0.3-luta/`, `assets/arte/v0.3-menu/fontes/` (as TTF) e o áudio.

## Como rodar

```bash
B="<caminho da Base Central>/files"
# build de teste (com a área de dev: tela 20, regras alternativas, exportar CSV)
node v0.3/build.mjs teste --out /tmp/srv/teste --assets "$B" \
  --csv-menu "$B/Narrative Designer - Strings Menu v0.3.csv" \
  --csv-luta "$B/Narrative Designer - Strings Camarão Boxeador.csv"
# build de loja (remove a área de dev e FALHA com código 1 se sobrar qualquer vestígio)
node v0.3/build.mjs loja --out /tmp/srv/loja --assets "$B" \
  --csv-menu "$B/Narrative Designer - Strings Menu v0.3.csv" \
  --csv-luta "$B/Narrative Designer - Strings Camarão Boxeador.csv"
```

Só a saída `loja` pode ir para a web publicada e para a Google Play.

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

O nome vem de um ponto único: a chave `menu_game_name` (`TMP` no `fonte/index.html`; se o Narrative criar a chave no CSV, o CSV vence). Ela alimenta o logo em texto das telas 01, 02 e Créditos e o título da aba; a build grava o mesmo nome no `<title>`.
