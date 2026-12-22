#!/bin/bash
# Roda dentro da imagem (chroot).
set -eo pipefail
export DEBIAN_FRONTEND=noninteractive LC_ALL=C

apt-get update
apt-get install -y --no-install-recommends -o Dpkg::Options::=--force-confold \
  xserver-xorg xserver-xorg-input-libinput xinit openbox x11-xserver-utils \
  udisks2 udiskie gvfs pcmanfm exfatprogs ntfs-3g polkitd \
  pipewire-audio wireplumber \
  libgtk-3-0t64 libnss3 libasound2t64 libgbm1 libxss1 libxtst6 libnotify4 libfuse2t64 xdg-utils \
  fonts-dejavu fonts-noto-color-emoji mesa-utils sudo

# Nenhum emulador vem na imagem (igual ao RetroHub OS).

# Usuário "retro", entra sozinho, sem senha (não aceita login remoto sem senha).
id retro >/dev/null 2>&1 || useradd -m -s /bin/bash retro
passwd -d retro
for g in sudo video audio input render plugdev netdev dialout; do getent group $g >/dev/null && usermod -aG $g retro || true; done
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/autologin.conf <<'EOF'
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin retro --noclear %I $TERM
EOF
cat > /home/retro/.bash_profile <<'EOF'
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then exec startx; fi
EOF
echo 'exec /usr/local/bin/retrohub-session' > /home/retro/.xinitrc
chown retro:retro /home/retro/.bash_profile /home/retro/.xinitrc

mkdir -p /etc/xdg/openbox
cat > /etc/xdg/openbox/autostart <<'EOF'
xset s off -dpms &
udiskie --no-tray &
(while true; do /opt/retrohub/retrohub; sleep 2; done) &
EOF
cat > /usr/local/bin/retrohub-session <<'EOF'
#!/bin/sh
exec openbox-session
EOF
chmod 755 /usr/local/bin/retrohub-session
chown -R root:root /opt/retrohub
chmod 4755 /opt/retrohub/chrome-sandbox

# Sem assistente de primeiro uso (o sistema já nasce com o usuário pronto)
rm -f /etc/xdg/autostart/piwiz.desktop /etc/xdg/autostart/*wizard* 2>/dev/null || true
touch /etc/cloud/cloud-init.disabled 2>/dev/null || true
systemctl mask userconfig.service cloud-init.service cloud-init-local.service cloud-config.service cloud-final.service 2>/dev/null || true
rm -f /boot/firmware/userconf.txt /boot/firmware/userconf 2>/dev/null || true

# Idioma, teclado, hora e nome
echo retrohub > /etc/hostname
sed -i 's/127.0.1.1.*/127.0.1.1\tretrohub/' /etc/hosts
sed -i 's/^# *pt_BR.UTF-8/pt_BR.UTF-8/' /etc/locale.gen && locale-gen || true
echo 'LANG=pt_BR.UTF-8' > /etc/default/locale
sed -i 's/^XKBLAYOUT=.*/XKBLAYOUT="br"/' /etc/default/keyboard || true
ln -sf /usr/share/zoneinfo/America/Sao_Paulo /etc/localtime
systemctl set-default multi-user.target

# ---- Tela LCD pequena, toque, terminal e atualização ----
apt-get install -y --no-install-recommends -o Dpkg::Options::=--force-confold xserver-xorg-video-fbdev xinput xterm
touch /etc/retrohub-os /etc/retrohub-pi
echo "RetroHub Raspberry Pi" > /etc/retrohub-pi
install -m 755 /root/files/retrohub-display-gen /usr/local/bin/retrohub-display-gen
install -m 755 /root/files/retrohub-rotate /usr/local/bin/retrohub-rotate
install -m 644 /root/files/retrohub-display.service /etc/systemd/system/retrohub-display.service
systemctl enable retrohub-display.service
install -m 755 /root/files/retrohub-update /usr/local/bin/retrohub-update
echo '%sudo ALL=(root) NOPASSWD: /usr/local/bin/retrohub-update, /usr/local/bin/retrohub-display-gen' > /etc/sudoers.d/retrohub
chmod 440 /etc/sudoers.d/retrohub
mkdir -p /var/lib/retrohub && chown retro:retro /var/lib/retrohub
cp /root/files/retrohub-tela.txt /root/files/retrohub-tela.conf /boot/firmware/
grep -q '^include retrohub-tela.txt' /boot/firmware/config.txt || printf '\n# Tela LCD (edite retrohub-tela.txt)\ninclude retrohub-tela.txt\n' >> /boot/firmware/config.txt
sed -i 's/^dtoverlay=vc4-kms-v3d/dtoverlay=vc4-kms-v3d,cma-128/' /boot/firmware/config.txt || true
# Lista as telas que este kernel conhece (para conferência no log da montagem)
echo "== Overlays de tela disponíveis:"; ls /boot/firmware/overlays | grep -Ei 'waveshare|piscreen|tft|ili9|st77|ads7846|xpt2046|goodix|ft5|mipi|tinylcd|adafruit|pitft|hy28|fbtft|rpi-display|dpi|spi.*lcd' || echo "(nenhum)"
# Sessão: ajusta o toque e reabre o RetroHub se ele fechar
sed -i 's#^udiskie --no-tray &#udiskie --no-tray \&\n/usr/local/bin/retrohub-rotate apply \&#' /etc/xdg/openbox/autostart
