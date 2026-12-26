# ((7³+(π)²) x 13 ÷ 100)x2 dias na floresta — planejamento técnico

Atualizado em 24/12/2026. Itens marcados **[verificado]** foram testados de verdade; **[não verificado]** vêm de memória ou de leitura e precisam de teste.

## 1. Meta

Jogo original de sobrevivência em 3D para Nintendo Wii, com 99 noites, inspirado em *99 Nights in the Forest* (Roblox), com identidade própria (nome, personagens, história, modelos e sons). Precisa rodar no **Dolphin e num Wii real**.

## 2. O que já foi verificado

| Fato | Como foi verificado |
| --- | --- |
| A toolchain devkitPPC (GCC para PowerPC) + libogc 3.2.1 compila código GX/Wii Remote | imagem Docker `devkitpro/devkitppc` no GitHub Actions; log do workflow `wii.yml` |
| O protótipo gera um `.dol` de 345 376 bytes | listagem no mesmo log |
| O `.dol` abre no Dolphin 2609b (Flatpak, Ubuntu 24.04, sem tela) e desenha floresta, fogueira animada e ciclo dia/noite | 6 capturas de tela, que mudam entre si (diferença média de cor entre 3 e 16 em 255) |
| O Dolphin usou o back-end OpenGL (software GL do runner), não o Software | linha de status do log do Dolphin |

**Não verificado ainda:** Wii real; leitura do Wii Remote (o protótipo lê, mas ninguém apertou botões); som; leitura de arquivos; desempenho (o runner não tem GPU, então fps medido lá não vale nada).

## 3. Ambiente de trabalho

- Este ambiente local **não consegue** instalar devkitPro nem o Dolphin (hosts bloqueados). Tudo que compila e roda acontece no **GitHub Actions** (`.github/workflows/wii.yml`), que também publica `.dol` e capturas numa release `wii-teste`.
- Ciclo de trabalho: eu escrevo o código → push → o Actions compila e roda no Dolphin → eu leio os logs e as capturas → corrijo. Cada ciclo leva cerca de 4 a 5 minutos.
- Você testa no seu PC (Dolphin) e, depois, no Wii real.

## 4. Ferramentas escolhidas

| Área | Escolha | Por quê |
| --- | --- | --- |
| Linguagem | C (C++ só se compensar) | o que o devkitPPC e a libogc usam; sem custo de runtime |
| Compilador | devkitPPC (GCC) | o padrão da comunidade Wii homebrew |
| Gráficos | GX direto (libogc) | controle total do orçamento de polígonos; o protótipo já usa |
| Controles | wiiuse (vem na libogc) | Wii Remote, IR, Nunchuk, Classic Controller |
| Salvar jogo | libfat (cartão SD) | padrão no homebrew; **[não verificado]** |
| Som | ASND/AESND da libogc + arquivos OGG ou WAV | **[não verificado]**; decidir com um teste de som |
| Modelos | scripts Python geram malhas low-poly → formato binário próprio `.pmesh` | não há Blender neste ambiente; modelos gerados por código são reproduzíveis |
| Texturas | PNG gerados por Python → TPL/GX (gxtexconv, DXT1/CMPR) | DXT1 usa cerca de 1/4 da memória do RGB565 (WiiBrew) |
| Testes | Dolphin no Actions + modo "autoplay" dentro do jogo (entradas por script) | o Dolphin sem tela não tem quem aperte botão |
| Descartado | Unity, Godot, Unreal | não exportam para Wii |
| Descartado por ora | GRRLIB | é só uma camada sobre o GX; só entra se precisarmos de fontes e PNG prontos |

## 5. Limites do hardware (para o orçamento)

Valores de memória, **a confirmar na WiiBrew** (a página que abri não tinha esses números): CPU PowerPC "Broadway" a cerca de 729 MHz, GPU "Hollywood" a cerca de 243 MHz, 24 MB de memória rápida (MEM1) e 64 MB de memória externa (MEM2). Do que li em fonte: o GX aceita no máximo 65 536 vértices entre `GX_Begin` e `GX_End`, e matrizes de projeção precisam ser `Mtx44`.

Orçamento inicial (a ajustar com medição): 30 fps como meta no mundo aberto, 60 fps em menus; cerca de 20 a 30 mil triângulos por quadro; texturas em CMPR (DXT1); mundo dividido em **zonas carregadas por demanda**.

## 6. Arquitetura

```
jogo-wii/
  source/
    core/      laço principal, tempo, configuração (duração do dia, etc.)
    render/    GX, câmera, malhas, partículas, neblina
    input/     Wii Remote, Nunchuk, Classic, mapa de botões
    world/     zonas, biomas, terreno, colisão, estruturas
    entities/  jogador, criaturas, NPCs; máquinas de estado
    systems/   fogueira, sobrevivência, inventário, fabricação, construção, clima, eventos
    ui/        HUD, menus, mapa
    audio/     música e efeitos
    save/      salvar e carregar
  tools/       scripts Python: modelos, texturas, tabelas, empacotamento
  data/        tabelas de receitas, loot, criaturas (texto, convertido no build)
  docs/        esta documentação
```

Regras: módulos só falam por interfaces pequenas (um `.h` por módulo); dados do jogo ficam em tabelas, não espalhados no código; toda a duração e todo o valor de balanceamento fica em `data/` ou num único `config.h`; nenhum módulo aloca memória fora do orçamento definido.

## 7. Como os agentes trabalham

**Importante:** os "agentes" são tarefas que eu coordeno (subagentes meus, com escopo e arquivos definidos). Eles não substituem hardware: nenhum deles tem um Wii, e nenhum produz arte ou som profissional. O que eles fazem de verdade:

| Papel | Entrega real |
| --- | --- |
| Pesquisador | fontes e fatos verificáveis; marca o que é palpite |
| Arquiteto | interfaces dos módulos e orçamento de memória |
| Programador | código C que compila no Actions |
| Modelagem e texturas | scripts que geram modelos e texturas low-poly **procedurais** (sem arte desenhada à mão) |
| Animação | animação por código (balanço, andar simples), não captura |
| IA | máquinas de estado das criaturas |
| Interface | HUD e menus em GX, pensados para TV |
| Áudio | sons **sintetizados** por script; música simples. Qualidade limitada |
| Otimização | medição no Dolphin e, quando você puder, no Wii |
| Testes | roda no Dolphin, compara capturas, relata. Diz "no Dolphin" ou "no Wii real" |
| Integração | confere que o código compila e que o jogo antigo continua rodando |

Regras: um agente por arquivo ao mesmo tempo; relatório curto de cada tarefa (feito, arquivos, problemas, testes, falta); nada é dado como pronto sem teste.

## 8. Plano por etapas

Cada etapa termina jogável no Dolphin e documentada.

| # | Etapa | Entrega |
| --- | --- | --- |
| 0 | Viabilidade | protótipo no Dolphin — **feito** |
| 1 | Base | Wii Remote e Nunchuk, personagem com câmera, colisão simples, terreno em zonas, medição de fps |
| 2 | Fogueira e tempo | combustível, 6 níveis, dia e noite configuráveis, relógio, luz e área segura, HUD |
| 3 | Recursos | cortar árvore, coletar, inventário e barra rápida, vida e fome |
| 4 | Fabricação | bancada de 5 níveis, receitas, interface |
| 5 | Primeira criatura | Cervo original: observa, persegue, recua do fogo; noite 1 como apresentação |
| 6 | Mundo | floresta grande, estruturas, baús com loot, mapa e bússola |
| 7 | Construção e agricultura | peças posicionáveis, plantio, caça, cozinha |
| 8 | Desaparecidos | 4 cavernas, guardiões, chaves, resgate, vida no acampamento |
| 9 | Biomas e extras | neve, vulcão, selva, fadas; clima; comerciantes; eventos; classes |
| 10 | Som e acabamento | música, efeitos, salvar, ajuste de dificuldade |
| 11 | Wii real | teste no console, correção de desempenho, empacotamento |

A ordem respeita a sua regra: não avançar em recursos avançados com os fundamentais quebrados.

## 9. Maiores riscos

| Risco | Efeito | Como contornar |
| --- | --- | --- |
| Sem Wii real para testar | desempenho e bugs só aparecem tarde | etapa 1 já mede fps e memória no Dolphin; você testa no console a cada marco; orçamentos conservadores |
| Dolphin mais permissivo que o Wii | jogo funciona no PC e engasga no console | respeitar o orçamento de memória e polígonos desde o início |
| Memória (88 MB, a confirmar) | travar ao carregar mundo e modelos | zonas por demanda, texturas CMPR, reaproveitar malhas |
| CPU lenta com muitas criaturas | queda de fps | limitar entidades ativas, IA por faixas de distância |
| Arte e som sem artista | aparência simples | estilo low-poly limpo e consistente, gerado por código; sem prometer qualidade de jogo comercial |
| Escopo enorme (a spec é de um jogo comercial) | nunca terminar | etapas jogáveis; o que não couber vira "fase 2" |
| Wii real exige homebrew | sem Homebrew Channel não roda | o jogo sai como `.dol` + `meta.xml` para o Homebrew Channel; você precisa ter o Wii preparado |
| Não há Wii Remote real no Actions | controles só testados por script | modo autoplay para testar, e você confere os controles no console |
| Direitos autorais | problema se copiarmos | nada copiado do jogo do Roblox; nomes, modelos, textos e sons originais |
| Seções 29 a 37 da spec faltando | requisitos perdidos | pendente: Miguel reenviar |
