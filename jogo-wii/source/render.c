#include "render.h"
#include "gfx.h"
#include "game.h"
#include <math.h>
#include <stdio.h>
#include <string.h>

static f32 pisca;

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

static void chao(void) {
    const int n = 12; const f32 lado = 2.0f * MUNDO_METADE / n + 0.0f;
    GX_Begin(GX_QUADS, GX_VTXFMT0, n * n * 4);
    for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) {
        f32 x0 = -MUNDO_METADE + i * lado, z0 = -MUNDO_METADE + j * lado, x1 = x0 + lado, z1 = z0 + lado;
        f32 xs[4] = { x0, x0, x1, x1 }, zs[4] = { z0, z1, z1, z0 };
        for (int c = 0; c < 4; c++) {
            f32 k = brilho(xs[c], zs[c]);
            /* clareira: terra perto da fogueira */
            f32 d = sqrtf(xs[c] * xs[c] + zs[c] * zs[c]);
            f32 t = d < 6.0f ? 1.0f - d / 6.0f : 0.0f;
            u8 r = (u8)((60 + 70 * t) * k), g = (u8)((120 - 30 * t) * k), b = (u8)((50 + 0 * t) * k);
            gfx_vtx(xs[c], 0, zs[c], r, g, b);
        }
    }
    GX_End();
}

static void fogueira(void) {
    int n = G.f.nivel, acesa = jogo_fogo_aceso();
    f32 k = 1.0f;
    /* pedras ao redor (mais a cada nivel) */
    int pedras = 4 + 2 * n;
    for (int i = 0; i < pedras; i++) {
        f32 a = i * (6.2832f / pedras);
        gfx_caixa(0.95f * cosf(a), 0.18f, 0.95f * sinf(a), 0.18f, 0.18f, 0.18f, 110, 110, 115, brilho(0.95f * cosf(a), 0.95f * sinf(a)));
    }
    /* toras */
    for (int i = 0; i < 4; i++) {
        f32 a = i * 1.5708f + 0.4f;
        gfx_caixa(0.35f * cosf(a), 0.1f, 0.35f * sinf(a), 0.35f, 0.08f, 0.08f, acesa ? 90 : 50, acesa ? 55 : 40, acesa ? 30 : 30, 1.0f);
    }
    if (acesa) {
        f32 esc = (0.55f + 0.12f * n) * (G.f.comb < 12 ? 0.6f + G.f.comb / 30.0f : 1.0f);
        f32 p = 0.85f + 0.15f * sinf(G.t * 12.0f) + 0.07f * sinf(G.t * 31.0f);
        gfx_piramide(0, 0.15f, 0, 0.5f * esc, 1.4f * esc * p, 255, 110, 20, k);
        gfx_piramide(0, 0.15f, 0, 0.3f * esc, 1.0f * esc * p, 255, 210, 70, k);
    }
}

static void jogador(void) {
    f32 k = brilho(G.j.x, G.j.z);
    f32 balanco = sinf(G.j.andar) * 0.12f, bob = fabsf(sinf(G.j.andar)) * 0.06f;
    gfx_model(G.j.x, bob, G.j.z, G.j.yaw);
    gfx_caixa(-0.12f, 0.30f + balanco * 0.2f, balanco, 0.09f, 0.30f, 0.09f, 50, 60, 120, k);  /* perna */
    gfx_caixa( 0.12f, 0.30f - balanco * 0.2f, -balanco, 0.09f, 0.30f, 0.09f, 50, 60, 120, k);
    gfx_caixa(0, 0.95f, 0, 0.22f, 0.35f, 0.13f, 190, 60, 50, k);                              /* corpo */
    gfx_caixa(0, 1.50f, 0, 0.16f, 0.16f, 0.16f, 230, 190, 150, k);                            /* cabeca */
    gfx_caixa(0, 1.50f, 0.18f, 0.05f, 0.05f, 0.05f, 200, 150, 110, k);                        /* nariz: mostra a frente */
    if (G.j.madeira > 0) gfx_caixa(0, 0.95f, -0.22f, 0.14f, 0.18f, 0.09f, 110, 75, 40, k);    /* mochila */
    gfx_model_reset();
}

static void arvore(const Arvore *a, f32 k) {
    f32 e = a->esc;
    gfx_caixa(a->x, 0.6f * e, a->z, 0.18f * e, 0.6f * e, 0.18f * e, 110, 72, 40, k);
    gfx_piramide(a->x, 0.9f * e, a->z, 0.85f * e, 1.7f * e, 30, 110, 55, k);
    gfx_piramide(a->x, 1.8f * e, a->z, 0.62f * e, 1.5f * e, 40, 130, 65, k);
}

void render_cena(f32 camYaw) {
    pisca = jogo_fogo_aceso() ? 0.85f + 0.15f * sinf(G.t * 12.0f) + 0.05f * sinf(G.t * 29.0f) : 0.0f;
    f32 fx = sinf(camYaw), fz = cosf(camYaw);
    guVector cam = { G.j.x - fx * 6.5f, 3.6f, G.j.z - fz * 6.5f };
    guVector alvo = { G.j.x + fx * 1.5f, 1.2f, G.j.z + fz * 1.5f };
    f32 luz = jogo_luz();
    gfx_frame_begin((u8)(120 * luz), (u8)(190 * luz), (u8)(235 * luz));
    gfx_3d(&cam, &alvo);

    chao();
    fogueira();
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = G.arv[i].x - G.j.x, dz = G.arv[i].z - G.j.z;
        if (dx * dx + dz * dz > 55.0f * 55.0f) continue;
        /* so desenha o que esta na frente da camera */
        if (dx * fx + dz * fz < -8.0f) continue;
        arvore(&G.arv[i], brilho(G.arv[i].x, G.arv[i].z));
    }
    for (int i = 0; i < N_TORAS + N_BAGAS; i++) {
        const Coletavel *c = &G.col[i];
        if (!c->ativo) continue;
        f32 dx = c->x - G.j.x, dz = c->z - G.j.z;
        if (dx * dx + dz * dz > 40.0f * 40.0f) continue;
        f32 k = brilho(c->x, c->z), bob = 0.05f * sinf(G.t * 3.0f + i);
        if (c->tipo == 0) gfx_caixa(c->x, 0.14f + bob, c->z, 0.45f, 0.12f, 0.12f, 130, 85, 45, k);
        else { gfx_caixa(c->x, 0.25f, c->z, 0.28f, 0.22f, 0.28f, 30, 100, 40, k); gfx_caixa(c->x + 0.1f, 0.55f + bob, c->z, 0.07f, 0.07f, 0.07f, 200, 30, 60, k); gfx_caixa(c->x - 0.12f, 0.5f + bob, c->z + 0.1f, 0.07f, 0.07f, 0.07f, 200, 30, 60, k); }
    }
    jogador();
}

static void barra(f32 x, f32 y, f32 w, f32 h, f32 frac, u8 r, u8 g, u8 b) {
    if (frac < 0) frac = 0; if (frac > 1) frac = 1;
    gfx_quad2d(x - 2, y - 2, w + 4, h + 4, 0, 0, 0, 170);
    gfx_quad2d(x, y, w * frac, h, r, g, b, 255);
}

void render_hud(void) {
    char buf[64];
    gfx_2d();
    int noite = 0; f32 rest = jogo_restante(&noite);
    int ms = (int)rest;

    snprintf(buf, sizeof(buf), "DIA %d/%d", G.dia, NOITES_META);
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
    snprintf(buf, sizeof(buf), "MADEIRA %d/%d", G.j.madeira, MAX_TORAS);
    gfx_texto(400, 400, 2, buf, 230, 190, 130);

    int idx = -1, a = jogo_alvo(&idx);
    const char *dica = a == 1 ? "A: PEGAR MADEIRA" : a == 2 ? "A: COMER BAGAS" : a == 3 ? "A: POR MADEIRA NA FOGUEIRA" : a == 4 ? "BOLSA CHEIA" : NULL;
    if (dica) gfx_texto(320 - 6 * 2 * (f32)strlen(dica) / 2.0f, 330, 2, dica, 255, 255, 255);
    if (G.msgT > 0) gfx_texto(320 - 6 * 3 * (f32)strlen(G.msg) / 2.0f, 130, 3, G.msg, 255, 240, 120);
    if (!jogo_fogo_aceso() && !G.morto && ((int)(G.t * 2) & 1)) gfx_texto(180, 100, 3, "FOGUEIRA APAGADA!", 255, 80, 60);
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
