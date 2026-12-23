# Manual do RetroHub OS

1. [Instalação](#1-instalação)
2. [Utilidades: o que há em cada tela](#2-utilidades)
3. [Emuladores, ROMs e personalização](#3-emuladores-e-roms)
4. [RetroHub Config](#4-retrohub-config)

---

## 1. Instalação

### 1.1 Compatibilidade

| Item | Requisito |
|---|---|
| Processador | Intel ou AMD de 64 bits |
| Memória | 4 GB ou mais |
| Disco | 30 GB ou mais |
| Pendrive | 8 GB ou mais |
| Raspberry Pi 3, 4 e 5 | **Use a imagem própria** (capítulo 5). Esta ISO não serve |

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

### 2.7 Conta e senha
Na primeira vez que o RetroHub abre, aparece a tela **Bem-vindo**: você cria seu **nome** e sua **senha**. Depois disso, toda vez que abrir, é preciso digitar a senha: sem ela ninguém joga, edita ou importa nada. Em seguida você configura o seu primeiro emulador (capítulo 3).

- **Já tem um arquivo `.rhinit`?** Use **Tenho um arquivo .rhinit**. Ele é feito na aba **5 · Inicialização** do RetroHub Config e já traz nome, senha e o primeiro emulador.
- **Trancar agora:** botão 🔒 no topo ou **Configurações → Conta**. **Trocar senha:** também em Configurações → Conta.
- **Esqueci a senha:** não existe recuperação. Para zerar, apague o arquivo `retrohub.json` da pasta de configurações (`.config/RetroHub`, use **Sistema → Abrir arquivos** e mostre arquivos ocultos). Isso apaga os consoles configurados, não as suas ROMs.

---

## 3. Emuladores e ROMs

### 3.1 Nenhum emulador vem pronto
O RetroHub OS e o aplicativo **não trazem emuladores** nem consoles configurados. Você escolhe os seus:

1. **Pacote de console (.zip):** feito na aba **3 · Emuladores** do RetroHub Config, com o emulador, a capa, o modelo 3D e a organização das telas. Na tela inicial: **+ Adicionar emulador → Pacote .zip** (capítulo 3.9).
2. **Emulador que você já tem:** na tela inicial, **+ Adicionar emulador**, crie o console e escolha o executável do emulador e a pasta de ROMs (capítulo 3.4).

No RetroHub OS o emulador precisa ser para **Linux 64 bits** (um AppImage ou uma pasta com o programa). Cada pacote traz o seu **LEIA-ME.txt** com os passos.

Nenhum jogo ou BIOS vem junto. Use cópias que você tem o direito de usar. Arquivos `.zip` soltos de jogo não são lidos, exceto pelo botão **+ Jogo (.zip)** (capítulo 3.8).

### 3.2 Colocar jogos
1. Conecte o pendrive com os jogos.
2. **Sistema → Abrir arquivos**.
3. Copie cada jogo para a pasta do console.
4. Abra o console e clique em **Atualizar**.

Também dá para usar **+ Adicionar jogos** ou **Pasta de ROMs** para escolher outro local.

### 3.3 Configurar o controle dentro dos jogos
Abra o console → **Emulador → Abrir emulador (controles)**, ajuste nos menus do próprio emulador e feche com Alt+F4. Cada emulador tem o seu jeito: veja a documentação dele.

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

### 3.6 Personalizar sem o Config
Abra o console → **Tema**: imagem de fundo, cores, transparência, bordas, sombras, fonte, transição, sons, fundo animado e estilo das capas. **Restaurar tema original** desfaz tudo.

### 3.7 Telas personalizadas
As telas (início, lista de jogos e detalhes do jogo) são feitas no **RetroHub Config** (capítulo 4, aba 1 · Tema) e importadas no RetroHub. Sem importar nada, vale o visual padrão.

- **Tela de emuladores (geral):** Configurações → Aparência → **Importar tela (.rhtela)**. **Voltar às telas padrão** remove.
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
Em **+ Adicionar emulador → Pacote .zip**. O jeito mais fácil é gerar o pacote na aba **3 · Emuladores** do RetroHub Config. Exemplo, `Yuzu.zip`:

| Arquivo | Para quê |
|---|---|
| a pasta do emulador | o programa (precisa ser para Linux no RetroHub OS) |
| `Switch.rhtela` | nome, extensões, caminho do emulador e as telas do console |
| `Capa.png` | a capa do console na tela de emuladores |
| `3D.glb` | o modelo 3D (opcional) |
| `LEIA-ME.txt` | como instalar, sempre incluído |

---

## 4. RetroHub Config

Um só arquivo `.html` (funciona sem internet) com cinco abas no topo: **1 · Tema** (o editor das telas, como num Canva), **2 · Menu inicial** (o mesmo editor, só da tela inicial, sem console nem jogos), **3 · Emuladores** (junta emulador, capa, modelo e telas num .zip) e **3 · Inicialização** (nome, senha e primeiro emulador). Baixe `RetroHubConfig.html` em [Releases](https://github.com/miguelfrigeri-dot/retrohub-os/releases/latest) e abra no Chrome, Edge ou Firefox, em outro computador (o RetroHub OS não tem navegador).

**Três telas:** **Emuladores** (a grade de consoles), **Jogos** (a grade de jogos de um console) e **Detalhes do jogo** (abre ao clicar num jogo).

**Como usar**
1. Barra da esquerda: **Imagem, GIF ou vídeo**, **Texto**, **Botão** e os jogos (ou, nos detalhes, Capa, Nome, Descrição, Trailer e Jogar). Nada ali guarda jogos: o RetroHub coloca as capas ao abrir.
2. **Jogos sem grade:** **Capa solta** e **Várias capas soltas** criam capas que você arrasta para qualquer lugar e redimensiona, inclusive em curva, escada ou sobrepostas. O RetroHub preenche na ordem de leitura (de cima para baixo, da esquerda para a direita), como mostram os números nas capas. A **Grade** continua disponível e pode ser desfeita com **Separar em capas soltas**.
3. **Mexer com o mouse:** arraste para mover, puxe as bolinhas dos quatro cantos para o tamanho, **Shift+clique** ou um retângulo no fundo selecionam vários (e aparecem botões de alinhar e espaçar). **Duplo clique** edita o texto. **Transparência e contorno:** todo item tem a barra **Transparência** e o **Contorno** (espessura e cor); com vários selecionados, valem para todos. **Imagem por cima da capa:** nas capas (soltas ou de grade) dá para pôr um PNG com transparência sobre a capa do jogo, como moldura de cartucho ou selo. **Capas vazias:** quando há menos jogos do que capas, cada capa (solta ou de grade) pode **esconder** o espaço (padrão), **mostrar uma moldura vazia** ou **mostrar uma imagem** sua. Capas vazias não podem ser clicadas. Elas têm cor, opacidade, contorno, cantos e imagem por cima próprios; o botão **Ver capas vazias** (embaixo) mostra como ficam. **Ctrl+Z** desfaz e **Ctrl+Y** (ou Ctrl+Shift+Z) refaz, até 150 passos; também há os botões **Desfazer** e **Refazer** no topo. Abrir outro arquivo zera o histórico. **Cantos arredondados:** todo item tem a barra **Cantos arredondados** (texto e nome ganham também a opção de fundo colorido, para o canto aparecer). Na aba **Página**, a barra de cima arredonda **todos** os itens da página de uma vez; com vários selecionados, só os selecionados. **Opções de cada capa (solta ou grade):** mostrar ou ocultar o nome, posição do nome (embaixo, no meio, em cima), tamanho do nome e **Ao clicar neste jogo** (abrir a tela de detalhes, jogar direto, ou o padrão da tela). Com várias capas selecionadas, os botões do painel aplicam isso a todas de uma vez. **Girar:** puxe a bolinha branca acima do item (Shift: de 15 em 15°; perto de 0°, 90° e 180° ela encaixa) ou use a barra **Rotação** no painel. Grades não giram: use **Separar em capas soltas**. Linhas rosa ajudam a alinhar. Setas movem 1 pixel (Shift, 10), Ctrl+D duplica, Delete apaga. Os números do painel são opcionais.
4. Painel da direita: **Item** (posição, cores, ação do botão), **Página** (nome, cor e fundo em imagem, GIF ou vídeo), **Tela** e **Console**.
**No topo da aba 1** ficam sempre à vista: **Passar de tela** (botão para a próxima tela, rolagem vertical ou rolagem horizontal) e, na tela de jogos, **Ao clicar no jogo** (abrir a tela de detalhes ou jogar direto, sem tela nenhuma). No modo rolagem aparece uma faixa azul embaixo (ou ao lado) da tela: arraste para aumentá-la. **Botões com imagem:** selecione o botão e use **Usar imagem no botão** (PNG, JPG, WEBP ou GIF); o texto vira opcional.

5. **Tela → Como passa de tela:**
   - **Botão para a próxima tela:** várias páginas, com botões de página. Se houver mais jogos do que cabem, o RetroHub repete a última página.
   - **Rolagem:** vertical ou horizontal, numa página só. A grade cresce conforme o número de jogos.
6. **Tela → tamanho:** largura e altura, ou 16:9 e 4:3.
7. **Ao clicar** (Jogos): abrir os detalhes ou jogar direto. Nos detalhes, o botão **Jogar** e o **Voltar** são botões comuns.
8. **Salvar .rhtela.** Copie para o pendrive e importe no RetroHub (capítulo 3.7), ou coloque dentro do .zip do console (3.9).

Nos textos use `{nome}`, `{console}` e `{tamanho}`. Vídeos grandes deixam o arquivo grande. Prefira `.mp4` (H.264) ou `.webm`.

### Aba 1 · Tema: o editor estilo Canva
É aqui que você faz o tema: telas, fundos, botões e jogos. Quando terminar, clique em **Concluir e continuar →** (no topo): ele leva para a aba 3 · Emuladores. O `.rhtela` salvo daqui é o tema inteiro.
A barra da esquerda tem sete seções:

| Seção | Para quê |
|---|---|
| 🎨 **Modelos** | Telas prontas (grade clássica, faixa horizontal, menu de canais, lista lateral, menu com botões, barra de abas...). Clique e a tela atual é trocada. |
| ◧ **Elementos** | Formas (retângulo, cartão, círculo, linha, degradê), botões prontos (azul, jogar, sair, vidro, neon, pixel), ícones redondos (início, voltar, próxima...) e barras (cima, baixo, lateral). |
| **T** Texto | Título, subtítulo, parágrafo, legenda, neon, etiqueta. |
| ⬆ **Mídia** | Envia imagem, GIF ou vídeo e guarda numa lista para reutilizar; também define o fundo da página. Traz 6 **fundos prontos** e 6 **figuras prontas** (estrela, coração, controle, seta...), todos desenhados no próprio Config, sem direitos autorais. |
| ▦ **Jogos** | Grades e capas soltas (tela de Emuladores e de Jogos) ou os itens do jogo (tela de Detalhes). |
| ☰ **Telas** | Lista e cria telas novas. |
| ≣ **Camadas** | Todos os itens da página em ordem; esconder (👁), travar (🔒), subir e descer. |

Ao clicar num item aparece uma **barra flutuante** com cor, tamanho do texto, opacidade, camada, duplicar, travar e excluir. O painel da direita tem o resto (posição, rotação, contorno, cantos, ação do botão).

**Atalhos:** setas movem 1 px (Shift: 10) · Ctrl+C / Ctrl+V copia e cola · Ctrl+D duplica · Ctrl+Z / Ctrl+Y desfaz e refaz · `[` e `]` mudam a camada · Ctrl+A seleciona tudo · Ctrl + roda do mouse dá zoom.

### Telas novas e botões que levam a elas
Clique em **+ Nova tela** (no topo) quantas vezes quiser: menus, abas, painéis. Cada tela nova pode ter várias páginas, fundo próprio e quaisquer itens (menos grades de jogos).

Para chegar numa tela nova, selecione um botão e, em **O que faz**, escolha:
- **Ir para outra tela…** e escolha a tela (ela abre por cima; o botão com ação *Fechar / voltar* volta à anterior);
- **Abrir um console…** e escreva o nome do console, igual ao do RetroHub;
- **Abrir e jogar um jogo…** e escreva o nome do console e do jogo: o RetroHub abre o jogo direto.

Os botões também podem ter imagem. Isso vale em qualquer tela, inclusive na de Emuladores.

### Botões que mexem no sistema
Em **O que faz → Ação do sistema…** o botão pode: aumentar/diminuir volume, ligar/desligar o mudo, aumentar/diminuir brilho, abrir Wi-Fi, abrir arquivos/pendrive, instalar pacote do pendrive, abrir Configurações/Biblioteca/Favoritos/Histórico/Emuladores, trancar, desligar ou reiniciar, abrir **só um emulador** (com os menus dele, para mexer em controles), abrir um **link** ou **e-mail** (`https://…` ou `mailto:…`) e abrir outro programa. Desligar, reiniciar, links e programas sempre pedem confirmação. Volume, brilho, desligar e arquivos só funcionam no RetroHub OS instalado. A ISO traz o Firefox: para e-mail, use o endereço do seu webmail.

### Aba 3 · Emuladores (pacote de console)
Preencha o nome do console, as extensões e os argumentos. Escolha os arquivos do emulador (e qual deles abre os jogos), a capa e o modelo `.glb`. **Gerar pacote .zip** cria um zip com tudo, mais a tela da aba 1 e um **LEIA-ME.txt**. Arquivos de emulador muito grandes pesam no navegador.

**Modelo 3D deitado ou virado?** Na aba 3 use *Girar X/Y/Z* (90 costuma resolver; um NES em `.glb` costuma precisar de X = −90). Depois de importado, dá para ajustar em qualquer console, no botão **Modelo 3D**.

### Aba 2 · Menu inicial
É o mesmo editor da aba 1, mas só com a tela inicial (a de emuladores) e as telas que você criar. Não pede console nem ROM: você só monta a aparência do menu e salva o `.rhtela`. No RetroHub: **Configurações → Importar tela (.rhtela)**. Os temas dos consoles continuam como estão.

### Aba 4 · ROMs
Anexe a ROM, a capa, a descrição e o trailer de um jogo (tudo opcional, mas ao menos um) e o Config gera o `.zip` com o nome do jogo. Dentro vai uma pasta com `Nome.rom`, `Capa.png`, `Descrição.txt`, `Trailer.mp4` e um `LEIA-ME.txt` com o passo a passo. No RetroHub: abra o console e use **+ Jogo (.zip)**. Jogos grandes demais para o navegador (acima de uns 1,5 GB, como Wii) ficam de fora do zip: deixe a ROM de fora, copie-a para a pasta do console e use o zip só para capa, descrição e trailer.

### Aba 5 · Inicialização
Preencha seu nome, a senha e, se quiser, o primeiro emulador (caminho no computador de destino). **Gerar .rhinit** cria `inicio.rhinit`. Na primeira vez que o RetroHub abrir, use **Tenho um arquivo .rhinit**. O arquivo guarda só uma impressão digital da senha, nunca a senha, mas apague-o depois de usar.


## 5. RetroHub no Raspberry Pi (3B+, 4 e 5)

A imagem do Raspberry Pi é um arquivo `RetroHubPi.img.xz`, na página de versões do GitHub (as que começam com `pi-v`). Ela **não é a ISO do PC**.

### 5.1 Gravar e ligar
1. Baixe só o `RetroHubPi.img.xz` (o `.sha256` é opcional, só confere o download).
2. No **Raspberry Pi Imager**, escolha **Usar personalizado**, o arquivo `.xz` (sem descompactar) e um cartão de pelo menos 8 GB.
3. Coloque o cartão no Pi e ligue. Ele entra sozinho no RetroHub: **sem tela de login do sistema e sem comandos**. Se o RetroHub fechar, ele abre de novo em segundos.
4. Na primeira vez, o RetroHub pede para criar nome e senha. Depois, a senha só é pedida ao ligar o Pi.

### 5.2 Tela LCD de 3,5" (toque)
Cada modelo de tela usa um driver diferente, e o sistema **não adivinha**. Por isso a escolha fica num arquivo que você edita no Windows. Com o cartão no computador, abra a partição `bootfs` e edite **`retrohub-tela.txt`**: deixe ativa (sem `#`) só a linha da sua tela. O padrão é o driver `piscreen`, que atende as telas de 3,5" com chip ILI9486 e toque ADS7846 (a maioria das "3.5 inch RPi LCD" e Waveshare A). Também há `pitft35-resistive` e `tinylcd35`. Os drivers antigos `waveshare35a`/`waveshare35b`/`tft35a` não existem mais no sistema do Pi, então telas que dependiam deles (modelo MPI3501 do LCD-show, por exemplo) podem não funcionar: me diga o modelo exato que eu verifico.
- Se a imagem aparecer espelhada, de lado ou de cabeça para baixo, mude o `rotate=` (0, 90, 180, 270) na mesma linha.
- Se o Pi não achar a tela, ele mostra o RetroHub pelo HDMI.
- **Girar a tela:** o botão ⟳ no canto da tela (ou **Sistema → Girar a tela**) alterna entre deitada e em pé. O RetroHub reinicia por alguns segundos. O sentido e o modo inicial ficam em `retrohub-tela.conf`.
- **Teclado na tela:** aparece sozinho ao tocar num campo de texto (senha, busca), para quando não há teclado nem mouse. Em Configurações dá para escolher Automático, Sempre ou Nunca. Vale também no PC com tela de toque.

### 5.3 Terminal
Em **Sistema → Abrir terminal** (ou num botão feito no Config, ação "Abrir o terminal") abre um terminal Linux em tela cheia. Digite `exit` ou feche a janela para voltar ao RetroHub. Isso vale também para a ISO do PC.

### 5.4 Emuladores, ROMs, capas e vídeos
- A imagem **não traz emuladores**. Eles precisam ser **para Linux ARM64** (aarch64). Emulador de PC (x86_64) não abre no Pi.
- Instale os pacotes `.zip` do RetroHub Config como no PC (**+ Adicionar emulador → Pacote .zip**). A organização das ROMs é a mesma do capítulo 3: uma pasta por console, com `Capa.png`, `Descrição.txt` e `Trailer.mp4` por jogo, ou arquivos com o nome do jogo.
- A tela do jogo mostra a capa grande com reflexo, a descrição e o vídeo de prévia (toca mudo e em repetição), e abre com uma animação de zoom saindo do cartão do jogo. Prefira vídeos `.mp4` (H.264) pequenos, de até 720p, para rodarem bem no Pi 3B+.
- Enquanto o jogo roda, o RetroHub fica escondido (libera memória) e volta quando o emulador fecha.

### 5.5 Atualizar
**Configurações → Atualização → Procurar atualização.** O Pi precisa estar na internet (Wi-Fi em **Sistema**). Ele baixa só o programa novo e reinicia, sem apagar jogos nem a senha.

### 5.6 Pi 3B+ (1 GB de memória)
O RetroHub funciona, mas é mais lento que no Pi 4 e 5. Para poupar memória, no Pi o modelo 3D dos consoles e os brilhos animados ficam desligados, só os cartões visíveis são desenhados e o programa limita seu uso de memória. Teste feito: 150 jogos cadastrados, lista e detalhes abrindo normalmente.
