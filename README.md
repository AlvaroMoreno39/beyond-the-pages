# Beyond the Pages

Una biblioteca de conocimientos para toda la vida.

El sitio se compila con Python 3.12, Jinja, Markdown y YAML. Un solo proceso valida las fichas, crea páginas HTML enlazables y construye el índice compartido que usan los filtros, el repaso y las estadísticas. Este generador pequeño permite reutilizar los mismos datos en HTML y JavaScript sin instalar Ruby ni extensiones de Jekyll. GitHub Pages solo sirve archivos estáticos. Las fuentes, los iconos y las imágenes están incluidos.

## Publicar desde el navegador

1. Descomprime el ZIP. Crea un repositorio público en GitHub con rama principal `main`. Para la raíz de tu cuenta llámalo `usuario.github.io`. Para una dirección como `https://usuario.github.io/lecturas/` llámalo `lecturas`.
2. Usa **Add file → Upload files** para subir el contenido de la carpeta de código. Comprueba que `build.py`, `config.yml` y `templates/` están en la raíz y confirma con **Commit changes**. Excluye la carpeta generada `_site` y cualquier copia local de tus datos.
3. Comprueba que se haya subido `.github/workflows/pages.yml`. El selector web puede omitir archivos ocultos. En ese caso usa **Add file → Create new file**, escribe esa ruta completa y pega el contenido del archivo incluido en el ZIP.
4. En **Settings → Pages → Build and deployment → Source** elige **GitHub Actions**. En **Actions → Publicar biblioteca → Run workflow** selecciona `main`. El primer intento puede haber arrancado antes de activar Pages. Repite la ejecución tras configurarlo.
5. Abre la URL que aparece al finalizar el trabajo. Cada nuevo cambio en `main` vuelve a generar, comprobar y desplegar el sitio. Si la rama se llama de otra manera, cambia `branches` en el flujo.
6. Si usas un dominio propio, configúralo en Pages con sus registros DNS y activa HTTPS. El flujo obtiene la dirección pública para los metadatos de enlaces compartidos. Las rutas internas siempre son relativas a cada página. No se necesita editar el código al cambiar de dirección.

Para una actualización habitual, abre un archivo en GitHub, pulsa el lápiz, modifica su contenido y confirma el cambio. Para editar varios archivos relacionados juntos puedes pulsar la tecla punto en el repositorio y usar el editor web github.dev. Revisa la pestaña Actions tras confirmar. Un error de compilación deja intacto el despliegue anterior.

## Instalación local opcional

Desde la carpeta del proyecto con Python 3.12:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python build.py
python check.py
python -m http.server 3000 --directory _site
```

En Windows activa el entorno con `.venv\Scripts\Activate.ps1`. Abre http://localhost:3000/. Repite `python build.py` después de editar. La compilación reemplaza el contenido de `_site/`. Si publicas manualmente, define la variable de entorno `SITE_URL` con la URL completa de la raíz pública, incluido el posible subdirectorio, antes de compilar. Sube solo el contenido de `_site/` al alojamiento estático.

## Guía de contenido

| Ruta | Función |
| --- | --- |
| `libros/carnegie.md` | Ficha de ejemplo con sus 30 principios, ejemplos y acciones |
| `plantillas/` | Modelos de ficha y reseña para copiar |
| `reviews/` | Una reseña por libro, con el mismo nombre de archivo |
| `mapas/` | Agrupaciones opcionales de principios en JSON |
| `static/portadas/` | Imágenes locales |
| `config.yml` y `sobre-mi.md` | Categorías y presentación |
| `templates/` | Base, componentes compartidos en ui.html y vistas |
| `static/site.css` y `static/site.js` | Estilos, interacción y preferencias locales |
| `build.py`, `check.py` y `test_browser.py` | Compilación, comprobación de enlaces y pruebas funcionales |

### Añadir un libro sin escribir HTML

Copia el contenido en bruto de `plantillas/libro.md`. Desde **Add file → Create new file** crea por ejemplo `libros/mi-libro.md` y pega el modelo. El identificador debe ser único y estable, con minúsculas sin acentos, números y guiones. Los nombres se usan en las URL y para asociar las notas locales.

- Completa `titulo`, `autor`, `categorias` y `estado`. Usa Pendiente, Leyendo, Pausado, Terminado o Releyendo. Escribe el resumen en Markdown debajo del segundo delimitador de tres guiones.
- Deja vacíos los datos que desconozcas. Usa fechas AAAA-MM-DD, números sin unidades en `paginas` y `leidas`, `progreso` de 0 a 100, `valoracion` de 1 a 10 y `favorito` como true o false. Escribe el idioma de forma consistente. Por ejemplo, Español. La valoración pública se edita en la ficha Markdown.
- Para añadir una enseñanza, cambia `ideas: []` por `ideas:` y elimina el primer carácter # de las líneas de ejemplo correspondientes. Mantén los espacios y duplica el bloque que empieza con un guion para cada elemento. Sigue el mismo procedimiento con `frases`, `capitulos` y `acciones`. En YAML se sangra con espacios. Rodea con comillas los textos que incluyan dos puntos seguidos de espacio, almohadillas o números que deban interpretarse como texto.
- Usa etiquetas idénticas en distintos libros para localizarlos juntos. Pulsa una etiqueta en Enseñanzas para ver las ideas relacionadas. Las categorías de libros se incorporan al catálogo automáticamente. Para crear una categoría vacía, añádela a `config.yml`.
- En frases elige Cita textual, Paráfrasis o Reflexión. Registra página y capítulo solo si los conoces. Comprueba la edición y los derechos antes de reproducir material. Las frases del ejemplo son paráfrasis. La cubierta de Carnegie es una composición tipográfica original, no corresponde a una edición concreta.
- Para hábitos, elige un `id` breve en minúsculas y guiones, distinto para cada acción del libro, y pon el título de la enseñanza en `idea`. Los estados válidos son Pendiente de aplicar, En práctica e Interiorizado.
- Sube una imagen autorizada, preferiblemente WebP vertical con proporción cercana a 2:3, a `static/portadas/`. Escribe solo el nombre con extensión en `portada`. Si lo dejas en blanco se crea una cubierta de texto.
- El campo `repaso` contiene una síntesis breve. Las tarjetas se crean desde las enseñanzas y frases. El botón de cinco minutos inicia una cuenta atrás voluntaria.

### Mapas mentales

Si hay enseñanzas y no hay JSON se agrupan automáticamente. Para elegir ramas crea `mapas/mi-libro.json`. Los números corresponden a la posición en `ideas` empezando por 1. Para un libro con tres ideas:

```json
[
  {"titulo":"Fundamentos","ideas":[1,2],"detalle":"Explora las ideas de partida."},
  {"titulo":"Práctica","ideas":[3]}
]
```

Si reordenas enseñanzas actualiza esos números. Mantén estable el orden de las ramas si has guardado notas por parte en el navegador. El botón central recoge todas las ramas. Pulsa una rama para abrirla y una idea para leer el detalle. Usa los controles de aumento, el porcentaje para restablecer la escala y el desplazamiento táctil. Escape sale de pantalla completa.

### Reseñas

Copia `plantillas/review.md` a `reviews/mi-libro.md` o edita `reviews/carnegie.md`. Escribe la introducción en `intro` y sustituye las preguntas por tu opinión, aprendizajes y recomendación. Completa `fecha`, actualiza la valoración en el libro y cambia `publicada` a true para generar `reviews/mi-libro/`. El borrador local de la ficha sirve para redactar. Copia manualmente al Markdown solo lo que desees publicar.

## Privacidad, copias y estadísticas

**Tanto la web como el repositorio público y su historial son accesibles a otras personas.** Un borrador con publicada en false queda fuera del HTML pero su fuente sigue siendo pública. Usa únicamente contenido de confianza. Nunca incluyas secretos ni notas confidenciales en el repositorio.

Los campos de escritura de la ficha y los hábitos usan localStorage en este navegador y origen. No hay sincronización ni cifrado. Otras webs bajo el mismo origen, incluso otros subdirectorios de Pages, pueden compartir el almacenamiento. El tema y la vista de biblioteca son preferencias independientes. En **Aplicación práctica → Exportar datos** descarga un JSON privado de hábitos, notas y borradores antes de borrar datos, cambiar de dispositivo, dominio o navegador. **Importar datos** lee el archivo y pide confirmación para sustituir el diario local. Conserva una copia anterior. Importar no modifica el repositorio. Usa Git para respaldar el catálogo y conserva el JSON fuera del repositorio.

El total incluye todos los libros. En lectura suma Leyendo y Releyendo. El año de finalización y los autores más leídos usan libros terminados. Las páginas suman solo `leidas` o, en libros terminados sin ese campo, `paginas`. Cada categoría cuenta el libro una vez y la media solo incluye valoraciones públicas disponibles. Las barras se escalan al grupo más numeroso. El seguimiento local prevalece sobre el estado de cada acción. El guion indica información desconocida.

## Verificación y mantenimiento

`python check.py` verifica enlaces internos, archivos, identificadores y destinos dentro de la compilación. Se ejecuta en cada despliegue. Para reproducir las pruebas de interacción desde la raíz del proyecto:

```sh
python -m pip install playwright
python -m playwright install chromium
python test_browser.py
```

La prueba usa Chromium del sistema si está disponible. Ejecuta una compilación temporal con un segundo libro y una reseña de prueba en un subdirectorio. Comprueba navegación, filtros, búsqueda, copia, mapas, preferencias, hábitos, exportación e importación, repaso y desbordamiento en tres anchos. No modifica la biblioteca publicada. Tras actualizar dependencias repite ambas verificaciones. Para diagnosticar un fallo en Actions comprueba primero las sangrías YAML, identificadores, fechas, rutas de imágenes y referencias numéricas del mapa.

Las fuentes DM Sans y Newsreader y los iconos Lucide se distribuyen con sus licencias en `static/LICENSE-*`. La ilustración de inicio se generó para este proyecto.
