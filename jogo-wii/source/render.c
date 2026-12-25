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
    gfx_caixa(0, 0.95f, -0.22f, 0.14f, 0.18f, 0.09f, 110, 75, 40, k);                         /* mochila */
    f32 g = G.j.golpe > 0 ? sinf(G.j.golpe / 0.25f * 3.14159f) : 0;                           /* machado */
    gfx_caixa(0.3f, 0.95f + 0.1f * g, 0.2f + 0.5f * g, 0.05f, 0.05f, 0.25f, 120, 80, 50, k);
    gfx_caixa(0.3f, 0.98f + 0.1f * g, 0.5f + 0.5f * g, 0.04f, 0.12f, 0.1f, 170, 175, 185, k);
    gfx_model_reset();
}

static void arvore(const Arvore *a, f32 k) {
    f32 e = a->esc;
    if (a->caida) { gfx_caixa(a->x, 0.15f * e, a->z, 0.2f * e, 0.15f * e, 0.2f * e, 110, 72, 40, k); return; }
    f32 x = a->x + (a->shake > 0 ? sinf(a->shake * 70.0f) * 0.08f * (a->shake / 0.35f) : 0.0f);
    gfx_caixa(x, 0.6f * e, a->z, 0.18f * e, 0.6f * e, 0.18f * e, 110, 72, 40, k);
    gfx_piramide(x, 0.9f * e, a->z, 0.85f * e, 1.7f * e, 30, 110, 55, k);
    gfx_piramide(x, 1.8f * e, a->z, 0.62f * e, 1.5f * e, 40, 130, 65, k);
}

static void bancada(void) {
    f32 k = brilho(BANCADA_X, BANCADA_Z);
    gfx_caixa(BANCADA_X, 0.55f, BANCADA_Z, 0.9f, 0.08f, 0.55f, 140, 95, 55, k);           /* tampo */
    gfx_caixa(BANCADA_X - 0.75f, 0.27f, BANCADA_Z - 0.4f, 0.07f, 0.27f, 0.07f, 100, 65, 35, k);
    gfx_caixa(BANCADA_X + 0.75f, 0.27f, BANCADA_Z - 0.4f, 0.07f, 0.27f, 0.07f, 100, 65, 35, k);
    gfx_caixa(BANCADA_X - 0.75f, 0.27f, BANCADA_Z + 0.4f, 0.07f, 0.27f, 0.07f, 100, 65, 35, k);
    gfx_caixa(BANCADA_X + 0.75f, 0.27f, BANCADA_Z + 0.4f, 0.07f, 0.27f, 0.07f, 100, 65, 35, k);
    for (int i = 1; i < G.bancada; i++)                                                      /* um enfeite por nivel */
        gfx_caixa(BANCADA_X - 0.7f + 0.35f * i, 0.78f, BANCADA_Z, 0.1f, 0.12f, 0.1f, 60 + 40 * i, 120, 200 - 30 * i, k);
}

static void inimigo(const Inimigo *e) {
    f32 k = brilho(e->x, e->z), fl = e->flash > 0 ? 1.0f : 0.0f;
    f32 pr = e->tipo == E_CERVO ? (k < 0.55f ? 0.55f : k) : k;
    u8 R = (u8)(fl * 200), W = (u8)(fl * 255);
    gfx_model(e->x, 0, e->z, e->yaw);
    if (e->tipo == E_CERVO) {
        f32 b = sinf(G.t * 6.0f + e->x) * (e->estado ? 0.15f : 0.03f);
        for (int i = 0; i < 4; i++) gfx_caixa(i & 1 ? 0.18f : -0.18f, 0.55f, i & 2 ? 0.5f + b : -0.5f - b, 0.05f, 0.55f, 0.05f, 35, 28, 25, pr);
        gfx_caixa(0, 1.2f, 0, 0.25f, 0.28f, 0.7f, 45 + R, 35 + R / 2, 30, pr);
        gfx_caixa(0, 1.75f, 0.75f, 0.1f, 0.4f, 0.1f, 45 + R, 35, 30, pr);
        gfx_caixa(0, 2.2f, 0.85f, 0.16f, 0.16f, 0.25f, 50 + R, 40, 35, pr);
        gfx_caixa(-0.2f, 2.55f, 0.8f, 0.04f, 0.3f, 0.04f, 190, 180, 150, pr);
        gfx_caixa(0.2f, 2.55f, 0.8f, 0.04f, 0.3f, 0.04f, 190, 180, 150, pr);
        gfx_caixa(-0.1f, 2.25f, 1.1f, 0.04f, 0.04f, 0.03f, 255, 40, 40, 1.0f);
        gfx_caixa(0.1f, 2.25f, 1.1f, 0.04f, 0.04f, 0.03f, 255, 40, 40, 1.0f);
    } else if (e->tipo == E_LOBO) {
        f32 b = sinf(G.t * 12.0f + e->z) * (e->estado ? 0.18f : 0.04f);
        for (int i = 0; i < 4; i++) gfx_caixa(i & 1 ? 0.15f : -0.15f, 0.25f, i & 2 ? 0.4f + b : -0.4f - b, 0.05f, 0.25f, 0.05f, 90 + R, 90 + W / 3, 100 + W / 3, k);
        gfx_caixa(0, 0.55f, 0, 0.2f, 0.2f, 0.5f, 110 + R, 110 + W / 3, 120 + W / 3, k);
        gfx_caixa(0, 0.7f, 0.6f, 0.15f, 0.15f, 0.2f, 125 + R, 125 + W / 3, 135 + W / 3, k);
        gfx_caixa(0, 0.62f, -0.6f, 0.05f, 0.05f, 0.25f, 90, 90, 100, k);
        gfx_caixa(-0.06f, 0.75f, 0.8f, 0.03f, 0.03f, 0.02f, 255, 200, 40, 1.0f);
        gfx_caixa(0.06f, 0.75f, 0.8f, 0.03f, 0.03f, 0.02f, 255, 200, 40, 1.0f);
    } else {
        f32 b = sinf(G.t * 8.0f + e->x) * 0.08f;
        gfx_caixa(-0.1f, 0.3f, b, 0.07f, 0.3f, 0.07f, 40, 20, 50, k);
        gfx_caixa(0.1f, 0.3f, -b, 0.07f, 0.3f, 0.07f, 40, 20, 50, k);
        gfx_caixa(0, 0.95f, 0, 0.28f, 0.45f, 0.18f, 100 + R, 25 + W / 3, 120 + W / 3, k);
        gfx_caixa(0, 1.55f, 0, 0.17f, 0.17f, 0.17f, 70 + R, 20, 90, k);
        gfx_caixa(0, 1.52f, 0.17f, 0.1f, 0.06f, 0.03f, 10, 0, 10, k);
        gfx_caixa(0.35f, 1.0f, 0.3f, 0.04f, 0.04f, 0.4f, 90, 60, 40, k);
        gfx_caixa(0.35f, 1.4f, 0.65f, 0.12f, 0.12f, 0.03f, 200, 60, 60, k);
    }
    gfx_model_reset();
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
    bancada();
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = G.arv[i].x - G.j.x, dz = G.arv[i].z - G.j.z;
        if (dx * dx + dz * dz > 55.0f * 55.0f) continue;
        /* so desenha o que esta na frente da camera */
        if (dx * fx + dz * fz < -8.0f) continue;
        arvore(&G.arv[i], brilho(G.arv[i].x, G.arv[i].z));
    }
    for (int i = 0; i < N_COL; i++) {
        const Coletavel *c = &G.col[i];
        if (!c->ativo) continue;
        f32 dx = c->x - G.j.x, dz = c->z - G.j.z;
        if (dx * dx + dz * dz > 40.0f * 40.0f) continue;
        f32 k = brilho(c->x, c->z), bob = 0.05f * sinf(G.t * 3.0f + i);
        if (c->item == I_TORA) gfx_caixa(c->x, 0.14f + bob, c->z, 0.45f, 0.12f, 0.12f, 130, 85, 45, k);
        else if (c->item == I_SUCATA) { gfx_caixa(c->x, 0.12f, c->z, 0.3f, 0.1f, 0.22f, 130, 135, 145, k); gfx_caixa(c->x + 0.1f, 0.26f + bob, c->z, 0.15f, 0.06f, 0.1f, 170, 120, 70, k); }
        else if (c->item == I_PEDRA) { gfx_caixa(c->x, 0.2f, c->z, 0.3f, 0.2f, 0.26f, 120, 120, 125, k); gfx_caixa(c->x + 0.15f, 0.12f, c->z + 0.2f, 0.15f, 0.12f, 0.12f, 100, 100, 108, k); }
        else { gfx_caixa(c->x, 0.25f, c->z, 0.28f, 0.22f, 0.28f, 30, 100, 40, k); gfx_caixa(c->x + 0.1f, 0.55f + bob, c->z, 0.07f, 0.07f, 0.07f, 200, 30, 60, k); gfx_caixa(c->x - 0.12f, 0.5f + bob, c->z + 0.1f, 0.07f, 0.07f, 0.07f, 200, 30, 60, k); }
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
    gfx_quad2d(60, 60, 520, 360, 20, 14, 8, 225);
    gfx_texto(80, 72, 3, "BOLSA", 255, 210, 120);
    for (int i = 0; i < SLOTS; i++) {
        f32 x = 90 + (i % 4) * 120, y = 130 + (i / 4) * 110;
        gfx_quad2d(x - (i == G.sel ? 4 : 0), y - (i == G.sel ? 4 : 0), 108 + (i == G.sel ? 8 : 0), 98 + (i == G.sel ? 8 : 0), i == G.sel ? 255 : 90, i == G.sel ? 210 : 80, i == G.sel ? 120 : 70, 255);
        gfx_quad2d(x, y, 100, 90, 45, 35, 25, 255);
        if (G.j.bolsa[i].item) {
            gfx_texto(x + 6, y + 8, 1.5f, ITEM_NOME[G.j.bolsa[i].item], 255, 255, 255);
            snprintf(a, sizeof(a), "%d", G.j.bolsa[i].qtd);
            gfx_texto(x + 6, y + 56, 3, a, 255, 230, 140);
        }
    }
    gfx_texto(80, 385, 2, "A: COMER  2: DESCARTAR 1  1 OU B: SAIR", 200, 200, 200);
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
    snprintf(buf, sizeof(buf), "TORA %d  SUCATA %d  PEDRA %d", inv_cont(I_TORA), inv_cont(I_SUCATA), inv_cont(I_PEDRA));
    gfx_texto(300, 425, 2, buf, 230, 190, 130);
    gfx_texto(300, 400, 2, "1: BOLSA   A: AGIR   B: CORRER", 180, 180, 180);

    if (G.menu == MENU_BANCADA) menu_bancada();
    if (G.menu == MENU_BOLSA) menu_bolsa();
    int idx = -1, a = G.menu ? A_NADA : jogo_alvo(&idx);
    const char *dica = a == A_PEGAR ? "A: PEGAR" : a == A_COMER ? "A: COMER BAGAS" : a == A_FOGUEIRA ? "A: POR TORA NA FOGUEIRA" : a == A_BOLSA_CHEIA ? "BOLSA CHEIA" : a == A_BANCADA ? "A: ABRIR BANCADA" : a == A_CORTAR ? "A: CORTAR ARVORE" : NULL;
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
