# CAPI — uma jornada pelos biomas do Brasil

Jogo web estático, sem build: módulos ES servidos direto. As dependências (three.js, Phaser) vêm de CDN.

## Rodar

```bash
python3 serve.py
```

Abra http://localhost:8765. É preciso usar o servidor HTTP: o jogo usa `importmap` e módulos ES, que não carregam via `file://`.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `index.html` | Menu inicial |
| `serve.py` | Servidor de desenvolvimento sem cache |
| `game/index.html` | Página do jogo (HUD). Abre o capítulo de `?cap=<id>` |
| `game/engine.js` | Motor: terreno voxel, Capi, câmera, HUD, missões, save |
| `game/chapters/` | Um arquivo por capítulo (terreno, cores, NPCs, diálogos, itens, mecânicas) + `index.js` com a lista da jornada |
| `game/mapa.html` | Mapa da jornada: 6 capítulos, desbloqueados em sequência |
| `game/minigames/` | Minigames abertos de dentro do jogo (Phaser 3.55) |
| `prototypes/` | Protótipos 2D antigos (Phaser), só para consulta |
| `reference/moodboard/` | Fotos de referência de bancos de imagens. **Não usar no jogo**: não têm licença |

Os sprites, tilesets e músicas ficam em `../capi-assets` (145 MB), fora deste repositório.

## Capítulos

| # | Bioma | Estado | Mecânica |
|---|---|---|---|
| 1 | Pantanal | jogável | cheia e vazante, onça, piranhas |
| 2 | Cerrado | jogável | sede, queimadas que se espalham; Capi molhada apaga o fogo |
| 3 | Amazônia | jogável | correnteza do rio, troncos que carregam a Capi, sucuri no igapó, chuva que enche o rio |
| 4 | Caatinga | jogável | sede forte (pior ao meio-dia, menor na sombra), cacimbas que secam, mandacaru e umbu, serra para escalar, cascavéis, redemoinhos |
| 5 | Mata Atlântica | jogável | estrada com carros, passagem de fauna sob a ponte, plantar mudas para ligar a mata, ponte de cordas dos micos, cachoeira |
| 6 | Pampa | jogável (final) | calor do corpo, geada à noite, minuano, ninhos de quero-quero, corrida contra a ema, vigia noturna, reencontro com o bando |

A jornada está completa. Novo capítulo: criar `game/chapters/<id>.js` seguindo um dos existentes e incluí-lo em `chapters/index.js`.

Progresso fica no `localStorage`: `capi-progresso` (capítulo liberado, nível e XP herdados) e um save por capítulo.
Depuração no console: `__capi.start()`, `__capi.step(n, { KeyW: true })`, `__capi.ctx`.
