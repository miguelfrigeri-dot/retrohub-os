#include "skin.h"
#include "gfx.h"
#include <malloc.h>
#include <string.h>
#include <math.h>

#define MAXV 2200
#define MAXT 3600
#define POOL 24
typedef struct { f32 x, y, z; } V3;

static const V3 J[N_OSSOS] = {
    {0, 0.80f, 0}, {0, 0.88f, 0}, {0, 1.46f, 0},
    {-0.23f, 1.38f, 0}, {-0.25f, 1.08f, 0}, {0.23f, 1.38f, 0}, {0.25f, 1.08f, 0},
    {-0.10f, 0.80f, 0}, {-0.10f, 0.44f, 0}, {-0.10f, 0.08f, 0},
    {0.10f, 0.80f, 0}, {0.10f, 0.44f, 0}, {0.10f, 0.08f, 0},
};
static const int PAI[N_OSSOS] = { -1, B_PELVE, B_COLUNA, B_COLUNA, B_BRACO_E, B_COLUNA, B_BRACO_D,
                                  B_PELVE, B_COXA_E, B_CANELA_E, B_PELVE, B_COXA_D, B_CANELA_D };

static int nv, nt;
static f32 P0[MAXV][3], N0[MAXV][3];
static u8 cls[MAXV], bA[MAXV], bB[MAXV];
static f32 wB[MAXV];
static u16 idx[MAXT][3];
static f32 *bufP[POOL], *bufN[POOL];
static u32 *bufC[POOL];
static int usado;

static V3 v3(f32 x, f32 y, f32 z) { V3 v = { x, y, z }; return v; }
static V3 sub(V3 a, V3 b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static V3 cross(V3 a, V3 b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static f32 len(V3 a) { return sqrtf(a.x * a.x + a.y * a.y + a.z * a.z); }
static V3 nrm(V3 a) { f32 l = len(a); if (l < 1e-6f) l = 1; return v3(a.x / l, a.y / l, a.z / l); }
static f32 suave(f32 t) { if (t < 0) t = 0; if (t > 1) t = 1; return t * t * (3 - 2 * t); }

/* tubo com pontas arredondadas, secao eliptica (ru x rv), preso a 'bone' e misturado com vizinhos nas juntas */
static void tubo(V3 a, V3 b, f32 ru0, f32 rv0, f32 ru1, f32 rv1, int bone, int prev, int next, int classe, int lon, int K) {
    V3 ax = sub(b, a); f32 L = len(ax); V3 d = nrm(ax);
    V3 ref = fabsf(d.y) > 0.8f ? v3(0, 0, 1) : v3(0, 1, 0);
    V3 u = nrm(cross(d, ref)), v = cross(d, u);
    int nr = 2 * K + 3; int base = nv;
    f32 r0 = (ru0 + rv0) * 0.5f, r1 = (ru1 + rv1) * 0.5f;
    for (int r = 0; r < nr; r++) {
        f32 s, sc, fr, sn = 0;                              /* posicao no eixo, escala do raio, fracao entre as pontas, componente axial da normal */
        if (r < K) { f32 th = 1.5707963f * (K - r) / K; s = -r0 * sinf(th); sc = cosf(th); fr = 0; sn = -sinf(th); }
        else if (r < K + 3) { int q = r - K; s = L * q * 0.5f; sc = 1; fr = q * 0.5f; }
        else { int q = r - K - 3; f32 th = 1.5707963f * (q + 1) / K; s = L + r1 * sinf(th); sc = cosf(th); fr = 1; sn = sinf(th); }
        f32 ru = (ru0 + (ru1 - ru0) * fr) * sc, rv = (rv0 + (rv1 - rv0) * fr) * sc;
        f32 ruN = ru0 + (ru1 - ru0) * fr, rvN = rv0 + (rv1 - rv0) * fr;
        f32 tt = L > 1e-6f ? s / L : 0; if (tt < 0) tt = 0; if (tt > 1) tt = 1;
        for (int j = 0; j < lon; j++) {
            f32 ph = 6.2831853f * j / lon, c = cosf(ph), sp = sinf(ph);
            if (nv >= MAXV) return;
            P0[nv][0] = a.x + d.x * s + u.x * c * ru + v.x * sp * rv;
            P0[nv][1] = a.y + d.y * s + u.y * c * ru + v.y * sp * rv;
            P0[nv][2] = a.z + d.z * s + u.z * c * ru + v.z * sp * rv;
            V3 rad = nrm(v3(u.x * c / ruN + v.x * sp / rvN, u.y * c / ruN + v.y * sp / rvN, u.z * c / ruN + v.z * sp / rvN));
            f32 cr = sqrtf(fmaxf(0.0f, 1.0f - sn * sn));
            V3 n = nrm(v3(rad.x * cr + d.x * sn, rad.y * cr + d.y * sn, rad.z * cr + d.z * sn));
            N0[nv][0] = n.x; N0[nv][1] = n.y; N0[nv][2] = n.z;
            cls[nv] = (u8)classe; bA[nv] = (u8)bone; bB[nv] = (u8)bone; wB[nv] = 0;
            if (prev >= 0 && tt < 0.3f) { bB[nv] = (u8)prev; wB[nv] = 0.5f * (1.0f - suave(tt / 0.3f)); }
            else if (next >= 0 && tt > 0.7f) { bB[nv] = (u8)next; wB[nv] = 0.5f * suave((tt - 0.7f) / 0.3f); }
            nv++;
        }
    }
    for (int r = 0; r + 1 < nr; r++) for (int j = 0; j < lon; j++) {
        int j2 = (j + 1) % lon;
        u16 p0 = (u16)(base + r * lon + j), p1 = (u16)(base + r * lon + j2), p2 = (u16)(base + (r + 1) * lon + j2), p3 = (u16)(base + (r + 1) * lon + j);
        if (nt + 2 > MAXT) return;
        idx[nt][0] = p0; idx[nt][1] = p1; idx[nt][2] = p2; nt++;
        idx[nt][0] = p0; idx[nt][1] = p2; idx[nt][2] = p3; nt++;
    }
}

void skin_init(void) {
    nv = nt = 0;
    #define T(ax, ay, az, bx, by, bz, ru0, rv0, ru1, rv1, bone, pv, nx, c, lon, K) tubo(v3(ax, ay, az), v3(bx, by, bz), ru0, rv0, ru1, rv1, bone, pv, nx, c, lon, K)
    T(0, 0.72f, 0, 0, 0.86f, 0, 0.185f, 0.12f, 0.18f, 0.115f, B_PELVE, -1, B_COLUNA, C_CALCA, 10, 3);
    T(0, 0.80f, 0, 0, 0.85f, 0, 0.192f, 0.126f, 0.192f, 0.126f, B_PELVE, -1, -1, C_CINTO, 10, 1);
    T(0, 0.88f, 0, 0, 1.36f, 0, 0.17f, 0.11f, 0.22f, 0.135f, B_COLUNA, B_PELVE, B_CABECA, C_JAQUETA, 10, 3);
    T(0, 1.38f, 0, 0, 1.50f, 0, 0.05f, 0.05f, 0.05f, 0.05f, B_CABECA, B_COLUNA, -1, C_PELE, 8, 2);
    T(0, 1.55f, 0, 0, 1.62f, 0, 0.115f, 0.125f, 0.12f, 0.13f, B_CABECA, -1, -1, C_PELE, 12, 4);
    T(0, 1.62f, -0.02f, 0, 1.66f, -0.025f, 0.128f, 0.138f, 0.125f, 0.135f, B_CABECA, -1, -1, C_CABELO, 12, 4);
    T(-0.045f, 1.60f, 0.112f, -0.045f, 1.60f, 0.118f, 0.016f, 0.02f, 0.016f, 0.02f, B_CABECA, -1, -1, C_OLHO, 6, 2);
    T(0.045f, 1.60f, 0.112f, 0.045f, 1.60f, 0.118f, 0.016f, 0.02f, 0.016f, 0.02f, B_CABECA, -1, -1, C_OLHO, 6, 2);
    T(0, 1.565f, 0.12f, 0, 1.565f, 0.128f, 0.022f, 0.022f, 0.022f, 0.022f, B_CABECA, -1, -1, C_PELE, 6, 2);
    T(0, 1.0f, -0.2f, 0, 1.3f, -0.2f, 0.15f, 0.08f, 0.15f, 0.08f, B_COLUNA, -1, -1, C_MOCHILA, 10, 2);
    for (int s = -1; s <= 1; s += 2) {
        int bu = s < 0 ? B_BRACO_E : B_BRACO_D, bf = s < 0 ? B_ANTEBR_E : B_ANTEBR_D;
        int bc = s < 0 ? B_COXA_E : B_COXA_D, bn = s < 0 ? B_CANELA_E : B_CANELA_D, bp = s < 0 ? B_PE_E : B_PE_D;
        T(0.23f * s, 1.38f, 0, 0.25f * s, 1.08f, 0, 0.062f, 0.062f, 0.052f, 0.052f, bu, B_COLUNA, bf, C_JAQUETA, 8, 2);
        T(0.25f * s, 1.08f, 0, 0.26f * s, 0.84f, 0, 0.05f, 0.05f, 0.042f, 0.042f, bf, bu, -1, C_JAQUETA, 8, 2);
        T(0.26f * s, 0.82f, 0, 0.26f * s, 0.78f, 0, 0.045f, 0.05f, 0.045f, 0.05f, bf, -1, -1, C_PELE, 8, 2);
        T(0.10f * s, 0.80f, 0, 0.10f * s, 0.44f, 0, 0.095f, 0.095f, 0.075f, 0.075f, bc, B_PELVE, bn, C_CALCA, 8, 2);
        T(0.10f * s, 0.44f, 0, 0.10f * s, 0.12f, 0, 0.072f, 0.072f, 0.058f, 0.058f, bn, bc, bp, C_CALCA, 8, 2);
        T(0.10f * s, 0.075f, -0.035f, 0.10f * s, 0.075f, 0.10f, 0.062f, 0.06f, 0.055f, 0.05f, bp, -1, -1, C_BOTA, 8, 2);
    }
    #undef T
    for (int i = 0; i < POOL; i++) {
        bufP[i] = memalign(32, (size_t)(nv * 12 + 31) / 32 * 32);
        bufN[i] = memalign(32, (size_t)(nv * 12 + 31) / 32 * 32);
        bufC[i] = memalign(32, (size_t)(nv * 4 + 31) / 32 * 32);
    }
}

void skin_novo_quadro(void) { usado = 0; }
int skin_vertices(void) { return nv; }
int skin_triangulos(void) { return nt; }

static void rotM(Mtx r, f32 rx, f32 ry, f32 rz) {
    Mtx a, b, c, t;
    guVector X = { 1, 0, 0 }, Y = { 0, 1, 0 }, Z = { 0, 0, 1 };
    guMtxRotAxisRad(a, &X, rx); guMtxRotAxisRad(b, &Y, ry); guMtxRotAxisRad(c, &Z, rz);
    guMtxConcat(b, a, t); guMtxConcat(c, t, r);
}

void skin_pose(const Pose *p, Mtx S[N_OSSOS]) {
    for (int i = 0; i < N_OSSOS; i++) {
        Mtx R, t1, t2, tmp, B;
        rotM(R, p->rot[i][0], p->rot[i][1], p->rot[i][2]);
        guMtxTrans(t1, J[i].x, J[i].y, J[i].z);
        guMtxTrans(t2, -J[i].x, -J[i].y, -J[i].z);
        guMtxConcat(R, t2, tmp); guMtxConcat(t1, tmp, B);
        if (PAI[i] < 0) { Mtx up; guMtxTrans(up, 0, p->raiz_y, 0); guMtxConcat(up, B, S[i]); }
        else guMtxConcat(S[PAI[i]], B, S[i]);
    }
}

void skin_desenha(const Mtx S[N_OSSOS], const Cor3 pal[N_CLASSES], f32 escala, f32 k) {
    if (usado >= POOL) return;
    f32 *P = bufP[usado], *N = bufN[usado]; u32 *C = bufC[usado]; usado++;
    u32 col[N_CLASSES];
    for (int i = 0; i < N_CLASSES; i++) {
        f32 r = pal[i].r * k, g = pal[i].g * k, b = pal[i].b * k;
        col[i] = ((u32)(r > 255 ? 255 : r) << 24) | ((u32)(g > 255 ? 255 : g) << 16) | ((u32)(b > 255 ? 255 : b) << 8) | 255u;
    }
    for (int i = 0; i < nv; i++) {
        const f32 (*A)[4] = (const f32 (*)[4])S[bA[i]], (*B)[4] = (const f32 (*)[4])S[bB[i]];
        f32 x = P0[i][0], y = P0[i][1], z = P0[i][2], nx = N0[i][0], ny = N0[i][1], nz = N0[i][2], w = wB[i], v = 1.0f - w;
        f32 px = v * (A[0][0] * x + A[0][1] * y + A[0][2] * z + A[0][3]) + w * (B[0][0] * x + B[0][1] * y + B[0][2] * z + B[0][3]);
        f32 py = v * (A[1][0] * x + A[1][1] * y + A[1][2] * z + A[1][3]) + w * (B[1][0] * x + B[1][1] * y + B[1][2] * z + B[1][3]);
        f32 pz = v * (A[2][0] * x + A[2][1] * y + A[2][2] * z + A[2][3]) + w * (B[2][0] * x + B[2][1] * y + B[2][2] * z + B[2][3]);
        f32 qx = v * (A[0][0] * nx + A[0][1] * ny + A[0][2] * nz) + w * (B[0][0] * nx + B[0][1] * ny + B[0][2] * nz);
        f32 qy = v * (A[1][0] * nx + A[1][1] * ny + A[1][2] * nz) + w * (B[1][0] * nx + B[1][1] * ny + B[1][2] * nz);
        f32 qz = v * (A[2][0] * nx + A[2][1] * ny + A[2][2] * nz) + w * (B[2][0] * nx + B[2][1] * ny + B[2][2] * nz);
        f32 ql = sqrtf(qx * qx + qy * qy + qz * qz); if (ql < 1e-6f) ql = 1; ql = 1.0f / ql;
        P[i * 3] = px * escala; P[i * 3 + 1] = py * escala; P[i * 3 + 2] = pz * escala;
        N[i * 3] = qx * ql; N[i * 3 + 1] = qy * ql; N[i * 3 + 2] = qz * ql;
        C[i] = col[cls[i]];
    }
    DCFlushRange(P, (u32)(nv * 12 + 31) / 32 * 32); DCFlushRange(N, (u32)(nv * 12 + 31) / 32 * 32); DCFlushRange(C, (u32)(nv * 4 + 31) / 32 * 32);
    gfx_modo_skin();
    GX_SetArray(GX_VA_POS, P, 12); GX_SetArray(GX_VA_NRM, N, 12); GX_SetArray(GX_VA_CLR0, C, 4);
    GX_Begin(GX_TRIANGLES, GX_VTXFMT3, (u16)(nt * 3));
    for (int i = 0; i < nt; i++) for (int c = 0; c < 3; c++) { u16 q = idx[i][c]; GX_Position1x16(q); GX_Normal1x16(q); GX_Color1x16(q); }
    GX_End();
    gfx_modo_lit();
}
