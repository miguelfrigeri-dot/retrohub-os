#include "config.h"
#pragma once
enum {
    I_NADA, I_TORA, I_SUCATA, I_PEDRA, I_BAGA, I_GEMA_CULTISTA, I_GEMA_FLORESTA,
    I_MAPA, I_CAMA_VELHA, I_ARM_COELHO,
    I_REL_SOL, I_CANTEIRO, I_CAMA, I_BUSSOLA, I_ARMAZENAMENTO, I_PRATELEIRA, I_PAREDE, I_ARM_URSO,
    I_PANELA, I_CAMA_BOA, I_RADAR, I_TOCHA, I_PARA_RAIOS, I_BIOCOMB,
    I_CX_MUNICAO, I_CAMA_GIGANTE, I_BROCA, I_TELEPORTE,
    I_CAPSULA, I_ACEL_TEMPO, I_MAQ_CLIMA, I_CARNE, I_CARNE_ASSADA,
    I_TOTAL
};

typedef struct { int saida, nivel, ing[3], qtd[3]; } Receita;

extern const char *const ITEM_NOME[I_TOTAL];
extern const Receita RECEITAS[];
extern const int N_RECEITAS;
/* custo para subir a bancada PARA o nivel n (2..5) */
extern const Receita MELHORIA[MAX_BANCADA + 1];
