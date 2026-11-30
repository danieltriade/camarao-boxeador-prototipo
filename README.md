# Camarão Boxeador - protótipo web v0.1

Protótipo **descartável**, feito só para playtest. Não é o jogo final e pode sumir ou mudar a qualquer momento.

- Jogar: https://danieltriade.github.io/camarao-boxeador-prototipo/
- Modos: contra o computador e online (um celular por jogador, por código de sala, via PeerJS/WebRTC).
- Os dados do playtest ficam só no próprio aparelho (localStorage). Nada é enviado para servidor do projeto, sem analytics.
- O online usa o servidor público de sinalização do PeerJS apenas para as duas pessoas se encontrarem; as jogadas vão direto entre os aparelhos.

Biblioteca de terceiros: [PeerJS](https://peerjs.com) 1.5.4 (licença MIT), carregada do unpkg com verificação de integridade (SRI).
