#!/bin/bash
# Monta a imagem do RetroHub para Raspberry Pi 3/4/5 (64 bits).
# Roda como root numa máquina arm64 (o GitHub faz isso sozinho com ubuntu-24.04-arm).
# Base: Raspberry Pi OS Lite arm64 oficial + RetroHub em tela cheia.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/../app/dist/linux-arm64-unpacked"
OUT="${1:-$PWD/RetroHubPi.img}"
test -x "$APP/retrohub" || { echo "Compile o app antes (electron-builder --linux dir --arm64)."; exit 1; }

W="$(mktemp -d)"; M="$W/mnt"; mkdir -p "$M"
cleanup() { set +e; for d in dev/pts dev proc sys boot/firmware ""; do umount -l "$M/$d" 2>/dev/null; done; [ -n "${LOOP:-}" ] && losetup -d "$LOOP"; }
trap cleanup EXIT

echo "== Baixando o Raspberry Pi OS Lite (64 bits)"
curl -fL --retry 3 -o "$W/base.img.xz" https://downloads.raspberrypi.com/raspios_lite_arm64_latest
xz -d "$W/base.img.xz"
mv "$W/base.img" "$OUT"

echo "== Aumentando a imagem"
truncate -s +3G "$OUT"
LOOP="$(losetup -fP --show "$OUT")"
parted -s "$LOOP" resizepart 2 100%
e2fsck -fy "${LOOP}p2" || true
resize2fs "${LOOP}p2"
mount "${LOOP}p2" "$M"
mount "${LOOP}p1" "$M/boot/firmware"
mount --bind /dev "$M/dev"; mount --bind /dev/pts "$M/dev/pts"; mount -t proc proc "$M/proc"; mount -t sysfs sys "$M/sys"
cp /etc/resolv.conf "$M/etc/resolv.conf.host"
mv -f "$M/etc/resolv.conf" "$M/etc/resolv.conf.orig" 2>/dev/null || true
cp /etc/resolv.conf "$M/etc/resolv.conf"

echo "== Copiando o RetroHub"
rm -rf "$M/opt/retrohub"; mkdir -p "$M/opt"
cp -a "$APP" "$M/opt/retrohub"
# Mesma sessão do RetroHub OS (openbox + atalhos)
mkdir -p "$M/etc/xdg/openbox" "$M/etc/polkit-1/rules.d"
cp "$HERE/../os/config/includes.chroot/etc/xdg/openbox/rc.xml" "$M/etc/xdg/openbox/rc.xml"
cp "$HERE/../os/config/includes.chroot/etc/polkit-1/rules.d/50-retrohub.rules" "$M/etc/polkit-1/rules.d/"
install -m 755 "$HERE/setup.sh" "$M/root/setup.sh"
mkdir -p "$M/root/files"; cp "$HERE/files/"* "$M/root/files/"; cp "$HERE/../os/config/includes.chroot/usr/local/bin/retrohub-update" "$M/root/files/"

echo "== Instalando pacotes e configurando"
chroot "$M" /bin/bash /root/setup.sh
rm -rf "$M/root/setup.sh" "$M/root/files"

echo "== Finalizando"
rm -f "$M/etc/resolv.conf"; mv -f "$M/etc/resolv.conf.orig" "$M/etc/resolv.conf" 2>/dev/null || true
rm -f "$M/etc/resolv.conf.host"
chroot "$M" apt-get clean || true
sync
echo "Imagem pronta: $OUT"
