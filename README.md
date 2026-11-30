# Camarão Boxeador - protótipo web v0.2

Protótipo **descartável**, feito só para playtest. Não é o jogo final e pode sumir ou mudar a qualquer momento.

- Jogar (v0.2, com arte e som): https://danieltriade.github.io/camarao-boxeador-prototipo/
- Versão anterior (v0.1, formas simples e sem som): https://danieltriade.github.io/camarao-boxeador-prototipo/v0.1/
- Modos: contra o computador e online (um celular por jogador, por código de sala, via PeerJS/WebRTC). As salas da v0.1 e da v0.2 são separadas.
- Os dados do playtest ficam só no próprio aparelho (localStorage), separados por versão. Nada é enviado para servidor do projeto, sem analytics.
- O online usa o servidor público de sinalização do PeerJS apenas para as duas pessoas se encontrarem; as jogadas vão direto entre os aparelhos.

## Estrutura
- `index.html` - v0.2 (HTML, canvas e JavaScript, sem build)
- `v0.1/index.html` - v0.1 sem alterações
- `assets/arte/v0.1/` - pixel art do Diretor de Arte (sheets, ringue, efeitos e UI, com os JSONs)
- `assets/audio/v0.1/` - efeitos (WAV), músicas (MP3) e `manifest.json` do Diretor de Áudio. Obra própria do estúdio.

Biblioteca de terceiros: [PeerJS](https://peerjs.com) 1.5.4 (licença MIT), carregada do unpkg com verificação de integridade (SRI).
