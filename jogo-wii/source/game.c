#include "game.h"
#include <math.h>
#include <string.h>
#include <stdio.h>

Jogo G;
static u32 seed = 12345;
static f32 rnd(void) { seed = seed * 1664525u + 1013904223u; return (seed >> 8) / 16777216.0f; }
static const f32 CAP[MAX_NIVEL] = { 60, 90, 130, 180, 240, 320 };
#define PI_F 3.14159265f

f32 jogo_cap(int n) { return CAP[n - 1]; }
int jogo_fogo_aceso(void) { return G.f.comb > 0.0f; }
f32 jogo_raio_seguro(void) { return jogo_fogo_aceso() ? 5.0f + 2.0f * G.f.nivel : 0.0f; }
f32 jogo_raio_luz(void) { return jogo_fogo_aceso() ? 9.0f + 3.0f * G.f.nivel : 0.0f; }

static void msg(const char *s) { snprintf(G.msg, sizeof(G.msg), "%s", s); G.msgT = 2.5f; }

static int livre(f32 x, f32 z, f32 folga) {
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = x - G.arv[i].x, dz = z - G.arv[i].z;
        if (dx * dx + dz * dz < (G.arv[i].r + folga) * (G.arv[i].r + folga)) return 0;
    }
    return 1;
}

void jogo_init(void) {
    memset(&G, 0, sizeof(G));
    seed = 12345;
    G.j.x = 0; G.j.z = 3.5f; G.j.yaw = PI_F; G.j.vida = 100; G.j.fome = 100;
    G.f.nivel = 1; G.f.comb = 40;
    G.t = DIA_SEG * 0.20f;
    G.dia = 1;
    /* arvores: nada dentro da clareira do acampamento */
    for (int i = 0; i < N_ARVORES; i++) {
        for (int tent = 0; tent < 30; tent++) {
            f32 a = rnd() * 2 * PI_F, d = 9.0f + rnd() * (MUNDO_METADE - 11.0f);
            f32 x = d * cosf(a), z = d * sinf(a);
            int ok = 1;
            for (int k = 0; k < i; k++) {
                f32 dx = x - G.arv[k].x, dz = z - G.arv[k].z;
                if (dx * dx + dz * dz < 2.6f * 2.6f) { ok = 0; break; }
            }
            if (ok) { G.arv[i].x = x; G.arv[i].z = z; break; }
            if (tent == 29) { G.arv[i].x = x; G.arv[i].z = z; }
        }
        G.arv[i].esc = 0.8f + 0.5f * rnd();
        G.arv[i].r = 0.45f * G.arv[i].esc;
    }
    for (int i = 0; i < N_TORAS + N_BAGAS; i++) {
        Coletavel *c = &G.col[i];
        c->tipo = (i < N_TORAS) ? 0 : 1;
        for (int tent = 0; tent < 30; tent++) {
            f32 a = rnd() * 2 * PI_F, d = 4.5f + rnd() * (MUNDO_METADE - 8.0f);
            c->x = d * cosf(a); c->z = d * sinf(a);
            if (livre(c->x, c->z, 1.2f)) break;
        }
        c->ativo = 1;
    }
}

f32 jogo_restante(int *noite) {
    f32 ciclo = DIA_SEG + NOITE_SEG, fase = fmodf(G.t, ciclo);
    if (fase < DIA_SEG) { if (noite) *noite = 0; return DIA_SEG - fase; }
    if (noite) *noite = 1;
    return ciclo - fase;
}

f32 jogo_luz(void) {
    f32 ciclo = DIA_SEG + NOITE_SEG, fase = fmodf(G.t, ciclo);
    f32 luz;
    if (fase < DIA_SEG) {
        luz = 1.0f;
        if (fase > DIA_SEG - TRANSICAO_SEG) luz = LUZ_NOITE + (1 - LUZ_NOITE) * (DIA_SEG - fase) / TRANSICAO_SEG;
    } else {
        luz = LUZ_NOITE;
        if (fase > ciclo - TRANSICAO_SEG) luz = LUZ_NOITE + (1 - LUZ_NOITE) * (fase - (ciclo - TRANSICAO_SEG)) / TRANSICAO_SEG;
    }
    return luz;
}

int jogo_alvo(int *idx) {
    int melhor = -1; f32 md = 1.6f * 1.6f;
    for (int i = 0; i < N_TORAS + N_BAGAS; i++) {
        if (!G.col[i].ativo) continue;
        f32 dx = G.col[i].x - G.j.x, dz = G.col[i].z - G.j.z, d = dx * dx + dz * dz;
        if (d < md) { md = d; melhor = i; }
    }
    if (melhor >= 0) {
        if (idx) *idx = melhor;
        if (G.col[melhor].tipo == 1) return 2;
        return (G.j.madeira < MAX_TORAS) ? 1 : 4;
    }
    f32 d2 = G.j.x * G.j.x + G.j.z * G.j.z;
    if (d2 < 3.0f * 3.0f && G.j.madeira > 0) return 3;
    return 0;
}

static void colide(void) {
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = G.j.x - G.arv[i].x, dz = G.j.z - G.arv[i].z, m = G.arv[i].r + RAIO_JOGADOR;
        f32 d2 = dx * dx + dz * dz;
        if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); G.j.x = G.arv[i].x + dx / d * m; G.j.z = G.arv[i].z + dz / d * m; }
    }
    { /* pedras da fogueira */
        f32 m = 0.8f + RAIO_JOGADOR, d2 = G.j.x * G.j.x + G.j.z * G.j.z;
        if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); G.j.x = G.j.x / d * m; G.j.z = G.j.z / d * m; }
    }
    if (G.j.x > MUNDO_METADE) G.j.x = MUNDO_METADE;
    if (G.j.x < -MUNDO_METADE) G.j.x = -MUNDO_METADE;
    if (G.j.z > MUNDO_METADE) G.j.z = MUNDO_METADE;
    if (G.j.z < -MUNDO_METADE) G.j.z = -MUNDO_METADE;
}

void jogo_update(f32 dt, const Entrada *in) {
    if (G.morto) { if (in->reiniciar || in->agir) jogo_init(); return; }
    G.t += dt;
    G.dia = (int)(G.t / (DIA_SEG + NOITE_SEG)) + 1;
    if (G.msgT > 0) G.msgT -= dt;

    /* fogueira */
    if (G.f.comb > 0) {
        G.f.comb -= (CONSUMO_BASE + CONSUMO_POR_NIVEL * (G.f.nivel - 1)) * dt;
        if (G.f.comb <= 0) { G.f.comb = 0; msg("A FOGUEIRA APAGOU!"); }
    }

    /* movimento */
    f32 len = sqrtf(in->wx * in->wx + in->wz * in->wz), wx = in->wx, wz = in->wz;
    if (len > 1.0f) { wx /= len; wz /= len; len = 1.0f; }
    int movendo = len > 0.08f;
    f32 v = in->correr ? VEL_CORRER : VEL_ANDAR;
    if (movendo) {
        G.j.x += wx * v * dt; G.j.z += wz * v * dt;
        G.j.yaw = atan2f(wx, wz);
        G.j.andar += v * dt * 1.6f;
        colide();
    }

    /* fome e vida */
    f32 gasto = 100.0f / FOME_SEG * ((movendo && in->correr) ? FOME_CORRENDO : 1.0f);
    G.j.fome -= gasto * dt;
    if (G.j.fome < 0) G.j.fome = 0;
    f32 d2 = G.j.x * G.j.x + G.j.z * G.j.z, rs = jogo_raio_seguro();
    if (G.j.fome <= 0) G.j.vida -= DANO_FOME * dt;
    else if (jogo_fogo_aceso() && d2 < rs * rs && G.j.vida < 100) { G.j.vida += REGEN_VIDA * dt; if (G.j.vida > 100) G.j.vida = 100; }
    if (G.j.vida <= 0) { G.j.vida = 0; G.morto = 1; return; }

    /* reaparecer coletaveis */
    for (int i = 0; i < N_TORAS + N_BAGAS; i++)
        if (!G.col[i].ativo) { G.col[i].volta -= dt; if (G.col[i].volta <= 0) G.col[i].ativo = 1; }

    /* acao */
    if (in->agir) {
        int idx = -1, a = jogo_alvo(&idx);
        if (a == 1) { G.col[idx].ativo = 0; G.col[idx].volta = VOLTA_TORA_SEG; G.j.madeira++; msg("PEGOU MADEIRA"); }
        else if (a == 4) msg("BOLSA CHEIA");
        else if (a == 2) { G.col[idx].ativo = 0; G.col[idx].volta = VOLTA_BAGA_SEG; G.j.fome += BAGA_FOME; if (G.j.fome > 100) G.j.fome = 100; msg("COMEU BAGAS"); }
        else if (a == 3) {
            G.j.madeira--; G.f.comb += COMB_POR_TORA;
            f32 cap = jogo_cap(G.f.nivel);
            if (G.f.comb >= cap) {
                if (G.f.nivel < MAX_NIVEL) { G.f.nivel++; G.f.comb = 0.4f * jogo_cap(G.f.nivel); snprintf(G.msg, sizeof(G.msg), "FOGUEIRA NIVEL %d!", G.f.nivel); G.msgT = 3.0f; }
                else G.f.comb = cap;
            }
        }
    }
}
