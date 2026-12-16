/*
  Los datos de la carta. El celular (index.html) y el papel (imprimir.html) leen este archivo.

  - Para cambiar un precio, cambia "precio". Con precio: null sale "Pregunta el precio".
  - provisional: true marca un precio propuesto que falta confirmar. Al confirmarlo, se borra esa palabra.
  - La foto de cada producto está en fotos/<id>-640.webp y fotos/<id>-1024.webp. "idea" dice qué tiene que ver
    la bebida con el instrumento: cada foto es una sola idea. Una sección con sinFotos: true sale como lista.
  - Un combo son dos productos que juntos cuestan menos. Quien los lleva sueltos paga lo mismo que el combo.
    "hasta" dice a qué hora deja de salir primero. Su foto muestra los dos y está en fotos/<id>-640.webp y -1024.webp.
  - "sugiere" es lo que se ofrece una vez, en el pedido, a quien lleva solo para tomar o solo para comer.
*/
(function (global) {
  global.MENU = {
    nombre: 'Music Star Coffee',
    direccion: 'Av. Mateo Fernández, frente al Colegio Caritas II, Santa Cruz',
    horario: null,   // Ejemplo: { dias: [1, 2, 3, 4, 5], abre: '7:00', cierra: '18:30' }. El 1 es lunes. Con null, la página no dice nada
    whatsapp: '',    // Solo números, con código de país: '591XXXXXXXX'. El del local está en js/negocio.js, que no va a GitHub
    cobro: null,     // { qr: 'fotos/pago-qr.png', nombre: 'A nombre de quién' }. También va en js/negocio.js
    url: 'https://music-star-coffee.pages.dev/',   // La dirección publicada, para el QR del papel. Si cambia, cambia también og:image en index.html
    mesas: 0,        // Cuántas mesas hay. Cada una tiene su QR (index.html?mesa=4), que sale de imprimir.html?mesas
    pago: 'en efectivo o con QR',

    secciones: [
      {
        id: 'casa', titulo: 'La especialidad', corto: 'Bossa', fondo: 'borgona', bebida: true, sugiere: 'brownie',
        nota: 'La receta de la casa.',
        productos: [
          {
            id: 'bossa', nombre: 'Bossa',
            detalle: 'Doble espresso sobre jugo de naranja recién exprimido, con caramelo de la casa y hielo.', precio: 16, destacado: 'La de la casa', provisional: true,
            historia: 'El café flota sobre la naranja y va bajando solo. Mírala un momento, revuélvela y tómala bien fría.',
            idea: 'El vaso sale de la boca de la guitarra, como el sonido.'
          }
        ]
      },
      {
        id: 'frios', titulo: 'Frappés y fríos', corto: 'Frappés', fondo: 'hielo', bebida: true, sugiere: 'brownie',
        nota: 'Con hielo, para el calor de Santa Cruz.',
        extra: { nombre: 'Crema batida', precio: 3 },
        productos: [
          {
            id: 'frappe-de-cafe', nombre: 'Frappé de café',
            detalle: 'Espresso, leche y hielo licuados.', precio: 18, provisional: true, destacado: 'El más pedido',
            idea: 'La bebida ocupa el lugar del micrófono: la estrella es ella.'
          },
          {
            id: 'frappe-oreo', nombre: 'Frappé Oreo',
            detalle: 'Galleta Oreo, leche y hielo.', precio: 20, provisional: true,
            idea: 'Las dos tapas de la galleta se cierran como un hi-hat.'
          },
          {
            id: 'frappe-de-frutos-rojos', nombre: 'Frappé de frutos rojos',
            detalle: 'Sin café. Con leche y hielo.', precio: 18, provisional: true,
            idea: 'Las frutas son las notas y las cuerdas, el pentagrama.'
          },
          {
            id: 'latte-frio', nombre: 'Latte frío',
            detalle: 'Espresso con leche fría y hielo.', precio: 16, provisional: true,
            idea: 'Los hielos son las barras de un vibráfono.'
          }
        ]
      },
      {
        id: 'cafe', titulo: 'Café', corto: 'Café', fondo: 'borgona', bebida: true, sugiere: 'croissant',
        nota: 'En grano y molido en el momento. Todo se puede pedir para llevar.',
        productos: [
          {
            id: 'capuchino', nombre: 'Capuchino',
            detalle: 'Espresso, leche al vapor y espuma.', precio: 13, provisional: true, destacado: 'El más pedido',
            idea: 'La espuma es un disco y la aguja la está tocando.'
          },
          {
            id: 'latte', nombre: 'Latte',
            detalle: 'Más leche y menos espuma.', precio: 15, provisional: true,
            idea: 'Las teclas blancas se vuelven leche.'
          },
          {
            id: 'mocaccino', nombre: 'Mocaccino',
            detalle: 'Capuchino con chocolate.', precio: 16, provisional: true,
            idea: 'El cacao dibuja un chelo: sus efes y sus cuatro cuerdas.'
          },
          {
            id: 'americano', nombre: 'Americano',
            detalle: 'Espresso con agua caliente.', precio: 12, provisional: true,
            idea: 'El platito es un platillo.'
          },
          {
            id: 'espresso', nombre: 'Espresso',
            detalle: 'Corto e intenso, 30 ml.', precio: 9, provisional: true,
            idea: 'Un solo golpe, y tiembla toda la crema.'
          },
          {
            id: 'te', nombre: 'Té',
            detalle: 'Frutos rojos, canela y naranja, o manzanilla con hierbabuena. Caliente o frío.', precio: 8, provisional: true,
            idea: 'El hilo del té se afina como una cuerda.'
          }
        ]
      },
      {
        id: 'jugos', titulo: 'Jugos', corto: 'Jugos', fondo: 'hielo', bebida: true, sugiere: 'saltena',
        nota: 'Exprimidos en el momento.',
        productos: [
          {
            id: 'jugo-de-naranja', nombre: 'Jugo de naranja',
            detalle: 'Naranja recién exprimida.', precio: 10, provisional: true,
            idea: 'La trompeta no suena: sirve.'
          },
          {
            id: 'limonada', nombre: 'Limonada con hierbabuena',
            detalle: 'Limón recién exprimido, hierbabuena fresca y mucho hielo.', precio: 8, provisional: true,
            idea: 'La bombilla es una flauta.'
          }
        ]
      },
      {
        id: 'postres', titulo: 'Postres', corto: 'Postres', fondo: 'borgona', sugiere: 'capuchino',
        nota: 'Caliente y frío en la misma cuchara.',
        productos: [
          {
            id: 'affogato', nombre: 'Affogato',
            detalle: 'Helado de vainilla bañado en espresso.', precio: 14, grande: true, provisional: true,
            idea: 'El saxo sirve el espresso.'
          },
          {
            id: 'brownie-con-helado', nombre: 'Brownie con helado',
            detalle: 'Con una bola de helado de vainilla.', precio: 13, provisional: true,
            idea: 'Los brownies son las teclas negras.'
          },
          {
            id: 'brownie', nombre: 'Brownie',
            detalle: '', precio: 8,
            idea: 'Un bloque de chocolate con volumen propio.'
          }
        ]
      },
      {
        id: 'horno', titulo: 'Del horno', corto: 'Horno', fondo: 'borgona', sinFotos: true, sugiere: 'jugo-de-naranja',
        nota: 'Para acompañar lo que pidas.',
        productos: [
          {
            id: 'croissant', nombre: 'Croissant',
            detalle: '', precio: 9
          },
          {
            id: 'saltena', nombre: 'Salteña', una: true,
            detalle: '', precio: 7
          },
          {
            id: 'empanada-de-queso', nombre: 'Empanada de queso',
            detalle: '', precio: 5
          },
          {
            id: 'pan-de-arroz', nombre: 'Pan de arroz',
            detalle: '', precio: 5
          }
        ]
      }
    ],

    combos: [
      { id: 'combo-entrada', nombre: 'Capuchino y croissant', detalle: 'Para la entrada.', precio: 21, hasta: '10:00', fondo: 'borgona', idea: 'Los dos van en el mismo disco.', productos: ['capuchino', 'croissant'] },
      { id: 'combo-salida', nombre: 'Frappé de café y brownie', detalle: 'Para la salida.', precio: 25, fondo: 'hielo', idea: 'El frappé es el micrófono y el brownie, su amplificador.', productos: ['frappe-de-cafe', 'brownie'] }
    ],

    almuerzo: {
      nombre: 'Almuerzo del día', precio: null, dias: [1, 2, 3, 4, 5], hasta: '10:00',
      detalle: 'De lunes a viernes. Reserva por WhatsApp hasta las 10:00.'
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
