# Its Rats Two

Jogo cooperativo 3D para dois jogadores na mesma rede Wi-Fi (Three.js r128 + app Android com servidor embutido). Versão 19.

## Comandos
- `npm install` (só para os testes)
- `npm run build` gera `dist/index.html`
- `npm test` simula dois celulares conectando e jogando
- `npm run apk` gera `dist/its-rats-two.apk` (ver requisitos em `tools/build-apk.sh`)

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
