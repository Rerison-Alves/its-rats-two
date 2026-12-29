# Its Rats Two

Jogo cooperativo 3D para dois jogadores na mesma rede Wi-Fi (Three.js r128 + app Android com servidor embutido). Versão 19.

## Comandos
- `npm install` (só para os testes)
- `npm start` gera `dist/` e abre o jogo no navegador em `http://localhost:3000`
- `npm run build` gera `dist/index.html`
- `npm test` simula dois celulares conectando e jogando
- `npm run apk` gera `dist/its-rats-two.apk` (ver requisitos em `tools/build-apk.sh`)

## No navegador (sem APK)
`npm start` sobe um servidor local em `http://localhost:3000` (`tools/serve.js`), que também emula a sala `/p?id=` do app: abra duas abas para jogar em dupla no mesmo computador. Fora do APK, os controles de toque dão lugar ao teclado, com um quadro pequeno no canto inferior direito listando as teclas:

| Tecla | Ação |
|---|---|
| `W A S D` (ou `↑ ↓ ← →`) | Mover |
| `Espaço` | Pular / subir voando |
| `Ctrl` | Descer voando |
| `E` | Pegar / Soltar |
| `Q` | Jogar |
| `R` | Prender/soltar corda |
| `F` | Puxar (segurar) |
| `V` | Voar (no-clip) |
| `Z` | Recomeçar desafio |
| `P` (ou `Esc`) | Pausa |
| `C` | Centralizar câmera |

No modo voar, `WASD` move na horizontal, `Espaço` sobe e `Ctrl` desce. O botão `🕊 Voar` no topo e a tecla `V` ativam o no-clip; no APK o botão aparece no treino sozinho, e no navegador fica disponível durante o jogo. Clique na tela para capturar o mouse e girar a câmera só movendo-o (`Esc` solta); sem captura, também dá para arrastar. No APK continuam valendo os botões na tela.

## Estrutura
| Pasta | Conteúdo |
|---|---|
| `src/web/index.template.html`, `styles.css` | telas, menus e botões |
| `src/web/js/core` | constantes e inicialização |
| `src/web/js/levels` | as 5 fases e seus desafios |
| `src/web/js/gameplay` | física, itens e mecânicas |
| `src/web/js/network` | sala local, controles e sincronização |
| `src/web/js/world` | cenário, trilha curva, materiais e árvores (`createTree`) |
| `src/web/js/characters` | ratinhos e animações |
| `src/web/js/render` | renderização, efeitos, otimização e painel gráfico |
| `src/web/js/audio`, `ui` | som e modo de voo do treino |
| `android/` | app Android: Java, manifesto, ícones e chave de assinatura |
| `art/` | ícone em alta resolução |

A ordem de carregamento está em `src/web/js/modules.json`. Os arquivos são concatenados: não são módulos ES e compartilham variáveis globais.

## Chave de assinatura
`android/keystore/ratinhos.jks` (senha `ratinhos`) permite atualizar o app já instalado. Guarde uma cópia e não publique. Para lançar numa loja, crie uma chave nova.
