# Manual do RetroHub OS

1. [Instalação](#1-instalação)
2. [Utilidades: o que há em cada tela](#2-utilidades)
3. [Emuladores, ROMs e personalização](#3-emuladores-e-roms)
4. [RetroHub Designer](#4-retrohub-designer)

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
- Importar ou remover um tema (.rhtheme) para a tela inicial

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

### 3.6 Personalizar sem o Designer
Abra o console → **Tema**: imagem de fundo, cores, transparência, bordas, sombras, fonte, transição, sons, fundo animado e estilo das capas. **Restaurar tema original** desfaz tudo.

### 3.7 Telas personalizadas
As telas (início, lista de jogos e detalhes do jogo) são feitas no **RetroHub Designer** (capítulo 4) e importadas no RetroHub. Sem importar nada, vale o visual padrão.

- **Tela de emuladores (geral):** Configurações → Aparência → **Importar tela do Designer**. **Voltar às telas padrão** remove.
- **Telas de um console (jogos e detalhes):** abra o console → **Importar tela**. **Remover tela** desfaz. **Usar lista padrão** troca só por esta sessão.
- Um arquivo importado em Configurações com telas de jogos e detalhes vale para todos os consoles que não tenham tela própria.

### 3.8 Jogo em .zip (capa, descrição e trailer)
Dentro do console, **+ Jogo (.zip)** extrai um zip para a pasta de ROMs (numa pasta com o nome do zip) e atualiza a lista. Exemplo, `Mario Odyssey.zip`:

| Arquivo | Para quê |
|---|---|
| `MarioOdyssey.nsw` | o jogo |
| `Capa.png` | a capa |
| `Descrição.txt` | a descrição, que aparece na tela de detalhes |
| `Trailer.mp4` (ou `.webm`; também vale uma pasta `Trailer/`, ou `MiniVideo.mp4`) | opcional, o vídeo da tela de detalhes |

Também funciona colocar os arquivos soltos na pasta de ROMs, com o mesmo nome do jogo (`Jogo.png`, `Jogo.txt`, `Jogo.mp4`). Uma capa escolhida à mão no RetroHub tem prioridade.

### 3.9 Pacote de console em .zip
Em **+ Adicionar emulador → Pacote .zip**. Exemplo, `Yuzu.zip`:

| Arquivo | Para quê |
|---|---|
| a pasta do emulador | o programa (precisa ser para Linux no RetroHub OS) |
| `Switch.rhtela` | gerado no Designer: nome, extensões, caminho do emulador e as telas do console |
| `Capa.png` | a capa do console na tela de emuladores |
| `3D.glb` | o modelo 3D (opcional) |

No Designer, a aba **Console** guarda o nome, as extensões e o caminho do emulador dentro do zip (ex.: `Yuzu/yuzu`).

---

## 4. RetroHub Designer

Editor separado (um arquivo `.html`, funciona sem internet) para montar as telas como num Canva. Baixe `RetroHubDesigner.html` em [Releases](https://github.com/miguelfrigeri-dot/retrohub-os/releases/latest) e abra no Chrome, Edge ou Firefox, em outro computador (o RetroHub OS não tem navegador).

**Três telas:** **Emuladores** (a grade de consoles), **Jogos** (a grade de jogos de um console) e **Detalhes do jogo** (abre ao clicar num jogo).

**Como usar**
1. Barra da esquerda: **Imagem, GIF ou vídeo**, **Texto**, **Botão** e os jogos (ou, nos detalhes, Capa, Nome, Descrição, Trailer e Jogar). Nada ali guarda jogos: o RetroHub coloca as capas ao abrir.
2. **Jogos sem grade:** **Capa solta** e **Várias capas soltas** criam capas que você arrasta para qualquer lugar e redimensiona, inclusive em curva, escada ou sobrepostas. O RetroHub preenche na ordem de leitura (de cima para baixo, da esquerda para a direita), como mostram os números nas capas. A **Grade** continua disponível e pode ser desfeita com **Separar em capas soltas**.
3. **Mexer com o mouse:** arraste para mover, puxe as bolinhas dos quatro cantos para o tamanho, **Shift+clique** ou um retângulo no fundo selecionam vários (e aparecem botões de alinhar e espaçar). **Duplo clique** edita o texto. **Transparência e contorno:** todo item tem a barra **Transparência** e o **Contorno** (espessura e cor); com vários selecionados, valem para todos. **Imagem por cima da capa:** nas capas (soltas ou de grade) dá para pôr um PNG com transparência sobre a capa do jogo, como moldura de cartucho ou selo. **Capas vazias:** quando há menos jogos do que capas, cada capa (solta ou de grade) pode **esconder** o espaço (padrão), **mostrar uma moldura vazia** ou **mostrar uma imagem** sua. Capas vazias não podem ser clicadas. Elas têm cor, opacidade, contorno, cantos e imagem por cima próprios; o botão **Ver capas vazias** (embaixo) mostra como ficam. **Ctrl+Z** desfaz e **Ctrl+Y** (ou Ctrl+Shift+Z) refaz, até 150 passos; também há os botões **Desfazer** e **Refazer** no topo. Abrir outro arquivo zera o histórico. **Cantos arredondados:** todo item tem a barra **Cantos arredondados** (texto e nome ganham também a opção de fundo colorido, para o canto aparecer). Na aba **Página**, a barra de cima arredonda **todos** os itens da página de uma vez; com vários selecionados, só os selecionados. **Opções de cada capa (solta ou grade):** mostrar ou ocultar o nome, posição do nome (embaixo, no meio, em cima), tamanho do nome e **Ao clicar neste jogo** (abrir a tela de detalhes, jogar direto, ou o padrão da tela). Com várias capas selecionadas, os botões do painel aplicam isso a todas de uma vez. **Girar:** puxe a bolinha branca acima do item (Shift: de 15 em 15°; perto de 0°, 90° e 180° ela encaixa) ou use a barra **Rotação** no painel. Grades não giram: use **Separar em capas soltas**. Linhas rosa ajudam a alinhar. Setas movem 1 pixel (Shift, 10), Ctrl+D duplica, Delete apaga. Os números do painel são opcionais.
4. Painel da direita: **Item** (posição, cores, ação do botão), **Página** (nome, cor e fundo em imagem, GIF ou vídeo), **Tela** e **Console**.
**No topo do Designer** ficam sempre à vista: **Passar de tela** (botão para a próxima tela, rolagem vertical ou rolagem horizontal) e, na tela de jogos, **Ao clicar no jogo** (abrir a tela de detalhes ou jogar direto, sem tela nenhuma). No modo rolagem aparece uma faixa azul embaixo (ou ao lado) da tela: arraste para aumentá-la. **Botões com imagem:** selecione o botão e use **Usar imagem no botão** (PNG, JPG, WEBP ou GIF); o texto vira opcional.

5. **Tela → Como passa de tela:**
   - **Botão para a próxima tela:** várias páginas, com botões de página. Se houver mais jogos do que cabem, o RetroHub repete a última página.
   - **Rolagem:** vertical ou horizontal, numa página só. A grade cresce conforme o número de jogos.
6. **Tela → tamanho:** largura e altura, ou 16:9 e 4:3.
7. **Ao clicar** (Jogos): abrir os detalhes ou jogar direto. Nos detalhes, o botão **Jogar** e o **Voltar** são botões comuns.
8. **Salvar .rhtela.** Copie para o pendrive e importe no RetroHub (capítulo 3.7), ou coloque dentro do .zip do console (3.9).

Nos textos use `{nome}`, `{console}` e `{tamanho}`. Vídeos grandes deixam o arquivo grande. Prefira `.mp4` (H.264) ou `.webm`.

### Aba Tema (antigo Studio)
No próprio `RetroHubDesigner.html`, clique em **Tema (fundo, cores, capas)** no topo. Ali você faz temas simples (fundo animado, cores e estilo das capas) e salva um `.rhtheme`, importado no RetroHub em **Tema → Importar tema (.rhtheme)**. Volte para **Telas** para montar as telas livres (`.rhtela`).
