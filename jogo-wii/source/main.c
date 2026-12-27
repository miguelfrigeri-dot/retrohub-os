/* ((7³+(π)²) x 13 ÷ 100)x2 dias na floresta - passo 1: personagem, fogueira de 6 niveis, dia/noite e HUD.
 * Codigo original. Veja ../docs/PLANEJAMENTO.md */
#include <gccore.h>
#include <wiiuse/wpad.h>
#include <math.h>
#include <stdlib.h>
#include "gfx.h"
#include "game.h"
#include "render.h"

#define PI_F 3.14159265f

#ifdef AUTOPLAY
/* Piloto automatico para testar no Dolphin sem ninguem apertando botoes.
 * Usa as mesmas entradas do jogador (andar, agir, menus). */
static int crafted_bot[I_TOTAL], n_crafted_bot = 0;
static int dwell = 0, feito = 0, mostrouBolsa = 0, golpeT = 0;

static int alvo_coletavel(int item, f32 *ax, f32 *az) {
    int idx = -1; f32 md = 1e9f;
    for (int i = 0; i < N_COL; i++) {
        if (!G.col[i].ativo || G.col[i].item != item) continue;
        f32 dx = G.col[i].x - G.j.x, dz = G.col[i].z - G.j.z, d = dx * dx + dz * dz;
        if (d < md) { md = d; idx = i; }
    }
    if (idx >= 0) { *ax = G.col[idx].x; *az = G.col[idx].z; }
    return idx;
}
static int alvo_arvore(f32 *ax, f32 *az) {
    int idx = -1; f32 md = 1e9f;
    for (int i = 0; i < N_ARVORES; i++) {
        if (G.arv[i].caida) continue;
        f32 dx = G.arv[i].x - G.j.x, dz = G.arv[i].z - G.j.z, d = dx * dx + dz * dz;
        if (d < md) { md = d; idx = i; }
    }
    if (idx >= 0) { *ax = G.arv[idx].x; *az = G.arv[idx].z; }
    return idx;
}
/* qual entrada da bancada o piloto quer (indice na lista do menu), ou -1 */
static int quer_bancada(void) {
    static const int quero[3] = { I_MAPA, I_CANTEIRO, I_BUSSOLA };
    int ids[N_RECEITAS + 1], n = bancada_entradas(ids);
    for (int i = 0; i < n; i++) {
        if (ids[i] == -1) { if (bancada_pode(&MELHORIA[G.bancada + 1])) return i; continue; }
        const Receita *r = &RECEITAS[ids[i]];
        int ok = 0; for (int k = 0; k < 3; k++) if (r->saida == quero[k]) ok = 1;
        if (ok && !crafted_bot[r->saida] && bancada_pode(r)) return i;
    }
    return -1;
}

static int morteT, cookCD = 0, mapaFeito = 0, viagem = 0;
static int combate(Entrada *in) {
    if (G.morto) { in->wx = in->wz = 0; if (++morteT > 1500) { in->agir = 1; morteT = 0; } return 1; }
    morteT = 0;
    int alvo = -1; f32 md = 9.0f;
    for (int i = 0; i < MAX_INI; i++) {
        Inimigo *e = &G.ini[i];
        if (!e->vivo || e->tipo == E_CERVO) continue;
        f32 d = sqrtf((e->x - G.j.x) * (e->x - G.j.x) + (e->z - G.j.z) * (e->z - G.j.z));
        if (d < md) { md = d; alvo = i; }
    }
    if (G.j.vida < 35 && jogo_fogo_aceso() && alvo < 0) {
        f32 d = sqrtf(G.j.x * G.j.x + G.j.z * G.j.z);
        if (d > 2.5f) { in->wx = -G.j.x / d; in->wz = -G.j.z / d; return 1; }
        in->wx = in->wz = 0; return 1;
    }
    if (alvo >= 0) {
        Inimigo *e = &G.ini[alvo];
        f32 dx = e->x - G.j.x, dz = e->z - G.j.z, d = sqrtf(dx * dx + dz * dz) + 0.001f;
        if (d > 1.6f) { in->wx = dx / d; in->wz = dz / d; }
        else { in->wx = in->wz = 0; if (++golpeT % 28 == 0) in->agir = 1; }
        return 1;
    }
    return 0;
}

static void piloto(Entrada *in) {
    if (!G.menu && combate(in)) return;
    if (G.morto) return;
    if (cookCD > 0) cookCD--;
    if (!G.menu) {
        if (!mapaFeito && inv_cont(I_MAPA) > 0) { in->mapa = 1; mapaFeito = 1; }
        f32 jf = sqrtf(G.j.x * G.j.x + G.j.z * G.j.z);
        if (inv_cont(I_CARNE) > 0 && jf < 3.2f && jogo_fogo_aceso() && cookCD <= 0) { in->inv = 1; cookCD = 900; return; }
    }
    if (G.menu) {
        in->wx = in->wz = 0;
        if (G.menu == MENU_BOLSA) {
            int s = -1; for (int k = 0; k < SLOTS; k++) if (G.j.bolsa[k].item == I_CARNE) s = k;
            if (s >= 0 && jogo_fogo_aceso() && G.j.x * G.j.x + G.j.z * G.j.z < 3.5f * 3.5f) {
                if (G.sel / 4 < s / 4) in->baixo = 1; else if (G.sel / 4 > s / 4) in->cima = 1;
                else if (G.sel % 4 < s % 4) in->dir = 1; else if (G.sel % 4 > s % 4) in->esq = 1;
                else in->ok = 1;
                return;
            }
            if (++dwell > 150) { in->voltar = 1; dwell = 0; mostrouBolsa = 1; }
            return;
        }
        int ids[N_RECEITAS + 1], n = bancada_entradas(ids); (void)n;
        int q = quer_bancada();
        if (!feito) {
            if (q < 0) { feito = 1; }
            else if (G.sel < q) in->baixo = 1;
            else if (G.sel > q) in->cima = 1;
            else { in->ok = 1; if (ids[q] != -1) { crafted_bot[RECEITAS[ids[q]].saida] = 1; n_crafted_bot++; } feito = 1; }
            return;
        }
        if (++dwell > 100) { in->voltar = 1; dwell = 0; feito = 0; }
        return;
    }
    dwell = 0; feito = 0;
    f32 ax = 0, az = 0; int modo = 0; /* 1 = chegar perto e agir */
    f32 parar = 1.0f;
    int tora = inv_cont(I_TORA), sucata = inv_cont(I_SUCATA);
    int precisaFogo = (G.f.comb < jogo_cap(G.f.nivel) * 0.6f) || !jogo_fogo_aceso();
    int bancadaPronta = quer_bancada() >= 0;
    int metaSucata = G.bancada < 3 ? MELHORIA[G.bancada + 1].qtd[1] : 6;
    int metaTora = (G.bancada < 3 ? MELHORIA[G.bancada + 1].qtd[0] : 10) + 6;
    if (metaTora > MAX_PILHA * 2) metaTora = MAX_PILHA * 2;

    int noite = 0; f32 rest = jogo_restante(&noite);
    int cv = -1; for (int i = 0; i < N_CAVERNAS; i++) if (G.cv[i].estado != 2 && CAV[i].nivel <= G.f.nivel) { cv = i; break; }
    if (cv >= 0 && G.dia >= 2 && !noite && rest > 70 && G.j.vida >= 90 && G.f.comb > jogo_cap(G.f.nivel) * 0.5f) viagem = 1;
    if (cv < 0 || noite || G.j.vida < 40) viagem = 0;
    int pl = -1; for (int i = 0; i < mundo_canteiros_livres(); i++) if (G.pl[i].estado != 1) pl = i;
    f32 jfog = sqrtf(G.j.x * G.j.x + G.j.z * G.j.z);
    if (noite && !viagem && jfog > 6.0f) { ax = 0; az = 0; modo = 1; parar = 4.0f; }
    else if (G.j.fome < 55 && alvo_coletavel(I_BAGA, &ax, &az) >= 0) { modo = 1; }
    else if (viagem) { ax = CAV[cv].x; az = CAV[cv].z; modo = 1; parar = G.cv[cv].estado == 0 ? 7.0f : 2.0f; if (G.cv[cv].estado == 0 && golpeT > 0) golpeT = 0; }
    else if (precisaFogo && tora > 0) { ax = 0; az = 0; modo = 1; parar = 2.4f; }
    else if (pl >= 0 && !precisaFogo) { ax = G.pl[pl].x; az = G.pl[pl].z; modo = 1; parar = 1.0f; }
    else if (bancadaPronta) { ax = BANCADA_X; az = BANCADA_Z; modo = 1; parar = 2.2f; }
    else if (!mostrouBolsa && G.bancada >= 2 && tora > 0 && !precisaFogo) { in->inv = 1; return; }
    else if (sucata < metaSucata && alvo_coletavel(I_SUCATA, &ax, &az) >= 0) { modo = 1; }
    else if (G.bancada >= 2 && inv_cont(I_PEDRA) < 4 && alvo_coletavel(I_PEDRA, &ax, &az) >= 0) { modo = 1; }
    else if (tora < metaTora && alvo_arvore(&ax, &az) >= 0) { modo = 1; parar = 1.2f; }
    else { ax = BANCADA_X; az = BANCADA_Z; modo = 1; parar = 3.0f; }

    if (modo) {
        f32 dx = ax - G.j.x, dz = az - G.j.z, d = sqrtf(dx * dx + dz * dz);
        if (d > parar) {
            f32 sx = dx / d, sz = dz / d;
            for (int i = 0; i < N_ARVORES; i++) {
                if (G.arv[i].caida) continue;
                f32 tx = G.arv[i].x - G.j.x, tz = G.arv[i].z - G.j.z, td = sqrtf(tx * tx + tz * tz);
                if (td < 2.2f && td > 0.01f && (tx * sx + tz * sz) > 0 && !(fabsf(G.arv[i].x - ax) < 0.1f && fabsf(G.arv[i].z - az) < 0.1f)) { sx += -tz / td * 1.2f * (2.2f - td); sz += tx / td * 1.2f * (2.2f - td); }
            }
            f32 sl = sqrtf(sx * sx + sz * sz); in->wx = sx / sl; in->wz = sz / sl;
        }
        if (d <= parar + 0.4f) { golpeT++; in->agir = (golpeT % 20 == 0) ? 1 : 0; }
    }
}
#endif

int main(void) {
    gfx_init();
#ifdef VISOR
    for (f32 t = 0;; t += 1.0f / 60.0f) { render_visor(t); gfx_frame_end(); }
#endif
    WPAD_Init();
    WPAD_SetDataFormat(WPAD_CHAN_0, WPAD_FMT_BTNS_ACC_IR);
    jogo_init();
    f32 camYaw = PI_F;

    while (1) {
        WPAD_ScanPads();
        u32 down = WPAD_ButtonsDown(0), held = WPAD_ButtonsHeld(0);
        if (down & WPAD_BUTTON_HOME) break;

        Entrada in = {0};
        f32 mx = 0, mz = 0;
        WPADData *w = WPAD_Data(0);
        int nunchuk = (w && w->exp.type == WPAD_EXP_NUNCHUK);
        if (nunchuk) {
            f32 ang = w->exp.nunchuk.js.ang * PI_F / 180.0f, mag = w->exp.nunchuk.js.mag;
            if (mag > 1.0f) mag = 1.0f;
            if (mag > 0.15f) { mx = sinf(ang) * mag; mz = cosf(ang) * mag; }
            if (held & WPAD_NUNCHUK_BUTTON_Z) in.correr = 1;
            if (down & WPAD_NUNCHUK_BUTTON_C) in.agir = 1;
        } else {
            if (held & WPAD_BUTTON_UP) mz += 1.0f;
            if (held & WPAD_BUTTON_DOWN) mz -= 1.0f;
        }
        if (held & WPAD_BUTTON_B) in.correr = 1;
        if (down & WPAD_BUTTON_A) in.agir = 1;
        if (down & WPAD_BUTTON_PLUS) in.reiniciar = 1;
        if (down & WPAD_BUTTON_1) in.inv = 1;
        if (down & WPAD_BUTTON_MINUS) in.mapa = 1;
        if (down & WPAD_BUTTON_2) in.descartar = 1;
        if (down & WPAD_BUTTON_UP) in.cima = 1;
        if (down & WPAD_BUTTON_DOWN) in.baixo = 1;
        if (down & WPAD_BUTTON_LEFT) in.esq = 1;
        if (down & WPAD_BUTTON_RIGHT) in.dir = 1;
        if (down & WPAD_BUTTON_A) in.ok = 1;
        if (down & WPAD_BUTTON_B) in.voltar = 1;
        /* camera: setas esquerda/direita giram (direita = olha para a direita) */
        if (held & WPAD_BUTTON_LEFT) camYaw += 1.8f / 60.0f;
        if (held & WPAD_BUTTON_RIGHT) camYaw -= 1.8f / 60.0f;

        f32 fx = sinf(camYaw), fz = cosf(camYaw);
        in.wx = fx * mz + (-fz) * mx;
        in.wz = fz * mz + fx * mx;

#ifdef AUTOPLAY
        for (int p = 0; p < (G.menu ? 1 : TEMPO_ACELERADO); p++) {
            Entrada bot = {0};
            piloto(&bot);
            jogo_update(1.0f / 60.0f, &bot);
        }
        { /* a camera segue por tras do personagem */
            f32 alvo = G.j.yaw, dif = alvo - camYaw;
            while (dif > PI_F) dif -= 2 * PI_F;
            while (dif < -PI_F) dif += 2 * PI_F;
            camYaw += dif * 0.04f;
        }
#else
        jogo_update(1.0f / 60.0f, &in);
#endif
        render_cena(camYaw);
        render_hud();
        gfx_frame_end();
    }
    return 0;
}
