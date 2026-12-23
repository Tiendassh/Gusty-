# Cami Profile Studio

Mini panel privado, independiente de SillyTavern, para seleccionar una imagen existente o subir una nueva y asignarla al personaje Cami.

## Qué hace
- Escanea `data/avatars` de SillyTavern.
- Muestra una galería móvil de imágenes.
- Permite subir una imagen al endpoint existente `/api/avatars/upload`.
- Al confirmar, actualiza únicamente `workspace.personajes[].avatar` mediante `GET/PUT /api/workspace`.
- Guarda una copia JSON del workspace antes de cada cambio.
- No elimina imágenes, personajes ni conversaciones.
- Protege el panel con una clave privada.

## Instalar en la VPS

```bash
git clone -b cami-profile-studio --single-branch https://github.com/Tiendassh/Gusty-.git /opt/cami-profile-studio-src
cd /opt/cami-profile-studio-src/cami-profile-studio
bash install.sh
```

El instalador crea y activa `cami-profile-studio.service` en el puerto 8787. Muestra una clave privada en pantalla; guardala. No publiques esa clave ni la incluyas en capturas.

Abrir localmente: `http://127.0.0.1:8787`. Después de configurar el túnel, abrir la URL HTTPS correspondiente e ingresar la clave.

## Configuración opcional

- `PORT` (por defecto `8787`)
- `SILLYTAVERN_URL` (por defecto `http://127.0.0.1:8010`)
- `SILLYTAVERN_DATA_DIR` (por defecto `/opt/sillytavern-2/data`)

Node.js 20 o superior. Sin dependencias npm externas.
