/* Mundo: cavernas com guardioes e criancas, baus, canteiros. Codigo original.
 * Nomes das criancas e valores sao PROVISORIOS (a secao 29-37 da especificacao nao chegou). */
#include "game.h"
#include <math.h>
#include <stdio.h>
#include <string.h>

const CavInfo CAV[N_CAVERNAS] = {
    {  46.0f,  34.0f, 2, "LUNA", "LOBO ALFA",   "VERMELHA",  80.0f, 10.0f },
    { -55.0f,  45.0f, 4, "TICO", "LOBO ALFA",   "AZUL",     140.0f, 14.0f },
    {  70.0f, -60.0f, 5, "MEL",  "URSO",        "AMARELA",  220.0f, 18.0f },
    { -85.0f, -65.0f, 6, "BREU", "URSO GRANDE", "CINZA",    320.0f, 22.0f },
};

static const f32 PLX[N_CANTEIROS] = { -4.0f, -4.0f, -6.5f, -6.5f };
static const f32 PLZ[N_CANTEIROS] = { -3.0f, -5.0f, -3.0f, -5.0f };

static u32 sd = 4242;
static f32 r01(void) { sd = sd * 1664525u + 1013904223u; return (sd >> 8) / 16777216.0f; }
static void msg(const char *s) { snprintf(G.msg, sizeof(G.msg), "%s", s); G.msgT = 2.5f; }

int mundo_perto_caverna(f32 x, f32 z, f32 r) {
    for (int i = 0; i < N_CAVERNAS; i++) { f32 dx = x - CAV[i].x, dz = z - CAV[i].z; if (dx * dx + dz * dz < r * r) return 1; }
    return 0;
}

int mundo_canteiros_livres(void) { int n = G.fabricados[I_CANTEIRO]; return n > N_CANTEIROS ? N_CANTEIROS : n; }

void mundo_init(void) {
    for (int i = 0; i < N_CAVERNAS; i++) { G.cv[i].x = CAV[i].x; G.cv[i].z = CAV[i].z; G.cv[i].estado = 0; }
    for (int i = 0; i < N_CANTEIROS; i++) { G.pl[i].x = PLX[i]; G.pl[i].z = PLZ[i]; G.pl[i].estado = 0; }
    for (int i = 0; i < N_BAUS; i++) {
        for (int t = 0; t < 40; t++) {
            f32 a = r01() * 6.2831853f, d = 14.0f + r01() * (MUNDO_METADE * 0.9f - 14.0f);
            G.bau[i].x = d * cosf(a); G.bau[i].z = d * sinf(a);
            if (mundo_livre(G.bau[i].x, G.bau[i].z, 1.6f) && !mundo_perto_caverna(G.bau[i].x, G.bau[i].z, 8.0f)) break;
        }
        G.bau[i].aberto = 0;
    }
}

void mundo_update(f32 dt) {
    for (int i = 0; i < N_CANTEIROS; i++)
        if (G.pl[i].estado == 1) { G.pl[i].tmr -= dt; if (G.pl[i].tmr <= 0) G.pl[i].estado = 2; }
}

static f32 d2p(f32 x, f32 z) { f32 dx = x - G.j.x, dz = z - G.j.z; return dx * dx + dz * dz; }

int mundo_alvo(int *idx) {
    for (int i = 0; i < N_BAUS; i++)
        if (!G.bau[i].aberto && d2p(G.bau[i].x, G.bau[i].z) < 1.8f * 1.8f) { if (idx) *idx = i; return A_BAU; }
    for (int i = 0; i < N_CAVERNAS; i++) {
        if (G.cv[i].estado == 2 || d2p(CAV[i].x, CAV[i].z) > 2.8f * 2.8f) continue;
        if (idx) *idx = i;
        if (G.cv[i].estado == 0) return A_INFO_GUARDIAO;
        if (G.f.nivel < CAV[i].nivel) return A_INFO_FOGO;
        return A_RESGATAR;
    }
    int n = mundo_canteiros_livres();
    for (int i = 0; i < n; i++) {
        if (d2p(G.pl[i].x, G.pl[i].z) > 1.5f * 1.5f) continue;
        if (G.pl[i].estado == 0) { if (idx) *idx = i; return A_PLANTAR; }
        if (G.pl[i].estado == 2) { if (idx) *idx = i; return A_COLHER; }
    }
    return A_NADA;
}

static void sorteio(int i) {
    f32 r = r01(); int it, q;
    if (r < 0.30f) { it = I_TORA; q = 3; } else if (r < 0.55f) { it = I_SUCATA; q = 2; }
    else if (r < 0.70f) { it = I_PEDRA; q = 2; } else if (r < 0.82f) { it = I_BAGA; q = 2; }
    else if (r < 0.92f) { it = I_CARNE; q = 2; } else if (r < 0.98f) { it = I_GEMA_CULTISTA; q = 1; }
    else { it = I_GEMA_FLORESTA; q = 1; }
    if (inv_livre(it) < q) { msg("BOLSA CHEIA"); return; }
    inv_add(it, q); G.bau[i].aberto = 1; G.bausAbertos++;
    snprintf(G.msg, sizeof(G.msg), "BAU: +%d %s", q, ITEM_NOME[it]); G.msgT = 2.5f;
}

int mundo_agir(int a, int idx) {
    switch (a) {
    case A_BAU: sorteio(idx); return 1;
    case A_INFO_GUARDIAO: snprintf(G.msg, sizeof(G.msg), "DERROTE O %s", CAV[idx].guardiao); G.msgT = 2.0f; return 1;
    case A_INFO_FOGO: snprintf(G.msg, sizeof(G.msg), "PRECISA FOGUEIRA NIVEL %d", CAV[idx].nivel); G.msgT = 2.5f; return 1;
    case A_RESGATAR:
        G.cv[idx].estado = 2; G.resg |= 1 << idx;
        snprintf(G.msg, sizeof(G.msg), "%s RESGATADO!", CAV[idx].crianca); G.msgT = 4.0f;
        if (G.resg == (1 << N_CAVERNAS) - 1) { G.venceu = 1; snprintf(G.alerta, sizeof(G.alerta), "TODOS ESTAO A SALVO! A FLORESTA CONTINUA"); G.alertaT = 8.0f; }
        return 1;
    case A_PLANTAR: G.pl[idx].estado = 1; G.pl[idx].tmr = PLANTA_SEG; msg("PLANTOU BAGAS"); return 1;
    case A_COLHER:
        if (inv_livre(I_BAGA) < COLHEITA_BAGAS) { msg("BOLSA CHEIA"); return 1; }
        inv_add(I_BAGA, COLHEITA_BAGAS); G.pl[idx].estado = 0; msg("COLHEU 3 BAGAS"); return 1;
    }
    return 0;
}
