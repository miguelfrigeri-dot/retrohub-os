#pragma once
#include <gctypes.h>
#include "config.h"
#include "items.h"

typedef struct { f32 x, z, r, esc, shake, volta; u8 hp, caida; } Arvore;
typedef struct { f32 x, z, volta; u8 item, ativo; } Coletavel;
typedef struct {
    f32 wx, wz;
    u8 correr, agir, reiniciar;
    u8 cima, baixo, esq, dir, ok, voltar, inv, descartar; /* menus */
} Entrada;
typedef struct { u8 item, qtd; } Espaco;
typedef struct { f32 x, z, yaw, vida, fome, andar, golpe; Espaco bolsa[SLOTS]; } Jogador;
typedef struct { f32 comb; int nivel; } Fogueira;

enum { MENU_NENHUM, MENU_BANCADA, MENU_BOLSA };
enum { A_NADA, A_PEGAR, A_COMER, A_FOGUEIRA, A_BOLSA_CHEIA, A_BANCADA, A_CORTAR };

#define N_COL (N_TORAS + N_BAGAS + N_SUCATA + N_PEDRA)

typedef struct {
    Jogador j;
    Fogueira f;
    int bancada;      /* nivel 1..5 */
    f32 t;
    int dia, morto;
    int menu, sel;
    f32 msgT;
    char msg[40];
    int fabricados[I_TOTAL];
    Arvore arv[N_ARVORES];
    Coletavel col[N_COL];
} Jogo;

extern Jogo G;

void jogo_init(void);
void jogo_update(f32 dt, const Entrada *in);
f32  jogo_luz(void);
f32  jogo_cap(int nivel);
int  jogo_fogo_aceso(void);
f32  jogo_raio_seguro(void);
f32  jogo_raio_luz(void);
f32  jogo_restante(int *noite);
int  jogo_alvo(int *idx);

/* bolsa */
int  inv_cont(int item);
int  inv_add(int item, int qtd);   /* devolve quantos coube */
int  inv_rem(int item, int qtd);   /* devolve 1 se tirou tudo */
int  inv_livre(int item);          /* quanto ainda cabe desse item */

/* bancada: entradas do menu. -1 = melhorar bancada, senao indice em RECEITAS */
int  bancada_entradas(int *ids);
int  bancada_pode(const Receita *r);
