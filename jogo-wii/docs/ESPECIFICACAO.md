# ((7³+(π)²) x 13 ÷ 100)x2 dias na floresta — especificação definida até agora

Fontes: mensagem de Miguel (seções 1 a 28, 38 e 39) e o documento de pesquisa sobre *99 Nights in the Forest* corrigido por ele.

**Decisões do Miguel (24/12/2026):**
- O que não existe no jogo original (amizade e atividades dos desaparecidos, mais classes, construção livre, carnaval misterioso, raios) é **ideia própria do nosso jogo**.
- Deve funcionar no **Dolphin e no Wii real**.
- O jogo original é só referência; o π² tem **identidade própria**.

**Pendente:** seções **29 a 37** da spec original não chegaram (a mensagem veio cortada na 28, "Não revelar…", e pulou para a 38). Miguel precisa reenviar.

## Resumo do que foi pedido (seções 1 a 28)

1. **Identidade:** Wii; sobrevivência, terror, exploração e construção; mundo 3D low-poly com texturas limpas, neblina, iluminação atmosférica; acampamento seguro × floresta perigosa.
2. **Objetivo:** acampamento abandonado com fogueira; 4 desaparecidos presos em regiões protegidas; pistas, armas, cavernas, guardiões, chaves, resgate; sobreviver 99 noites e poder continuar depois.
3. **Dia e noite:** dia calmo, noite perigosa; duração configurável (referência: 3 min de dia e 1 min 30 s de noite) com relógio que mostra o tempo até anoitecer.
4. **Fogueira:** combustíveis com valores diferentes, consumo gradual, 6 níveis (luz, área segura, alcance, aparência), efeitos de fogo e som; quando apaga, o acampamento fica vulnerável e a criatura principal fica mais perigosa.
5. **Construção:** objetos posicionáveis com modelo, custo, colisão e interação; martelo; sem sobreposição indesejada.
6. **Bancada:** 5 níveis de receitas, interface própria.
7. **Recursos:** madeira, sucata, gemas, carvão, pedra, couro, penas, carne, ossos, plantas, sementes, peixes; cada um com uso.
8. **Inventário:** capacidade limitada, bolsas melhores, barra rápida, interface simples para o Wii Remote.
9. **Vida e fome:** fome gradual, correr gasta mais; dano por ataques, quedas, ambiente e armadilhas; curas.
10. **Comida:** caça, agricultura (plantar, regar, colher) e cozinha com refeições melhores.
11. **Animais domesticáveis:** alguns acompanham o jogador; outros continuam perigosos.
12. **Criaturas:** comportamento próprio, modelo, animação, som, regras de perseguição; criatura principal alta e original (observa, aparece entre as árvores, é afastada pelo fogo, desiste em região segura); animais hostis, cultistas e criaturas sobrenaturais.
13. **Ataques ao acampamento:** periódicos, com aviso (tambores, interface, música, sinais), cada vez mais difíceis.
14. **Armas:** corpo a corpo, à distância (munição limitada), defesa e utilitários, cada um com dano, alcance, velocidade, animação, som e durabilidade.
15. **Armaduras:** níveis de proteção substituíveis.
16. **Baús e loot:** raridades (comum, bom, ferro, ouro, rubi, diamante, lendário, especiais de bioma), com tabelas de loot diferentes.
17. **Desaparecidos:** 4 personagens com aparência, história, caverna, guardiões, chave e resgate; barraca própria; amizade, comida, camas, nível e funções de dia (coletar, plantar, procurar comida); voltam ao acampamento à noite.
18. **Biomas:** floresta, floresta profunda, neve, vulcão, selva, fadas e cavernas.
19. **Estruturas:** cabines, galpões, torres, minas, hospitais, depósitos, acampamentos, cemitérios, igrejas, laboratórios, bases de cultistas, ruínas, pontes, poços, áreas de pesca.
20. **Comerciantes:** de peles, de móveis, misterioso.
21. **Eventos raros:** invasão alienígena, invasão de sapos, chuva de meteoros, carnaval misterioso.
22. **Clima:** limpo, chuva, tempestade, nevoeiro, nevasca, raios; afeta o jogo.
23. **Classes:** 12 exemplos (Sobrevivente, Lenhador, Caçador, Médico, Cozinheiro, Agricultor, Defensor, Pescador, Explorador, Domador, Engenheiro, Combatente); não precisam sair todas de uma vez.
24. **Mapa:** parcialmente desconhecido, revelado ao explorar; alcance cresce com a fogueira; bússola.
25. **Interface:** aparência de jogo comercial de Wii; vida, fome, dia, hora, fogueira, itens rápidos, avisos; menus de inventário, fabricação, construção, mapa, comércio e configurações; legível na TV.
26. **Controles:** Wii Remote com apontamento; avaliar Nunchuk e Classic Controller; configuráveis.
27. **Som:** música de dia tranquila e de noite tensa; sons de animais, vento, chuva, fogo, passos, perseguição, criaturas e avisos; silêncio como tensão.
28. **História e segredos:** passado misterioso; documentos, fotos, bilhetes, ruínas, símbolos, laboratórios; pistas sobre cultistas, criaturas e desaparecidos. *(texto cortado aqui)*

## Equipe de agentes (seções 38 e 39)

Coordenador + 12 papéis (pesquisador, arquiteto, programador, modelagem 3D, texturas, animação, IA, interface, áudio, otimização, testes, integração). Fluxo: coordenador → pesquisa → arquitetura → programação → arte → integração → testes → otimização → aprovação. Relatórios curtos por tarefa, sem conflito de arquivos, documentação compartilhada, **regra de honestidade** (nada é dado como feito ou testado sem ter sido) e dependências respeitadas. Como isso funciona na prática está em `PLANEJAMENTO.md`, seção 7.
