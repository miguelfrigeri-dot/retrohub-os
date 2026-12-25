#include "items.h"

const char *const ITEM_NOME[I_TOTAL] = {
    "", "TORA", "SUCATA", "PEDRA", "BAGAS", "GEMA CULTISTA", "GEMA FLORESTA",
    "MAPA", "CAMA VELHA", "ARMADILHA COELHO",
    "RELOGIO DE SOL", "CANTEIRO", "CAMA", "BUSSOLA", "ARMAZENAMENTO", "PRATELEIRA", "PAREDE DE TORAS", "ARMADILHA URSO",
    "PANELA", "CAMA BOA", "RADAR", "TOCHA", "PARA-RAIOS", "PROCESSADOR BIO",
    "CAIXA MUNICAO", "CAMA GIGANTE", "BROCA PETROLEO", "TELETRANSPORTE",
    "CAPSULA RENASCER", "ACELERADOR TEMPO", "MAQUINA CLIMA", "CARNE", "CARNE ASSADA",
};

/* Lista de receitas por nivel da bancada: os NOMES vem do que a pesquisa achou;
 * os CUSTOS sao provisorios (a pesquisa so confirmou os custos das melhorias da bancada). */
const Receita RECEITAS[] = {
    { I_MAPA,         1, { I_TORA, I_SUCATA, 0 },          { 4, 1, 0 } },
    { I_CAMA_VELHA,   1, { I_TORA, I_SUCATA, 0 },          { 8, 2, 0 } },
    { I_ARM_COELHO,   1, { I_TORA, I_SUCATA, 0 },          { 5, 1, 0 } },
    { I_REL_SOL,      2, { I_TORA, I_SUCATA, I_PEDRA },    { 6, 3, 2 } },
    { I_CANTEIRO,     2, { I_TORA, I_PEDRA, 0 },           { 8, 3, 0 } },
    { I_CAMA,         2, { I_TORA, I_SUCATA, 0 },          { 12, 4, 0 } },
    { I_BUSSOLA,      2, { I_SUCATA, I_PEDRA, 0 },         { 4, 2, 0 } },
    { I_ARMAZENAMENTO,2, { I_TORA, I_SUCATA, 0 },          { 10, 3, 0 } },
    { I_PRATELEIRA,   2, { I_TORA, I_SUCATA, 0 },          { 6, 2, 0 } },
    { I_PAREDE,       2, { I_TORA, 0, 0 },                 { 6, 0, 0 } },
    { I_ARM_URSO,     2, { I_TORA, I_SUCATA, 0 },          { 6, 5, 0 } },
    { I_PANELA,       3, { I_SUCATA, I_PEDRA, 0 },         { 8, 4, 0 } },
    { I_CAMA_BOA,     3, { I_TORA, I_SUCATA, 0 },          { 16, 8, 0 } },
    { I_RADAR,        3, { I_SUCATA, I_PEDRA, 0 },         { 12, 4, 0 } },
    { I_TOCHA,        3, { I_TORA, I_SUCATA, 0 },          { 3, 1, 0 } },
    { I_PARA_RAIOS,   3, { I_SUCATA, I_PEDRA, 0 },         { 10, 3, 0 } },
    { I_BIOCOMB,      3, { I_SUCATA, I_PEDRA, I_TORA },    { 12, 6, 6 } },
    { I_CX_MUNICAO,   4, { I_SUCATA, I_GEMA_CULTISTA, 0 }, { 15, 1, 0 } },
    { I_CAMA_GIGANTE, 4, { I_TORA, I_SUCATA, I_GEMA_CULTISTA }, { 25, 10, 1 } },
    { I_BROCA,        4, { I_SUCATA, I_GEMA_CULTISTA, 0 }, { 30, 1, 0 } },
    { I_TELEPORTE,    4, { I_SUCATA, I_GEMA_CULTISTA, 0 }, { 30, 1, 0 } },
    { I_CAPSULA,      5, { I_SUCATA, I_GEMA_FLORESTA, 0 }, { 40, 1, 0 } },
    { I_ACEL_TEMPO,   5, { I_SUCATA, I_GEMA_FLORESTA, 0 }, { 40, 1, 0 } },
    { I_MAQ_CLIMA,    5, { I_SUCATA, I_GEMA_FLORESTA, 0 }, { 40, 1, 0 } },
};
const int N_RECEITAS = (int)(sizeof(RECEITAS) / sizeof(RECEITAS[0]));

/* custos reais da pesquisa (GamesRadar) */
const Receita MELHORIA[MAX_BANCADA + 1] = {
    { 0, 0, {0,0,0}, {0,0,0} },
    { 0, 1, {0,0,0}, {0,0,0} },
    { 0, 2, { I_TORA, I_SUCATA, 0 },                       { 5, 1, 0 } },
    { 0, 3, { I_TORA, I_SUCATA, 0 },                       { 15, 10, 0 } },
    { 0, 4, { I_TORA, I_SUCATA, I_GEMA_CULTISTA },         { 30, 20, 2 } },
    { 0, 5, { I_TORA, I_SUCATA, I_GEMA_FLORESTA },         { 50, 50, 1 } },
};
