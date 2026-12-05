# CAPI — uma jornada pelos biomas do Brasil

Jogo web estático, sem build: módulos ES servidos direto. As dependências (three.js e seus addons de pós-processamento, Phaser) vêm de CDN.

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
| `game/engine.js` | Motor: terreno voxel (malha única com oclusão de ambiente), céu, água, pós-processamento, Capi, câmera, HUD, missões, save |
| `game/chapters/` | Um arquivo por capítulo (terreno, cores, NPCs, diálogos, itens, mecânicas) + `index.js` com a lista da jornada |
| `game/diario.js`, `game/diario.html` | Diário da Capi: fichas desbloqueadas no jogo (tecla `J`) e página própria |
| `game/conteudo/` | Conteúdo didático separado do código: `fichas.js` (bichos, plantas, ambiente) e `lendas.js` (uma lenda por capítulo) |
| `game/mapa.html` | Mapa da jornada: 9 capítulos, desbloqueados em sequência |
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
| 6 | Pampa | jogável | calor do corpo, geada à noite, minuano, ninhos de quero-quero, corrida contra a ema, vigia noturna, reencontro com o bando |
| 7 | Litoral | jogável | o bando segue a Capi (F chama), maré, arrebentação, banco de areia até a ilha na maré baixa, limpar o mangue, escoltar filhotes de tartaruga, levar o bando ao novo lar |
| 8 | Araucárias | jogável | serra fria com neblina, pinhas maduras que caem, a gralha-azul que planta pinheiros, onça-parda, achar a nascente limpa |
| 9 | Cidade | jogável (final) | avenida com carros e semáforo (atravessar na faixa), trecho de rio com esgoto, recolher lixo, plantar mata ciliar, descobrir o que suja o rio |

A jornada está completa. Novo capítulo: criar `game/chapters/<id>.js` seguindo um dos existentes e incluí-lo em `chapters/index.js`.

## Conteúdo didático

- **Diário da Capi** (`J` no jogo, ou `game/diario.html`): fichas de bichos, plantas, ambiente e lendas. Cada ficha se desbloqueia sozinha: ao falar com um bicho, pegar um item ou ver um aviso (gatilhos em `conteudo/fichas.js`). Ficha nova dá 10 XP.
- **Lendas**: à noite, um bicho de cada capítulo ganha o marcador 🌙 e conta uma lenda (Minhocão, Tainá-Kan, Boto, Saci, Curupira, Boitatá, Sereia, Gralha-azul, Cobra Grande). Toda lenda termina com "o que tem de verdade", ligando a história a um fato. Ouvir dá 40 XP.
- Para revisar ou trocar texto, mexa só em `game/conteudo/`; o motor não precisa mudar.

Progresso fica no `localStorage`: `capi-progresso` (capítulo liberado, nível e XP herdados), `capi-diario` (fichas encontradas) e um save por capítulo.
## Gráficos

O capítulo descreve o mundo em blocos de 1 m, mas o motor desenha (e colide) em voxels de 1/3 de bloco: degraus de 1 bloco viram rampas de três degraus pequenos, e copas, troncos e pedras perdem as quinas. Longe da Capi o terreno volta a blocos inteiros, e o que está além da névoa não é desenhado.

Visual voxel estilizado: oclusão de ambiente por vértice no terreno, céu em degradê com sol e estrelas, água com espuma na margem, bloom, capim ao vento, pólen/vaga-lumes e morros no horizonte.
`G` alterna entre **alto** (bloom, sombra 2048) e **leve** (render direto, sombra 1024, terreno sem projetar sombra, detalhe fino só bem perto). Sem escolha salva, o jogo cai para leve sozinho se ficar abaixo de ~26 fps. A escolha fica em `localStorage` (`capi-gfx`).

Depuração no console: `__capi.start()`, `__capi.step(n, { KeyW: true })`, `__capi.ctx`.
