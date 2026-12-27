#include "render.h"
#include "gfx.h"
#include "skin.h"
#include "game.h"
#include <math.h>
#include <stdio.h>
#include <string.h>

static f32 pisca, camY;

/* brilho de um ponto do mundo: luz do dia + luz da fogueira */
static f32 brilho(f32 x, f32 z) {
    f32 k = jogo_luz();
    f32 rl = jogo_raio_luz();
    if (rl > 0) {
        f32 d = sqrtf(x * x + z * z), att = 1.0f - d / rl;
        if (att > 0) { k += (1.0f - k) * att * att * 1.1f * pisca; if (k > 1.0f) k = 1.0f; }
    }
    return k;
}

#define CL(v) ((u8)((v) > 255 ? 255 : (v) < 0 ? 0 : (v)))

static void chao(void) {
    const int n = 32; const f32 lado = 2.0f * MUNDO_METADE / n;
    gfx_modo_terreno();
    gfx_textura(TEX_GRAMA);
    GX_Begin(GX_QUADS, GX_VTXFMT2, n * n * 4);
    for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) {
        f32 x0 = -MUNDO_METADE + i * lado, z0 = -MUNDO_METADE + j * lado, x1 = x0 + lado, z1 = z0 + lado;
        f32 xs[4] = { x0, x0, x1, x1 }, zs[4] = { z0, z1, z1, z0 };
        for (int c = 0; c < 4; c++) {
            f32 k = brilho(xs[c], zs[c]);
            f32 d = sqrtf(xs[c] * xs[c] + zs[c] * zs[c]);                 /* clareira: terra perto da fogueira */
            f32 t = d < 7.0f ? 1.0f - d / 7.0f : 0.0f;
            f32 var = 0.88f + 0.24f * (0.5f + 0.5f * sinf(xs[c] * 0.13f) * cosf(zs[c] * 0.11f));
            u8 r = CL((55 + 80 * t) * k * var), g = CL((118 - 38 * t) * k * var), b = CL((48 + 2 * t) * k * var);
            gfx_vtx_uv(xs[c], 0, zs[c], r, g, b, xs[c] * 0.16f, zs[c] * 0.16f);
        }
    }
    GX_End();
    gfx_modo_lit();
}

static void fogueira(void) {
    int n = G.f.nivel, acesa = jogo_fogo_aceso();
    int pedras = 5 + 2 * n;
    gfx_textura(TEX_PEDRA);
    for (int i = 0; i < pedras; i++) {
        f32 a = i * (6.2832f / pedras), px = 1.0f * cosf(a), pz = 1.0f * sinf(a), k = brilho(px, pz);
        f32 v = 0.8f + 0.25f * sinf(i * 3.1f);
        gfx_elipsoide(px, 0.12f, pz, 0.24f * v, 0.16f, 0.2f * v, 120, 120, 126, k);
    }
    gfx_textura(TEX_CASCA);
    for (int i = 0; i < 4; i++) {
        f32 a = i * 1.5708f + 0.4f;
        gfx_pivo(0.0f, 0.16f, 0.0f, 0, a, 1.5708f);
        gfx_cilindro(0, -0.45f, 0, 0.09f, 0.09f, 0.9f, acesa ? 85 : 120, acesa ? 55 : 82, acesa ? 35 : 50, acesa ? 0.8f : 1.0f);
        gfx_pivo_fim();
    }
    if (acesa) {
        gfx_textura(TEX_BRANCA);
        gfx_emissivo(1);
        f32 esc = (0.55f + 0.12f * n) * (G.f.comb < 12 ? 0.6f + G.f.comb / 30.0f : 1.0f);
        for (int i = 0; i < 5; i++) {                      /* varias linguas de fogo, cada uma com seu balanco */
            f32 a = i * 1.2566f + G.t * 0.7f, off = i ? 0.22f * esc : 0.0f;
            f32 p = 0.85f + 0.2f * sinf(G.t * (9.0f + i * 2.3f) + i) + 0.07f * sinf(G.t * 31.0f + i);
            f32 h = (i ? 1.0f : 1.45f) * esc * p;
            gfx_piramide(off * cosf(a), 0.15f, off * sinf(a), (i ? 0.2f : 0.34f) * esc, h, 255, 105 + 18 * i, 18, 1.0f);
        }
        gfx_piramide(0, 0.15f, 0, 0.2f * esc, 1.0f * esc * (0.85f + 0.15f * sinf(G.t * 14.0f)), 255, 215, 90, 1.0f);
        gfx_elipsoide(0, 0.28f, 0, 0.3f * esc, 0.14f, 0.3f * esc, 255, 90, 15, 1.0f);   /* brasa */
        gfx_emissivo(0);
    }
}

static const Cor3 PAL_JOGADOR[N_CLASSES] = {
    {190, 60, 50}, {52, 62, 118}, {232, 188, 150}, {85, 52, 30}, {62, 42, 30}, {110, 75, 40}, {90, 60, 35}, {25, 25, 30} };

/* pose de caminhada: amp 0..1, fase em radianos, golpe 0..1 (machado) */
static void pose_humano(Pose *p, f32 amp, f32 fase, f32 golpe, f32 respira) {
    memset(p, 0, sizeof(*p));
    f32 s = sinf(fase) * amp;
    p->rot[B_COXA_E][0] = -s * 0.75f;            p->rot[B_COXA_D][0] = s * 0.75f;
    p->rot[B_CANELA_E][0] = amp * 0.9f * fmaxf(0.0f, cosf(fase));
    p->rot[B_CANELA_D][0] = amp * 0.9f * fmaxf(0.0f, -cosf(fase));
    p->rot[B_PE_E][0] = -(p->rot[B_COXA_E][0] + p->rot[B_CANELA_E][0]) * 0.6f;
    p->rot[B_PE_D][0] = -(p->rot[B_COXA_D][0] + p->rot[B_CANELA_D][0]) * 0.6f;
    p->rot[B_BRACO_E][0] = s * 0.6f;             p->rot[B_BRACO_E][2] = -0.06f;
    p->rot[B_ANTEBR_E][0] = -0.3f - 0.2f * amp;
    p->rot[B_BRACO_D][0] = -0.9f - s * 0.15f - 1.3f * golpe;  p->rot[B_BRACO_D][2] = 0.06f;
    p->rot[B_ANTEBR_D][0] = -0.5f + 0.3f * golpe;
    p->rot[B_COLUNA][0] = 0.25f * golpe + respira * 0.015f;
    p->rot[B_COLUNA][1] = s * 0.1f - 0.3f * golpe;
    p->rot[B_CABECA][1] = -s * 0.1f + 0.3f * golpe;
    p->raiz_y = fabsf(s) * 0.035f;
}

static void machado(const Mtx S[N_OSSOS], f32 k) {
    Mtx t, r, a, m;
    guVector X = { 1, 0, 0 };
    guMtxTrans(t, 0.27f, 0.79f, 0.0f);
    guMtxRotAxisRad(r, &X, 1.45f);
    guMtxConcat(t, r, a);
    guMtxConcat(S[B_ANTEBR_D], a, m);
    gfx_matriz(m);
    gfx_textura(TEX_CASCA);
    gfx_cilindro(0, -0.12f, 0, 0.026f, 0.026f, 0.95f, 125, 85, 50, k);
    gfx_textura(TEX_PEDRA);
    gfx_caixa(0, 0.80f, 0.1f, 0.022f, 0.1f, 0.12f, 175, 180, 192, k);
    gfx_textura(TEX_BRANCA);
}

static void jogador(void) {
    f32 k = brilho(G.j.x, G.j.z);
    static f32 antes = 0, amp = 0;
    f32 mov = fabsf(G.j.andar - antes) > 1e-4f ? 1.0f : 0.0f; antes = G.j.andar;
    amp += (mov - amp) * 0.25f;
    f32 g = G.j.golpe > 0 ? sinf(G.j.golpe / 0.25f * 3.14159f) : 0;
    Pose p; Mtx S[N_OSSOS];
    pose_humano(&p, amp, G.j.andar, g, sinf(G.t * 2.0f));
    skin_pose(&p, S);
    gfx_sombra(G.j.x, G.j.z, 0.5f, 0.42f);
    gfx_textura(TEX_BRANCA);
    gfx_model(G.j.x, 0, G.j.z, G.j.yaw);
    skin_desenha(S, PAL_JOGADOR, 1.0f, k);
    machado(S, k);
    gfx_model_reset();
}

static void arvore(const Arvore *a, f32 k) {
    f32 e = floorf(a->esc * 20.0f + 0.5f) / 20.0f;
    f32 x = a->x + (a->shake > 0 ? sinf(a->shake * 70.0f) * 0.08f * (a->shake / 0.35f) : 0.0f);
    u32 h = (u32)(a->x * 131.0f + a->z * 71.0f); int v = (int)(h & 15) - 8;
    gfx_textura(TEX_CASCA);
    if (a->caida) { gfx_cilindro(x, 0, a->z, 0.26f * e, 0.2f * e, 0.35f * e, 115, 78, 48, k); return; }
    gfx_sombra(x, a->z, 1.1f * e, 1.0f * e);
    gfx_textura(TEX_CASCA);
    gfx_cilindro(x, 0, a->z, 0.26f * e, 0.12f * e, 2.4f * e, 108 + v, 74 + v, 46, k);
    gfx_textura(TEX_FOLHA);
    u8 gr = CL(105 + v * 2), r0 = CL(28 + v);
    gfx_piramide(x, 1.0f * e, a->z, 1.35f * e, 1.7f * e, r0, gr, 52, k);
    gfx_piramide(x, 1.8f * e, a->z, 1.08f * e, 1.6f * e, r0 + 4, gr + 12, 58, k);
    gfx_piramide(x, 2.6f * e, a->z, 0.82f * e, 1.5f * e, r0 + 8, gr + 22, 62, k);
    gfx_piramide(x, 3.4f * e, a->z, 0.55f * e, 1.4f * e, r0 + 12, gr + 30, 66, k);
}

static void bancada(void) {
    f32 k = brilho(BANCADA_X, BANCADA_Z);
    gfx_textura(TEX_CASCA);
    gfx_caixa(BANCADA_X, 0.55f, BANCADA_Z, 0.9f, 0.08f, 0.55f, 150, 105, 60, k);            /* tampo */
    for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2)
        gfx_cilindro(BANCADA_X + 0.75f * i, 0, BANCADA_Z + 0.4f * j, 0.07f, 0.06f, 0.5f, 105, 70, 40, k);
    gfx_caixa(BANCADA_X, 0.25f, BANCADA_Z, 0.72f, 0.03f, 0.4f, 120, 80, 45, k);              /* prateleira */
    gfx_textura(TEX_PEDRA);
    gfx_caixa(BANCADA_X - 0.45f, 0.67f, BANCADA_Z, 0.12f, 0.04f, 0.1f, 150, 150, 160, k);    /* ferramentas */
    gfx_textura(TEX_BRANCA);
    for (int i = 1; i < G.bancada; i++)                                                      /* um enfeite por nivel */
        gfx_elipsoide(BANCADA_X - 0.7f + 0.35f * i, 0.76f, BANCADA_Z, 0.1f, 0.12f, 0.1f, 60 + 40 * i, 120, 200 - 30 * i, k);
}

static void crianca(f32 x, f32 z, f32 yaw, int i, f32 k) {
    static const u8 cor[4][3] = { {220, 60, 60}, {60, 110, 220}, {230, 200, 60}, {150, 150, 160} };
    Cor3 pal[N_CLASSES] = { {cor[i][0], cor[i][1], cor[i][2]}, {50, 50, 95}, {235, 195, 160}, {cor[i][0] / 2, cor[i][1] / 2, cor[i][2] / 2}, {60, 45, 35}, {90, 70, 50}, {70, 50, 35}, {25, 25, 30} };
    Pose p; Mtx S[N_OSSOS];
    memset(&p, 0, sizeof(p));
    f32 ac = sinf(G.t * 3.0f + i);
    p.rot[B_BRACO_D][0] = -2.6f + 0.25f * ac; p.rot[B_ANTEBR_D][0] = -0.3f + 0.4f * ac;   /* acena pedindo ajuda */
    p.rot[B_COLUNA][0] = 0.02f * sinf(G.t * 2.0f);
    p.rot[B_CABECA][1] = 0.2f * sinf(G.t * 1.3f + i);
    skin_pose(&p, S);
    gfx_textura(TEX_BRANCA);
    gfx_model(x, 0, z, yaw);
    skin_desenha(S, pal, 0.72f, k);
    gfx_model_reset();
}

static void caverna(int i) {
    static const u8 cor[4][3] = { {220, 60, 60}, {60, 110, 220}, {230, 200, 60}, {150, 150, 160} };
    f32 x = CAV[i].x, z = CAV[i].z, k = brilho(x, z);
    gfx_textura(TEX_PEDRA);
    gfx_elipsoide(x - 1.9f, 1.3f, z - 2.5f, 0.65f, 1.45f, 0.6f, 108, 108, 116, k);
    gfx_elipsoide(x + 1.9f, 1.3f, z - 2.5f, 0.65f, 1.45f, 0.6f, 108, 108, 116, k);
    gfx_elipsoide(x - 1.2f, 2.7f, z - 2.5f, 1.0f, 0.45f, 0.65f, 98, 98, 106, k);
    gfx_elipsoide(x + 1.2f, 2.7f, z - 2.5f, 1.0f, 0.45f, 0.65f, 98, 98, 106, k);
    gfx_elipsoide(x, 0.7f, z - 3.4f, 3.2f, 1.2f, 1.3f, 90, 90, 98, k);
    gfx_textura(TEX_BRANCA);
    gfx_caixa(x, 1.2f, z - 3.0f, 1.4f, 1.2f, 0.1f, 8, 8, 12, k);
    gfx_textura(TEX_CASCA);
    gfx_cilindro(x + 2.6f, 0, z - 2.0f, 0.05f, 0.04f, 2.6f, 95, 72, 50, k);
    gfx_textura(TEX_BRANCA);
    gfx_caixa(x + 2.85f, 2.2f, z - 2.0f, 0.25f, 0.18f, 0.03f, cor[i][0], cor[i][1], cor[i][2], 1.0f);
    if (G.cv[i].estado != 2) {
        for (int c = 0; c < 4; c++) gfx_cilindro(x + (c & 1 ? 0.7f : -0.7f), 0, z + (c & 2 ? 0.7f : -0.7f), 0.03f, 0.03f, 1.4f, 70, 70, 76, k);
        gfx_elipsoide(x, 1.42f, z, 0.8f, 0.05f, 0.8f, 70, 70, 76, k);
        crianca(x, z, G.t * 0.5f, i, k);
    }
}

static void bau(const Bau *b) {
    f32 k = brilho(b->x, b->z);
    gfx_textura(TEX_CASCA);
    gfx_caixa(b->x, 0.22f, b->z, 0.45f, 0.22f, 0.3f, 125, 78, 38, k);
    if (!b->aberto) {
        gfx_pivo(b->x, 0.44f, b->z, 0, 0, 1.5708f);
        gfx_cilindro(0, -0.45f, 0, 0.3f, 0.3f, 0.9f, 142, 92, 46, k);
        gfx_pivo_fim();
        gfx_textura(TEX_BRANCA);
        gfx_elipsoide(b->x, 0.5f, b->z + 0.3f, 0.06f, 0.08f, 0.04f, 240, 200, 60, k);
    } else { gfx_pivo(b->x, 0.44f, b->z - 0.3f, -1.9f, 0, 1.5708f); gfx_cilindro(0, -0.45f, 0, 0.3f, 0.3f, 0.9f, 142, 92, 46, k); gfx_pivo_fim(); }
    gfx_textura(TEX_BRANCA);
}

static void canteiros(void) {
    int n = mundo_canteiros_livres();
    for (int i = 0; i < n; i++) {
        const Canteiro *p = &G.pl[i]; f32 k = brilho(p->x, p->z);
        gfx_textura(TEX_CASCA);
        gfx_caixa(p->x, 0.07f, p->z, 0.55f, 0.07f, 0.55f, 95, 62, 38, k);
        gfx_textura(TEX_PEDRA);
        gfx_caixa(p->x, 0.15f, p->z, 0.47f, 0.02f, 0.47f, 70, 50, 35, k);
        gfx_textura(TEX_FOLHA);
        if (p->estado == 1) { f32 g = 1.0f - p->tmr / PLANTA_SEG; gfx_elipsoide(p->x, 0.2f + 0.12f * g, p->z, 0.08f + 0.2f * g, 0.06f + 0.14f * g, 0.08f + 0.2f * g, 40, 150, 60, k); }
        if (p->estado == 2) {
            gfx_elipsoide(p->x, 0.32f, p->z, 0.34f, 0.2f, 0.34f, 30, 115, 45, k);
            gfx_textura(TEX_BRANCA);
            for (int b = 0; b < 4; b++) gfx_elipsoide(p->x + 0.2f * cosf(b * 1.6f), 0.5f, p->z + 0.2f * sinf(b * 1.6f), 0.07f, 0.07f, 0.07f, 220, 30, 70, k);
        }
    }
    for (int i = 0; i < N_CAVERNAS; i++) if (G.resg & (1 << i)) {
        f32 a = 1.2f + i * 1.0f, x = 2.8f * cosf(a), z = 2.8f * sinf(a);
        gfx_sombra(x, z, 0.3f, 0.3f);
        crianca(x, z, atan2f(-x, -z), i, brilho(x, z));
    }
}

typedef struct { u8 r, g, b; } Cor;
static Cor mix(u8 r, u8 g, u8 b, int fl) { Cor c = { CL(r + (fl ? 200 : 0)), CL(g + (fl ? 120 : 0)), CL(b + (fl ? 120 : 0)) }; return c; }

static void inimigo(const Inimigo *e) {
    f32 k = brilho(e->x, e->z);
    int fl = e->flash > 0;
    f32 pr = e->tipo == E_CERVO ? (k < 0.55f ? 0.55f : k) : k;
    gfx_sombra(e->x, e->z, e->tipo == E_CERVO ? 0.9f : 0.7f, e->tipo == E_CERVO ? 0.5f : 0.45f);
    gfx_textura(TEX_BRANCA);
    gfx_model(e->x, 0, e->z, e->yaw);
    if (e->tipo == E_CERVO) {
        f32 sw = sinf(G.t * 6.0f + e->x) * (e->estado ? 0.5f : 0.08f);
        Cor c = mix(46, 36, 31, fl), d = mix(30, 24, 21, fl);
        for (int i = 0; i < 4; i++) {
            gfx_pivo(i & 1 ? 0.18f : -0.18f, 1.15f, i & 2 ? 0.55f : -0.55f, (i & 2 ? 1 : -1) * ((i & 1) ? sw : -sw), 0, 0);
            gfx_cilindro(0, -1.15f, 0, 0.035f, 0.07f, 1.15f, d.r, d.g, d.b, pr);
            gfx_pivo_fim();
        }
        gfx_elipsoide(0, 1.3f, 0, 0.3f, 0.34f, 0.8f, c.r, c.g, c.b, pr);
        gfx_pivo(0, 1.45f, 0.65f, -0.5f, 0, 0);
        gfx_cilindro(0, 0, 0, 0.1f, 0.075f, 0.8f, c.r, c.g, c.b, pr);
        gfx_pivo_fim();
        gfx_elipsoide(0, 2.3f, 1.0f, 0.15f, 0.17f, 0.3f, c.r + 4, c.g + 3, c.b + 2, pr);
        gfx_textura(TEX_CASCA);
        for (int s = -1; s <= 1; s += 2) {
            gfx_pivo(0.1f * s, 2.42f, 0.9f, -0.2f, 0, -0.35f * s);
            gfx_cilindro(0, 0, 0, 0.03f, 0.015f, 0.7f, 196, 184, 150, pr);
            gfx_pivo_fim();
            gfx_pivo(0.2f * s, 2.8f, 0.85f, 0.4f, 0, -0.9f * s);
            gfx_cilindro(0, 0, 0, 0.022f, 0.01f, 0.4f, 196, 184, 150, pr);
            gfx_pivo_fim();
            gfx_pivo(0.14f * s, 2.3f, 0.95f, 0, 0, -1.2f * s);
            gfx_cilindro(0, 0, 0, 0.02f, 0.01f, 0.2f, 40, 30, 28, pr);
            gfx_pivo_fim();
        }
        gfx_textura(TEX_BRANCA); gfx_emissivo(1);
        gfx_elipsoide(-0.09f, 2.35f, 1.25f, 0.035f, 0.035f, 0.03f, 255, 40, 40, 1.0f);
        gfx_elipsoide(0.09f, 2.35f, 1.25f, 0.035f, 0.035f, 0.03f, 255, 40, 40, 1.0f);
        gfx_emissivo(0);
    } else if (e->tipo == E_GUARDIAO) {
        f32 sz = e->estado == 3 ? 1.35f : e->estado == 2 ? 1.1f : 0.85f;
        int urso = e->estado >= 2;
        f32 sw = sinf(G.t * 7.0f) * 0.5;
        Cor c = urso ? mix(84, 54, 34, fl) : mix(118, 118, 132, fl), d = urso ? mix(62, 40, 26, fl) : mix(92, 92, 106, fl);
        gfx_textura(urso ? TEX_BRANCA : TEX_PEDRA);
        for (int i = 0; i < 4; i++) {
            gfx_pivo((i & 1 ? 0.32f : -0.32f) * sz, 0.8f * sz, (i & 2 ? 0.6f : -0.6f) * sz, (i & 2 ? 1 : -1) * ((i & 1) ? sw : -sw), 0, 0);
            gfx_cilindro(0, -0.8f * sz, 0, 0.1f * sz, 0.15f * sz, 0.8f * sz, d.r, d.g, d.b, k);
            gfx_pivo_fim();
        }
        gfx_elipsoide(0, 1.05f * sz, 0, 0.5f * sz, 0.46f * sz, 0.95f * sz, c.r, c.g, c.b, k);
        gfx_elipsoide(0, 1.35f * sz, 0.55f * sz, 0.44f * sz, 0.4f * sz, 0.4f * sz, c.r, c.g, c.b, k);
        gfx_elipsoide(0, 1.2f * sz, 1.15f * sz, 0.28f * sz, 0.26f * sz, 0.38f * sz, c.r + 8, c.g + 6, c.b + 6, k);
        gfx_elipsoide(0, 1.2f * sz, 1.5f * sz, 0.09f * sz, 0.08f * sz, 0.07f * sz, 20, 18, 18, k);
        gfx_elipsoide(-0.22f * sz, 1.62f * sz, 1.0f * sz, 0.1f * sz, 0.12f * sz, 0.06f * sz, d.r, d.g, d.b, k);
        gfx_elipsoide(0.22f * sz, 1.62f * sz, 1.0f * sz, 0.1f * sz, 0.12f * sz, 0.06f * sz, d.r, d.g, d.b, k);
        gfx_textura(TEX_BRANCA); gfx_emissivo(1);
        gfx_elipsoide(-0.14f * sz, 1.42f * sz, 1.42f * sz, 0.045f * sz, 0.04f * sz, 0.03f * sz, 255, 60, 30, 1.0f);
        gfx_elipsoide(0.14f * sz, 1.42f * sz, 1.42f * sz, 0.045f * sz, 0.04f * sz, 0.03f * sz, 255, 60, 30, 1.0f);
        gfx_emissivo(0);
    } else if (e->tipo == E_LOBO) {
        f32 sw = sinf(G.t * 12.0f + e->z) * (e->estado ? 0.8f : 0.15f);
        Cor c = mix(108, 108, 118, fl), d = mix(84, 84, 94, fl);
        for (int i = 0; i < 4; i++) {
            gfx_pivo(i & 1 ? 0.16f : -0.16f, 0.48f, i & 2 ? 0.38f : -0.38f, (i & 1) ? sw : -sw, 0, 0);
            gfx_cilindro(0, -0.48f, 0, 0.035f, 0.06f, 0.48f, d.r, d.g, d.b, k);
            gfx_pivo_fim();
        }
        gfx_elipsoide(0, 0.6f, -0.05f, 0.2f, 0.22f, 0.55f, c.r, c.g, c.b, k);
        gfx_elipsoide(0, 0.65f, 0.4f, 0.22f, 0.24f, 0.28f, c.r + 8, c.g + 8, c.b + 8, k);
        gfx_elipsoide(0, 0.74f, 0.7f, 0.14f, 0.14f, 0.18f, c.r + 12, c.g + 12, c.b + 12, k);
        gfx_elipsoide(0, 0.68f, 0.92f, 0.07f, 0.065f, 0.12f, 160, 160, 168, k);
        gfx_elipsoide(0, 0.67f, 1.03f, 0.03f, 0.03f, 0.03f, 18, 18, 20, k);
        for (int s = -1; s <= 1; s += 2) gfx_piramide(0.08f * s, 0.84f, 0.62f, 0.05f, 0.14f, d.r, d.g, d.b, k);
        gfx_pivo(0, 0.7f, -0.55f, 0.9f + sw * 0.15f, 0, 0);
        gfx_cilindro(0, 0, 0, 0.075f, 0.01f, 0.5f, d.r, d.g, d.b, k);
        gfx_pivo_fim();
        gfx_textura(TEX_BRANCA); gfx_emissivo(1);
        gfx_elipsoide(-0.065f, 0.78f, 0.83f, 0.025f, 0.02f, 0.015f, 255, 200, 40, 1.0f);
        gfx_elipsoide(0.065f, 0.78f, 0.83f, 0.025f, 0.02f, 0.015f, 255, 200, 40, 1.0f);
        gfx_emissivo(0);
    } else {
        f32 sw = sinf(G.t * 8.0f + e->x) * 0.4f;
        Cor c = mix(88, 24, 108, fl), d = mix(34, 18, 44, fl);
        gfx_cilindro(0, 0, 0, 0.42f, 0.18f, 1.15f, c.r, c.g, c.b, k);                                  /* manto */
        gfx_elipsoide(0, 1.2f, 0, 0.26f, 0.12f, 0.2f, c.r, c.g, c.b, k);
        gfx_elipsoide(0, 1.42f, -0.02f, 0.2f, 0.24f, 0.22f, d.r, d.g, d.b, k);                          /* capuz */
        gfx_elipsoide(0, 1.37f, 0.1f, 0.12f, 0.15f, 0.1f, 8, 4, 10, k);
        for (int s = -1; s <= 1; s += 2) {
            gfx_pivo(0.28f * s, 1.15f, 0, s > 0 ? -1.2f + sw * 0.2f : sw, 0, 0);
            gfx_cilindro(0, -0.5f, 0, 0.05f, 0.075f, 0.5f, c.r, c.g, c.b, k);
            gfx_pivo_fim();
        }
        gfx_textura(TEX_CASCA);
        gfx_cilindro(0.3f, 0, 0.35f, 0.025f, 0.025f, 1.7f, 90, 60, 40, k);
        gfx_textura(TEX_BRANCA); gfx_emissivo(1);
        gfx_elipsoide(0.3f, 1.8f, 0.35f, 0.08f, 0.08f, 0.08f, 255, 70, 70, 1.0f);
        gfx_elipsoide(-0.05f, 1.38f, 0.19f, 0.022f, 0.016f, 0.01f, 255, 80, 60, 1.0f);
        gfx_elipsoide(0.05f, 1.38f, 0.19f, 0.022f, 0.016f, 0.01f, 255, 80, 60, 1.0f);
        gfx_emissivo(0);
    }
    gfx_model_reset();
    gfx_textura(TEX_BRANCA);
}

static void coletavel(const Coletavel *c, int i, f32 k, f32 bob) {
    f32 yaw = c->x * 3.7f + c->z * 1.3f;
    if (c->item == I_TORA) {
        gfx_textura(TEX_CASCA);
        gfx_pivo(c->x, 0.16f + bob, c->z, 0, yaw, 1.5708f);
        gfx_cilindro(0, -0.45f, 0, 0.12f, 0.115f, 0.9f, 128, 86, 48, k);
        gfx_pivo_fim();
    } else if (c->item == I_SUCATA) {
        gfx_textura(TEX_PEDRA);
        gfx_pivo(c->x, 0.0f, c->z, 0, yaw, 0);
        gfx_caixa(0, 0.1f, 0, 0.3f, 0.07f, 0.22f, 150, 154, 166, k);
        gfx_caixa(0.1f, 0.22f + bob, 0.02f, 0.15f, 0.05f, 0.1f, 176, 122, 72, k);
        gfx_cilindro(-0.15f, 0.15f, 0.08f, 0.06f, 0.06f, 0.12f, 130, 134, 146, k);
        gfx_pivo_fim();
    } else if (c->item == I_PEDRA) {
        gfx_textura(TEX_PEDRA);
        gfx_elipsoide(c->x, 0.2f, c->z, 0.32f, 0.22f, 0.27f, 125, 125, 130, k);
        gfx_elipsoide(c->x + 0.2f, 0.12f, c->z + 0.18f, 0.18f, 0.13f, 0.15f, 104, 104, 112, k);
    } else {
        gfx_textura(TEX_FOLHA);
        gfx_elipsoide(c->x, 0.28f, c->z, 0.34f, 0.26f, 0.34f, 34, 105, 44, k);
        gfx_elipsoide(c->x + 0.18f, 0.22f, c->z - 0.15f, 0.22f, 0.18f, 0.22f, 40, 118, 50, k);
        gfx_textura(TEX_BRANCA);
        for (int b = 0; b < 5; b++) gfx_elipsoide(c->x + 0.24f * cosf(b * 1.3f + i), 0.4f + 0.08f * (b & 1) + bob, c->z + 0.24f * sinf(b * 1.3f + i), 0.065f, 0.065f, 0.065f, 205, 28, 62, k);
    }
}

void render_cena(f32 camYaw) {
    pisca = jogo_fogo_aceso() ? 0.85f + 0.15f * sinf(G.t * 12.0f) + 0.05f * sinf(G.t * 29.0f) : 0.0f;
    f32 fx = sinf(camYaw), fz = cosf(camYaw);
    guVector cam = { G.j.x - fx * 6.5f, 3.6f, G.j.z - fz * 6.5f };
    guVector alvo = { G.j.x + fx * 1.5f, 1.2f, G.j.z + fz * 1.5f };
    f32 luz = jogo_luz();
    gfx_frame_begin((u8)(120 * luz), (u8)(190 * luz), (u8)(235 * luz));
    gfx_3d(&cam, &alvo);

    camY = camYaw;
    skin_novo_quadro();
    chao();
    gfx_textura(TEX_BRANCA);
    fogueira();
    bancada();
    canteiros();
    for (int i = 0; i < N_CAVERNAS; i++) { f32 dx = CAV[i].x - G.j.x, dz = CAV[i].z - G.j.z; if (dx * dx + dz * dz < 70.0f * 70.0f) caverna(i); }
    for (int i = 0; i < N_BAUS; i++) { f32 dx = G.bau[i].x - G.j.x, dz = G.bau[i].z - G.j.z; if (dx * dx + dz * dz < 50.0f * 50.0f) bau(&G.bau[i]); }
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = G.arv[i].x - G.j.x, dz = G.arv[i].z - G.j.z;
        if (dx * dx + dz * dz > 60.0f * 60.0f) continue;
        if (dx * fx + dz * fz < -8.0f) continue;         /* so desenha o que esta na frente da camera */
        arvore(&G.arv[i], brilho(G.arv[i].x, G.arv[i].z));
    }
    for (int i = 0; i < N_COL; i++) {
        const Coletavel *c = &G.col[i];
        if (!c->ativo) continue;
        f32 dx = c->x - G.j.x, dz = c->z - G.j.z;
        if (dx * dx + dz * dz > 45.0f * 45.0f) continue;
        coletavel(c, i, brilho(c->x, c->z), 0.05f * sinf(G.t * 3.0f + i));
    }
    for (int i = 0; i < MAX_INI; i++) if (G.ini[i].vivo) inimigo(&G.ini[i]);
    jogador();
}

static void barra(f32 x, f32 y, f32 w, f32 h, f32 frac, u8 r, u8 g, u8 b) {
    if (frac < 0) frac = 0; if (frac > 1) frac = 1;
    gfx_quad2d(x - 2, y - 2, w + 4, h + 4, 0, 0, 0, 170);
    gfx_quad2d(x, y, w * frac, h, r, g, b, 255);
}


static void custo(char *out, int n, const Receita *r) {
    out[0] = 0; int p = 0;
    for (int k = 0; k < 3; k++) if (r->ing[k]) p += snprintf(out + p, n - p, "%s%d %s", p ? "  " : "", r->qtd[k], ITEM_NOME[r->ing[k]]);
}

static void menu_bancada(void) {
    char a[64], b[96];
    int ids[N_RECEITAS + 1], n = bancada_entradas(ids);
    gfx_quad2d(40, 40, 560, 400, 20, 14, 8, 225);
    snprintf(a, sizeof(a), "BANCADA NIVEL %d/%d", G.bancada, MAX_BANCADA);
    gfx_texto(60, 52, 3, a, 255, 210, 120);
    int ini = G.sel > 9 ? G.sel - 9 : 0;
    for (int i = ini; i < n && i < ini + 11; i++) {
        const Receita *r = ids[i] == -1 ? &MELHORIA[G.bancada + 1] : &RECEITAS[ids[i]];
        int pode = bancada_pode(r);
        char custos[80]; custo(custos, sizeof(custos), r);
        if (ids[i] == -1) snprintf(b, sizeof(b), "%sMELHORAR PARA NIVEL %d", i == G.sel ? "> " : "  ", G.bancada + 1);
        else snprintf(b, sizeof(b), "%s%s", i == G.sel ? "> " : "  ", ITEM_NOME[r->saida]);
        f32 y = 100 + (i - ini) * 30;
        u8 cr = pode ? 140 : 120, cg = pode ? 255 : 120, cb = pode ? 140 : 120;
        gfx_texto(60, y, 2, b, cr, cg, cb);
        gfx_texto(60 + 12 * 22, y + 3, 1.5f, custos, cr, cg, cb);
        if (ids[i] != -1) { int f = G.fabricados[r->saida]; if (f) { snprintf(a, sizeof(a), "X%d", f); gfx_texto(556, y, 2, a, 255, 255, 255); } }
    }
    gfx_texto(60, 410, 2, "CIMA/BAIXO: ESCOLHER  A: FAZER  B: SAIR", 200, 200, 200);
}

static void menu_bolsa(void) {
    char a[64];
    gfx_quad2d(60, 50, 520, 400, 20, 14, 8, 225);
    gfx_texto(80, 72, 3, "BOLSA", 255, 210, 120);
    for (int i = 0; i < SLOTS; i++) {
        f32 x = 90 + (i % 4) * 120, y = 105 + (i / 4) * 88;
        gfx_quad2d(x - (i == G.sel ? 4 : 0), y - (i == G.sel ? 4 : 0), 108 + (i == G.sel ? 8 : 0), 80 + (i == G.sel ? 8 : 0), i == G.sel ? 255 : 90, i == G.sel ? 210 : 80, i == G.sel ? 120 : 70, 255);
        gfx_quad2d(x, y, 100, 72, 45, 35, 25, 255);
        if (G.j.bolsa[i].item) {
            gfx_texto(x + 6, y + 8, 1.5f, ITEM_NOME[G.j.bolsa[i].item], 255, 255, 255);
            snprintf(a, sizeof(a), "%d", G.j.bolsa[i].qtd);
            gfx_texto(x + 6, y + 40, 3, a, 255, 230, 140);
        }
    }
    gfx_texto(80, 395, 2, "A: COMER  2: DESCARTAR 1  1 OU B: SAIR", 200, 200, 200);
    gfx_texto(80, 418, 2, "CARNE CRUA + PERTO DA FOGUEIRA: A COZINHA", 255, 170, 90);
}

void render_hud(void) {
    char buf[64];
    gfx_2d();
    int noite = 0; f32 rest = jogo_restante(&noite);
    int ms = (int)rest;

    snprintf(buf, sizeof(buf), "DIA %d/91.75", G.dia);
    if (G.sobreviveu) gfx_texto(24, 8, 1.5f, "META CUMPRIDA - CONTINUE JOGANDO", 120, 255, 140);
    gfx_texto(24, 20, 3, buf, 255, 255, 255);
    snprintf(buf, sizeof(buf), "%s %d:%02d", noite ? "AMANHECE EM" : "ANOITECE EM", ms / 60, ms % 60);
    gfx_texto(24, 50, 2, buf, noite ? 160 : 255, noite ? 180 : 230, noite ? 255 : 120);
    barra(24, 72, 200, 8, rest / (noite ? NOITE_SEG : DIA_SEG), noite ? 100 : 250, noite ? 130 : 200, noite ? 230 : 60);

    gfx_texto(24, 400, 2, "VIDA", 255, 255, 255);
    barra(90, 400, 150, 12, G.j.vida / 100.0f, 220, 50, 50);
    gfx_texto(24, 425, 2, "FOME", 255, 255, 255);
    barra(90, 425, 150, 12, G.j.fome / 100.0f, 240, 150, 40);

    f32 cap = jogo_cap(G.f.nivel);
    snprintf(buf, sizeof(buf), "FOGUEIRA NIVEL %d", G.f.nivel);
    gfx_texto(400, 20, 2, buf, 255, 170, 60);
    barra(400, 44, 200, 12, G.f.comb / cap, 255, 140, 30);
    snprintf(buf, sizeof(buf), "%d/%d", (int)G.f.comb, (int)cap);
    gfx_texto(400, 62, 2, buf, 255, 220, 160);
    snprintf(buf, sizeof(buf), "TORA %d  SUCATA %d  PEDRA %d", inv_cont(I_TORA), inv_cont(I_SUCATA), inv_cont(I_PEDRA));
    gfx_texto(300, 425, 2, buf, 230, 190, 130);
    gfx_texto(300, 400, 2, "1: BOLSA   A: AGIR   B: CORRER", 180, 180, 180);

    /* chaves e criancas */
    for (int i = 0; i < N_CAVERNAS; i++) {
        static const u8 cor[4][3] = { {220, 60, 60}, {60, 110, 220}, {230, 200, 60}, {150, 150, 160} };
        f32 x = 24 + i * 22, y = 96;
        gfx_quad2d(x - 1, y - 1, 18, 18, 20, 20, 20, 200);
        if (G.resg & (1 << i)) gfx_quad2d(x, y, 16, 16, cor[i][0], cor[i][1], cor[i][2], 255);
        else if (G.chaves & (1 << i)) { gfx_quad2d(x + 3, y + 3, 10, 10, cor[i][0], cor[i][1], cor[i][2], 255); }
        else gfx_quad2d(x + 6, y + 6, 4, 4, 90, 90, 90, 255);
    }
    snprintf(buf, sizeof(buf), "RESGATADOS %d/4", __builtin_popcount(G.resg));
    gfx_texto(24, 118, 2, buf, 255, 255, 255);
    /* bussola: aponta para o acampamento */
    if (inv_cont(I_BUSSOLA) > 0 && !G.menu) {
        f32 cx = 580, cy = 120;
        for (int i = 0; i < 16; i++) { f32 a = i * 6.2831853f / 16; gfx_quad2d(cx + 26 * sinf(a) - 1, cy - 26 * cosf(a) - 1, 3, 3, 120, 120, 120, 255); }
        f32 dx = -G.j.x, dz = -G.j.z, d = sqrtf(dx * dx + dz * dz);
        if (d > 3.0f) {
            f32 ang = atan2f(dx, dz) - camY;   /* 0 = a frente da camera */
            for (int s2 = 0; s2 < 5; s2++) gfx_quad2d(cx + (6 + s2 * 4) * sinf(ang) - 2, cy - (6 + s2 * 4) * cosf(ang) - 2, 5, 5, 255, 170, 60, 255);
        }
        snprintf(buf, sizeof(buf), "ACAMP %dM", (int)d);
        gfx_texto(cx - 36, cy + 34, 2, buf, 255, 200, 120);
    }
    /* mapa (tecla -) */
    if (G.mapaOn && inv_cont(I_MAPA) > 0 && !G.menu) {
        f32 mx = 420, my = 150, L = 200, esc = L / (2 * MUNDO_METADE);
        gfx_quad2d(mx - 3, my - 3, L + 6, L + 6, 10, 10, 10, 255);
        gfx_quad2d(mx, my, L, L, 40, 90, 45, 235);
        gfx_quad2d(mx + L / 2 - 3, my + L / 2 - 3, 7, 7, 255, 140, 30, 255);
        for (int i = 0; i < N_CAVERNAS; i++) {
            static const u8 cor[4][3] = { {220, 60, 60}, {60, 110, 220}, {230, 200, 60}, {150, 150, 160} };
            u8 al = G.cv[i].estado == 2 ? 90 : 255;
            gfx_quad2d(mx + L / 2 + CAV[i].x * esc - 4, my + L / 2 + CAV[i].z * esc - 4, 9, 9, cor[i][0], cor[i][1], cor[i][2], al);
        }
        gfx_quad2d(mx + L / 2 + G.j.x * esc - 2, my + L / 2 + G.j.z * esc - 2, 5, 5, 255, 255, 255, 255);
        gfx_texto(mx, my + L + 6, 2, "MAPA  -: FECHAR", 255, 255, 255);
    }
    if (G.venceu) gfx_texto(130, 48, 2, "TODAS AS CRIANCAS ESTAO SALVAS!", 120, 255, 140);
    if (G.menu == MENU_BANCADA) menu_bancada();
    if (G.menu == MENU_BOLSA) menu_bolsa();
    int idx = -1, a = G.menu ? A_NADA : jogo_alvo(&idx);
    const char *dica = a == A_PEGAR ? "A: PEGAR" : a == A_COMER ? "A: COMER BAGAS" : a == A_FOGUEIRA ? "A: POR TORA NA FOGUEIRA" : a == A_BOLSA_CHEIA ? "BOLSA CHEIA" : a == A_BANCADA ? "A: ABRIR BANCADA" : a == A_CORTAR ? "A: CORTAR ARVORE" : a == A_BAU ? "A: ABRIR BAU" : a == A_PLANTAR ? "A: PLANTAR BAGAS" : a == A_COLHER ? "A: COLHER BAGAS" : a == A_INFO_GUARDIAO ? "DERROTE O GUARDIAO" : a == A_INFO_FOGO ? "FOGUEIRA FRACA PARA RESGATAR" : NULL;
    char dbuf[40];
    if (a == A_RESGATAR) { snprintf(dbuf, sizeof(dbuf), "A: RESGATAR %s", CAV[idx].crianca); dica = dbuf; }
    if (dica) gfx_texto(320 - 6 * 2 * (f32)strlen(dica) / 2.0f, 330, 2, dica, 255, 255, 255);
    if (G.msgT > 0) gfx_texto(320 - 6 * 3 * (f32)strlen(G.msg) / 2.0f, 130, 3, G.msg, 255, 240, 120);
    if (!jogo_fogo_aceso() && !G.morto && ((int)(G.t * 2) & 1)) gfx_texto(180, 75, 3, "FOGUEIRA APAGADA!", 255, 80, 60);
    if (G.j.dano > 0) gfx_quad2d(0, 0, 640, 480, 200, 0, 0, (u8)(G.j.dano / 0.35f * 90));
    if (G.alertaT > 0 && ((int)(G.t * 4) & 1 || G.alertaT > 1.0f)) gfx_texto(320 - 6 * 2 * (f32)strlen(G.alerta) / 2.0f, 100, 2, G.alerta, 255, 60, 50);
    if (!G.menu && !G.morto && ini_perto()) gfx_texto(250, 310, 2, "A: ATACAR", 255, 120, 80);
    if (inv_cont(I_CARNE) > 0) { snprintf(buf, sizeof(buf), "CARNE %d", inv_cont(I_CARNE)); gfx_texto(300, 450, 2, buf, 230, 120, 110); }
    if (G.morto) {
        gfx_quad2d(0, 0, 640, 480, 0, 0, 0, 170);
        gfx_texto(150, 190, 5, "VOCE MORREU", 255, 70, 60);
        snprintf(buf, sizeof(buf), "SOBREVIVEU %d DIAS", G.dia - 1);
        gfx_texto(190, 250, 3, buf, 255, 255, 255);
        gfx_texto(170, 300, 3, "A: JOGAR DE NOVO", 255, 255, 255);
    }
#ifdef AUTOPLAY
    gfx_texto(540, 450, 2, "AUTO", 120, 255, 120);
#endif
}

/* visualizador do modelo (so no .dol de teste) */
void render_visor(f32 t) {
    int est = ((int)(t / 3.0f)) % 6;
    static const f32 ang[6] = { 0.0f, 1.5708f, 3.1416f, 0.785f, 1.5708f, 0.0f };
    f32 a = ang[est], d = est == 5 ? 1.6f : 3.0f, hy = est == 5 ? 1.35f : 0.9f;
    guVector cam = { sinf(a) * d, hy + 0.3f, cosf(a) * d }, alvo = { 0, hy, 0 };
    gfx_frame_begin(78, 86, 102);
    gfx_3d(&cam, &alvo);
    skin_novo_quadro();
    gfx_textura(TEX_BRANCA);
    gfx_elipsoide(0, -0.03f, 0, 1.6f, 0.03f, 1.6f, 70, 76, 70, 1.0f);
    f32 g = est == 4 ? sinf(fmodf(t, 1.0f) * 3.1416f) : 0;
    Pose p; Mtx S[N_OSSOS];
    pose_humano(&p, (est == 1 || est == 3) ? 1.0f : 0.0f, t * 5.0f, g, sinf(t * 2));
    skin_pose(&p, S);
    gfx_model(0, 0, 0, 0);
    skin_desenha(S, PAL_JOGADOR, 1.0f, 1.0f);
    machado(S, 1.0f);
    gfx_model_reset();
    gfx_2d();
    char b[64]; snprintf(b, sizeof(b), "MALHA: %d VERTICES  %d TRIANGULOS  %d OSSOS", skin_vertices(), skin_triangulos(), N_OSSOS);
    gfx_texto(16, 450, 2, b, 255, 255, 255);
}
