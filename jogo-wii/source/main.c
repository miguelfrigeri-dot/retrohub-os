/* π² dias na floresta - protótipo de viabilidade.
 * Mostra: vídeo + GX 3D, ciclo dia/noite, fogueira com chama animada,
 * árvores low-poly, câmera orbitando e leitura do Wii Remote.
 * Código original; sem recursos de terceiros. */
#include <gccore.h>
#include <wiiuse/wpad.h>
#include <stdlib.h>
#include <string.h>
#include <malloc.h>
#include <math.h>

#define FIFO_SIZE (256 * 1024)
#define DIA_SEG   20.0f   /* duração do dia no protótipo (configurável) */
#define NOITE_SEG 10.0f

static void *xfb[2];
static int fb = 0;
static GXRModeObj *rmode;

static void vtx(f32 x, f32 y, f32 z, u8 r, u8 g, u8 b) {
    GX_Position3f32(x, y, z);
    GX_Color4u8(r, g, b, 255);
}

static u8 mix8(u8 a, f32 k) { return (u8)(a * k); }

/* Caixa com sombreamento simples por face. k = luz ambiente (0..1). */
static void caixa(f32 cx, f32 cy, f32 cz, f32 sx, f32 sy, f32 sz, u8 r, u8 g, u8 b, f32 k) {
    f32 x0 = cx - sx, x1 = cx + sx, y0 = cy - sy, y1 = cy + sy, z0 = cz - sz, z1 = cz + sz;
    GX_Begin(GX_QUADS, GX_VTXFMT0, 24);
    #define F(s) mix8(r, k * (s)), mix8(g, k * (s)), mix8(b, k * (s))
    vtx(x0,y1,z0,F(1.0f)); vtx(x1,y1,z0,F(1.0f)); vtx(x1,y1,z1,F(1.0f)); vtx(x0,y1,z1,F(1.0f)); /* topo */
    vtx(x0,y0,z1,F(0.5f)); vtx(x1,y0,z1,F(0.5f)); vtx(x1,y0,z0,F(0.5f)); vtx(x0,y0,z0,F(0.5f)); /* base */
    vtx(x0,y0,z1,F(0.8f)); vtx(x1,y0,z1,F(0.8f)); vtx(x1,y1,z1,F(0.8f)); vtx(x0,y1,z1,F(0.8f)); /* frente */
    vtx(x1,y0,z0,F(0.7f)); vtx(x0,y0,z0,F(0.7f)); vtx(x0,y1,z0,F(0.7f)); vtx(x1,y1,z0,F(0.7f)); /* trás */
    vtx(x0,y0,z0,F(0.6f)); vtx(x0,y0,z1,F(0.6f)); vtx(x0,y1,z1,F(0.6f)); vtx(x0,y1,z0,F(0.6f)); /* esquerda */
    vtx(x1,y0,z1,F(0.9f)); vtx(x1,y0,z0,F(0.9f)); vtx(x1,y1,z0,F(0.9f)); vtx(x1,y1,z1,F(0.9f)); /* direita */
    GX_End();
    #undef F
}

/* Pirâmide de 4 lados (copa de árvore / chama). */
static void piramide(f32 cx, f32 cy, f32 cz, f32 raio, f32 alt, u8 r, u8 g, u8 b, f32 k) {
    f32 x0 = cx - raio, x1 = cx + raio, z0 = cz - raio, z1 = cz + raio, ty = cy + alt;
    GX_Begin(GX_TRIANGLES, GX_VTXFMT0, 12);
    #define F(s) mix8(r, k * (s)), mix8(g, k * (s)), mix8(b, k * (s))
    vtx(x0,cy,z1,F(0.8f)); vtx(x1,cy,z1,F(0.8f)); vtx(cx,ty,cz,F(1.0f));
    vtx(x1,cy,z1,F(0.9f)); vtx(x1,cy,z0,F(0.9f)); vtx(cx,ty,cz,F(1.0f));
    vtx(x1,cy,z0,F(0.7f)); vtx(x0,cy,z0,F(0.7f)); vtx(cx,ty,cz,F(1.0f));
    vtx(x0,cy,z0,F(0.6f)); vtx(x0,cy,z1,F(0.6f)); vtx(cx,ty,cz,F(1.0f));
    GX_End();
    #undef F
}

static void arvore(f32 x, f32 z, f32 escala, f32 k) {
    caixa(x, 0.6f * escala, z, 0.18f * escala, 0.6f * escala, 0.18f * escala, 110, 72, 40, k);
    piramide(x, 0.9f * escala, z, 0.8f * escala, 1.6f * escala, 30, 110, 55, k);
    piramide(x, 1.7f * escala, z, 0.6f * escala, 1.4f * escala, 40, 130, 65, k);
}

static void iniciaVideo(void) {
    VIDEO_Init();
    rmode = VIDEO_GetPreferredMode(NULL);
    xfb[0] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(rmode));
    xfb[1] = MEM_K0_TO_K1(SYS_AllocateFramebuffer(rmode));
    VIDEO_Configure(rmode);
    VIDEO_SetNextFramebuffer(xfb[fb]);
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
    GX_CopyDisp(xfb[fb], GX_TRUE);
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
}

int main(void) {
    iniciaVideo();
    WPAD_Init();
    WPAD_SetDataFormat(WPAD_CHAN_0, WPAD_FMT_BTNS_ACC_IR);

    Mtx44 proj;
    guPerspective(proj, 60, (f32)rmode->fbWidth / (f32)rmode->efbHeight, 0.1f, 300.0f);
    GX_LoadProjectionMtx(proj, GX_PERSPECTIVE);

    f32 t = 0, yaw = 0, velocidade = 1.0f;
    const f32 ciclo = DIA_SEG + NOITE_SEG;
    while (1) {
        WPAD_ScanPads();
        u32 botoes = WPAD_ButtonsDown(0), seg = WPAD_ButtonsHeld(0);
        if (botoes & WPAD_BUTTON_HOME) break;
        if (botoes & WPAD_BUTTON_A) velocidade = (velocidade > 1.5f) ? 1.0f : 8.0f; /* acelera o tempo */
        if (seg & WPAD_BUTTON_LEFT) yaw -= 0.03f;
        if (seg & WPAD_BUTTON_RIGHT) yaw += 0.03f;

        t += velocidade / 60.0f;
        f32 fase = fmodf(t, ciclo);
        /* luz: 1.0 de dia, 0.25 de noite, com transição suave */
        f32 luz = (fase < DIA_SEG) ? 1.0f : 0.25f;
        f32 borda = 2.0f;
        if (fase > DIA_SEG - borda && fase < DIA_SEG) luz = 0.25f + 0.75f * (DIA_SEG - fase) / borda;
        if (fase > ciclo - borda) luz = 0.25f + 0.75f * (fase - (ciclo - borda)) / borda;
        yaw += 0.004f;

        GXColor ceu = { mix8(120, luz), mix8(190, luz), mix8(235, luz), 255 };
        GX_SetCopyClear(ceu, GX_MAX_Z24);
        GX_SetZMode(GX_TRUE, GX_LEQUAL, GX_TRUE);

        guVector cam = { 9.0f * sinf(yaw), 5.0f, 9.0f * cosf(yaw) }, up = {0, 1, 0}, alvo = {0, 0.8f, 0};
        Mtx view;
        guLookAt(view, &cam, &up, &alvo);
        GX_LoadPosMtxImm(view, GX_PNMTX0);

        /* chão */
        GX_Begin(GX_QUADS, GX_VTXFMT0, 4);
        vtx(-40, 0, -40, mix8(60, luz), mix8(120, luz), mix8(50, luz));
        vtx(-40, 0,  40, mix8(60, luz), mix8(120, luz), mix8(50, luz));
        vtx( 40, 0,  40, mix8(60, luz), mix8(120, luz), mix8(50, luz));
        vtx( 40, 0, -40, mix8(60, luz), mix8(120, luz), mix8(50, luz));
        GX_End();

        /* acampamento: toras em círculo e chama que "respira" */
        for (int i = 0; i < 6; i++) {
            f32 a = i * (6.2832f / 6);
            caixa(1.2f * cosf(a), 0.12f, 1.2f * sinf(a), 0.35f, 0.12f, 0.12f, 120, 80, 45, luz);
        }
        f32 pisca = 0.85f + 0.15f * sinf(t * 12.0f) + 0.07f * sinf(t * 31.0f);
        piramide(0, 0.1f, 0, 0.55f, 1.3f * pisca, 255, 120, 20, 1.0f); /* chama não depende da luz do dia */
        piramide(0, 0.1f, 0, 0.28f, 0.9f * pisca, 255, 220, 80, 1.0f);

        /* floresta ao redor */
        for (int i = 0; i < 40; i++) {
            f32 a = i * 2.39996f;                 /* ângulo áureo: distribui sem repetir */
            f32 d = 6.0f + 1.0f * sqrtf((f32)i) * 2.2f;
            arvore(d * cosf(a), d * sinf(a), 1.0f + 0.35f * sinf(i * 1.7f), luz);
        }

        GX_DrawDone();
        fb ^= 1;
        GX_CopyDisp(xfb[fb], GX_TRUE);
        VIDEO_SetNextFramebuffer(xfb[fb]);
        VIDEO_Flush();
        VIDEO_WaitVSync();
    }
    return 0;
}
