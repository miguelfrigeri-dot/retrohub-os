#!/bin/bash
# Monta a ISO leve de 32 bits. Roda como root num Debian 12 (o GitHub faz isso sozinho).
set -euo pipefail
cd "$(dirname "$0")"
lb config \
  --distribution bookworm \
  --architectures i386 \
  --linux-flavours 686 \
  --archive-areas "main contrib non-free non-free-firmware" \
  --binary-images iso-hybrid \
  --debian-installer none \
  --iso-volume "RETROHUB_LEVE" \
  --bootappend-live "boot=live components quiet modprobe.blacklist=pcspkr snd_pcsp.enable=0 username=retro hostname=retrohub locales=pt_BR.UTF-8 keyboard-layouts=br timezone=America/Sao_Paulo"
lb build
