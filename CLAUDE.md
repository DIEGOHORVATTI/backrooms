# Backrooms (pasta game) • instruções para o Claude

Jogo de terror em primeira pessoa para o celular, feito para o Ravi, com classificação até 12 anos,
afilhado do Diego. Roda no navegador com three.js r170. Você grava tudo com uma
filmadora VHS e atravessa uma escada de níveis. Cada nível tem a sua entidade,
da mais fraca à mais forte (o Nível 0 tem o Pirata Clark, pedido do Ravi, na versão mais calma), e ela quase sempre espia de trás de uma
parede em vez de atacar. Multiplayer de até 8 jogadores pelo nosso servidor de salas (`server/`, Cloudflare Worker com
Durable Objects em `rooms.horvatti.com`): a porta "COM AMIGO" cria a sala e o link `?room=`.

## Estrutura

- `src/config.ts`: medidas e velocidades (puro). `src/device.ts`: flags do navegador.
- `src/world/`: planta do escritório (`office.ts`, puro e testado), colisão e linha de
  visão (`collision.ts`, puro e testado), temas por nível (`themes/`), montagem da
  níveis (`stage.ts`, `shell.ts`, `walls.ts`, `door.ts`), sala inicial com as portas
  desenhadas a giz (`lobby.ts`, `chalkDoor.ts`), luzes
  reaproveitadas (`lights.ts`), elementos especiais de cada nível (`features/`: buracos com
  escada nos Poolrooms, elevadores no Hotel, fonte no Nível 94, vapor no Nível 2, geradores no Nível 3, balões e
  confete no Level Fun), sorrisos no céu do Nível 94 (`skySmiles.ts`) e móveis (`props/`: catálogo de modelos, cenas montadas e
  o conjunto de cada nível conforme a wiki dos Backrooms).
- `src/entities/`: dados de cada entidade (`kinds.ts`), modelo GLB animado
  (`model.ts`), movimento por código para modelo sem animação (`motion.ts`), Smiler e
  vulto de olhos vermelhos procedurais (`smiler.ts`). Guarda-roupa da sala inicial: `world/wardrobe.ts` e
  cor do traje em `player/suit.ts`, onde aparecer e se esconder
  (`spots.ts`) e comportamento (`brain.ts`: espiar, encarar, sumir, às vezes perseguir).
- `src/player/`: estado, controles (teclado, mouse e toque), corpo de hazmat posado
  à mão (`body.ts`) e filmadora (`camcorder.ts`).
- `src/game/`: escada de níveis (`levels.ts`), estado da partida e fluxo (sala → porta
  → níveis → fim).
- `src/render/`: renderer com o filtro VHS, texturas geradas em canvas e materiais.
- `src/audio/`: todo o som é sintetizado com Web Audio. `audio.ts` é o motor (geradores em `sources.ts`, eco por
  ambiente, canais contínuos), `sfx.ts` os efeitos (passos por tipo de chão, portas,
  pancadas, gotas, faíscas), `voices.ts` a voz de cada entidade e `ambience.ts` o clima de
  cada nível (vento em rajadas, água, tensão, coração, sons suspeitos aleatórios).
- `src/net/`: multiplayer. `link.ts` é a conexão WebSocket com a sala (`?server=` troca o
  servidor, usado nos testes), `protocol.ts` as mensagens, `ghosts.ts` os outros jogadores na
  tela e `coop.ts` a integração: os mobs miram no jogador mais perto.
- `src/modes/`: modos de jogo (`index.ts` escolhe pelo tipo do mapa, `round.ts` faz as rodadas comandadas pelo menor id). `infect.ts` é o CONTÁGIO (o monstro pega e quem é pego vira monstro), `tapes.ts` o FITAS (juntar fitas na base, roubar, trancar; o monstro caça quem carrega). `hunt.ts` é o esconde-esconde (porta ESCONDER na sala inicial,
  mapa menor cheio de móveis, quem está no mapa com o menor id comanda as rodadas, E vira objeto ou
  pega; o disfarce dura 25 s, a câmera fica no topo do móvel e não pode repetir o mesmo; `?hunt=fast` encurta tudo para o teste).
- Cada jogador viaja sozinho entre níveis; o mapa de cada nível sai do código da sala e o monstro é
  comandado pelo jogador de menor id naquele nível. Todo nível tem a volta (giz no Nível 0, porta
  ENTRADA nos outros).
- `server/`: servidor de salas. `room.ts` (uma sala por código: repassa mensagens, escolhe o
  dono, até 8 jogadores, WebSocket com hibernação) e `lobby.ts` (lista de salas abertas em
  `/rooms`). Publicar com `bun run deploy:rooms` usando `CLOUDFLARE_API_TOKEN` e
  `CLOUDFLARE_ACCOUNT_ID` do `../.env`. Nomes técnicos sempre em inglês.
- `src/debug/hooks.ts`: `window.backrooms`, usado só pelo `e2e/playtest.ts`.
- PWA: `manifest.webmanifest`, `sw.js` (cache das `assets/`, só em https) e `icons/`, gerados por
  `bun tools/icons.ts`. Imagem de compartilhamento (WhatsApp) em `icons/og.jpg`, gerada por
  `bun tools/og-image.ts` com o `serve` rodando. É a base para a Play Store.
- Android (TWA): `twa/twa-manifest.json` e o workflow manual `.github/workflows/android.yml`
  (Bubblewrap na nuvem; nunca buildar Android local). A chave de upload fica fora do repo e vai
  para os secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` e `ANDROID_KEY_PASSWORD`.
  `tools/android-key.sh` cria a chave e a senha em `../` (fora do repo), envia os secrets e
  dispara o build. A cada versão, subir `appVersionCode` e `appVersion`. Política de privacidade em `privacy.html`.
- `assets/`: modelos CC-BY do Sketchfab (autores em `CREDITS.txt`) e texturas CC0.

## Regras

- Código sem comentários, sem ponto e vírgula, aspas simples, 2 espaços, 100 colunas.
  Identificadores em inglês, texto do jogador em pt-BR.
- Arquivo acima de 300 linhas é sinal de problema: extraia.
- Lógica pura (planta, colisão) não importa three nem o DOM, e tem teste.
- Lint é `oxlint` e format é `oxfmt`. Nunca ESLint, Biome ou Prettier.
- Modelo novo do Sketchfab: só CC-BY, encolher as texturas com
  `bun tools/shrink-glb.ts bruto.glb x.glb 1024` e comprimir com
  `bun tools/optimize-glb.ts x.glb assets/models/x.glb [proporção da malha]` (meshopt; o
  carregador é `render/gltf.ts`) antes de entrar em `assets/` e registrar o autor em `CREDITS.txt` e na tela final do `index.html`.
- Tokens do Sketchfab e do OpenRouter ficam em `../.env`. Nunca imprimir.
- Publicado em https://backrooms.horvatti.com (projeto Vercel `backrooms`, sem ligação com o
  Git: `git.deploymentEnabled: false` no `vercel.json`, nenhum push faz deploy). Publicar de novo com `bun run deploy`, só quando o Diego
  pedir. Sobe só o que `.vercelignore` libera (página, `dist/`, `assets/`), já compilado.
- Nada de arte com direito autoral de terceiros (ex.: quadros do Beksiński), mesmo que o
  modelo esteja como CC-BY no Sketchfab: o repositório é público.

## Rodar

`bun install`, `bun run dev` (build em watch) e `bun run serve` (porta 8780, sem cache).

## Verificação

`bun run ci && bun run playtest` e, mexendo em multiplayer, `bun run playtest:coop` (sobe o
servidor de salas local com `wrangler dev`).
