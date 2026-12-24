# Status do projeto

Última atualização: 24/12/2026.

| Etapa | Estado | Verificado como |
| --- | --- | --- |
| 0 Viabilidade (protótipo) | feito | compilou no Actions (devkitPPC + libogc 3.2.1), abriu no Dolphin 2609b, 6 capturas mudam entre si |
| 1 a 11 | não começadas | — |

## Pendências
- Miguel reenviar as seções 29 a 37.
- Miguel testar o `.dol` no Dolphin do PC e dizer se os controles (setas giram a câmera, A acelera o tempo, HOME sai) respondem.
- Definir se o som será gravado em OGG ou sintetizado (teste de som na etapa 1).
- Confirmar os números de memória do Wii na WiiBrew.

## Como compilar e testar
Push em `main` com mudanças em `jogo-wii/` roda `.github/workflows/wii.yml`: compila e roda no Dolphin. O resultado (`.dol` e capturas) fica na release `wii-teste`.
