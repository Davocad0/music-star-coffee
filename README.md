# Music Star Coffee

La carta de una cafetería con temática musical en Santa Cruz de la Sierra, Bolivia. Son dos piezas con los mismos datos: una página para el celular, que se abre con un QR, y una hoja carta de dos caras para la mesa.

**[Ver la carta publicada](https://music-star-coffee.pages.dev)**

![Tres pantallas de la carta en el celular](muestra/celular.jpg)

Cada foto es una sola idea que une la bebida con un instrumento: la espuma del capuchino es un disco, la trompeta sirve el jugo de naranja, la Bossa sale de la boca de la guitarra. En los combos las dos cosas tocan juntas: el frappé es el micrófono y el brownie, su amplificador.

![Las dos caras de la carta impresa](muestra/papel.jpg)

## El problema

La carta anterior era larga, oscura y difícil de leer. Las personas la miran de pie y con apuro, a la entrada y a la salida de un colegio. Tenía que leerse rápido y, a la vez, mostrar que no es un lugar común.

## Decisiones de diseño

- **La bebida manda.** El instrumento aparece solo si cuenta algo de la bebida, y la ficha lo dice en una frase. Los horneados van en una lista, sin foto.
- **Dos ambientes, no una plantilla.** Borgoña de sala de conciertos para el café, los postres y el horno; azul hielo para lo frío. El color dice en qué parte de la carta estás.
- **Letra de partitura.** Los títulos van en Bodoni cursiva, como los tempos (*allegro*, *andante*). El resto va en Hanken Grotesk, que se lee bien en chico.
- **El producto antes que el precio.** El precio va al lado del nombre y sin negrita. "Bolivianos" se aclara una sola vez.
- **Las cuerdas.** Cinco líneas, como un pentagrama, que vibran al pasar el dedo y suenan solo si la música está puesta.
- **El papel es formal.** Solo letra y una tinta. La tapa lleva cuatro compases escritos en pentagrama: son los mismos que toca el saxo en la página.

## La música

Es opcional: la página abre en silencio y nada suena hasta que la persona lo pide. Hay una sola, en la portada. Al tocar "Poner música", el brazo baja y la espuma del capuchino gira como un disco. Sigue sonando mientras se mira la carta, y se pausa desde el índice.

- Es un blues propio de 12 compases en fa, a 96 pulsos por minuto: 30 segundos exactos que se repiten sin corte.
- Lo toca un cuarteto: contrabajo, piano, platillo y saxo. Lo que se oye es lo que mueve las cuerdas.
- La composición está escrita en `herramientas/banda.py`, que la toca con grabaciones de instrumentos reales: elige la toma más cercana a cada nota, corrige la afinación y agrega swing, ligaduras y vibrato.
- Los músicos se bajan recién al tocar el botón: son unos 860 KB.

La primera versión tenía una canción por bebida, armada con sus ingredientes. Se quitó porque, al compartir la misma armonía, todas se parecían.

## Una carta que ayuda a vender

- **El combo cambia con la hora.** A la entrada del colegio sale primero el capuchino con croissant; desde las 10:00, el frappé con brownie. Antes de las 10:00 también recuerda reservar el almuerzo.
- **El precio de combo sale solo.** Quien suma las dos cosas por separado paga lo mismo que quien toca el combo.
- **Una sola sugerencia.** Si el pedido lleva solo algo para tomar, o solo algo para comer, ofrece una cosa que lo acompaña y dice cuánto suma. Si se ignora, no insiste. En el mensaje queda marcada como "sugerido", para contar si de verdad sirve.
- **Hora de recojo.** Para llevar, se puede pedir para ahora o para una hora.
- **Horario.** Fuera de hora avisa cuándo abre y toma el pedido para el próximo día.

La hora es siempre la de Santa Cruz, aunque el celular tenga otra. Las reglas están en `js/reglas.js`, aparte de la página, y tienen sus pruebas.

## Pedir desde la mesa

Cada producto tiene un "+" a la vista: un toque lo suma, sin abrir nada ni mover la página. Después aparece el "−" para quitar. Tocar la foto es aparte, para verla de cerca y saber qué lleva.

Cada mesa tiene su propio QR, que abre `index.html?mesa=4`: la página sabe de qué mesa viene el pedido. El QR de la carta impresa es general, así que quien entra por ahí escribe su número de mesa, o lo deja vacío si es para llevar. Las tarjetas salen de `imprimir.html?mesas=6`, cuatro por hoja.

Cada pedido lleva un número que se puede llamar en voz alta: una nota y dos cifras, como "Sol 47". Va en el mensaje y en el motivo del pago, para saber qué comprobante es de quién. Lo genera cada celular al azar, entre 630 posibles, así que alguna vez dos pueden coincidir.

El botón abre WhatsApp con la mesa, el pedido y el total ya escritos. Debajo está el QR de pago, para guardarlo y subirlo en la app del banco. No hay servidor ni cuentas de usuario.

El WhatsApp y el QR de pago van en `js/negocio.js` y `fotos/pago-qr.png`, que no se suben a GitHub. Sin ellos, la página es una muestra: pide mostrar el pedido en el mostrador.

```js
Object.assign(window.MENU, { whatsapp: '591XXXXXXXX', cobro: { qr: 'fotos/pago-qr.png', nombre: 'A nombre de quién' } });
```

El pedido queda guardado en el celular: si la persona se va sin pedir, al volver sigue ahí. La próxima vez, la página le ofrece pedir lo mismo. Solo se guardan el número, los productos y las cantidades, y los precios salen siempre de `js/datos.js`.

## Cómo está hecho

HTML, CSS y JavaScript, sin framework ni paso de compilación.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Productos, precios y combos. Lo leen las dos cartas. |
| `js/reglas.js` | Cuentas, combo de la hora, sugerencia, horario y número de pedido. |
| `js/musica.js` | La música de la portada, con Web Audio: cuatro pistas sincronizadas, sala y mezcla. |
| `js/cuerdas.js` | Las cuerdas, en canvas. |
| `js/app.js` | Secciones, ficha de cada producto y pedido. |
| `js/papel.js`, `css/papel.css` | La hoja carta, en milímetros, con su QR. |
| `js/tema.js` | Los cuatro compases de la tapa, hechos con `herramientas/grabar_partitura.cjs`. |
| `herramientas/publicar.mjs` | Corre las pruebas y sube la página. |
| `herramientas/banda.py` | La partitura y los cuatro músicos. |
| `herramientas/compartir.html` | La imagen que sale al compartir el enlace (`fotos/compartir.jpg`). |
| `herramientas/preparar_fotos.py` | Encuadra las fotos, iguala su color y recorta la portada. |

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

## Poner el horario y publicar

- El horario va en `js/datos.js`: `horario: { dias: [1, 2, 3, 4, 5], abre: '7:00', cierra: '18:30' }`. El 1 es lunes.
- La página está en Cloudflare Pages. Para subir un cambio: `node herramientas/publicar.mjs`. Corre las pruebas y sube solo lo que usa el celular; con `--probar` arma la carpeta y no sube nada. La primera vez en una computadora: `npx wrangler login`.
- La dirección va en `url`, en `js/datos.js`, y en `og:image`, en `index.html`, completa. Si no coinciden, la prueba avisa: sin la dirección completa, WhatsApp no muestra la foto.
- El QR de la tapa y los de las mesas llevan esa dirección. Si cambia, se vuelven a generar los PDF y se reimprime.

## Créditos

Grabaciones de instrumentos, todas libres (CC0 o dominio público):

- Saxo: [VCSL](https://github.com/sgossner/VCSL), de Versilian Studios.
- Contrabajo: [Double Bass](https://github.com/sfzinstruments/dsmolken.double-bass), de D. Smolken.
- Platillo y cuerdas: [Swirly Drums](https://github.com/sfzinstruments/karoryfer.swirly-drums) y [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar), de Karoryfer Samples.
- Piano: [Splendid Grand Piano](https://github.com/sfzinstruments/SplendidGrandPiano), de AKAI.

La partitura de la tapa se grabó con [Verovio](https://www.verovio.org) y su letra musical Leland.

## Uso de inteligencia artificial

Este proyecto se hizo con ayuda de IA. El código, el diseño y la composición se trabajaron con Claude Code, a partir de las indicaciones y correcciones de quien lo dirige. Las fotos se generaron con la IA de Figma. Son referenciales: muestran la idea de cada bebida, no el vaso exacto en que se sirve.

## Pendiente

- Horario, cantidad de mesas y precio del almuerzo.
- Confirmar los precios marcados como `provisional` en `js/datos.js`.
- Registro de pedidos y puntos, si se aprueba el diseño.
- Cambiar las fotos generadas por fotos reales.
