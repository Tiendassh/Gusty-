#!/usr/bin/env bash
set -Eeuo pipefail
REPO='https://github.com/Tiendassh/Gusty-.git'
BRANCH='afinidad-nocturna-light-demo'
APP_DIR='/opt/afinidad-nocturna-miniapp'
SERVICE='afinidad-nocturna-miniapp.service'
PORT='8013'
TMP_DIR="$(mktemp -d /opt/afinidad-miniapp-install.XXXXXX)"
BACKUP_DIR="${APP_DIR}.backup.$(date +%Y%m%d-%H%M%S)"
cleanup(){ rm -rf "$TMP_DIR"; }
trap cleanup EXIT
if [[ $EUID -ne 0 ]]; then echo 'ERROR: ejecutá como root (sudo -i).'; exit 1; fi
for cmd in git node npm systemctl curl python3 ss; do command -v "$cmd" >/dev/null 2>&1 || { echo "ERROR: falta $cmd."; exit 1; }; done
NODE_BIN="$(command -v node)"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if (( NODE_MAJOR < 22 )); then echo "ERROR: se necesita Node.js 22+; detectado $(node --version)."; exit 1; fi
if ss -ltnH "sport = :${PORT}" | grep -q .; then echo "ERROR: puerto ${PORT} ocupado; no detengo otro servicio."; ss -ltnp "sport = :${PORT}" || true; exit 1; fi
echo '[1/6] Descargando rama de GitHub...'
git clone --depth 1 --single-branch --branch "$BRANCH" "$REPO" "$TMP_DIR/app"
cd "$TMP_DIR/app"
[[ -f package-lock.json && -f package.json && -f server.ts ]] || { echo 'ERROR: faltan archivos esenciales.'; exit 1; }
echo '[2/6] Instalando dependencias...'
npm ci --no-audit --no-fund
echo '[3/6] Configurando escucha local segura...'
python3 - <<'PY'
from pathlib import Path
p=Path('server.ts'); s=p.read_text(encoding='utf-8')
old='.listen(port, () => {'
new=".listen(port, '127.0.0.1', () => {"
if new not in s:
    if old not in s: raise SystemExit('No se reconoce listen() en server.ts; cancelado.')
    p.write_text(s.replace(old,new,1),encoding='utf-8')
PY
echo '[4/6] Compilando...'
PORT="$PORT" npm run build
if ! id afinidadapp >/dev/null 2>&1; then useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin afinidadapp; fi
if [[ -e "$APP_DIR" ]]; then mv "$APP_DIR" "$BACKUP_DIR"; echo "Respaldo: $BACKUP_DIR"; fi
mv "$TMP_DIR/app" "$APP_DIR"
chown -R afinidadapp:afinidadapp "$APP_DIR"
echo '[5/6] Creando configuración privada y servicio systemd...'
if [[ ! -f /etc/afinidad-nocturna.env ]]; then
  install -m 600 /dev/null /etc/afinidad-nocturna.env
  printf '%s\n' 'TELEGRAM_BOT_TOKEN=' 'TELEGRAM_ALLOWED_USER_ID=' > /etc/afinidad-nocturna.env
fi
chmod 600 /etc/afinidad-nocturna.env
cat > "/etc/systemd/system/$SERVICE" <<UNIT
[Unit]
Description=Afinidad Nocturna Telegram Mini App
After=network-online.target
Wants=network-online.target
[Service]
Type=simple
User=afinidadapp
Group=afinidadapp
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
Environment=PORT=$PORT
EnvironmentFile=-/etc/afinidad-nocturna.env
ExecStart=$NODE_BIN server.ts
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null
systemctl restart "$SERVICE"
echo '[6/6] Verificando respuesta local...'
for i in $(seq 1 20); do
  if curl --silent --show-error --fail --max-time 2 "http://127.0.0.1:${PORT}/" >/dev/null; then
    echo 'OK: Mini App responde en http://127.0.0.1:8013/'
    systemctl --no-pager --full status "$SERVICE" | sed -n '1,12p'
    echo 'Cloudflare debe enrutar app.afinidadnoctutna.xyz a http://127.0.0.1:8013.'
    exit 0
  fi
  sleep 1
done
echo 'ERROR: el servicio no respondió. Registros recientes:'
journalctl -u "$SERVICE" -n 60 --no-pager || true
exit 1
