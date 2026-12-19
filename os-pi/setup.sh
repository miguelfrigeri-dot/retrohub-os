#!/bin/bash
# Roda dentro da imagem (chroot).
set -eo pipefail
export DEBIAN_FRONTEND=noninteractive LC_ALL=C

apt-get update
apt-get install -y --no-install-recommends \
  xserver-xorg xserver-xorg-input-libinput xinit openbox x11-xserver-utils \
  udisks2 udiskie gvfs pcmanfm exfatprogs ntfs-3g polkitd \
  pipewire-audio wireplumber \
  libgtk-3-0t64 libnss3 libasound2t64 libgbm1 libxss1 libxtst6 libnotify4 libfuse2t64 xdg-utils \
  fonts-dejavu fonts-noto-color-emoji mesa-utils sudo

# Emuladores: cada um separado, para um que não exista nesta arquitetura não derrubar o resto.
for p in nestopia mednafen mupen64plus-ui-console mupen64plus-video-rice mupen64plus-audio-sdl \
         mupen64plus-input-sdl mupen64plus-rsp-hle mgba-qt dolphin-emu; do
  apt-get install -y --no-install-recommends "$p" || echo "AVISO: $p não está disponível para o Raspberry Pi"
done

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
