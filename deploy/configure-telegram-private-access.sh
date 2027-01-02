#!/usr/bin/env bash
set -Eeuo pipefail
if [[ $EUID -ne 0 ]]; then echo 'Ejecutá como root (sudo -i).'; exit 1; fi
if [[ ! -f /etc/systemd/system/afinidad-nocturna-miniapp.service ]]; then echo 'No encuentro el servicio de Afinidad Nocturna.'; exit 1; fi
printf 'Pegá el token del bot de Telegram (no se mostrará): '
IFS= read -r -s BOT_TOKEN </dev/tty
printf '\nIngresá tu ID numérico de Telegram: '
IFS= read -r ALLOWED_ID </dev/tty
if [[ -z "$BOT_TOKEN" || ! "$ALLOWED_ID" =~ ^[0-9]+$ ]]; then echo 'Datos inválidos; no se modificó la configuración.'; exit 1; fi
umask 077
printf 'TELEGRAM_BOT_TOKEN=%s\nTELEGRAM_ALLOWED_USER_ID=%s\n' "$BOT_TOKEN" "$ALLOWED_ID" > /etc/afinidad-nocturna.env
chmod 600 /etc/afinidad-nocturna.env
systemctl restart afinidad-nocturna-miniapp.service
sleep 2
if systemctl is-active --quiet afinidad-nocturna-miniapp.service; then
  echo 'OK: credenciales privadas configuradas y servicio reiniciado.'
  echo 'El token quedó guardado únicamente en /etc/afinidad-nocturna.env (permisos 600).'
else
  echo 'ERROR: el servicio no quedó activo. Revisá: journalctl -u afinidad-nocturna-miniapp -n 60 --no-pager'
  exit 1
fi
