#pragma once
#include <gccore.h>
/* Malha unica com esqueleto (skinning por CPU, 2 ossos por vertice). Codigo original. */
enum { B_PELVE, B_COLUNA, B_CABECA, B_BRACO_E, B_ANTEBR_E, B_BRACO_D, B_ANTEBR_D,
       B_COXA_E, B_CANELA_E, B_PE_E, B_COXA_D, B_CANELA_D, B_PE_D, N_OSSOS };
enum { C_JAQUETA, C_CALCA, C_PELE, C_CABELO, C_BOTA, C_MOCHILA, C_CINTO, C_OLHO, N_CLASSES };
typedef struct { f32 rot[N_OSSOS][3]; f32 raiz_y; } Pose;   /* rot = pitch(x), yaw(y), roll(z) em radianos */
typedef struct { u8 r, g, b; } Cor3;

void skin_init(void);
void skin_novo_quadro(void);
void skin_pose(const Pose *p, Mtx S[N_OSSOS]);                       /* calcula as matrizes dos ossos */
void skin_desenha(const Mtx S[N_OSSOS], const Cor3 pal[N_CLASSES], f32 escala, f32 k);
int  skin_vertices(void);
int  skin_triangulos(void);
