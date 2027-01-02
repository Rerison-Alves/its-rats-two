# AGENTS.md — Its Rats Two

Contexto para agentes de código e novos colaboradores. O dono do projeto se comunica em português (Brasil); responda em português.

## O produto
Jogo cooperativo 3D, em terceira pessoa, para 2 jogadores no mesmo Wi-Fi, em celulares. Um casal de ratinhos (**Nino** e **Lila**) com mochilas resolve desafios numa floresta: 5 fases, 10 desafios cada, sempre exigindo trabalho em dupla. Inspiração: *Hela: of Mice & Magic* (arte e personagens próprios, não copiar os do jogo).

## Comandos
| Comando | O que faz |
|---|---|
| `npm install` | instala o Three.js usado pelos testes |
| `npm start` | gera `dist/` e serve o jogo no navegador em `http://localhost:3000` |
| `npm run build` | junta HTML, CSS e módulos em `dist/index.html` |
| `npm test` | simula dois celulares: conexão, início da partida e movimento |
| `npm run apk` | gera e assina `dist/its-rats-two.apk` |

`npm test` não cobre gráficos, desafios nem o servidor Java. Para mudanças visuais, confira num navegador com WebGL; shader quebrado não aparece nos testes.

## Arquitetura
- **Sem bundler nem módulos ES.** Os arquivos de `src/web/js` são concatenados na ordem de `modules.json` e compartilham o escopo global. A ordem importa. Arquivo novo precisa entrar no `modules.json`.
- **Three.js r128** (global `THREE`), sem addons. O pós-processamento é escrito à mão em `render/graphics.js`.
- **Encadeamento de `build(n)`:** `world/scenery.js` monta a fase; `render/optimization.js` e depois `render/graphics.js` reatribuem `build` para agrupar instâncias, converter materiais e descartar o cenário anterior.
- **App Android** (`android/`): WebView + servidor HTTP em Java na porta 8080, com descoberta por UDP na 8081 e varredura da rede como reserva.
- **Modo navegador** (`tools/serve.js`): servidor Node em `127.0.0.1:3000` que emula `/p?id=` (duas abas jogam em dupla). Detectado por `RATOS_WEB` (porta definida e usuário não Android): esconde o pad/botões de toque, ativa WASD + Espaço/Ctrl/E/Q/R/F/V/Z/P/C e mostra `#keys` no canto inferior direito durante o jogo. `V` / `🕊 Voar` liga o no-clip (`flyStep`: WASD horizontal, Espaço sobe, Ctrl desce; permitido no navegador também fora do treino solo). Clique no canvas pede `requestPointerLock` e o `mousemove` com `movementX/Y` gira a câmera (`Esc` solta; drag continua como reserva).

## Coordenadas
A física é "reta": `x` avança pela trilha, `z` é a lateral (normalmente 0 a 6, maior nas clareiras) e `y` é a altura. `ground(x)` dá o chão (-3 é rio). Só o desenho é curvo: `at(x, z, y)` converte para o mundo e também entorta os rios. Todo objeto de cenário deve passar por `at`/`place`.

## Rede
- `network/lan-room.js` imita uma sala: cada celular publica um JSON em `/p?id=` e recebe o de todos. O servidor Java **recusa corpos a partir de 8000 bytes**; cuidado ao aumentar o estado.
- O celular que criou a sala é o anfitrião e simula o mundo. **O convidado comanda o próprio ratinho**; o anfitrião só o reposiciona por um `kick` numerado (recomeço, coruja, catapulta).
- Estado novo de mecânica precisa: entrar em `snap()`, ser aplicado no convidado e ser zerado em `load()`.

## Fases e desafios
Cada fase é uma sequência de letras em `levels/levels.js`: `T` tronco-ponte, `H` tronco-degrau, `E` escadinha, `P` polia, `C` catapulta, `R` içar pela corda, `V` vitórias-régias, `F` ponte podre, `W` ventania, `G` roer árvore, `D` roda e portão, `O` coruja.

**Coruja** (`world/owl.js`; regras em `owlStep`, `gameplay/physics.js`): enquanto vigia, quem se mexe enche a barra de alerta sobre ela (pedido do dono, exceção a "sem dicas na tela"). Cheia, ela leva o ratinho (`ST.cap`), que fica sem controle até reaparecer antes da zona. Tempos nas constantes `OWL_*`.

## Gráficos
- Painel ⚙ com 11 efeitos e presets Baixo, Médio (padrão), Alto e Ultra.
- Árvores: `createTree(options)` em `world/trees.js` (`style`: `willow`, `bonsai`, `beam`), com três níveis de LOD e instanciamento.
- Pós-processamento (`render/graphics.js`): AO usa espiral determinística (sem rotação aleatória por pixel, que gerava sal-e-pimenta nas sombras) com viés proporcional à distância e oclusão máxima de 0,32; os normal maps usam derivada 5 e `KIND[*][1]` reduzido para manter o relevo suave e cartoon.

## Armadilhas já encontradas
- `mesh(pai, geo, mat, x, y, z, sx, sy=sx, sz=sx)`: um só número escala os três eixos.
- Geometria compartilhada precisa de `userData.shared`, senão é descartada ao trocar de fase.
- Material com shader próprio de folha usa `userData.noGX` para o painel gráfico não convertê-lo.
- A construção do cenário usa `rnd()` com semente: consumir um número a mais muda tudo que vem depois.
- Relevo visual não pode invadir a área jogável, porque não tem colisão.
- Em GPUs Mali/MediaTek, declare a textura de profundidade como `highp sampler2D`.
- Pixels transparentes pretos em texturas criam bordas escuras nas folhas.

## Preferências do dono
- Qualidade visual vem antes de cortar detalhe por desempenho; ele mede o FPS no aparelho e avisa. Imagem suave, sem pixelado.
- Estilo cartoon, cores ricas sem estourar, coerentes entre si. Árvores no padrão das fotos de referência (copa cheia em degradê, tronco retorcido com raízes).
- Desafios criativos e físicos, sem "botões que fazem coisas surgirem", sem dicas na tela e sem escolhas seguras. A corda deve ser obrigatória em alguns.
- Tudo que se move ou quebra precisa de animação; nada some de repente.
- Pedras variadas e nunca esféricas; rios curvos, com margens em declive e areia.
- Menu com Continuar, Novo jogo e Entrar em uma sala (sem escolha de fase). Sem botão de tela cheia.

## Pendências conhecidas
- A coruja (`world/owl.js`) foi conferida só em navegador sem GPU; falta validar visual e FPS em celular real.
- Ele pediu 50 desafios todos diferentes; hoje são 12 mecânicas, que se repetem entre fases.
- A correção das listras de oclusão no MediaTek não foi confirmada em aparelho.
- A v18 não foi testada em celular real (FPS, LOD, modo voar, lag).
- Os testes não cobrem os 12 desafios de ponta a ponta.

## Cuidados
- `android/keystore/ratinhos.jks` assina as atualizações: não publicar nem substituir.
- A cada APK novo, aumente `versionCode` e `versionName` no `AndroidManifest.xml`.
