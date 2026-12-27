# Status do projeto

Última atualização: 24/12/2026.

| Etapa | Estado | Verificado como |
| --- | --- | --- |
| 0 Viabilidade (protótipo) | feito | compilou no Actions (devkitPPC + libogc 3.2.1), abriu no Dolphin 2609b, 6 capturas mudam entre si |
| 1 Personagem, fogueira e tempo | feito, com ressalvas abaixo | compilou; o piloto automático rodou 12 capturas no Dolphin: personagem anda e pega madeira, a fogueira sobe do nível 1 ao 6, os dias passam (dia 1, 2, 3), anoitece e amanhece, a fome desce e o HUD acompanha |
| 2 Recursos, bolsa e bancada | feito, com ressalvas abaixo | compilou; 24 capturas do piloto automático no Dolphin: corta árvores (tremem, viram toco, dão 3 toras), pega sucata e pedra, a bolsa e a bancada abrem, a bancada sobe do nível 1 ao 3, fabrica Mapa, Armadilha de coelho e Bússola, a fogueira chega ao nível 4 |
| 3 a 11 | não começadas | — |

### Passo 2: o que existe
Cortar árvore (3 golpes, 3 toras, tronco volta em 2 min), sucata e pedra espalhadas pelo mapa; bolsa com 8 espaços de até 20 itens (provisório); tela da bolsa (comer bagas, descartar 1); bancada no acampamento com 5 níveis e 24 receitas com os nomes da pesquisa. **Os custos das melhorias da bancada vêm da pesquisa; os custos das receitas são provisórios.** Os menus pausam o mundo.

### Passo 2: o que NÃO foi verificado ou ainda não existe
- Controles reais (botões 1, 2, A, B, setas nos menus): só o piloto automático usou os menus.
- Bancada nível 4 e 5 não dá para alcançar ainda: pedem gema de cultista e Gema da Floresta, que só existem a partir dos passos 3 e 4.
- Os itens fabricados só vão para a bolsa e ocupam espaço; seus efeitos (cama, canteiro, parede, mapa etc.) vêm nos próximos passos. O mesmo vale para a barra de acesso rápido.
- Carvão, couro, penas, ossos, plantas, sementes e peixes ainda não existem.
- Visual: a mensagem "FABRICOU..." fica por cima da lista da bancada e o texto dos custos é pequeno.
- Bug achado e corrigido no teste: fabricar tudo enchia a bolsa e impedia pegar madeira (a fogueira apagava). O piloto agora fabrica só 3 itens; para o jogador isso mostra que a bolsa pequena pesa, o que é intencional.

### Passo 1: o que existe
Andar (Nunchuk ou setas), correr, câmera por trás, colisão com árvores, pedras da fogueira e limite do mapa; pegar madeira e comer bagas (reaparecem); fogueira com combustível, 6 níveis (provisório: 60/90/130/180/240/320 de capacidade, 20 por tora), área segura e luz; dia de 3 min e noite de 1 min 30 (em `config.h`); vida regenera perto do fogo, fome sobe e desce, morrer e reiniciar; HUD com dia, relógio, barras de vida e fome, nível e combustível da fogueira, madeira, dicas e avisos.

### Passo 1: o que NÃO foi verificado
- Controles reais (Wii Remote, Nunchuk): o teste usou o piloto automático (`-autoplay.dol`); os botões estão escritos mas ninguém os apertou.
- A tela de morte e a fogueira apagando e reacendendo: o piloto mantém tudo vivo, então esses caminhos não rodaram.
- Desempenho: o Dolphin do Actions não tem placa de vídeo.
- Visual: a câmera pode ficar atrás de uma árvore (sem colisão da câmera ainda); a noite é bem escura e o brilho da fogueira é discreto.
- Valores de balanceamento são provisórios.

## Pendências
- Miguel reenviar as seções 29 a 37.
- Miguel testar `pi2-dias-na-floresta.dol` no Dolphin do PC e dizer se os controles respondem (Nunchuk anda, Z ou B corre, C ou A age, setas giram a câmera, + reinicia, HOME sai; sem Nunchuk: cima e baixo andam).
- Definir se o som será gravado em OGG ou sintetizado (teste de som na etapa 1).
- Confirmar os números de memória do Wii na WiiBrew.

## Como compilar e testar
Push em `main` com mudanças em `jogo-wii/` roda `.github/workflows/wii.yml`: compila e roda no Dolphin. O resultado (`.dol` e capturas) fica na release `wii-teste`.

## Passo 3 - Criaturas e noites

**Existe no codigo:** Cervo (observa na noite 1, persegue a partir da noite 2, fica faminto se a fogueira apagar, nao pode ser morto), 6 lobos (dao CARNE), cultistas (ataque ao acampamento a cada 4 dias, com aviso; drenam a fogueira; dao SUCATA e GEMA CULTISTA), ataque com A/C, tela vermelha ao levar dano, alerta na tela.

**Verificado (Dolphin 2609b no GitHub Actions, robo jogando, 36 capturas):** compila; o robo matou lobos (CARNE na bolsa), apareceu o aviso "OS CULTISTAS ESTAO ATACANDO!" no dia 2, e o robo passou os dias 1-4 vivo. O cervo aparece de noite como silhueta.

**NAO verificado:** controles reais do Wii Remote/Nunchuk; equilibrio (todos os valores de dano, vida e velocidade sao provisorios, nao vem do jogo original); comportamento exato do cervo (so vi uma silhueta); sons (nao existem); Wii de verdade; desempenho.
**Aviso de compilacao:** um aviso de indentacao em render.c:168 (inofensivo, a corrigir).

## Passo 4 - Mundo, cavernas, baus, canteiros, mapa e bussola

**Existe no codigo:** mundo maior (220x220, 420 arvores), 4 cavernas (distancias ~46, 71, 92 e 107) cada uma com guardiao, chave, crianca presa e exigencia de nivel da fogueira (2, 4, 5, 6); 16 baus; canteiros (liberados ao fabricar CANTEIRO; planta cresce 90 s; colhe 3 bagas); cozinhar carne na fogueira pelo menu da bolsa; MAPA (tecla -) e BUSSOLA (aponta para o acampamento); bolsa de 12 espacos; criancas resgatadas ficam no acampamento.
Nomes das criancas (LUNA, TICO, MEL, BREU) e todos os valores sao PROVISORIOS.

**Verificado (Dolphin 2609b no GitHub Actions, robo jogando, 60 capturas):** compila; mapa e bussola aparecem; o robo plantou e colheu bagas; cozinhou carne ("COZINHOU NA FOGUEIRA", CARNE ASSADA na bolsa); o contador chegou a RESGATADOS 3/4 (dias 2 a 4), passando pelas regras de guardiao, chave e nivel da fogueira; o robo morreu no dia 5.

**NAO verificado:** a caverna/guardiao/crianca vistos de perto (nenhuma captura mostra bem); baus abertos; chegar a 4/4; controles reais do Wii (tecla - para o mapa); equilibrio; por que o robo morreu; som; Wii de verdade; desempenho com 420 arvores.
**NAO feito:** construcao (paredes, camas etc. so existem como receitas), armas alem do machado, biomas, som, salvar jogo (passo 5).

## Meta de 9.86 dias (pedido do Miguel)
A meta do jogo agora e sobreviver 9.86 dias (pi ao quadrado), em vez de 99 noites. O HUD mostra "DIA n/9.86"; ao passar de 9.86 dias de jogo (cerca de 44 min com dia de 3 min e noite de 1:30) aparece "VOCE SOBREVIVEU AOS 9.86 DIAS!" e o jogo continua. NAO verificado ainda no Dolphin (so compilacao/teste sera no proximo envio).

## Novo nome e meta (pedido do Miguel)
Nome: **((7³+(π)²) x 13 ÷ 100)x2 dias na floresta**. A conta da 91,746... (7³=343; π²≈9,8696; soma 352,8696; x13 = 4587,30; ÷100 = 45,873; x2 = 91,746). Por isso a meta passou de 9.86 para **91.75 dias** (HUD "DIA n/91.75"). Para voltar a 9.86, mude META_DIAS_X100 em source/config.h. Os arquivos .dol continuam com o nome pi2-dias-na-floresta (o HUD do jogo nao tem tela de titulo, entao o nome so aparece nos documentos). NAO verificado no Dolphin ainda.

## Melhoria grafica (pedido do Miguel)
**Feito:** modelos arredondados (elipsoides e cilindros em display lists, 18x10 segmentos) no lugar das caixas; personagem, criancas, lobo, cervo, urso/lobo alfa e cultista com bracos e pernas articulados; arvores com tronco afunilado e 4 camadas de copa; fogueira com varias linguas de fogo e brasa; luz do sol por hardware (GX) com normais; texturas procedurais com mipmap (grama, casca, pedra, folhas); sombras suaves; nevoa de distancia; chao com 1024 quadrados.
**Verificado:** compila e aparece no Dolphin 2609b (capturas do robo mostram luz, texturas, nevoa, personagem, arvores).
**NAO verificado:** desempenho num Wii de verdade (o numero de triangulos aumentou bastante; se cair a taxa de quadros, reduzir LON/LAT em gfx.c, a distancia de desenho ou o numero de arvores); lobos/cervo/cultista/guardioes de perto (nenhuma captura mostrou bem); anti-serrilhado (MSAA) nao foi ativado; resolucao continua 640x480 (modo preferido do Wii).

## Personagem com malha unica e esqueleto
O personagem e as criancas agora sao UMA malha (1418 vertices, 2464 triangulos) com esqueleto de 13 ossos e skinning por CPU (2 ossos por vertice, pesos suaves nas juntas), em skin.c. Animacao por codigo: caminhada, balanco dos bracos, joelhos, golpe do machado, crianca acenando. O machado e um objeto preso ao osso do antebraco direito. O .dol pi2-visor.dol mostra so o modelo (frente, lado, costas, 3/4, golpe, rosto).
Verificado no Dolphin (capturas do visualizador). NAO verificado: desempenho no Wii real; lobo, cervo, urso e cultista AINDA sao feitos de varias pecas (falta esqueleto de quadrupede e de manto).
