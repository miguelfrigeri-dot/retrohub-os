# Manual do RetroHub OS

1. [Instalação](#1-instalação)
2. [Utilidades: o que há em cada tela](#2-utilidades)
3. [Emuladores, ROMs e personalização](#3-emuladores-e-roms)
4. [RetroHub Studio](#4-retrohub-studio)

---

## 1. Instalação

### 1.1 Compatibilidade

| Item | Requisito |
|---|---|
| Processador | Intel ou AMD de 64 bits |
| Memória | 4 GB ou mais |
| Disco | 30 GB ou mais |
| Pendrive | 8 GB ou mais |
| Raspberry Pi e outros ARM | **Não funciona** |

A instalação foi testada em máquina virtual, em modo UEFI, sem internet. O modo BIOS antigo e placas NVIDIA não foram testados.

### 1.2 Passo a passo

**Passo 1: baixar.** Em [Releases](https://github.com/miguelfrigeri-dot/retrohub-os/releases/latest), baixe `RetroHubOS.iso`.

**Passo 2: gravar.** Abra o [Rufus](https://rufus.ie) (ou o balenaEtcher), escolha a ISO e o pendrive e clique em Iniciar. **O pendrive é apagado.**

**Passo 3: iniciar pelo pendrive.** Reinicie o PC e aperte a tecla do menu de boot (geralmente F12, F9 ou Esc). Escolha o pendrive.

**Passo 4: abrir o sistema.** Na primeira tela, escolha **Live system (amd64)** e aperte Enter.

**Passo 5: testar.** Nada é gravado no disco ainda. Confira a imagem, o som e o Wi-Fi em **Sistema**, e o controle.

**Passo 6: instalar.** Vá em **Sistema → Instalar no computador** e siga: idioma, teclado, partições, usuário, resumo e instalar.

> ⚠️ **Apagar o disco** remove o Windows e todos os arquivos do disco escolhido. Faça uma cópia antes.

**Passo 7: reiniciar.** No fim, marque **Reiniciar agora** e retire o pendrive. O PC abre direto no RetroHub.

O instalador usa o nome e o visual do Debian, que é a base do sistema.

### 1.3 Atualizar para uma versão nova
Ainda não há atualização automática. É preciso instalar a ISO nova, o que **apaga o disco**. Antes:
1. Copie a pasta `ROMs` para um pendrive.
2. Guarde seus arquivos `.rhtheme` e pacotes.
3. Se quiser, exporte as configurações em **Configurações → Sistema** (as imagens e sons não vão junto).

### 1.4 Erros comuns

| Problema | O que fazer |
|---|---|
| O pendrive não aparece no boot | Desligue o **Secure Boot** na BIOS, tente outra porta USB ou grave de novo |
| Tela preta ao iniciar | Se o menu tiver a opção *fail-safe*, use-a. Anote o modelo da placa de vídeo |
| Wi-Fi não aparece | Use cabo de rede ou compartilhe a internet do celular por USB. Anote o modelo do adaptador |
| Sem som | Aumente o volume em **Sistema** |
| A instalação falhou | Tire uma foto da mensagem. Não desligue antes de ler |
| “Emulador não encontrado” | Abra o console → **Emulador** → escolha o programa de novo |
| “ROM incompatível” | A extensão não está na lista do console |
| “Este emulador já está aberto” | Feche o jogo anterior com Alt+F4 |
| O jogo fecha logo depois de abrir | Confira os argumentos e se o arquivo do jogo está inteiro |
| “Diretório de ROMs inexistente” | Escolha a pasta de novo em **Pasta de ROMs** |
| “Pacote inválido” | A pasta precisa ter um `manifest.json` válido |
| “Versão de manifesto não suportada” | Use `"schemaVersion": 1` |

---

## 2. Utilidades

### 2.1 Telas

| Tela | Para que serve |
|---|---|
| **Início** | Consoles. O último cartão é **+ Adicionar emulador** |
| **Biblioteca** | Todos os jogos, com pesquisa, filtros e ordenação |
| **Histórico** | Jogos abertos, com data. Pode ser limpo |
| **Favoritos** | Jogos marcados com estrela |
| **Emuladores** | Abrir, configurar, mudar o tema ou remover um console |
| **Configurações** | Ajustes gerais |
| **Sistema** | Wi-Fi, som, arquivos, energia e instalação |

Ao clicar em um jogo: **Jogar**, **Favoritar**, **Escolher capa**, **Abrir localização**, **Remover da biblioteca** (o arquivo fica) e **Apagar arquivo** (vai para a lixeira, com confirmação).

### 2.2 Configurações

**Aparência**
- Tema global: escuro, claro ou automático 
- Cor de destaque, tamanho dos cartões, espaçamento, número de colunas
- Opacidade dos cartões, fonte e escala da interface
- Plano de fundo geral
- Importar ou remover um tema do Studio para a tela inicial

**Animações:** rotação 3D, velocidade, reação ao mouse, transições e reduzir movimento (também para o fundo animado).

**Áudio:** som ao passar o mouse, som ao selecionar, volume da interface e silenciar.

**Biblioteca:** pasta padrão de ROMs, busca em subpastas (consoles criados manualmente), ordenação, mostrar capas e atualizar ao abrir o console.

**Sistema:** idioma (só português), exportar, importar e restaurar padrões. “Abrir com o sistema” e “verificar atualizações” não estão implementados.

### 2.3 Sistema
- **Wi-Fi:** Procurar redes → escolher → digitar a senha.
- **Som:** volume do computador.
- **Jogos:** **Abrir arquivos** mostra a pasta `ROMs`. Feche com Alt+F4.
- **Energia:** desligar e reiniciar.
- **Instalar:** só aparece quando o sistema roda pelo pendrive.

### 2.4 Comandos

| Ação | Teclado | Controle |
|---|---|---|
| Mover | Setas | Direcional ou analógico |
| Selecionar | Enter | A |
| Voltar | Esc | B |
| Menu | | Start |
| Trocar de seção | | L1 / R1 |
| Sair do jogo | Alt+F4 | (use o teclado) |

---

## 3. Emuladores e ROMs

### 3.1 O que já vem instalado

| Console | Emulador | Extensões | Pasta em `ROMs` |
|---|---|---|---|
| NES | Nestopia | .nes | NES |
| SNES | Mednafen | .sfc .smc | SNES |
| Nintendo 64 | Mupen64Plus | .z64 .n64 .v64 | Nintendo 64 |
| GameCube | Dolphin | .iso .rvz .gcm .ciso | GameCube |
| Wii | Dolphin | .wbfs .iso .rvz .wad | Wii |
| Game Boy Advance | mGBA | .gba | Game Boy Advance |

Nenhum jogo ou BIOS vem junto. Use cópias que você tem o direito de usar. Arquivos `.zip` não são lidos: extraia antes. PlayStation 2 não vem incluído.

### 3.2 Colocar jogos
1. Conecte o pendrive com os jogos.
2. **Sistema → Abrir arquivos**.
3. Copie cada jogo para a pasta do console.
4. Abra o console e clique em **Atualizar**.

Também dá para usar **+ Adicionar jogos** ou **Pasta de ROMs** para escolher outro local.

### 3.3 Configurar o controle dentro dos jogos
- **Nestopia, Dolphin e mGBA:** abra o console → **Emulador → Abrir emulador (controles)**, ajuste nos menus e feche com Alt+F4.
- **SNES (Mednafen):** com um jogo aberto, aperte **Alt+Shift+1** e siga as instruções.
- **Nintendo 64 (Mupen64Plus):** não tem tela de ajustes. Controles comuns costumam ser detectados sozinhos.

### 3.4 Editar um emulador
Abra o console → **Emulador**:

| Campo | O que é |
|---|---|
| Executável | O programa do emulador |
| Pasta de ROMs | Onde estão os jogos |
| Diretório de trabalho | Opcional |
| Argumentos | Um por linha. `{rom}` é o jogo, `{romDir}` a pasta, `{romName}` o nome sem extensão |
| Extensões | Separadas por espaço |
| Tela cheia | Usa os “argumentos de tela cheia” |
| Perfil de controle | Só uma anotação |

Use **Testar emulador** para conferir e **Salvar**.

### 3.5 Instalar um emulador novo

**Por pacote (pendrive):** **+ Adicionar emulador → Detectar pendrive** ou **Selecionar pasta**, e siga as etapas. O formato está em [package-format.md](../app/docs/package-format.md), com um exemplo em `app/examples/RetroHub-Pack`.

**Manualmente:** **+ Adicionar emulador → Criar manualmente**: nome, extensões, programa, pasta e visual.

O programa precisa ser **para Linux** (`.exe` não funciona). Copie-o para o disco antes de usar. Para um AppImage, nas propriedades do arquivo, em Permissões, permita a execução. Nem todo programa Linux roda sem instalar outras peças.

### 3.6 Personalizar sem o Studio
Abra o console → **Tema**: imagem de fundo, cores, transparência, bordas, sombras, fonte, transição, sons, fundo animado e estilo das capas. **Restaurar tema original** desfaz tudo.

### 3.7 Editor de tela (como um Canva para seus jogos)
Cada console começa com uma lista simples. Para montar a sua tela, abra o console e clique em **Organizar tela**. A capa de cada jogo continua sendo a que você deixa junto da ROM; o editor só decide **onde** ela fica.

1. **Distribuir jogos que faltam:** escolha colunas e linhas e clique. Os jogos aparecem em grade.
2. **Mover e redimensionar:** clique num item e arraste. A bolinha no canto muda o tamanho. Também dá para digitar X, Y, largura e altura.
3. **Adicionar:** **+ Jogo**, **+ Imagem**, **+ Texto** e **+ Botão** (o botão vai para a próxima página, a anterior, uma página à sua escolha ou o início).
4. **Páginas:** **+ Página**, nome, ordem e excluir. Cada página tem **fundo** (imagem ou GIF) e **animação** próprios.
5. **Nome do jogo:** mostrar ou ocultar para todos ou por jogo.
6. **Altura da tela:** aumente para a tela ter rolagem.
7. **Ao clicar num jogo:** abrir a tela de detalhes ou jogar direto.
8. **Troca de página:** esmaecer, deslizar, aproximar ou sem efeito.
9. **Concluir** para usar. **Mostrar: lista (padrão)** volta ao normal sem apagar nada.

**Para frente** coloca o item sobre os outros, **Duplicar** copia e **Excluir** remove (o jogo continua na biblioteca). Jogos novos só aparecem depois de **Distribuir jogos que faltam**. Com controle, **L1/R1** trocam de página.

---

## 4. RetroHub Studio

Um editor com prévia para montar o visual no computador. Funciona sem internet.

**Passo 1.** Em [Releases](https://github.com/miguelfrigeri-dot/retrohub-os/releases/latest), baixe `RetroHubStudio.html` e abra com dois cliques no Chrome, Edge ou Firefox. O RetroHub OS não tem navegador, então use outro computador (ou o Windows, antes de instalar).

**Passo 2.** Escolha **Um console** ou **A tela inicial**.

**Passo 3. Fundo.** Envie uma imagem (GIF animado também funciona) e escolha a animação: deslizar, respirar, neve, estrelas ou TV antiga. Ajuste velocidade e escurecimento.

**Passo 4. Cores.** Marque **Usar minhas cores** se quiser trocar.

**Passo 5. Capas** (só consoles). Escolha formato, moldura, encaixe, efeito e tamanho.

**Passo 6. Capa de cada jogo.** Em **Adicionar imagens**, envie as capas. O nome precisa ser igual ao que aparece no RetroHub. Cada uma pode ter formato, moldura e encaixe próprios.

**Passo 7.** **Salvar arquivo do tema** gera um `.rhtheme`. Copie para o pendrive.

**Passo 8. No RetroHub:**
- Console: abra o console → **Tema → Importar do Studio**.
- Tela inicial: **Configurações → Aparência → Importar tema do Studio**.

Para editar depois, use **Abrir tema salvo** no Studio. Uma capa escolhida à mão no RetroHub tem prioridade sobre a do tema.
