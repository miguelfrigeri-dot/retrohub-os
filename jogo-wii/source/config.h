/* Valores de balanceamento do jogo. Tudo que o Miguel pode querer mudar fica aqui. */
#pragma once
#define DIA_SEG          180.0f   /* 3 minutos de dia */
#define NOITE_SEG         90.0f   /* 1 minuto e 30 de noite */
#define TRANSICAO_SEG      8.0f   /* anoitecer/amanhecer suaves */
#define NOITES_META       99
#define LUZ_NOITE          0.20f

#define MAX_NIVEL           6
#define COMB_POR_TORA      20.0f  /* combustivel que 1 tora da */
#define CONSUMO_BASE        0.35f /* combustivel por segundo no nivel 1 */
#define CONSUMO_POR_NIVEL   0.05f /* a mais por nivel */
#define MAX_TORAS          10     /* capacidade da bolsa (provisorio) */

#define FOME_SEG          600.0f  /* segundos para a fome ir de 100 a 0 andando */
#define FOME_CORRENDO       3.0f  /* correr gasta 3x mais */
#define REGEN_VIDA          2.0f  /* por segundo, perto da fogueira acesa */
#define DANO_FOME           2.0f  /* por segundo com fome zero */
#define BAGA_FOME          20.0f

#define VEL_ANDAR           4.0f
#define VEL_CORRER          7.0f
#define RAIO_JOGADOR        0.35f
#define MUNDO_METADE       58.0f

#define N_ARVORES         150
#define N_TORAS            40
#define N_BAGAS            14
#define VOLTA_TORA_SEG     60.0f
#define VOLTA_BAGA_SEG     90.0f

#ifdef AUTOPLAY
#define TEMPO_ACELERADO     6     /* passos de simulacao por quadro no teste automatico */
#endif
