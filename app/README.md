# RetroHub

Launcher de emuladores para Windows 10/11, com cara de videogame.

## Como usar (jeito fácil)
1. Instale o Node.js (versão LTS): https://nodejs.org
2. Extraia o zip e dê dois cliques em `INICIAR.bat`. Na primeira vez ele baixa o necessário.

## Pelo terminal
- Instalar dependências: `npm install`
- Executar em desenvolvimento: `npm start`
- Testes: `npm test`
- Gerar o instalador: `npm run dist` (ou `GERAR-INSTALADOR.bat`); o resultado fica em `dist/`
- No Linux, sem Wine: `npx electron-builder --win dir && makensis scripts/instalador.nsi`

## Primeiros passos
1. Instale um emulador no computador (o RetroHub não inclui nenhum).
2. Abra um console, clique em **Emulador**, escolha o `.exe` e a pasta de ROMs e clique em **Testar emulador**.
3. Para instalar por pendrive: copie `examples/RetroHub-Pack` para o pendrive e use **+ Adicionar emulador**.

## Organização
- `electron/` processo principal: `services/` (pacotes, ROMs, execução, pendrive, dados), `ipc/` e `preload.js` (ponte segura)
- `src/` interface: `screens/`, `components/`, `themes/`
- `docs/package-format.md` formato do pacote

JavaScript puro em módulos, sem React: menos ferramentas, sem etapa de compilação. Dados em um único JSON local.

## Implementado
Grade responsiva; ícone que vira modelo 3D no hover/foco e segue o mouse; instalação, atualização e remoção de pacotes; criação manual de console; emulador externo ou incluído; teste de configuração; biblioteca com busca, filtros, favoritos, capas, duplicados, arrastar e soltar; histórico; temas e sons por console; configurações com backup; teclado e controle.

## Depende de emuladores externos
- Rodar os jogos, tela cheia (argumentos variam por emulador), controles dentro do jogo e saves.
- O RetroHub só abre o programa e percebe quando ele fecha.

## Não implementado
- Verificação de atualizações.
- Outros idiomas além do português.
- Busca de capas na internet (capas: imagem com o mesmo nome da ROM, na mesma pasta ou em `covers/`, ou escolhida na mão).
- Abrir com o sistema no Linux.

## Não testado
Os testes automáticos rodaram no Linux com um emulador de mentira. Faltam testar no Windows: o instalador, a detecção de pendrive, um emulador real e um controle físico.

## Licenças
Não inclui ROMs, BIOS, firmware nem emuladores. Use apenas arquivos que você tem o direito de usar.
Three.js (MIT), Electron (MIT), fonte Pixelify Sans (SIL OFL). Modelos, ícones, fundos e sons de exemplo são originais.
