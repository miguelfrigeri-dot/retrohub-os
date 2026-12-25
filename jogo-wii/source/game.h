#pragma once
#include <gctypes.h>
#include "config.h"

typedef struct { f32 x, z, r, esc; } Arvore;
typedef struct { f32 x, z, volta; u8 tipo, ativo; } Coletavel; /* tipo 0 = tora, 1 = baga */
typedef struct { f32 wx, wz; u8 correr, agir, reiniciar; } Entrada; /* wx,wz: direcao no mundo */
typedef struct { f32 x, z, yaw, vida, fome, andar; int madeira; } Jogador;
typedef struct { f32 comb; int nivel; } Fogueira;

typedef struct {
    Jogador j;
    Fogueira f;
    f32 t;            /* segundos de jogo */
    int dia;          /* 1..  */
    int morto;
    f32 msgT;
    char msg[40];
    Arvore arv[N_ARVORES];
    Coletavel col[N_TORAS + N_BAGAS];
} Jogo;

extern Jogo G;

void jogo_init(void);
void jogo_update(f32 dt, const Entrada *in);
f32  jogo_luz(void);                 /* 0.2 (noite) a 1.0 (dia) */
f32  jogo_cap(int nivel);            /* capacidade da barra da fogueira */
int  jogo_fogo_aceso(void);
f32  jogo_raio_seguro(void);
f32  jogo_raio_luz(void);
f32  jogo_restante(int *noite);      /* segundos ate a proxima mudanca */
int  jogo_alvo(int *idx);            /* 0 nada, 1 pegar tora, 2 comer baga, 3 por madeira, 4 bolsa cheia */
