# RetroHub OS

🎨 **RetroHub Config**: um arquivo só com quatro abas: Tema (o editor das telas: arrastar, girar, fundos, botões...), Lógica (blocos e mapa), Pacote de console (emulador + capa + modelo + telas num .zip) e Inicialização (nome, senha, primeiro emulador). Baixe `RetroHubConfig.html` em Releases, abra no navegador e veja o capítulo 4 do Manual.

Sistema baseado no Debian 13 que liga direto no RetroHub.

📖 **[Manual completo](docs/MANUAL.md)**: instalação, telas, emuladores, ROMs, o RetroHub Config.

## Baixar e instalar
1. Abra **Releases** (lado direito desta página) e baixe `RetroHubOS.iso`.
2. Grave num pendrive de 8 GB ou mais com o [Rufus](https://rufus.ie) (o pendrive é apagado).
3. Desligue o **Secure Boot** na BIOS se o pendrive não iniciar, e escolha o pendrive no menu de boot (geralmente F12, F9 ou Esc).
4. O sistema abre direto do pendrive, sem mexer no disco. Teste vídeo, som e Wi-Fi.
5. Se tudo funcionar: **Sistema → Instalar no computador**. ⚠️ Isso apaga o disco escolhido.

## Jogos
Copie para a pasta `ROMs` (**Sistema → Abrir arquivos**). Nenhum jogo ou BIOS está incluído.

## Emuladores
Nenhum emulador vem incluído nem configurado: você instala os seus (veja o `LEIA-ME.md`, que acompanha cada download). Na primeira vez o RetroHub pede um nome e uma senha.

Sair de um jogo: **Alt+F4**.

## Organização
`app/` RetroHub · `os/` receita do sistema · `.github/workflows/iso.yml` geração da ISO

## Como usar o RetroHub Config (resumo)
1. Abra `RetroHubConfig.html` (duplo clique, não precisa de internet).
2. **Aba 1 · Tema:** escolha a tela no topo (Emuladores, Jogos, Detalhes ou uma tela sua com **+ Nova tela**). Pela barra da esquerda escolha um **Modelo** ou arraste **Elementos**, textos e mídias. Clique num item para editar. Botões podem trocar de tela, abrir um console ou abrir um jogo.
3. **Aba 2 · Lógica:** monte blocos (se/repetir/mostrar/esconder/trocar texto/abrir tela, jogo ou ação do sistema) ou ligue telas arrastando no **Mapa**.
4. **Salvar .rhtela.** No RetroHub: *Configurações → Importar tela (.rhtela)*.
5. Para entregar tudo junto com o emulador, use a aba **3 · Pacote**. Para a primeira abertura (nome, senha e primeiro emulador), use a aba **4 · Inicialização**.

Detalhes e atalhos no [Manual](docs/MANUAL.md), capítulo 4.
