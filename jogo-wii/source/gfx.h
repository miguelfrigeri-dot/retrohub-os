#pragma once
#include <gccore.h>

void gfx_init(void);
void gfx_frame_begin(u8 r, u8 g, u8 b);
void gfx_3d(const guVector *cam, const guVector *alvo);
void gfx_2d(void);
void gfx_frame_end(void);

void gfx_model(f32 x, f32 y, f32 z, f32 yaw); /* desenha com rotacao ate chamar gfx_model_reset */
void gfx_model_reset(void);

void gfx_vtx(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b);
void gfx_caixa(f32 cx, f32 cy, f32 cz, f32 sx, f32 sy, f32 sz, u8 r, u8 g, u8 b, f32 k);
void gfx_piramide(f32 cx, f32 cy, f32 cz, f32 raio, f32 alt, u8 r, u8 g, u8 b, f32 k);

void gfx_quad2d(f32 x, f32 y, f32 w, f32 h, u8 r, u8 g, u8 b, u8 a);
void gfx_texto(f32 x, f32 y, f32 escala, const char *s, u8 r, u8 g, u8 b);

/* modos de desenho */
enum { TEX_BRANCA, TEX_GRAMA, TEX_CASCA, TEX_PEDRA, TEX_FOLHA };
void gfx_modo_cor(void);      /* 2D e cor de vertice, sem luz */
void gfx_modo_terreno(void);  /* cor de vertice x textura, sem luz */
void gfx_modo_lit(void);      /* luz do sol + textura (padrao no 3D) */
void gfx_emissivo(int ligado);/* ignora a luz (fogo, olhos) */
void gfx_textura(int id);
void gfx_vtx_uv(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b, f32 u, f32 v);
void gfx_elipsoide(f32 cx, f32 cy, f32 cz, f32 rx, f32 ry, f32 rz, u8 r, u8 g, u8 b, f32 k);
void gfx_cilindro(f32 cx, f32 cy, f32 cz, f32 raio_base, f32 raio_topo, f32 alt, u8 r, u8 g, u8 b, f32 k);
void gfx_pivo(f32 px, f32 py, f32 pz, f32 pitch, f32 yaw, f32 roll);
void gfx_pivo_fim(void);
void gfx_sombra(f32 x, f32 z, f32 rx, f32 rz);
void gfx_modo_skin(void);
void gfx_matriz(const Mtx m);   /* modelo atual = modelo base x m */
