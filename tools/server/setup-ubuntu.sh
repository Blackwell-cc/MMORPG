#!/usr/bin/env bash
# (G17.61 แชมป์ 31 ธ.ค. 2026) เตรียมเครื่องเช่า Ubuntu 24.04 ครั้งแรก · รันด้วย root ครั้งเดียว (รันซ้ำได้)
#   bash setup-ubuntu.sh          Node + ผู้ใช้ upclass + โฟลเดอร์ + ไฟร์วอลล์ (เปิดแค่ SSH)
#   bash setup-ubuntu.sh --web    เพิ่ม Caddy และเปิด 80/443 (ทำหลังมีชื่อเว็บ)
# ไม่มีรหัสผ่าน รหัสเชิญ หรือชื่อเว็บในไฟล์นี้ · ไฟล์ค่าตั้งของเกมวางเองที่ /srv/upclass/account.env (สิทธิ์ 600)
set -euo pipefail
NODE_VERSION=24.24.0
HOME_DIR=/srv/upclass

[ "$(id -u)" = 0 ] || { echo "ต้องรันด้วย root"; exit 1; }
[ "$(uname -m)" = x86_64 ] || { echo "รองรับเฉพาะ x86_64"; exit 1; }
export DEBIAN_FRONTEND=noninteractive

apt-get update -q
apt-get upgrade -yq
apt-get install -yq git curl ca-certificates xz-utils iproute2 ufw fail2ban unattended-upgrades
timedatectl set-timezone Asia/Bangkok

if [ "$(node --version 2>/dev/null || true)" != "v$NODE_VERSION" ]; then
  work=$(mktemp -d)
  name="node-v$NODE_VERSION-linux-x64.tar.xz"
  curl -fsSL -o "$work/$name" "https://nodejs.org/dist/v$NODE_VERSION/$name"
  curl -fsSL -o "$work/SHASUMS256.txt" "https://nodejs.org/dist/v$NODE_VERSION/SHASUMS256.txt"
  (cd "$work" && grep " $name\$" SHASUMS256.txt | sha256sum -c -)
  tar -xJf "$work/$name" -C /usr/local --strip-components=1 --no-same-owner
  rm -rf "$work"
fi

id upclass >/dev/null 2>&1 || useradd --create-home --shell /bin/bash upclass
install -d -m 750 -o upclass -g upclass "$HOME_DIR" "$HOME_DIR"/{releases,save,backups,logs,tmp,bin}
loginctl enable-linger upclass

# เข้าเครื่องด้วยกุญแจเท่านั้น: ปิดรหัสผ่านต่อเมื่อมีกุญแจของ root อยู่แล้วจริง
if [ -s /root/.ssh/authorized_keys ]; then
  install -d -m 700 -o upclass -g upclass /home/upclass/.ssh
  install -m 600 -o upclass -g upclass /root/.ssh/authorized_keys /home/upclass/.ssh/authorized_keys
  printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\n' > /etc/ssh/sshd_config.d/00-upclass.conf
  sshd -t
  systemctl reload ssh
else
  echo "เตือน: ยังไม่มีกุญแจ SSH ของ root จึงยังไม่ปิดการเข้าด้วยรหัสผ่าน"
fi

# หน่วยความจำสำรอง 2 GB: ตอน build หน้าเกมกินหน่วยความจำมากกว่าตอนเปิดเกม
if ! swapon --show --noheadings | grep -q .; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
if [ "${1:-}" = --web ]; then
  apt-get install -yq caddy
  ufw allow 80/tcp
  ufw allow 443/tcp
fi
ufw --force enable
systemctl enable --now fail2ban unattended-upgrades

echo "เสร็จ: node $(node --version) · ว่าง $(df -h --output=avail / | tail -1 | tr -d ' ') · หน่วยความจำ $(free -h | awk '/^Mem/{print $2}')"
ufw status
