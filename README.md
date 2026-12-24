# Beyond the Pages

[Abrir Beyond the Pages](https://alvaromoreno39.github.io/beyond-the-pages/)

Una biblioteca de conocimientos para toda la vida. El sitio es de consulta. Las fichas, reseñas y propuestas de aplicación se editan únicamente en los archivos del repositorio. El tema se guarda en el navegador. Los filtros, la vista de la biblioteca y la tarjeta de repaso se conservan en la entrada del historial para que puedas volver atrás.

## Recuperar notas de la versión anterior

Si utilizaste la primera versión, tus apuntes y hábitos permanecen en el almacenamiento local de aquel dispositivo y perfil mientras no hayas borrado los datos. Esta versión no lee ni modifica la clave antigua. Para recuperarlos abre en ese mismo navegador la dirección original de la web. En Chrome o Edge abre las herramientas de desarrollador, entra en **Aplicación → Almacenamiento local** y selecciona el origen de la web. En Firefox usa **Almacenamiento → Almacenamiento local**. Busca la clave `btp.journal.v1`, copia el valor completo y guárdalo de forma privada como texto JSON. No hace falta ejecutar código. Conserva también cualquier copia que hayas descargado con la versión anterior. Si utilizaste un móvil, usa las herramientas de inspección remota del navegador de ese dispositivo.

**No subas tus notas privadas al repositorio.** La web, el código, los borradores y el historial de Git son públicos.


El sitio se compila con Python 3.12, Jinja, Markdown, YAML y Pillow. La compilación reserva el espacio de las portadas y genera una versión de 480 píxeles de la ilustración para móviles. Un solo proceso valida las fichas, crea páginas HTML enlazables y construye el índice compartido que usan los filtros, el repaso y las estadísticas. Este generador pequeño permite reutilizar los mismos datos en HTML y JavaScript sin instalar Ruby ni extensiones de Jekyll. GitHub Pages solo sirve archivos estáticos. Las fuentes, los iconos y las imágenes están incluidos.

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
| `libros/*.md` | Metadatos YAML, ideas, frases, aplicaciones y resumen en Markdown |
| `plantillas/` | Modelos de ficha y reseña para copiar |
| `reviews/` | Una reseña por libro, con el mismo nombre de archivo |
| `mapas/` | Agrupaciones opcionales de principios en JSON |
| `static/portadas/` | Miniaturas locales |
| `sobre-mi.md` | Presentación |
| `templates/` | Base, componentes compartidos en ui.html y vistas |
| `static/site.css` | Colores de los dos temas, componentes, adaptación móvil y movimiento |
| `static/site.js` y `static/map.js` | Búsqueda, filtros, repaso y mapas |
| `build.py`, `check.py`, `test_browser.py` y `test_layout.py` | Compilación, comprobación de enlaces y pruebas funcionales |

### Añadir un libro desde GitHub

Abre [la plantilla](plantillas/libro.md) en modo **Raw** y copia el contenido. Usa **Add file → Create new file** para crear por ejemplo `libros/mi-libro.md`. Elige un nombre estable con minúsculas sin acentos, números y guiones. Ese nombre identifica la URL y vincula la ficha con el mapa y la reseña.

1. Completa `titulo`, `autor` y `categorias`. Las categorías se generan desde las fichas. Para ordenar los libros puedes dar a `orden` un número. Los seis primeros aparecen en Inicio. Escribe el resumen en Markdown debajo del segundo delimitador de tres guiones.
2. Deja en blanco lo que desconozcas. Los estados opcionales son Pendiente, Leyendo, Pausado, Terminado y Releyendo. Usa AAAA-MM-DD para las fechas de lectura y una cifra entre 0 y 5 en pasos de media estrella para `valoracion`. Las estadísticas por año requieren Terminado y `fin`. Cada categoría cuenta las fichas que la incluyen.
3. Para añadir ideas cambia `ideas: []` por `ideas:` y elimina el primer carácter # de las líneas de ejemplo de ese bloque. Conserva los espacios y duplica la parte que empieza con un guion para cada elemento. Sigue el mismo procedimiento para capítulos, frases y acciones. En YAML usa espacios y entrecomilla textos con dos puntos seguidos de espacio, almohadillas o números que se deban interpretar como texto.
4. Utiliza etiquetas comunes como empatía o atención para relacionar enseñanzas. En frases elige Cita textual, Paráfrasis o Reflexión. Registra página y capítulo solo si los conoces. El campo opcional `relacionada` puede indicar el título exacto de una idea del libro para mostrar su ejemplo durante el repaso. Cada aplicación necesita un identificador breve y único dentro del libro, como `escuchar`. El campo `repaso` contiene una síntesis breve.
5. Sube una imagen autorizada a `static/portadas/` y escribe su nombre con extensión en `portada`. Se recomienda una miniatura WebP vertical de unos 300 píxeles de ancho. Si no hay imagen se crea una cubierta tipográfica. Para enlazar la referencia bibliográfica completa `editorial`, `isbn` y `fuente` con la URL de la edición.
6. Confirma los cambios. La ficha y sus enlaces se generan en el siguiente despliegue. Conserva el orden de las ideas y frases cuando sea posible para mantener los enlaces a fragmentos ya compartidos.

### Mapas mentales

Si existen enseñanzas y no hay JSON se agrupan automáticamente. Para elegir ramas crea `mapas/mi-libro.json`. Los números corresponden a la posición en `ideas` empezando por 1. Para un libro con tres ideas:

```json
[
  {"titulo":"Fundamentos","ideas":[1,2],"detalle":"Explora las ideas de partida."},
  {"titulo":"Práctica","ideas":[3],"detalle":"Una propuesta cotidiana."}
]
```

Cada número debe aparecer exactamente una vez. Al reordenar enseñanzas actualiza esas referencias. Cada rama se puede desplegar. El nodo central recoge todas las ramas. En el mapa y en el esquema, pulsa el título de una enseñanza o la frase asociada para abrir directamente el fragmento en la ficha. Al abrir una rama en el mapa aparece una vista previa con un ejemplo. Pasa el puntero o el foco de teclado por otro enlace para ver su contenido. El esquema se abre por defecto en móviles. Los enlaces funcionan también a pantalla completa.

### Reseñas y consulta

Copia `plantillas/review.md` a `reviews/mi-libro.md` o edita una plantilla existente. Escribe la introducción en `intro` y sustituye las preguntas por tu opinión, aprendizajes y recomendación. Completa `fecha`, actualiza la valoración en el libro y cambia `publicada` a true para generar `reviews/mi-libro/`. Con false el borrador sigue visible en el repositorio público, aunque se excluye del sitio.

La nota se guarda una sola vez en la ficha del libro. Escribe el número de estrellas en `valoracion` con punto decimal, por ejemplo `valoracion: 2.5`. Deja el campo vacío para omitir la valoración. La compilación comprueba que las estrellas sean enteras o medias y genera una descripción para lectores de pantalla. Si reutilizas fichas antiguas con notas sobre diez, divide la nota entre dos y elige una media estrella válida antes de publicar.

En la reseña, `fecha` es el día de publicación. Para dar una primera impresión antes de terminar, usa `en_curso: true` y deja la nota del libro en blanco si prefieres decidirla más adelante.

En Enseñanzas y Repaso puedes elegir directamente un libro o acotar la lista por categoría. Al elegir un libro se oculta la categoría y se muestran sus capítulos. En «Capítulos», marca uno o varios y pulsa «Aplicar». Se muestran las entradas de cualquiera de los capítulos elegidos, agrupados en el selector por las partes de la edición. La selección se mantiene al cambiar de pestaña y se borra al cambiar de libro. Para ver de nuevo todos los capítulos del libro, pulsa «Quitar selección» y luego «Ver todos». Cerrar el selector o pulsar Escape descarta los cambios pendientes. La primera opción del selector de libros permite volver a la categoría anterior. «Limpiar filtros» vuelve a mostrar la colección completa.

Las rutas anteriores `frases/` y `practica/` abren la pestaña correspondiente de Enseñanzas. La búsqueda global no distingue tildes o mayúsculas. Las tarjetas se forman a partir de las ideas y frases. El temporizador de cinco minutos es voluntario y no guarda resultados.

## Movimiento y accesibilidad

Las transiciones entre páginas usan la API View Transitions en navegadores compatibles. Los enlaces siguen funcionando con navegación normal cuando el navegador carece de ese soporte. El icono de tema solo se anima al pulsarlo. Para desactivar el movimiento, activa «Reducir movimiento» en el sistema operativo.

Los tiempos y la curva de las transiciones están en `static/site.css`. Los cambios de contenido usan `motion`, `appear` y `resizeText` en `static/site.js`. Los mapas reutilizan estas funciones en `static/map.js`. La prueba de repaso alterna tarjetas y respuestas rápidamente, con y sin movimiento, y comprueba que todo el texto siga visible.

## Verificación y mantenimiento

`python check.py` comprueba archivos, enlaces internos, identificadores y destinos dentro de la compilación. Se ejecuta en cada despliegue. Para repetir la prueba de interacción del catálogo inicial después de compilar:

```sh
python -m pip install playwright
python -m playwright install chromium
python test_browser.py
python test_layout.py --screenshots
```

La prueba de interacción usa Chromium del sistema si está disponible y sirve el sitio bajo un subdirectorio local. Verifica tres anchos, el regreso a la lista filtrada, el índice móvil, la conservación de la clave antigua, navegación, filtros, búsqueda, copia, mapas y repaso. Los recuentos y los destinos de los enlaces se comprueban contra cada Markdown. Si sustituyes los libros del catálogo inicial, adapta los ejemplos de búsqueda y navegación. Ante un fallo de compilación comprueba las sangrías YAML, identificadores, fechas, archivos de portada y referencias del mapa.

La prueba de composición recorre las páginas en modo claro y oscuro a 320, 375, 393, 430, 768, 1024, 1440 y 1920 píxeles. Comprueba desbordamientos, solapamientos y áreas táctiles. Con `--screenshots` guarda capturas del área visible en la carpeta temporal que imprime al arrancar. Revisa las imágenes y prueba también con gestos y teclado. La opción `--stress-only` ejecuta solo los casos de títulos largos, reseña de prueba y estanterías de 1, 2, 7 y 11 libros, en una copia temporal que queda fuera de la publicación.

## Referencias de lectura

Cada libro tiene su propia extensión. Antes de publicar, compara la ficha con el índice de la edición, identifica las ideas distintivas y revisa qué aporta cada ejemplo. Añade frases cuando merezcan recordarse por sí mismas y aplicaciones cuando permitan ensayar una conducta concreta. No hay un mínimo ni un objetivo común de elementos.

Las fichas y los filtros se ordenan por capítulo. El mapa mantiene sus ramas temáticas independientes. Para dar nombres breves a los capítulos añade este bloque opcional al Markdown del libro.

```yaml
indice_lectura:
  Capítulo 1: Primeros pasos
  Capítulo 2: Práctica diaria
```

Usa en cada entrada la clave correspondiente, por ejemplo `capitulo: Capítulo 2`. Si añades el índice, incluye todas las referencias utilizadas en el orden de lectura, también la introducción si procede. La compilación avisa si falta alguna. Sin índice se ordenan las referencias por su número. Las etiquetas son descripciones propias. Cuando el libro reinicia la numeración, usa claves como `Parte II · Capítulo 4` tanto en el índice como en la entrada. La parte agrupa los capítulos en el índice y los filtros. En obras sin partes usa directamente el número de capítulo. Introducciones y cartas conservan su propio nombre. Se conserva la posición original de cada elemento en las URL aunque cambie su orden de lectura.

Puedes añadir `referencia` al libro para señalar que has utilizado otra edición. En una idea, `caso` se reserva para un episodio documentado de la obra y `ejemplo` para una situación de aplicación propia.

Vincula una frase con `relacionada` o una acción con `idea` usando el título exacto de la enseñanza. La compilación genera el enlace y completa la referencia de capítulo de las paráfrasis y acciones que carecen de ella. Si renombras una enseñanza, actualiza esos títulos también. Las citas textuales siempre necesitan su propia localización verificada. Las páginas nunca se heredan.

## Fuentes y créditos

Las notas temáticas y los ejemplos son síntesis y propuestas originales. Las agrupaciones facilitan la consulta y no pretenden reproducir índices oficiales. Cada ficha incluye la referencia de la edición consultada. Las miniaturas se muestran para identificar los libros comentados. Sus derechos corresponden a los titulares originales y no se concede una licencia general sobre ellas. Se conservan las marcas de procedencia del catálogo.

- [Dale Carnegie · Deusto](https://www.planetadelibros.com/libro-como-ganar-amigos-e-influir-sobre-las-personas/433310)
- [James Clear · Diana](https://www.planetadelibros.com/libro-habitos-atomicos/310441)
- [Robert Greene y 50 Cent · Espasa](https://www.todostuslibros.com/libros/la-ley-numero-50_978-84-670-3299-4)
- [Joe Navarro y Marvin Karlins · Sirio](https://www.todostuslibros.com/libros/el-cuerpo-habla_978-84-7808-718-1)
- [Marian Rojas Estapé · Espasa](https://www.planetadelibros.com/libro-como-hacer-que-te-pasen-cosas-buenas/273631)
- [Brian Tracy con Christina Stein · Penguin Bolsillo](https://www.penguinrandomhouse.com/books/616767/si-lo-crees-lo-creas-elimina-tus-dudas-cambia-tus-creencias-y-suelta-el-pasado-para-alcanzar-todo-tu-potencial-believe-it-to-achieve-it-by-brian-tracy/) · [Índice de la muestra de Aguilar](https://www.kobo.com/es/es/ebook/si-lo-crees-lo-creas)

Las fuentes DM Sans y Newsreader y los iconos Lucide se distribuyen con sus licencias en `static/LICENSE-*`. La ilustración de inicio se generó para este proyecto.
