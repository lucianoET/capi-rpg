# CAPI — RPG no Pantanal

Jogo web estático: HTML de arquivo único, sem build. As dependências (three.js, Phaser) vêm de CDN.

## Rodar

```bash
python3 -m http.server 8765
```

Abra http://localhost:8765. É preciso usar o servidor HTTP: o jogo usa `importmap` e módulos ES, que não carregam via `file://`.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `index.html` | Menu inicial com links para tudo |
| `game/` | Jogo principal: demo RPG 3D (three.js 0.160) |
| `game/minigames/` | Minigames abertos de dentro do jogo (Phaser 3.55) |
| `prototypes/` | Protótipos 2D antigos (Phaser), só para consulta |
| `reference/moodboard/` | Fotos de referência de bancos de imagens. **Não usar no jogo**: não têm licença |

Os sprites, tilesets e músicas ficam em `../Assets` (145 MB), fora deste repositório.
