# Music Star Coffee

La carta de una cafetería con temática musical en Santa Cruz de la Sierra, Bolivia. Son dos piezas con los mismos datos: una página para el celular, que se abre con un QR, y una hoja carta de dos caras para la mesa.

![Tres pantallas de la carta en el celular](muestra/celular.jpg)

Cada bebida está retratada con un instrumento, y cada ingrediente toca una parte de su canción. El mocaccino posa sobre un chelo: el espresso es el piano, la leche es el chelo y el chocolate es el bombo. Puedes apagar un ingrediente y oír cómo cambia. Todo tu pedido también se puede escuchar como una sola canción.

![Las dos caras de la carta impresa](muestra/papel.jpg)

## El problema

La carta anterior era larga, oscura y difícil de leer. Las personas la miran de pie y con apuro, a la entrada y a la salida de un colegio. Tenía que leerse rápido y, a la vez, mostrar que no es un lugar común.

## Decisiones de diseño

- **Dos ambientes, no una plantilla.** Borgoña de sala de conciertos para el café y el horno; azul hielo para lo frío. El color dice en qué parte de la carta estás.
- **Letra de partitura.** Los títulos van en Bodoni cursiva, como los tempos (*allegro*, *andante*). El resto va en Hanken Grotesk, que se lee bien en chico.
- **El producto primero.** El precio va al lado del nombre, del mismo tamaño y sin negrita. "Bolivianos" se aclara una sola vez.
- **Las cuerdas.** Cinco líneas, como un pentagrama, que vibran y suenan al pasar el dedo.
- **El papel tiene sus propias reglas.** Nombres de 16 puntos o más, descripciones de 12, y una Bodoni con trazos más gruesos para que la tinta no se coma las líneas finas.

## Cómo está hecho

HTML, CSS y JavaScript, sin framework ni paso de compilación.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Productos, precios y canciones. Lo leen las dos cartas. |
| `js/musica.js` | Sintetiza la música con Web Audio. No hay archivos de audio. |
| `js/cuerdas.js` | Las cuerdas, en canvas. |
| `js/app.js` | Secciones, lámina de cada producto y pedido. |
| `js/papel.js`, `css/papel.css` | La hoja carta, en milímetros, con su QR. |
| `herramientas/preparar_fotos.py` | Retoca, encuadra e iguala el color de las fotos. |

- Todas las canciones comparten tempo y acordes. Por eso cualquier combinación de bebidas suena bien junta.
- Cada producto tiene su propia dirección (por ejemplo `#mocaccino`), y el botón Atrás del celular lo cierra.
- Funciona con teclado, respeta a quien pidió menos movimiento y se probó desde 320 px de ancho.

## Verla en tu computadora

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000`. La carta en papel está en `/imprimir.html`, y en `/imprimir.html?imprenta` sale con 3 mm de sangrado. Los PDF listos están en `papel/`.

Las pruebas necesitan Node 18 o más:

```bash
node --test pruebas/carta.test.mjs
```

## Cambiar un precio

Edita `precio` en `js/datos.js`. Cambia en el celular y en el papel; los PDF se vuelven a generar al imprimir `imprimir.html`.

## Uso de inteligencia artificial

Este proyecto se hizo con ayuda de IA. El código y el diseño se trabajaron con Claude Code, a partir de las indicaciones y correcciones de quien lo dirige. Las fotos se generaron con Higgsfield y se retocaron con el script de `herramientas/`. Son referenciales: muestran la idea de cada bebida, no el vaso exacto en que se sirve.

## Pendiente

- Horario, número de WhatsApp y precio de los combos y del almuerzo.
- Fotos de la salteña, la empanada y el pan de arroz.
- Cambiar las fotos generadas por fotos reales.
