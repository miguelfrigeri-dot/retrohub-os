#include "gfx.h"
#include "skin.h"
#include <malloc.h>
#include <string.h>
#include <ctype.h>
#include <math.h>

#define TEX_N 5
#define FIFO_SIZE (256 * 1024)
static void *xfb[2];
static int fbi = 0;
static GXRModeObj *rmode;
static Mtx44 projP, projO;
static Mtx viewM, curM, baseM;
static u8 alfaMat = 255;
static int modo = 0, texAtual = -1;
static GXTexObj texObj[TEX_N];
static void *texData[TEX_N];
static f32 fogR = 0.5f, fogG = 0.7f, fogB = 0.9f;

static void texturas_init(void);
static u8 mul8(u8 a, f32 k) { f32 v = a * k; if (v > 255) v = 255; if (v < 0) v = 0; return (u8)v; }

void gfx_init(void) {
    VIDEO_Init();
    rmode = VIDEO_GetPreferredMode(NULL);
    xfb[0] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(rmode));
    xfb[1] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(rmode));
    VIDEO_Configure(rmode);
    VIDEO_SetNextFramebuffer(xfb[fbi]);
    VIDEO_SetBlack(FALSE);
    VIDEO_Flush();
    VIDEO_WaitVSync();
    if (rmode->viTVMode & VI_NON_INTERLACE) VIDEO_WaitVSync();

    void *fifo = memalign(32, FIFO_SIZE);
    memset(fifo, 0, FIFO_SIZE);
    GX_Init(fifo, FIFO_SIZE);
    GXColor fundo = {0, 0, 0, 255};
    GX_SetCopyClear(fundo, GX_MAX_Z24);
    GX_SetViewport(0, 0, rmode->fbWidth, rmode->efbHeight, 0, 1);
    f32 yscale = GX_GetYScaleFactor(rmode->efbHeight, rmode->xfbHeight);
    u32 xfbHeight = GX_SetDispCopyYScale(yscale);
    GX_SetScissor(0, 0, rmode->fbWidth, rmode->efbHeight);
    GX_SetDispCopySrc(0, 0, rmode->fbWidth, rmode->efbHeight);
    GX_SetDispCopyDst(rmode->fbWidth, xfbHeight);
    GX_SetCopyFilter(rmode->aa, rmode->sample_pattern, GX_TRUE, rmode->vfilter);
    GX_SetFieldMode(rmode->field_rendering, ((rmode->viHeight == 2 * rmode->xfbHeight) ? GX_ENABLE : GX_DISABLE));
    if (rmode->aa) GX_SetPixelFmt(GX_PF_RGB565_Z16, GX_ZC_LINEAR);
    else GX_SetPixelFmt(GX_PF_RGB8_Z24, GX_ZC_LINEAR);
    GX_SetCullMode(GX_CULL_NONE);
    GX_CopyDisp(xfb[fbi], GX_TRUE);
    GX_SetDispCopyGamma(GX_GM_1_0);

    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_NRM, GX_NRM_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT1, GX_VA_TEX0, GX_TEX_ST, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT2, GX_VA_TEX0, GX_TEX_ST, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT3, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT3, GX_VA_NRM, GX_NRM_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT3, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
    GX_SetNumChans(1);
    texturas_init();
    gfx_modo_cor();
    skin_init();

    f32 asp = (f32)rmode->fbWidth / (f32)rmode->efbHeight;
    guPerspective(projP, 60, asp, 0.2f, 220.0f);
    guOrtho(projO, 0, 479, 0, 639, 0, 300);
}

void gfx_frame_begin(u8 r, u8 g, u8 b) {
    GXColor c = { r, g, b, 255 };
    fogR = r; fogG = g; fogB = b;
    GX_SetCopyClear(c, GX_MAX_Z24);
}

void gfx_3d(const guVector *cam, const guVector *alvo) {
    guVector up = { 0, 1, 0 };
    GX_LoadProjectionMtx(projP, GX_PERSPECTIVE);
    guLookAt(viewM, (guVector *)cam, &up, (guVector *)alvo);
    GX_LoadPosMtxImm(viewM, GX_PNMTX0);
    GX_LoadNrmMtxImm(viewM, GX_PNMTX0);
    guMtxCopy(viewM, curM); guMtxCopy(viewM, baseM);
    GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE);
    GX_SetBlendMode(GX_BM_NONE, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR);
    GXColor fc = { (u8)fogR, (u8)fogG, (u8)fogB, 255 };
    GX_SetFog(GX_FOG_PERSP_LIN, 28.0f, 85.0f, 0.2f, 220.0f, fc);
    /* luz do sol/lua (direcional) no espaco da camera */
    guVector sol = { 0.38f, 0.78f, 0.30f }, sv;
    guVecNormalize(&sol);
    guVecMultiplySR(viewM, &sol, &sv);
    GXLightObj lo;
    GX_InitLightPos(&lo, sv.x * 10000.0f, sv.y * 10000.0f, sv.z * 10000.0f);
    GXColor lc = { 205, 200, 185, 255 };
    GX_InitLightColor(&lo, lc);
    GX_InitLightSpot(&lo, 0.0f, GX_SP_OFF);
    GX_InitLightDistAttn(&lo, 1.0f, 1.0f, GX_DA_OFF);
    GX_LoadLightObj(&lo, GX_LIGHT0);
    GXColor amb = { 150, 152, 165, 255 };
    GX_SetChanAmbColor(GX_COLOR0A0, amb);
    gfx_modo_lit();
}

void gfx_2d(void) {
    Mtx id;
    guMtxIdentity(id);
    gfx_modo_cor();
    GX_SetFog(GX_FOG_NONE, 0, 1, 0.1f, 1, (GXColor){0, 0, 0, 255});
    GX_LoadProjectionMtx(projO, GX_ORTHOGRAPHIC);
    GX_LoadPosMtxImm(id, GX_PNMTX0);
    GX_SetZMode(GX_FALSE, GX_ALWAYS, GX_FALSE);
    GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR);
}

void gfx_frame_end(void) {
    GX_DrawDone();
    /* a copia so limpa a profundidade se a escrita de Z estiver ligada */
    GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE);
    GX_SetColorUpdate(GX_TRUE);
    fbi ^= 1;
    GX_CopyDisp(xfb[fbi], GX_TRUE);
    VIDEO_SetNextFramebuffer(xfb[fbi]);
    VIDEO_Flush();
    VIDEO_WaitVSync();
}

void gfx_model(f32 x, f32 y, f32 z, f32 yaw) {
    Mtx m;
    guVector eixo = { 0, 1, 0 };
    guMtxIdentity(m);
    guMtxRotAxisRad(m, &eixo, yaw);
    guMtxTransApply(m, m, x, y, z);
    guMtxConcat(viewM, m, curM);
    guMtxCopy(curM, baseM);
    GX_LoadPosMtxImm(curM, GX_PNMTX0);
    GX_LoadNrmMtxImm(curM, GX_PNMTX0);
}
void gfx_model_reset(void) { guMtxCopy(viewM, curM); guMtxCopy(viewM, baseM); GX_LoadPosMtxImm(viewM, GX_PNMTX0); GX_LoadNrmMtxImm(viewM, GX_PNMTX0); }

void gfx_vtx(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b) {
    GX_Position3f32(x, y, z);
    GX_Color4u8(r, g, b, 255);
}

/* ===================== modos de desenho, texturas e formas ===================== */
void gfx_modo_cor(void) {
    modo = 0;
    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_CLR0, GX_DIRECT);
    GX_SetNumTexGens(0);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_PASSCLR);
    GX_SetChanCtrl(GX_COLOR0A0, GX_DISABLE, GX_SRC_VTX, GX_SRC_VTX, GX_LIGHTNULL, GX_DF_NONE, GX_AF_NONE);
}

void gfx_modo_terreno(void) {
    modo = 1;
    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_CLR0, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_TEX0, GX_DIRECT);
    GX_SetNumTexGens(1);
    GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_TEX0, GX_IDENTITY);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_MODULATE);
    GX_SetChanCtrl(GX_COLOR0A0, GX_DISABLE, GX_SRC_VTX, GX_SRC_VTX, GX_LIGHTNULL, GX_DF_NONE, GX_AF_NONE);
}

void gfx_modo_lit(void) {
    modo = 2;
    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_NRM, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_TEX0, GX_DIRECT);
    GX_SetNumTexGens(1);
    GX_SetTexCoordGen(GX_TEXCOORD0, GX_TG_MTX2x4, GX_TG_TEX0, GX_IDENTITY);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORD0, GX_TEXMAP0, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_MODULATE);
    GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_REG, GX_LIGHT0, GX_DF_CLAMP, GX_AF_NONE);
    GX_SetChanCtrl(GX_ALPHA0, GX_DISABLE, GX_SRC_REG, GX_SRC_REG, GX_LIGHTNULL, GX_DF_NONE, GX_AF_NONE);
}

void gfx_modo_skin(void) {
    modo = 3;
    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_INDEX16);
    GX_SetVtxDesc(GX_VA_NRM, GX_INDEX16);
    GX_SetVtxDesc(GX_VA_CLR0, GX_INDEX16);
    GX_SetNumTexGens(0);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_PASSCLR);
    GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_VTX, GX_LIGHT0, GX_DF_CLAMP, GX_AF_NONE);
    GX_SetChanCtrl(GX_ALPHA0, GX_DISABLE, GX_SRC_REG, GX_SRC_VTX, GX_LIGHTNULL, GX_DF_NONE, GX_AF_NONE);
}

void gfx_matriz(const Mtx m) {
    guMtxConcat(baseM, m, curM);
    GX_LoadPosMtxImm(curM, GX_PNMTX0);
    GX_LoadNrmMtxImm(curM, GX_PNMTX0);
}

void gfx_emissivo(int ligado) {
    if (ligado) GX_SetChanCtrl(GX_COLOR0, GX_DISABLE, GX_SRC_REG, GX_SRC_REG, GX_LIGHTNULL, GX_DF_NONE, GX_AF_NONE);
    else GX_SetChanCtrl(GX_COLOR0, GX_ENABLE, GX_SRC_REG, GX_SRC_REG, GX_LIGHT0, GX_DF_CLAMP, GX_AF_NONE);
}

void gfx_textura(int id) {
    if (id == texAtual) return;
    GX_LoadTexObj(&texObj[id], GX_TEXMAP0);
    texAtual = id;
}

/* ---- texturas procedurais (I8, 128x128 com mipmaps) ---- */
static u32 hh(u32 x, u32 y, u32 seed) {
    x = x * 374761393u + y * 668265263u + seed * 2246822519u;
    x = (x ^ (x >> 13)) * 1274126177u;
    return x ^ (x >> 16);
}
static f32 vn(f32 x, f32 y, int per, u32 seed) {       /* ruido de valor que se repete */
    int ix = (int)floorf(x), iy = (int)floorf(y);
    f32 fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    u32 x0 = (u32)((ix % per + per) % per), x1 = (x0 + 1) % per, y0 = (u32)((iy % per + per) % per), y1 = (y0 + 1) % per;
    f32 a = (hh(x0, y0, seed) & 1023) / 1023.0f, b = (hh(x1, y0, seed) & 1023) / 1023.0f;
    f32 c = (hh(x0, y1, seed) & 1023) / 1023.0f, d = (hh(x1, y1, seed) & 1023) / 1023.0f;
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
static f32 oit(int px, int py, int cel, u32 seed) { return vn(px * cel / 128.0f, py * cel / 128.0f, cel, seed); }

static f32 gera(int id, int x, int y) {
    f32 v;
    switch (id) {
    case TEX_GRAMA: {
        v = 0.45f * oit(x, y, 8, 1) + 0.30f * oit(x, y, 16, 2) + 0.15f * oit(x, y, 32, 3);
        f32 lamina = vn(x * 64 / 128.0f, y * 6 / 128.0f, 64, 4);               /* fios verticais de grama */
        v += 0.2f * lamina * lamina + 0.08f * ((hh(x, y, 9) & 255) / 255.0f);
        return 150.0f + 105.0f * (v > 1 ? 1 : v);
    }
    case TEX_CASCA: {
        f32 g = vn(x * 24 / 128.0f, y * 3 / 128.0f, 24, 5), f = vn(x * 12 / 128.0f, y * 2 / 128.0f, 12, 6);
        v = 0.55f + 0.45f * g; if (f < 0.32f) v *= 0.55f;                      /* rachaduras */
        v += 0.1f * ((hh(x, y, 7) & 255) / 255.0f - 0.5f);
        return 255.0f * (v > 1 ? 1 : v < 0 ? 0 : v);
    }
    case TEX_PEDRA: {
        v = 0.5f * oit(x, y, 8, 11) + 0.3f * oit(x, y, 16, 12) + 0.2f * oit(x, y, 32, 13);
        if (oit(x, y, 16, 14) < 0.22f) v *= 0.65f;
        return 125.0f + 130.0f * (v > 1 ? 1 : v);
    }
    case TEX_FOLHA: {
        v = 0.4f * oit(x, y, 16, 21) + 0.3f * oit(x, y, 32, 22) + 0.3f * ((hh(x, y, 23) & 255) / 255.0f);
        if (oit(x, y, 32, 24) < 0.28f) v *= 0.6f;
        return 135.0f + 120.0f * (v > 1 ? 1 : v);
    }
    }
    return 255.0f;
}

static void cria_tex(int id) {
    if (id == TEX_BRANCA) {
        void *d = memalign(32, 64); memset(d, 255, 64); DCFlushRange(d, 64); texData[id] = d;
        GX_InitTexObj(&texObj[id], d, 8, 8, GX_TF_I8, GX_REPEAT, GX_REPEAT, GX_FALSE);
        return;
    }
    static u8 niv[128 * 128];
    u32 total = 0;
    for (int l = 0; l < 5; l++) total += (128 >> l) * (128 >> l);
    u8 *d = memalign(32, total);
    u8 *prev = memalign(32, 128 * 128), *cur = memalign(32, 128 * 128);
    for (int y = 0; y < 128; y++) for (int x = 0; x < 128; x++) prev[y * 128 + x] = (u8)gera(id, x, y);
    u32 off = 0;
    for (int l = 0; l < 5; l++) {
        int w = 128 >> l;
        if (l > 0) {
            int pw = w * 2;
            for (int y = 0; y < w; y++) for (int x = 0; x < w; x++)
                cur[y * w + x] = (u8)((prev[2 * y * pw + 2 * x] + prev[2 * y * pw + 2 * x + 1] + prev[(2 * y + 1) * pw + 2 * x] + prev[(2 * y + 1) * pw + 2 * x + 1]) / 4);
            memcpy(prev, cur, (size_t)w * w);
        }
        memcpy(niv, prev, (size_t)w * w);
        for (int ty = 0; ty < w / 4; ty++) for (int tx = 0; tx < w / 8; tx++)           /* blocos 8x4 do formato I8 */
            for (int by = 0; by < 4; by++) for (int bx = 0; bx < 8; bx++)
                d[off++] = niv[(ty * 4 + by) * w + tx * 8 + bx];
    }
    free(prev); free(cur);
    DCFlushRange(d, total);
    texData[id] = d;
    GX_InitTexObj(&texObj[id], d, 128, 128, GX_TF_I8, GX_REPEAT, GX_REPEAT, GX_TRUE);
    GX_InitTexObjLOD(&texObj[id], GX_LIN_MIP_LIN, GX_LINEAR, 0.0f, 4.0f, 0.0f, GX_FALSE, GX_TRUE, GX_ANISO_1);
}

static void texturas_init(void) {
    for (int i = 0; i < TEX_N; i++) cria_tex(i);
    GX_InvalidateTexAll();
    GX_LoadTexObj(&texObj[TEX_BRANCA], GX_TEXMAP0);
    texAtual = TEX_BRANCA;
}

/* ---- formas suaves em display list (calculadas uma vez, reaproveitadas) ---- */
typedef struct { u8 tipo; s16 a, b, c; void *dl; u32 sz; } Forma;
#define MAX_FORMAS 900
static Forma formas[MAX_FORMAS];
static int nformas;
enum { F_ELIPSE, F_CILINDRO };
#define LON 18
#define LAT 10

static void nv(f32 nx, f32 ny, f32 nz) { f32 l = sqrtf(nx * nx + ny * ny + nz * nz); if (l < 1e-6f) l = 1; GX_Normal3f32(nx / l, ny / l, nz / l); }

static void gera_elipse(f32 rx, f32 ry, f32 rz) {
    for (int i = 0; i < LAT; i++) {
        GX_Begin(GX_TRIANGLESTRIP, GX_VTXFMT1, 2 * (LON + 1));
        for (int j = 0; j <= LON; j++) for (int q = 1; q >= 0; q--) {
            int r = i + q;
            f32 lat = -1.5707963f + 3.1415927f * r / LAT, lon = 6.2831853f * j / LON;
            f32 ux = cosf(lat) * cosf(lon), uy = sinf(lat), uz = cosf(lat) * sinf(lon);
            GX_Position3f32(rx * ux, ry * uy, rz * uz);
            nv(ux / rx, uy / ry, uz / rz);
            GX_TexCoord2f32((f32)j / LON * 2.0f, (f32)r / LAT * 2.0f);
        }
        GX_End();
    }
}

static void gera_cilindro(f32 rb, f32 rt, f32 alt) {
    f32 slope = (rb - rt) / alt;
    GX_Begin(GX_TRIANGLESTRIP, GX_VTXFMT1, 2 * (LON + 1));
    for (int j = 0; j <= LON; j++) {
        f32 a = 6.2831853f * j / LON, c = cosf(a), s = sinf(a);
        GX_Position3f32(rt * c, alt, rt * s); nv(c, slope, s); GX_TexCoord2f32((f32)j / LON * 2.0f, alt * 0.6f);
        GX_Position3f32(rb * c, 0, rb * s);   nv(c, slope, s); GX_TexCoord2f32((f32)j / LON * 2.0f, 0);
    }
    GX_End();
    for (int cap = 0; cap < 2; cap++) {
        f32 r = cap ? rt : rb, y = cap ? alt : 0, ny = cap ? 1.0f : -1.0f;
        if (r < 0.001f) continue;
        GX_Begin(GX_TRIANGLEFAN, GX_VTXFMT1, LON + 2);
        GX_Position3f32(0, y, 0); GX_Normal3f32(0, ny, 0); GX_TexCoord2f32(0.5f, 0.5f);
        for (int j = 0; j <= LON; j++) {
            f32 a = 6.2831853f * (cap ? j : LON - j) / LON;
            GX_Position3f32(r * cosf(a), y, r * sinf(a)); GX_Normal3f32(0, ny, 0); GX_TexCoord2f32(0.5f + 0.5f * cosf(a), 0.5f + 0.5f * sinf(a));
        }
        GX_End();
    }
}

static s16 q100(f32 v) { return (s16)(v * 100.0f + 0.5f); }

static Forma *acha_forma(int tipo, f32 a, f32 b, f32 c) {
    s16 qa = q100(a), qb = q100(b), qc = q100(c);
    for (int i = 0; i < nformas; i++) if (formas[i].tipo == tipo && formas[i].a == qa && formas[i].b == qb && formas[i].c == qc) return &formas[i];
    if (nformas >= MAX_FORMAS) return NULL;
    u32 tam = tipo == F_ELIPSE ? 20480 : 4096;
    void *buf = memalign(32, tam);
    if (!buf) return NULL;
    memset(buf, 0, tam);
    DCInvalidateRange(buf, tam);
    GX_BeginDispList(buf, tam);
    if (tipo == F_ELIPSE) gera_elipse(qa / 100.0f, qb / 100.0f, qc / 100.0f);
    else gera_cilindro(qa / 100.0f, qb / 100.0f, qc / 100.0f);
    u32 usado = GX_EndDispList();
    if (!usado) { free(buf); return NULL; }
    Forma *f = &formas[nformas++];
    f->tipo = (u8)tipo; f->a = qa; f->b = qb; f->c = qc; f->dl = buf; f->sz = usado;
    return f;
}

static void usa_forma(int tipo, f32 a, f32 b, f32 c, f32 cx, f32 cy, f32 cz, u8 r, u8 g, u8 bl, f32 k) {
    Forma *f = acha_forma(tipo, a, b, c);
    if (!f) return;
    GXColor mc = { mul8(r, k), mul8(g, k), mul8(bl, k), alfaMat };
    GX_SetChanMatColor(GX_COLOR0A0, mc);
    Mtx t, mv;
    guMtxTrans(t, cx, cy, cz);
    guMtxConcat(curM, t, mv);
    GX_LoadPosMtxImm(mv, GX_PNMTX0);
    GX_CallDispList(f->dl, f->sz);
    GX_LoadPosMtxImm(curM, GX_PNMTX0);
}

void gfx_elipsoide(f32 cx, f32 cy, f32 cz, f32 rx, f32 ry, f32 rz, u8 r, u8 g, u8 b, f32 k) {
    usa_forma(F_ELIPSE, rx, ry, rz, cx, cy, cz, r, g, b, k);
}
void gfx_cilindro(f32 cx, f32 cy, f32 cz, f32 rb, f32 rt, f32 alt, u8 r, u8 g, u8 b, f32 k) {
    usa_forma(F_CILINDRO, rb, rt, alt, cx, cy, cz, r, g, b, k);
}
void gfx_piramide(f32 cx, f32 cy, f32 cz, f32 raio, f32 alt, u8 r, u8 g, u8 b, f32 k) {
    usa_forma(F_CILINDRO, raio, 0.0f, alt, cx, cy, cz, r, g, b, k);
}

/* gira um membro em torno de um pivo (relativo ao modelo atual): T * Ry(yaw) * Rz(roll) * Rx(pitch) */
void gfx_pivo(f32 px, f32 py, f32 pz, f32 pitch, f32 yaw, f32 roll) {
    Mtx t, rx, rz, ry, a, b, m;
    guVector ex = { 1, 0, 0 }, ey = { 0, 1, 0 }, ez = { 0, 0, 1 };
    guMtxTrans(t, px, py, pz);
    guMtxRotAxisRad(ry, &ey, yaw); guMtxRotAxisRad(rz, &ez, roll); guMtxRotAxisRad(rx, &ex, pitch);
    guMtxConcat(ry, rz, a); guMtxConcat(a, rx, b); guMtxConcat(t, b, a);
    guMtxConcat(baseM, a, m);
    guMtxCopy(m, curM);
    GX_LoadPosMtxImm(curM, GX_PNMTX0);
    GX_LoadNrmMtxImm(curM, GX_PNMTX0);
}
void gfx_pivo_fim(void) { guMtxCopy(baseM, curM); GX_LoadPosMtxImm(curM, GX_PNMTX0); GX_LoadNrmMtxImm(curM, GX_PNMTX0); }

/* sombra suave no chao (translucida, sem escrever profundidade) */
void gfx_sombra(f32 x, f32 z, f32 rx, f32 rz) {
    alfaMat = 110;
    GX_SetBlendMode(GX_BM_BLEND, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR);
    GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_FALSE);
    gfx_textura(TEX_BRANCA);
    gfx_emissivo(1);
    usa_forma(F_ELIPSE, rx, 0.04f, rz, x, 0.0f, z, 0, 0, 0, 1.0f);
    gfx_emissivo(0);
    GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE);
    GX_SetBlendMode(GX_BM_NONE, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR);
    alfaMat = 255;
}

void gfx_vtx_uv(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b, f32 u, f32 v) {
    GX_Position3f32(x, y, z);
    GX_Color4u8(r, g, b, 255);
    GX_TexCoord2f32(u, v);
}

void gfx_caixa(f32 cx, f32 cy, f32 cz, f32 sx, f32 sy, f32 sz, u8 r, u8 g, u8 b, f32 k) {
    f32 x0 = cx - sx, x1 = cx + sx, y0 = cy - sy, y1 = cy + sy, z0 = cz - sz, z1 = cz + sz;
    GXColor mc = { mul8(r, k), mul8(g, k), mul8(b, k), 255 };
    GX_SetChanMatColor(GX_COLOR0A0, mc);
    GX_Begin(GX_QUADS, GX_VTXFMT1, 24);
    #define V(x, y, z, nx, ny, nz, u, v) GX_Position3f32(x, y, z); GX_Normal3f32(nx, ny, nz); GX_TexCoord2f32(u, v);
    V(x0,y1,z0,0,1,0,0,0) V(x1,y1,z0,0,1,0,1,0) V(x1,y1,z1,0,1,0,1,1) V(x0,y1,z1,0,1,0,0,1)
    V(x0,y0,z1,0,-1,0,0,0) V(x1,y0,z1,0,-1,0,1,0) V(x1,y0,z0,0,-1,0,1,1) V(x0,y0,z0,0,-1,0,0,1)
    V(x0,y0,z1,0,0,1,0,0) V(x1,y0,z1,0,0,1,1,0) V(x1,y1,z1,0,0,1,1,1) V(x0,y1,z1,0,0,1,0,1)
    V(x1,y0,z0,0,0,-1,0,0) V(x0,y0,z0,0,0,-1,1,0) V(x0,y1,z0,0,0,-1,1,1) V(x1,y1,z0,0,0,-1,0,1)
    V(x0,y0,z0,-1,0,0,0,0) V(x0,y0,z1,-1,0,0,1,0) V(x0,y1,z1,-1,0,0,1,1) V(x0,y1,z0,-1,0,0,0,1)
    V(x1,y0,z1,1,0,0,0,0) V(x1,y0,z0,1,0,0,1,0) V(x1,y1,z0,1,0,0,1,1) V(x1,y1,z1,1,0,0,0,1)
    #undef V
    GX_End();
}

void gfx_quad2d(f32 x, f32 y, f32 w, f32 h, u8 r, u8 g, u8 b, u8 a) {
    GX_Begin(GX_QUADS, GX_VTXFMT0, 4);
    GX_Position3f32(x, y, 0);         GX_Color4u8(r, g, b, a);
    GX_Position3f32(x + w, y, 0);     GX_Color4u8(r, g, b, a);
    GX_Position3f32(x + w, y + h, 0); GX_Color4u8(r, g, b, a);
    GX_Position3f32(x, y + h, 0);     GX_Color4u8(r, g, b, a);
    GX_End();
}

/* ---- fonte 5x7 (so ASCII; sem acentos) ---- */
typedef struct { char c; char p[36]; } Glifo;
#define G(c, a, b, cc, d, e, f, g) { c, a b cc d e f g }
static const Glifo FONTE[] = {
    G('0',"01110","10001","10011","10101","11001","10001","01110"),
    G('1',"00100","01100","00100","00100","00100","00100","01110"),
    G('2',"01110","10001","00001","00010","00100","01000","11111"),
    G('3',"11110","00001","00001","01110","00001","00001","11110"),
    G('4',"00010","00110","01010","10010","11111","00010","00010"),
    G('5',"11111","10000","11110","00001","00001","10001","01110"),
    G('6',"00110","01000","10000","11110","10001","10001","01110"),
    G('7',"11111","00001","00010","00100","01000","01000","01000"),
    G('8',"01110","10001","10001","01110","10001","10001","01110"),
    G('9',"01110","10001","10001","01111","00001","00010","01100"),
    G('A',"01110","10001","10001","11111","10001","10001","10001"),
    G('B',"11110","10001","10001","11110","10001","10001","11110"),
    G('C',"01110","10001","10000","10000","10000","10001","01110"),
    G('D',"11110","10001","10001","10001","10001","10001","11110"),
    G('E',"11111","10000","10000","11110","10000","10000","11111"),
    G('F',"11111","10000","10000","11110","10000","10000","10000"),
    G('G',"01110","10001","10000","10111","10001","10001","01111"),
    G('H',"10001","10001","10001","11111","10001","10001","10001"),
    G('I',"01110","00100","00100","00100","00100","00100","01110"),
    G('J',"00111","00010","00010","00010","00010","10010","01100"),
    G('K',"10001","10010","10100","11000","10100","10010","10001"),
    G('L',"10000","10000","10000","10000","10000","10000","11111"),
    G('M',"10001","11011","10101","10101","10001","10001","10001"),
    G('N',"10001","11001","10101","10011","10001","10001","10001"),
    G('O',"01110","10001","10001","10001","10001","10001","01110"),
    G('P',"11110","10001","10001","11110","10000","10000","10000"),
    G('Q',"01110","10001","10001","10001","10101","10010","01101"),
    G('R',"11110","10001","10001","11110","10100","10010","10001"),
    G('S',"01111","10000","10000","01110","00001","00001","11110"),
    G('T',"11111","00100","00100","00100","00100","00100","00100"),
    G('U',"10001","10001","10001","10001","10001","10001","01110"),
    G('V',"10001","10001","10001","10001","10001","01010","00100"),
    G('W',"10001","10001","10001","10101","10101","10101","01010"),
    G('X',"10001","10001","01010","00100","01010","10001","10001"),
    G('Y',"10001","10001","01010","00100","00100","00100","00100"),
    G('Z',"11111","00001","00010","00100","01000","10000","11111"),
    G(':',"00000","00100","00100","00000","00100","00100","00000"),
    G('/',"00001","00001","00010","00100","01000","10000","10000"),
    G('%',"11001","11001","00010","00100","01000","10011","10011"),
    G('.',"00000","00000","00000","00000","00000","01100","01100"),
    G('-',"00000","00000","00000","11111","00000","00000","00000"),
    G('!',"00100","00100","00100","00100","00100","00000","00100"),
    G('+',"00000","00100","00100","11111","00100","00100","00000"),
};
#undef G
#define N_GLIFOS ((int)(sizeof(FONTE) / sizeof(FONTE[0])))

static const Glifo *acha(char c) {
    c = (char)toupper((unsigned char)c);
    for (int i = 0; i < N_GLIFOS; i++) if (FONTE[i].c == c) return &FONTE[i];
    return NULL;
}

void gfx_texto(f32 x, f32 y, f32 esc, const char *s, u8 r, u8 g, u8 b) {
    int pixels = 0;
    for (const char *p = s; *p; p++) { const Glifo *gl = acha(*p); if (gl) for (int i = 0; i < 35; i++) if (gl->p[i] == '1') pixels++; }
    if (!pixels) return;
    GX_Begin(GX_QUADS, GX_VTXFMT0, pixels * 4);
    f32 cx = x;
    for (const char *p = s; *p; p++) {
        const Glifo *gl = acha(*p);
        if (gl) {
            for (int i = 0; i < 35; i++) if (gl->p[i] == '1') {
                f32 px = cx + (i % 5) * esc, py = y + (i / 5) * esc;
                GX_Position3f32(px, py, 0);             GX_Color4u8(r, g, b, 255);
                GX_Position3f32(px + esc, py, 0);       GX_Color4u8(r, g, b, 255);
                GX_Position3f32(px + esc, py + esc, 0); GX_Color4u8(r, g, b, 255);
                GX_Position3f32(px, py + esc, 0);       GX_Color4u8(r, g, b, 255);
            }
        }
        cx += 6 * esc;
    }
    GX_End();
}
