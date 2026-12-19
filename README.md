# RetroHub OS

🎨 **RetroHub Designer**: app para montar as telas de emuladores, jogos e detalhes do jogo (arrastar, girar, fundos, botões, capas vazias etc.) e salvar em `.rhtela`. Baixe `RetroHubDesigner.html` em Releases (ele também faz os temas, na aba "Tema") e veja o capítulo 4 do Manual.

Sistema baseado no Debian 13 que liga direto no RetroHub.

📖 **[Manual completo](docs/MANUAL.md)**: instalação, telas, emuladores, ROMs, o RetroHub Designer (telas e temas).

## Baixar e instalar
1. Abra **Releases** (lado direito desta página) e baixe `RetroHubOS.iso`.
2. Grave num pendrive de 8 GB ou mais com o [Rufus](https://rufus.ie) (o pendrive é apagado).
3. Desligue o **Secure Boot** na BIOS se o pendrive não iniciar, e escolha o pendrive no menu de boot (geralmente F12, F9 ou Esc).
4. O sistema abre direto do pendrive, sem mexer no disco. Teste vídeo, som e Wi-Fi.
5. Se tudo funcionar: **Sistema → Instalar no computador**. ⚠️ Isso apaga o disco escolhido.

## Jogos
Copie para a pasta `ROMs` (**Sistema → Abrir arquivos**). Nenhum jogo ou BIOS está incluído.

## Emuladores incluídos
Nestopia (NES), Mednafen (SNES), Mupen64Plus (Nintendo 64), Dolphin (GameCube e Wii), mGBA (Game Boy Advance).
PlayStation 2 não está incluído.

Sair de um jogo: **Alt+F4**.

## Organização
`app/` RetroHub · `os/` receita do sistema · `.github/workflows/iso.yml` geração da ISO
