# Marca CAPI

![Logos](promo/logos.png)

## Conceito

A marca nasce do próprio jogo: a Capi é desenhada em **voxels**, com as mesmas cores do modelo 3D (`makeCapi()` em `game/engine.js`): pelo `#e6b078`, coleira azul com peixinho e mochila marrom. O letreiro **CAPI** é feito de blocos, como o mundo do jogo. A **faixa de nove cores** embaixo do nome são os nove biomas, na ordem da jornada e com as cores do mapa (`game/chapters/index.js`).

## Arquivos

| Arquivo | Uso |
|---|---|
| `logo/capi-logo.svg` | Principal, horizontal, fundo claro |
| `logo/capi-logo-escuro.svg` | Principal para fundo escuro |
| `logo/capi-logo-vertical.svg`, `logo/capi-logo-vertical-escuro.svg` | Empilhado (capas, cartazes, menu do jogo) |
| `logo/capi-selo.svg` | **Alternativa A**: selo de pergaminho, na linguagem do mapa da jornada. Bom para adesivo, certificado, carimbo de “capítulo concluído” |
| `logo/capi-letreiro.svg` | **Alternativa B**: só o nome, com a Capi andando em cima do “I”. Para rodapés e espaços estreitos |
| `logo/capi-icone.svg`, `logo/capi-icone-maskable.svg` | Ícone do app: a Capi nadando, só com a cabeça fora d'água, como capivara de verdade |
| `../favicon.ico`, `../favicon.svg`, `../apple-touch-icon.png`, `../icons/` | Ícones do site e do PWA (`../manifest.webmanifest`) |
| `promo/social-preview.png` | Imagem de compartilhamento (GitHub e Open Graph, 1280×640) |
| `promo/banner.jpg` | Banner do README |
| `promo/bioma-*.jpg` | Nove cards (1080×1350) para redes sociais ou mural da escola |
| `promo/qr-capi-rpg.svg` | QR code para https://lucianoet.github.io/capi-rpg/ |
| `screenshots/` | Capturas reais do jogo (gráficos no modo alto) |

Os SVGs são gerados por `src/logo.py` (a Capi em grade de voxels fica em `src/capi_grid.py`): `python3 brand/src/logo.py brand/logo`. Para mudar a Capi, edite a grade em vez de mexer nos SVGs à mão.

## Paleta

![Paleta](promo/paleta.png)

## Tipografia

- **Fredoka** (títulos): arredondada, amiga, lê bem em tamanho grande.
- **Nunito** (texto): legível para crianças, com acentos bem desenhados.

As duas estão em `fonts/`, com licença SIL Open Font License (arquivos `OFL-*.txt`). O lema dentro dos SVGs usa Nunito; sem a fonte instalada, cai para Trebuchet/Arial.

## Regras rápidas

- Não estique nem gire o logo; não troque as cores dos biomas na faixa.
- Deixe uma margem livre de pelo menos a altura de uma letra do letreiro em volta do logo.
- Em fundo escuro, use as versões `-escuro`.
- Em tamanhos abaixo de 48 px, use só o ícone.
- Não use fotos de bancos de imagens sem licença em peças de divulgação nem no repositório.
