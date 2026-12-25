#include "gfx.h"
#include <malloc.h>
#include <string.h>
#include <ctype.h>
#include <math.h>

#define FIFO_SIZE (256 * 1024)
static void *xfb[2];
static int fbi = 0;
static GXRModeObj *rmode;
static Mtx44 projP, projO;
static Mtx viewM;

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

    GX_ClearVtxDesc();
    GX_SetVtxDesc(GX_VA_POS, GX_DIRECT);
    GX_SetVtxDesc(GX_VA_CLR0, GX_DIRECT);
    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_POS, GX_POS_XYZ, GX_F32, 0);
    GX_SetVtxAttrFmt(GX_VTXFMT0, GX_VA_CLR0, GX_CLR_RGBA, GX_RGBA8, 0);
    GX_SetNumChans(1);
    GX_SetNumTexGens(0);
    GX_SetTevOrder(GX_TEVSTAGE0, GX_TEXCOORDNULL, GX_TEXMAP_NULL, GX_COLOR0A0);
    GX_SetTevOp(GX_TEVSTAGE0, GX_PASSCLR);

    f32 asp = (f32)rmode->fbWidth / (f32)rmode->efbHeight;
    guPerspective(projP, 60, asp, 0.2f, 220.0f);
    guOrtho(projO, 0, 479, 0, 639, 0, 300);
}

void gfx_frame_begin(u8 r, u8 g, u8 b) {
    GXColor c = { r, g, b, 255 };
    GX_SetCopyClear(c, GX_MAX_Z24);
}

void gfx_3d(const guVector *cam, const guVector *alvo) {
    guVector up = { 0, 1, 0 };
    GX_LoadProjectionMtx(projP, GX_PERSPECTIVE);
    guLookAt(viewM, (guVector *)cam, &up, (guVector *)alvo);
    GX_LoadPosMtxImm(viewM, GX_PNMTX0);
    GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE);
    GX_SetBlendMode(GX_BM_NONE, GX_BL_SRCALPHA, GX_BL_INVSRCALPHA, GX_LO_CLEAR);
}

void gfx_2d(void) {
    Mtx id;
    guMtxIdentity(id);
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
    Mtx m, mv;
    guVector eixo = { 0, 1, 0 };
    guMtxIdentity(m);
    guMtxRotAxisRad(m, &eixo, yaw);
    guMtxTransApply(m, m, x, y, z);
    guMtxConcat(viewM, m, mv);
    GX_LoadPosMtxImm(mv, GX_PNMTX0);
}
void gfx_model_reset(void) { GX_LoadPosMtxImm(viewM, GX_PNMTX0); }

void gfx_vtx(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b) {
    GX_Position3f32(x, y, z);
    GX_Color4u8(r, g, b, 255);
}

void gfx_caixa(f32 cx, f32 cy, f32 cz, f32 sx, f32 sy, f32 sz, u8 r, u8 g, u8 b, f32 k) {
    f32 x0 = cx - sx, x1 = cx + sx, y0 = cy - sy, y1 = cy + sy, z0 = cz - sz, z1 = cz + sz;
    #define F(s) mul8(r, k * (s)), mul8(g, k * (s)), mul8(b, k * (s))
    GX_Begin(GX_QUADS, GX_VTXFMT0, 24);
    gfx_vtx(x0,y1,z0,F(1.0f)); gfx_vtx(x1,y1,z0,F(1.0f)); gfx_vtx(x1,y1,z1,F(1.0f)); gfx_vtx(x0,y1,z1,F(1.0f));
    gfx_vtx(x0,y0,z1,F(0.5f)); gfx_vtx(x1,y0,z1,F(0.5f)); gfx_vtx(x1,y0,z0,F(0.5f)); gfx_vtx(x0,y0,z0,F(0.5f));
    gfx_vtx(x0,y0,z1,F(0.8f)); gfx_vtx(x1,y0,z1,F(0.8f)); gfx_vtx(x1,y1,z1,F(0.8f)); gfx_vtx(x0,y1,z1,F(0.8f));
    gfx_vtx(x1,y0,z0,F(0.7f)); gfx_vtx(x0,y0,z0,F(0.7f)); gfx_vtx(x0,y1,z0,F(0.7f)); gfx_vtx(x1,y1,z0,F(0.7f));
    gfx_vtx(x0,y0,z0,F(0.6f)); gfx_vtx(x0,y0,z1,F(0.6f)); gfx_vtx(x0,y1,z1,F(0.6f)); gfx_vtx(x0,y1,z0,F(0.6f));
    gfx_vtx(x1,y0,z1,F(0.9f)); gfx_vtx(x1,y0,z0,F(0.9f)); gfx_vtx(x1,y1,z0,F(0.9f)); gfx_vtx(x1,y1,z1,F(0.9f));
    GX_End();
    #undef F
}

void gfx_piramide(f32 cx, f32 cy, f32 cz, f32 raio, f32 alt, u8 r, u8 g, u8 b, f32 k) {
    f32 x0 = cx - raio, x1 = cx + raio, z0 = cz - raio, z1 = cz + raio, ty = cy + alt;
    #define F(s) mul8(r, k * (s)), mul8(g, k * (s)), mul8(b, k * (s))
    GX_Begin(GX_TRIANGLES, GX_VTXFMT0, 12);
    gfx_vtx(x0,cy,z1,F(0.8f)); gfx_vtx(x1,cy,z1,F(0.8f)); gfx_vtx(cx,ty,cz,F(1.0f));
    gfx_vtx(x1,cy,z1,F(0.9f)); gfx_vtx(x1,cy,z0,F(0.9f)); gfx_vtx(cx,ty,cz,F(1.0f));
    gfx_vtx(x1,cy,z0,F(0.7f)); gfx_vtx(x0,cy,z0,F(0.7f)); gfx_vtx(cx,ty,cz,F(1.0f));
    gfx_vtx(x0,cy,z0,F(0.6f)); gfx_vtx(x0,cy,z1,F(0.6f)); gfx_vtx(cx,ty,cz,F(1.0f));
    GX_End();
    #undef F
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
