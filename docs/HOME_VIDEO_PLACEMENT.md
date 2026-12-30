# Videos de bienvenida

Los identificadores de YouTube se resuelven en [youtube.ts](../src/config/youtube.ts). Las fuentes de respaldo se definen en [home-videos.ts](../src/config/home-videos.ts). Consulta el [inventario de enero](DEMO_ENERO_2027.md) para ver qué falta.

- La bienvenida, la sección «Conoce a los tres filósofos» y el botón de repetición de `/autor` comparten `philosophers`, la animación de Sócrates, Platón y Aristóteles.
- El video `introduction` presenta Parque Cancún y se conserva en `/videos`.
- El documental completo de la sección 4 conserva su identificador `FbRIey3dFwA`.

La bienvenida se abre a los cinco segundos en las páginas públicas, salvo en `/buscar` y `/resources`. La clave `welcomeVideoSeen` incluye el identificador de la animación. El reproductor se desmonta al cerrar o terminar el video. YouTube se carga solo después de pulsar el botón de consentimiento. Con el almacenamiento desactivado, el navegador recuerda la visita solo en memoria.

## Privacidad y alojamiento

El MP4 y su póster residen en el almacén privado autorizado `humanismo-qa-media` (`store_zfh7gHza2Ad98ivf`), conectado exclusivamente al proyecto QA mediante OIDC y el prefijo `QA_MEDIA`. La conexión temporal de desarrollo usada para subir los archivos se retiró después de la carga. No hay videos, credenciales ni tokens en Git.

Cuando falta el identificador, el reproductor usa `/api/qa-media/philosophers` o `/api/qa-media/introduction` y su póster correspondiente. El proxy y la ruta verifican la cookie de QA. La ruta solo admite los identificadores de la introducción y de la sección de filósofos, transmite el contenido sin almacenarlo completo en memoria y conserva las respuestas de rango para reproducción/búsqueda en el video. Las respuestas son privadas y no se almacenan en caché compartida.

Este alojamiento está configurado para QA. Antes de publicar esta configuración en el proyecto principal debe definirse su acceso al video; esta entrega no despliega main.

## Reemplazo de la sección 1 — 2 de noviembre de 2026

Rutas permitidas: `/api/qa-media/philosophers` y `/api/qa-media/philosophers-poster`. Archivos del almacén: `homepage/humanismo-evolutivo-transpersonal-20261102.mp4` y `.jpg`. La introducción a Parque Cancún y el documental conservan sus archivos anteriores.

El cambio se prepara en `dev`; la promoción a staging/QA se realiza cuando el usuario termine de enviar los cambios.

MP4 (80,599,468 bytes) y póster (66,780 bytes) cargados al almacén privado y verificados mediante SHA-256 después de descargarlos. Copias locales en `../VIDEOS SITIO WEB/INTRODUCCION HET/`. El acceso temporal de desarrollo autorizado por el usuario se retiró después de verificar la carga; la conexión conserva únicamente production y preview del proyecto QA. No se desplegó staging/QA.
