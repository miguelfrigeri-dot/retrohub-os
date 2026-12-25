/* Criaturas: Cervo (perseguidor noturno), lobos e cultistas (ataques ao acampamento). Codigo original. */
#include "game.h"
#include <math.h>
#include <string.h>
#include <stdio.h>

#define PI_F 3.14159265f
static u32 sd = 777;
static f32 r01(void) { sd = sd * 1664525u + 1013904223u; return (sd >> 8) / 16777216.0f; }
static f32 dist(f32 ax, f32 az, f32 bx, f32 bz) { f32 dx = ax - bx, dz = az - bz; return sqrtf(dx * dx + dz * dz); }
static void alerta(const char *s, f32 t) { snprintf(G.alerta, sizeof(G.alerta), "%s", s); G.alertaT = t; }
static void aviso(const char *s) { snprintf(G.msg, sizeof(G.msg), "%s", s); G.msgT = 2.5f; }

static Inimigo *novo(int tipo, f32 x, f32 z, f32 vida) {
    for (int i = 0; i < MAX_INI; i++) if (!G.ini[i].vivo) {
        Inimigo *e = &G.ini[i];
        memset(e, 0, sizeof(*e));
        e->tipo = (u8)tipo; e->vivo = 1; e->x = x; e->z = z; e->vida = vida; e->yaw = r01() * 2 * PI_F; e->tmr = 1.0f;
        return e;
    }
    return NULL;
}

void dano_jogador(f32 d) {
    if (G.j.inv > 0 || G.morto) return;
    G.j.vida -= d; G.j.inv = 0.6f; G.j.dano = 0.35f;
}

void empurra_arvores(f32 *x, f32 *z, f32 raio) {
    for (int i = 0; i < N_ARVORES; i++) {
        if (G.arv[i].caida) continue;
        f32 dx = *x - G.arv[i].x, dz = *z - G.arv[i].z, m = G.arv[i].r + raio, d2 = dx * dx + dz * dz;
        if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); *x = G.arv[i].x + dx / d * m; *z = G.arv[i].z + dz / d * m; }
    }
}

static void anda(Inimigo *e, f32 tx, f32 tz, f32 v, f32 dt, int arvores) {
    f32 dx = tx - e->x, dz = tz - e->z, d = sqrtf(dx * dx + dz * dz);
    if (d > 0.05f) { e->x += dx / d * v * dt; e->z += dz / d * v * dt; e->yaw = atan2f(dx, dz); }
    if (arvores) empurra_arvores(&e->x, &e->z, 0.35f);
    if (e->x > MUNDO_METADE + 8) e->x = MUNDO_METADE + 8;
    if (e->x < -MUNDO_METADE - 8) e->x = -MUNDO_METADE - 8;
    if (e->z > MUNDO_METADE + 8) e->z = MUNDO_METADE + 8;
    if (e->z < -MUNDO_METADE - 8) e->z = -MUNDO_METADE - 8;
}

static void ponto_longe(f32 raio, f32 *x, f32 *z) { f32 a = r01() * 2 * PI_F; *x = raio * cosf(a); *z = raio * sinf(a); }

void ini_init(void) {
    memset(G.ini, 0, sizeof(G.ini));
    G.alertaT = 0; G.avisado = 0; G.abates = 0; G.noiteAnt = -1; G.loboT = 0;
    for (int i = 0; i < N_CAVERNAS; i++) { Inimigo *g = novo(E_GUARDIAO, CAV[i].x + 3.0f, CAV[i].z + 3.0f, CAV[i].vida); if (g) g->estado = (u8)i; }
    for (int i = 0; i < N_LOBOS; i++) { f32 x, z; ponto_longe(22.0f + r01() * 60.0f, &x, &z); novo(E_LOBO, x, z, LOBO_VIDA); }
}

int ini_perto(void) {
    for (int i = 0; i < MAX_INI; i++) {
        Inimigo *e = &G.ini[i];
        if (e->vivo && e->tipo != E_CERVO && dist(e->x, e->z, G.j.x, G.j.z) < ATAQUE_ALCANCE) return 1;
    }
    return 0;
}

int ini_atacar(void) {
    int melhor = -1; f32 md = ATAQUE_ALCANCE;
    for (int i = 0; i < MAX_INI; i++) {
        Inimigo *e = &G.ini[i];
        if (!e->vivo || e->tipo == E_CERVO) continue;
        f32 d = dist(e->x, e->z, G.j.x, G.j.z);
        if (d < md) { md = d; melhor = i; }
    }
    if (melhor < 0) return 0;
    if (G.j.atqcd > 0) return 1;
    Inimigo *e = &G.ini[melhor];
    G.j.yaw = atan2f(e->x - G.j.x, e->z - G.j.z);
    G.j.golpe = 0.25f; G.j.atqcd = 0.45f;
    e->vida -= ATAQUE_DANO; e->flash = 0.2f;
    f32 dx = e->x - G.j.x, dz = e->z - G.j.z, d = sqrtf(dx * dx + dz * dz) + 0.001f;
    e->x += dx / d * 0.6f; e->z += dz / d * 0.6f;
    if (e->vida <= 0) {
        e->vivo = 0; G.abates++;
        if (e->tipo == E_GUARDIAO) {
            int ci = e->estado;
            G.cv[ci].estado = 1; G.chaves |= 1 << ci;
            snprintf(G.msg, sizeof(G.msg), "CHAVE %s!", CAV[ci].chave); G.msgT = 4.0f;
            alerta("GUARDIAO DERROTADO! LIBERTE A CRIANCA", 4.0f);
            if (ci >= 1) inv_add(I_GEMA_FLORESTA, 1);
        } else if (e->tipo == E_LOBO) {
            int c = inv_add(I_CARNE, 2);
            aviso(c ? "LOBO DERROTADO +2 CARNE" : "LOBO DERROTADO. BOLSA CHEIA");
            G.loboT = 0;
        } else {
            inv_add(I_SUCATA, 2);
            if (r01() < 0.5f && inv_add(I_GEMA_CULTISTA, 1)) aviso("CULTISTA DERROTADO +GEMA!");
            else aviso("CULTISTA DERROTADO +2 SUCATA");
        }
    }
    return 1;
}

static void evento_dia_noite(void) {
    int noite = 0; f32 resta = jogo_restante(&noite);
    if (G.noiteAnt < 0) G.noiteAnt = noite;
    if (noite && !G.noiteAnt) {                       /* anoiteceu */
        f32 x, z; ponto_longe(24.0f, &x, &z); x += G.j.x; z += G.j.z;
        Inimigo *c = novo(E_CERVO, x, z, 9999.0f);
        if (c) { c->estado = 0; c->tmr = 12.0f; }
        if (G.dia % RAID_A_CADA == 0) {
            int n = 2 + G.dia / 2; if (n > 8) n = 8;
            f32 base = r01() * 2 * PI_F;
            for (int i = 0; i < n; i++) {
                f32 a = base + (i - n / 2) * 0.25f, r = 34.0f + r01() * 4.0f;
                novo(E_CULTISTA, r * cosf(a), r * sinf(a), CULT_VIDA);
            }
            alerta("OS CULTISTAS ESTAO ATACANDO!", 5.0f);
        } else if (G.dia == 1) alerta("PRIMEIRA NOITE: SE PROTEJA NA FOGUEIRA", 5.0f);
        else alerta("ANOITECEU", 3.0f);
    }
    if (!noite && G.noiteAnt) {                       /* amanheceu */
        for (int i = 0; i < MAX_INI; i++) if (G.ini[i].vivo && (G.ini[i].tipo == E_CERVO || G.ini[i].tipo == E_CULTISTA)) G.ini[i].vivo = 0;
        G.avisado = 0;
        alerta("AMANHECEU. VOCE SOBREVIVEU!", 4.0f);
    }
    if (!noite && resta < 15.0f && ((G.dia % RAID_A_CADA) == 0) && !G.avisado) {
        G.avisado = 1; alerta("TAMBORES NA FLORESTA! VOLTE AO ACAMPAMENTO", 6.0f);
    }
    G.noiteAnt = noite;
}

void ini_update(f32 dt) {
    evento_dia_noite();
    f32 sr = jogo_raio_seguro();
    int aceso = jogo_fogo_aceso();
    f32 jf = dist(G.j.x, G.j.z, 0, 0);
    int pdentro = aceso && jf < sr;

    /* lobos voltam com o tempo */
    G.loboT += dt;
    if (G.loboT > 25.0f) {
        G.loboT = 0; int n = 0;
        for (int i = 0; i < MAX_INI; i++) if (G.ini[i].vivo && G.ini[i].tipo == E_LOBO) n++;
        if (n < N_LOBOS) { f32 x, z; ponto_longe(30.0f + r01() * 55.0f, &x, &z); novo(E_LOBO, x, z, LOBO_VIDA); }
    }

    for (int i = 0; i < MAX_INI; i++) {
        Inimigo *e = &G.ini[i];
        if (!e->vivo) continue;
        if (e->flash > 0) e->flash -= dt;
        if (e->cd > 0) e->cd -= dt;
        f32 d = dist(e->x, e->z, G.j.x, G.j.z);
        f32 ef = dist(e->x, e->z, 0, 0);

        if (e->tipo == E_GUARDIAO) {
            int ci = e->estado; f32 hx = CAV[ci].x + 3.0f, hz = CAV[ci].z + 3.0f, dh = dist(e->x, e->z, hx, hz);
            if (d < 14.0f && dh < 30.0f) {
                anda(e, G.j.x, G.j.z, ci >= 2 ? 3.8f : 4.6f, dt, 0);
                if (d < 1.7f && e->cd <= 0) { dano_jogador(CAV[ci].dano); e->cd = 1.3f; }
            } else if (dh > 1.0f) { anda(e, hx, hz, 4.0f, dt, 0); if (e->vida < CAV[ci].vida) e->vida += 8.0f * dt; }
        } else if (e->tipo == E_LOBO) {
            if (e->estado == 0) {                       /* vaga */
                e->tmr -= dt;
                if (e->tmr <= 0) { e->yaw = r01() * 2 * PI_F; e->tmr = 2.0f + r01() * 3.0f; }
                anda(e, e->x + sinf(e->yaw), e->z + cosf(e->yaw), 1.2f, dt, 1);
                if (d < 13.0f && !pdentro) e->estado = 1;
            } else {                                    /* persegue */
                if (d > 24.0f) e->estado = 0;
                if (pdentro) {                          /* nao entra na area segura: ronda */
                    f32 ux = G.j.x / (jf + 0.001f), uz = G.j.z / (jf + 0.001f);
                    anda(e, ux * (sr + 1.5f), uz * (sr + 1.5f), 4.5f, dt, 1);
                } else {
                    anda(e, G.j.x, G.j.z, 5.2f, dt, 1);
                    if (aceso && ef < sr) { f32 ux = e->x / (ef + 0.001f), uz = e->z / (ef + 0.001f); e->x = ux * sr; e->z = uz * sr; }
                }
                if (d < 1.3f && e->cd <= 0) { dano_jogador(LOBO_DANO); e->cd = 1.0f; }
            }
        } else if (e->tipo == E_CULTISTA) {
            if (d < 5.0f) { anda(e, G.j.x, G.j.z, 3.3f, dt, 1); if (d < 1.3f && e->cd <= 0) { dano_jogador(CULT_DANO); e->cd = 1.2f; } }
            else if (ef > 1.8f) anda(e, 0, 0, 3.0f, dt, 1);
            else if (aceso) { G.f.comb -= 4.0f * dt; if (G.f.comb < 0) G.f.comb = 0; e->yaw += dt; } /* atacam a fogueira */
        } else if (e->tipo == E_CERVO) {
            /* estado 0 observa, 1 persegue, 2 faminto (fogueira apagada) */
            int primeira = (G.dia <= 1);
            if (!aceso && !primeira && e->estado != 2) { e->estado = 2; e->tmr = 0; }
            if (aceso && e->estado == 2) e->estado = 0;
            if (e->estado == 0) {
                f32 alvoD = primeira ? 10.0f : 14.0f;
                f32 dx = e->x - G.j.x, dz = e->z - G.j.z;
                if (d > alvoD + 2) anda(e, G.j.x, G.j.z, 2.5f, dt, 0);
                else if (d < alvoD - 2) anda(e, e->x + dx, e->z + dz, 2.0f, dt, 0);
                e->yaw = atan2f(G.j.x - e->x, G.j.z - e->z);            /* sempre olhando para voce */
                e->tmr -= dt;
                if (e->tmr <= 0 && !primeira && !pdentro) { e->estado = 1; e->tmr = 12.0f; alerta("O CERVO ESTA TE CACANDO!", 3.0f); }
                else if (e->tmr <= 0) e->tmr = 8.0f;
            } else if (e->estado == 1) {
                e->tmr -= dt;
                if (pdentro || e->tmr <= 0) { e->estado = 0; e->tmr = 15.0f + r01() * 15.0f; }
                else {
                    anda(e, G.j.x, G.j.z, 6.0f, dt, 0);
                    if (d < 1.8f && e->cd <= 0) { dano_jogador(CERVO_DANO); e->cd = 1.5f; }
                }
            } else {                                                    /* faminto: ignora a area segura */
                anda(e, G.j.x, G.j.z, 7.0f, dt, 0);
                if (d < 1.9f && e->cd <= 0) { dano_jogador(CERVO_DANO_FAMINTO); e->cd = 1.2f; }
            }
        }
    }
}
