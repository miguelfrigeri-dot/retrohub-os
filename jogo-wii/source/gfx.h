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
