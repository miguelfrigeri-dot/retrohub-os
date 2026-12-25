/* π² dias na floresta - passo 1: personagem, fogueira de 6 niveis, dia/noite e HUD.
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
/* Piloto automatico para testar no Dolphin sem ninguem apertando botoes:
 * pega madeira, poe na fogueira, come bagas quando precisa. */
static void piloto(Entrada *in) {
    f32 alvoX = 0, alvoZ = 0; int quer = 0; /* quer: 1 = coletavel, 2 = fogueira */
    int precisaFogo = (G.f.nivel < MAX_NIVEL) || G.f.comb < jogo_cap(G.f.nivel) * 0.7f;
    int idx = -1; f32 md = 1e9f;
    int procura = -1; /* tipo desejado */
    if (G.j.fome < 55) procura = 1;
    else if (G.j.madeira < 3 && precisaFogo) procura = 0;
    if (procura >= 0) {
        for (int i = 0; i < N_TORAS + N_BAGAS; i++) {
            if (!G.col[i].ativo || G.col[i].tipo != procura) continue;
            f32 dx = G.col[i].x - G.j.x, dz = G.col[i].z - G.j.z, d = dx * dx + dz * dz;
            if (d < md) { md = d; idx = i; }
        }
        if (idx >= 0) { alvoX = G.col[idx].x; alvoZ = G.col[idx].z; quer = 1; }
    }
    if (!quer) { alvoX = 0; alvoZ = 0; quer = 2; }
    f32 dx = alvoX - G.j.x, dz = alvoZ - G.j.z, d = sqrtf(dx * dx + dz * dz);
    f32 parar = (quer == 1) ? 1.0f : 2.4f;
    if (d > parar) {
        /* desvia de arvores com um empurrao lateral simples */
        f32 sx = dx / d, sz = dz / d;
        for (int i = 0; i < N_ARVORES; i++) {
            f32 ax = G.arv[i].x - G.j.x, az = G.arv[i].z - G.j.z, ad = sqrtf(ax * ax + az * az);
            if (ad < 2.2f && ad > 0.01f && (ax * sx + az * sz) > 0) { sx += -az / ad * 1.2f * (2.2f - ad); sz += ax / ad * 1.2f * (2.2f - ad); }
        }
        f32 sl = sqrtf(sx * sx + sz * sz); in->wx = sx / sl; in->wz = sz / sl;
    }
    in->agir = (d <= parar + 0.3f && ((int)(G.t * 4) & 1)) ? 1 : 0;
}
#endif

int main(void) {
    gfx_init();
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
        /* camera: setas esquerda/direita giram (direita = olha para a direita) */
        if (held & WPAD_BUTTON_LEFT) camYaw += 1.8f / 60.0f;
        if (held & WPAD_BUTTON_RIGHT) camYaw -= 1.8f / 60.0f;

        f32 fx = sinf(camYaw), fz = cosf(camYaw);
        in.wx = fx * mz + (-fz) * mx;
        in.wz = fz * mz + fx * mx;

#ifdef AUTOPLAY
        for (int p = 0; p < TEMPO_ACELERADO; p++) {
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
