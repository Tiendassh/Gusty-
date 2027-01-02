# Universo Cami — base funcional

## Estado de esta etapa

Esta rama agrega una primera ruta independiente en `/universo-cami` dentro del repositorio `Tiendassh/Gusty-`. No modifica la ruta principal ni la aplicación existente y no se despliega automáticamente.

## Secciones

- **Inicio:** banner grande reservado para el retrato de Cami, accesos rápidos y resumen del espacio.
- **Galería:** estructura preparada para consumir la galería privada existente en la VPS.
- **Recuerdos:** compositor de notas de demostración; en esta etapa el estado vive sólo en memoria del navegador.
- **Cami:** interfaz de conversación de demostración; no envía mensajes a IA ni a Telegram.
- **Ajustes:** resumen de la identidad visual y recordatorio de los controles de seguridad pendientes.
- **Favoritos:** filtro/entrada prevista dentro de Galería.
- **Conversación:** entrada dentro de Cami.

## Identidad visual acordada

- Fondo: noche violeta con estrellas y nebulosa.
- Botones: violeta intenso con resplandor.
- Íconos: lineales, finos y plateados.
- Navegación inferior: cinco accesos (Inicio, Galería, Recuerdos, Cami, Ajustes).
- Banner: grande, con fotografía realista de referencia pendiente de incorporar desde la galería ya alojada en la VPS.

## Integración pendiente

1. Confirmar el dominio y los hostnames definitivos.
2. Implementar autenticación privada y autorización por usuario.
3. Crear API de galería de sólo lectura inicialmente, apuntando a `/opt/afinidad-nocturna/gallery`; no exponer el directorio ni rutas de archivos directamente.
4. Validar tipo, tamaño y contenido de cada archivo y entregar imágenes mediante endpoint autenticado.
5. Conectar recuerdos a almacenamiento persistente con controles de acceso.
6. Conectar la conversación con el servicio de IA elegido, sin exponer claves al cliente.
7. Preparar manifiesto de Telegram Mini App y validar origen HTTPS.
8. Agregar pruebas de build, autorización y acceso a archivos antes de cualquier despliegue.

## Privacidad y límites actuales

- El repositorio actual es público; no subir fotos privadas, tokens, contraseñas, identificadores personales ni datos reales.
- No se incorporan imágenes de la galería a Git.
- La interfaz de esta rama es una base visual navegable, no un servicio autenticado.
- Las notas y mensajes de prueba no persisten al recargar y no se envían a ningún servicio.
- No fusionar ni desplegar hasta revisar la arquitectura de la aplicación existente y aprobar el plan de seguridad.
