#!/bin/bash
# Monta a ISO do RetroHub OS. Roda como root num Debian 13 (o GitHub faz isso sozinho).
set -euo pipefail
cd "$(dirname "$0")"
test -x ../app/dist/linux-unpacked/retrohub || { echo "Compile o app antes (electron-builder --linux dir)."; exit 1; }

rm -rf config/includes.chroot/opt
mkdir -p config/includes.chroot/opt
cp -a ../app/dist/linux-unpacked config/includes.chroot/opt/retrohub

lb config \
  --distribution trixie \
  --architectures amd64 \
  --archive-areas "main contrib non-free non-free-firmware" \
  --binary-images iso-hybrid \
  --debian-installer none \
  --iso-volume "RETROHUB_OS" \
  --bootappend-live "boot=live components quiet splash modprobe.blacklist=pcspkr snd_pcsp.enable=0 username=retro hostname=retrohub locales=pt_BR.UTF-8 keyboard-layouts=br timezone=America/Sao_Paulo"
lb build
