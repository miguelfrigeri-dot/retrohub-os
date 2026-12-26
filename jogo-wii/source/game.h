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
    u8 mapa;
} Entrada;
typedef struct { u8 item, qtd; } Espaco;
typedef struct { f32 x, z, yaw, vida, fome, andar, golpe, inv, dano, atqcd; Espaco bolsa[SLOTS]; } Jogador;

enum { E_NENHUM, E_CERVO, E_LOBO, E_CULTISTA, E_GUARDIAO };
typedef struct { u8 tipo, vivo, estado; f32 x, z, yaw, vida, tmr, cd, flash; } Inimigo;
typedef struct { f32 comb; int nivel; } Fogueira;
typedef struct { f32 x, z; u8 estado; } Caverna;          /* 0 guardiao vivo, 1 guardiao derrotado, 2 crianca resgatada */
typedef struct { f32 x, z; u8 aberto; } Bau;
typedef struct { f32 x, z, tmr; u8 estado; } Canteiro;    /* 0 vazio, 1 crescendo, 2 pronto */
typedef struct { f32 x, z; int nivel; const char *crianca, *guardiao, *chave; f32 vida, dano; } CavInfo;
extern const CavInfo CAV[N_CAVERNAS];

enum { MENU_NENHUM, MENU_BANCADA, MENU_BOLSA };
enum { A_NADA, A_PEGAR, A_COMER, A_FOGUEIRA, A_BOLSA_CHEIA, A_BANCADA, A_CORTAR,
       A_BAU, A_RESGATAR, A_INFO_GUARDIAO, A_INFO_FOGO, A_PLANTAR, A_COLHER };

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
    Inimigo ini[MAX_INI];
    char alerta[48];
    f32 alertaT, loboT;
    int avisado, abates, noiteAnt;
    Caverna cv[N_CAVERNAS];
    Bau bau[N_BAUS];
    Canteiro pl[N_CANTEIROS];
    int chaves, resg, venceu, sobreviveu, mapaOn, bausAbertos;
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

/* criaturas (enemies.c) */
void ini_init(void);
void ini_update(f32 dt);
int  ini_atacar(void);          /* 1 se havia inimigo ao alcance */
int  ini_perto(void);           /* 1 se ha inimigo ao alcance do machado */
void dano_jogador(f32 d);
void empurra_arvores(f32 *x, f32 *z, f32 raio);

/* mundo (world.c) */
void mundo_init(void);
void mundo_update(f32 dt);
int  mundo_alvo(int *idx);
int  mundo_agir(int a, int idx);
int  mundo_livre(f32 x, f32 z, f32 folga);
int  mundo_perto_caverna(f32 x, f32 z, f32 r);
int  mundo_canteiros_livres(void);
