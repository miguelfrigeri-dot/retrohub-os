/* Valores de balanceamento do jogo. Tudo que o Miguel pode querer mudar fica aqui. */
#pragma once
#define DIA_SEG          180.0f   /* 3 minutos de dia */
#define NOITE_SEG         90.0f   /* 1 minuto e 30 de noite */
#define TRANSICAO_SEG      8.0f   /* anoitecer/amanhecer suaves */
#define META_DIAS_X100   9175     /* meta: 91.75 dias = ((7^3+pi^2)*13/100)*2 = 91.746 (o nome do jogo) */
#define LUZ_NOITE          0.20f

#define MAX_NIVEL           6
#define COMB_POR_TORA      20.0f  /* combustivel que 1 tora da */
#define CONSUMO_BASE        0.35f /* combustivel por segundo no nivel 1 */
#define CONSUMO_POR_NIVEL   0.05f /* a mais por nivel */
#define SLOTS              12     /* espacos da bolsa inicial (provisorio) */
#define MAX_PILHA          20     /* itens por espaco (provisorio) */

#define FOME_SEG          600.0f  /* segundos para a fome ir de 100 a 0 andando */
#define FOME_CORRENDO       3.0f  /* correr gasta 3x mais */
#define REGEN_VIDA          2.0f  /* por segundo, perto da fogueira acesa */
#define DANO_FOME           2.0f  /* por segundo com fome zero */
#define BAGA_FOME          20.0f

#define VEL_ANDAR           4.0f
#define VEL_CORRER          7.0f
#define RAIO_JOGADOR        0.35f
#define MUNDO_METADE      110.0f

#define N_ARVORES         420
#define N_TORAS            90
#define N_BAGAS            30
#define N_SUCATA           70
#define N_PEDRA            45
#define ARV_HP              3     /* golpes para derrubar */
#define ARV_VOLTA_SEG     120.0f
#define TORAS_POR_ARVORE    3
#define BANCADA_X           5.5f
#define BANCADA_Z          -1.0f
#define MAX_BANCADA         5
#define VOLTA_TORA_SEG     60.0f
#define VOLTA_BAGA_SEG     90.0f
#define VOLTA_RECURSO_SEG 120.0f

#ifdef AUTOPLAY
#define TEMPO_ACELERADO     6     /* passos de simulacao por quadro no teste automatico */
#endif

/* ---- passo 3: criaturas ---- */
#define MAX_INI            24
#ifdef AUTOPLAY
#define RAID_A_CADA         2     /* no teste automatico o ataque vem mais cedo */
#else
#define RAID_A_CADA         4     /* ataque ao acampamento a cada 4 dias (pesquisa) */
#endif
#define N_LOBOS            10
#define LOBO_VIDA          40.0f
#define LOBO_DANO           8.0f
#define CULT_VIDA          60.0f
#define CULT_DANO          10.0f
#define CERVO_DANO         35.0f
#define CERVO_DANO_FAMINTO 50.0f
#define ATAQUE_DANO        25.0f  /* machado */
#define ATAQUE_ALCANCE      2.4f

/* ---- passo 4: mundo, cavernas, baus, canteiros ---- */
#define N_BAUS             16
#define N_CAVERNAS          4
#define N_CANTEIROS         4
#define PLANTA_SEG         90.0f  /* tempo para a planta crescer (provisorio) */
#define COLHEITA_BAGAS      3
