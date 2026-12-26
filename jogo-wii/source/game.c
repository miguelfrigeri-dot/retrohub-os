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

/* ---------- bolsa ---------- */
int inv_cont(int item) { int n = 0; for (int i = 0; i < SLOTS; i++) if (G.j.bolsa[i].item == item) n += G.j.bolsa[i].qtd; return n; }
int inv_livre(int item) {
    int l = 0;
    for (int i = 0; i < SLOTS; i++) {
        if (G.j.bolsa[i].item == item) l += MAX_PILHA - G.j.bolsa[i].qtd;
        else if (!G.j.bolsa[i].item) l += MAX_PILHA;
    }
    return l;
}
int inv_add(int item, int qtd) {
    int posto = 0;
    for (int i = 0; i < SLOTS && qtd > 0; i++) if (G.j.bolsa[i].item == item && G.j.bolsa[i].qtd < MAX_PILHA) {
        int k = MAX_PILHA - G.j.bolsa[i].qtd; if (k > qtd) k = qtd;
        G.j.bolsa[i].qtd += k; qtd -= k; posto += k;
    }
    for (int i = 0; i < SLOTS && qtd > 0; i++) if (!G.j.bolsa[i].item) {
        int k = qtd > MAX_PILHA ? MAX_PILHA : qtd;
        G.j.bolsa[i].item = item; G.j.bolsa[i].qtd = k; qtd -= k; posto += k;
    }
    return posto;
}
int inv_rem(int item, int qtd) {
    if (inv_cont(item) < qtd) return 0;
    for (int i = SLOTS - 1; i >= 0 && qtd > 0; i--) if (G.j.bolsa[i].item == item) {
        int k = G.j.bolsa[i].qtd < qtd ? G.j.bolsa[i].qtd : qtd;
        G.j.bolsa[i].qtd -= k; qtd -= k;
        if (!G.j.bolsa[i].qtd) G.j.bolsa[i].item = 0;
    }
    return 1;
}

/* ---------- bancada ---------- */
int bancada_pode(const Receita *r) {
    for (int k = 0; k < 3; k++) if (r->ing[k] && inv_cont(r->ing[k]) < r->qtd[k]) return 0;
    return 1;
}
int bancada_entradas(int *ids) {
    int n = 0;
    if (G.bancada < MAX_BANCADA) ids[n++] = -1;
    for (int i = 0; i < N_RECEITAS; i++) if (RECEITAS[i].nivel <= G.bancada) ids[n++] = i;
    return n;
}
static void gasta(const Receita *r) { for (int k = 0; k < 3; k++) if (r->ing[k]) inv_rem(r->ing[k], r->qtd[k]); }
static void devolve(const Receita *r) { for (int k = 0; k < 3; k++) if (r->ing[k]) inv_add(r->ing[k], r->qtd[k]); }

static void bancada_ok(int id) {
    if (id == -1) {
        const Receita *r = &MELHORIA[G.bancada + 1];
        if (!bancada_pode(r)) { msg("FALTAM MATERIAIS"); return; }
        gasta(r); G.bancada++;
        snprintf(G.msg, sizeof(G.msg), "BANCADA NIVEL %d!", G.bancada); G.msgT = 3.0f;
        return;
    }
    const Receita *r = &RECEITAS[id];
    if (!bancada_pode(r)) { msg("FALTAM MATERIAIS"); return; }
    gasta(r);
    if (inv_add(r->saida, 1) < 1) { devolve(r); msg("BOLSA CHEIA"); return; }
    G.fabricados[r->saida]++;
    if (r->saida == I_CANTEIRO) { inv_rem(I_CANTEIRO, 1); msg("CANTEIRO COLOCADO"); return; }
    snprintf(G.msg, sizeof(G.msg), "FABRICOU %s", ITEM_NOME[r->saida]); G.msgT = 3.0f;
}

/* ---------- mundo ---------- */
int mundo_livre(f32 x, f32 z, f32 folga) {
    for (int i = 0; i < N_ARVORES; i++) {
        f32 dx = x - G.arv[i].x, dz = z - G.arv[i].z;
        if (dx * dx + dz * dz < (G.arv[i].r + folga) * (G.arv[i].r + folga)) return 0;
    }
    f32 bx = x - BANCADA_X, bz = z - BANCADA_Z;
    return bx * bx + bz * bz > (1.0f + folga) * (1.0f + folga);
}

void jogo_init(void) {
    memset(&G, 0, sizeof(G));
    seed = 12345;
    G.j.x = 0; G.j.z = 3.5f; G.j.yaw = PI_F; G.j.vida = 100; G.j.fome = 100;
    G.f.nivel = 1; G.f.comb = 40;
    G.bancada = 1;
    G.t = DIA_SEG * 0.20f;
    G.dia = 1;
    for (int i = 0; i < N_ARVORES; i++) {
        G.arv[i].x = 400; G.arv[i].z = 400;
        for (int tent = 0; tent < 40; tent++) {
            f32 a = rnd() * 2 * PI_F, d = 9.0f + rnd() * (MUNDO_METADE * 0.9f - 9.0f);
            f32 x = d * cosf(a), z = d * sinf(a);
            if (mundo_perto_caverna(x, z, 7.0f)) continue;
            int ok = 1;
            for (int k = 0; k < i; k++) {
                f32 dx = x - G.arv[k].x, dz = z - G.arv[k].z;
                if (dx * dx + dz * dz < 2.6f * 2.6f) { ok = 0; break; }
            }
            if (ok || tent >= 39) { G.arv[i].x = x; G.arv[i].z = z; break; }
        }
        G.arv[i].esc = 0.8f + 0.5f * rnd();
        G.arv[i].r = 0.45f * G.arv[i].esc;
        G.arv[i].hp = ARV_HP;
    }
    for (int i = 0; i < N_COL; i++) {
        Coletavel *c = &G.col[i];
        c->item = i < N_TORAS ? I_TORA : i < N_TORAS + N_BAGAS ? I_BAGA : i < N_TORAS + N_BAGAS + N_SUCATA ? I_SUCATA : I_PEDRA;
        for (int tent = 0; tent < 30; tent++) {
            f32 a = rnd() * 2 * PI_F, d = 4.5f + rnd() * (MUNDO_METADE - 8.0f);
            c->x = d * cosf(a); c->z = d * sinf(a);
            if (mundo_livre(c->x, c->z, 1.2f)) break;
        }
        c->ativo = 1;
    }
    mundo_init();
    ini_init();
}

f32 jogo_restante(int *noite) {
    f32 ciclo = DIA_SEG + NOITE_SEG, fase = fmodf(G.t, ciclo);
    if (fase < DIA_SEG) { if (noite) *noite = 0; return DIA_SEG - fase; }
    if (noite) *noite = 1;
    return ciclo - fase;
}

f32 jogo_luz(void) {
    f32 ciclo = DIA_SEG + NOITE_SEG, fase = fmodf(G.t, ciclo), luz;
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
    for (int i = 0; i < N_COL; i++) {
        if (!G.col[i].ativo) continue;
        f32 dx = G.col[i].x - G.j.x, dz = G.col[i].z - G.j.z, d = dx * dx + dz * dz;
        if (d < md) { md = d; melhor = i; }
    }
    if (melhor >= 0) {
        if (idx) *idx = melhor;
        if (G.col[melhor].item == I_BAGA) return A_COMER;
        return inv_livre(G.col[melhor].item) > 0 ? A_PEGAR : A_BOLSA_CHEIA;
    }
    { int m = mundo_alvo(idx); if (m) return m; }
    f32 d2 = G.j.x * G.j.x + G.j.z * G.j.z;
    if (d2 < 3.0f * 3.0f && inv_cont(I_TORA) > 0) return A_FOGUEIRA;
    f32 bx = G.j.x - BANCADA_X, bz = G.j.z - BANCADA_Z;
    if (bx * bx + bz * bz < 2.6f * 2.6f) return A_BANCADA;
    int arv = -1; md = 1e9f;
    for (int i = 0; i < N_ARVORES; i++) {
        if (G.arv[i].caida) continue;
        f32 dx = G.arv[i].x - G.j.x, dz = G.arv[i].z - G.j.z, d = dx * dx + dz * dz, lim = G.arv[i].r + 1.4f;
        if (d < lim * lim && d < md) { md = d; arv = i; }
    }
    if (arv >= 0) { if (idx) *idx = arv; return A_CORTAR; }
    return A_NADA;
}

static void colide(void) {
    for (int i = 0; i < N_ARVORES; i++) {
        if (G.arv[i].caida) continue;
        f32 dx = G.j.x - G.arv[i].x, dz = G.j.z - G.arv[i].z, m = G.arv[i].r + RAIO_JOGADOR, d2 = dx * dx + dz * dz;
        if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); G.j.x = G.arv[i].x + dx / d * m; G.j.z = G.arv[i].z + dz / d * m; }
    }
    { f32 m = 0.8f + RAIO_JOGADOR, d2 = G.j.x * G.j.x + G.j.z * G.j.z;
      if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); G.j.x = G.j.x / d * m; G.j.z = G.j.z / d * m; } }
    { f32 dx = G.j.x - BANCADA_X, dz = G.j.z - BANCADA_Z, m = 0.9f + RAIO_JOGADOR, d2 = dx * dx + dz * dz;
      if (d2 < m * m && d2 > 0.0001f) { f32 d = sqrtf(d2); G.j.x = BANCADA_X + dx / d * m; G.j.z = BANCADA_Z + dz / d * m; } }
    if (G.j.x > MUNDO_METADE) G.j.x = MUNDO_METADE;
    if (G.j.x < -MUNDO_METADE) G.j.x = -MUNDO_METADE;
    if (G.j.z > MUNDO_METADE) G.j.z = MUNDO_METADE;
    if (G.j.z < -MUNDO_METADE) G.j.z = -MUNDO_METADE;
}

static void menu_update(const Entrada *in) {
    if (in->voltar || in->inv) { G.menu = MENU_NENHUM; return; }
    if (G.menu == MENU_BANCADA) {
        int ids[N_RECEITAS + 1], n = bancada_entradas(ids);
        if (G.sel >= n) G.sel = n - 1;
        if (in->cima) G.sel = (G.sel + n - 1) % n;
        if (in->baixo) G.sel = (G.sel + 1) % n;
        if (in->ok) bancada_ok(ids[G.sel]);
    } else if (G.menu == MENU_BOLSA) {
        if (in->cima && G.sel >= 4) G.sel -= 4;
        if (in->baixo && G.sel < SLOTS - 4) G.sel += 4;
        if (in->esq && G.sel % 4 > 0) G.sel--;
        if (in->dir && G.sel % 4 < 3) G.sel++;
        Espaco *e = &G.j.bolsa[G.sel];
        if (in->ok && e->item == I_CARNE && jogo_fogo_aceso() && G.j.x * G.j.x + G.j.z * G.j.z < 3.5f * 3.5f) {
            inv_rem(I_CARNE, 1); inv_add(I_CARNE_ASSADA, 1); msg("COZINHOU NA FOGUEIRA");
        } else if (in->ok && (e->item == I_BAGA || e->item == I_CARNE || e->item == I_CARNE_ASSADA)) {
            int it = e->item;
            inv_rem(it, 1);
            G.j.fome += it == I_CARNE_ASSADA ? 45.0f : it == I_CARNE ? 20.0f : BAGA_FOME;
            if (G.j.fome > 100) G.j.fome = 100;
            msg(it == I_CARNE_ASSADA ? "COMEU CARNE ASSADA" : it == I_CARNE ? "COMEU CARNE CRUA" : "COMEU BAGAS");
        }
        if (in->descartar && e->item) { e->qtd--; if (!e->qtd) e->item = 0; msg("DESCARTOU 1"); }
    }
}

void jogo_update(f32 dt, const Entrada *in) {
    if (G.morto) { if (in->reiniciar || in->agir) jogo_init(); return; }
    if (G.msgT > 0) G.msgT -= dt;
    if (G.menu) { menu_update(in); return; }   /* o mundo pausa nos menus */
    if (in->inv) { G.menu = MENU_BOLSA; G.sel = 0; return; }

    G.t += dt;
    G.dia = (int)(G.t / (DIA_SEG + NOITE_SEG)) + 1;
    if (!G.sobreviveu && G.t >= META_DIAS_X100 / 100.0f * (DIA_SEG + NOITE_SEG)) {
        G.sobreviveu = 1; snprintf(G.alerta, sizeof(G.alerta), "VOCE SOBREVIVEU AOS 91.75 DIAS!"); G.alertaT = 10.0f;
    }
    if (G.j.golpe > 0) G.j.golpe -= dt;
    if (G.j.inv > 0) G.j.inv -= dt;
    if (G.j.dano > 0) G.j.dano -= dt;
    if (G.j.atqcd > 0) G.j.atqcd -= dt;
    if (G.alertaT > 0) G.alertaT -= dt;

    if (G.f.comb > 0) {
        G.f.comb -= (CONSUMO_BASE + CONSUMO_POR_NIVEL * (G.f.nivel - 1)) * dt;
        if (G.f.comb <= 0) { G.f.comb = 0; msg("A FOGUEIRA APAGOU!"); }
    }
    for (int i = 0; i < N_ARVORES; i++) {
        if (G.arv[i].shake > 0) G.arv[i].shake -= dt;
        if (G.arv[i].caida) { G.arv[i].volta -= dt; if (G.arv[i].volta <= 0) { G.arv[i].caida = 0; G.arv[i].hp = ARV_HP; } }
    }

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

    f32 gasto = 100.0f / FOME_SEG * ((movendo && in->correr) ? FOME_CORRENDO : 1.0f);
    G.j.fome -= gasto * dt;
    if (G.j.fome < 0) G.j.fome = 0;
    f32 d2 = G.j.x * G.j.x + G.j.z * G.j.z, rs = jogo_raio_seguro();
    if (G.j.fome <= 0) G.j.vida -= DANO_FOME * dt;
    else if (jogo_fogo_aceso() && d2 < rs * rs && G.j.vida < 100) { G.j.vida += REGEN_VIDA * dt; if (G.j.vida > 100) G.j.vida = 100; }
    ini_update(dt);
    mundo_update(dt);
    if (in->mapa) G.mapaOn = !G.mapaOn;
    if (G.j.vida <= 0) { G.j.vida = 0; G.morto = 1; return; }

    for (int i = 0; i < N_COL; i++)
        if (!G.col[i].ativo) { G.col[i].volta -= dt; if (G.col[i].volta <= 0) G.col[i].ativo = 1; }

    if (in->agir && ini_perto()) ini_atacar();
    else if (in->agir) {
        int idx = -1, a = jogo_alvo(&idx);
        if (a == A_PEGAR) {
            Coletavel *c = &G.col[idx];
            inv_add(c->item, 1); c->ativo = 0;
            c->volta = c->item == I_TORA ? VOLTA_TORA_SEG : VOLTA_RECURSO_SEG;
            snprintf(G.msg, sizeof(G.msg), "PEGOU %s", ITEM_NOME[c->item]); G.msgT = 2.0f;
        } else if (a == A_BOLSA_CHEIA) msg("BOLSA CHEIA");
        else if (a == A_COMER) {
            G.col[idx].ativo = 0; G.col[idx].volta = VOLTA_BAGA_SEG;
            G.j.fome += BAGA_FOME; if (G.j.fome > 100) G.j.fome = 100; msg("COMEU BAGAS");
        } else if (a == A_FOGUEIRA) {
            inv_rem(I_TORA, 1); G.f.comb += COMB_POR_TORA;
            f32 cap = jogo_cap(G.f.nivel);
            if (G.f.comb >= cap) {
                if (G.f.nivel < MAX_NIVEL) { G.f.nivel++; G.f.comb = 0.4f * jogo_cap(G.f.nivel); snprintf(G.msg, sizeof(G.msg), "FOGUEIRA NIVEL %d!", G.f.nivel); G.msgT = 3.0f; }
                else G.f.comb = cap;
            }
        } else if (a == A_BANCADA) { G.menu = MENU_BANCADA; G.sel = 0; }
        else if (mundo_agir(a, idx)) { }
        else if (a == A_CORTAR) {
            Arvore *t = &G.arv[idx];
            G.j.golpe = 0.25f; t->shake = 0.35f;
            f32 dx = t->x - G.j.x, dz = t->z - G.j.z; G.j.yaw = atan2f(dx, dz);
            if (t->hp > 0) t->hp--;
            if (t->hp == 0) {
                t->caida = 1; t->volta = ARV_VOLTA_SEG;
                int c = inv_add(I_TORA, TORAS_POR_ARVORE);
                if (c < TORAS_POR_ARVORE) msg("BOLSA CHEIA: PERDEU MADEIRA");
                else { snprintf(G.msg, sizeof(G.msg), "DERRUBOU! +%d TORAS", c); G.msgT = 2.5f; }
            }
        }
    }
}
