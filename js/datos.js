/*
  Los datos de la carta. El celular (index.html) y el papel (imprimir.html) leen este archivo.

  - Para cambiar un precio, cambia "precio". Con precio: null sale "Pregunta el precio".
  - provisional: true marca un precio propuesto que falta confirmar. Al confirmarlo, se borra esa palabra.
  - La foto de cada producto está en fotos/<id>-640.webp y fotos/<id>-1024.webp. "idea" dice qué tiene que ver
    la bebida con el instrumento: cada foto es una sola idea. Una sección con sinFotos: true sale como lista.
  - "pistas" es la canción: cada ingrediente toca un instrumento de audio/. El espresso siempre es el contrabajo.
*/
(function (global) {
  global.MENU = {
    nombre: 'Music Star Coffee',
    direccion: 'Av. Mateo Fernández, frente al Colegio Caritas II, Santa Cruz',
    horario: '',     // Ejemplo: 'Lunes a viernes, de 7:00 a 18:30'
    whatsapp: '',    // Solo números, con código de país: '591XXXXXXXX'. El del local está en js/negocio.js, que no va a GitHub
    cobro: null,     // { qr: 'fotos/pago-qr.png', nombre: 'A nombre de quién' }. También va en js/negocio.js
    url: '',         // La dirección publicada de index.html, para el QR del papel
    mesas: 0,        // Cuántas mesas hay. Cada una tiene su QR (index.html?mesa=4), que sale de imprimir.html?mesas
    pago: 'en efectivo o con QR',

    // Lo que suena en la portada: el cuarteto completo.
    portada: [{ audio: ['contrabajo', 'piano', 'platillo', 'saxo'] }],

    secciones: [
      {
        id: 'casa', titulo: 'La especialidad', corto: 'Bossa', fondo: 'borgona',
        nota: 'La receta de la casa.',
        productos: [
          {
            id: 'bossa', nombre: 'Bossa',
            detalle: 'Doble espresso sobre jugo de naranja recién exprimido, con caramelo de la casa y hielo.', precio: 16, destacado: 'La de la casa', provisional: true,
            historia: 'El café flota sobre la naranja y va bajando solo. Mírala un momento, revuélvela y tómala bien fría.',
            idea: 'El vaso sale de la boca de la guitarra, como el sonido.',
            pistas: [
              { de: 'Doble espresso', toca: 'Contrabajo', audio: ['contrabajo-bossa'] },
              { de: 'Naranja', toca: 'Guitarra', audio: ['guitarra-bossa'] },
              { de: 'Caramelo', toca: 'Flauta', audio: ['flauta-bossa'] },
              { de: 'Hielo', toca: 'Semillas', audio: ['semillas'] }
            ]
          }
        ]
      },
      {
        id: 'frios', titulo: 'Frappés y fríos', corto: 'Frappés', fondo: 'hielo',
        nota: 'Con hielo, para el calor de Santa Cruz.',
        extra: { nombre: 'Crema batida', precio: 3 },
        productos: [
          {
            id: 'frappe-de-cafe', nombre: 'Frappé de café',
            detalle: 'Espresso, leche y hielo licuados.', precio: 18, provisional: true, destacado: 'El más pedido',
            idea: 'La bebida ocupa el lugar del micrófono: la estrella es ella.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Leche', toca: 'Armónica', audio: ['armonica'] },
              { de: 'Hielo', toca: 'Platillo', audio: ['platillo'] }
            ]
          },
          {
            id: 'frappe-oreo', nombre: 'Frappé Oreo',
            detalle: 'Galleta Oreo, leche y hielo.', precio: 20, provisional: true,
            idea: 'Las dos tapas de la galleta se cierran como un hi-hat.',
            pistas: [
              { de: 'Galleta', toca: 'Hi-hat y bombo', audio: ['hihat'] },
              { de: 'Leche', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Hielo', toca: 'Vibráfono', audio: ['vibrafono'] }
            ]
          },
          {
            id: 'frappe-de-frutos-rojos', nombre: 'Frappé de frutos rojos',
            detalle: 'Sin café. Con leche y hielo.', precio: 18, provisional: true,
            idea: 'Las frutas son las notas y las cuerdas, el pentagrama.',
            pistas: [
              { de: 'Frutos rojos', toca: 'Guitarra', audio: ['guitarra'] },
              { de: 'Leche', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Hielo', toca: 'Platillo', audio: ['platillo'] }
            ]
          },
          {
            id: 'latte-frio', nombre: 'Latte frío',
            detalle: 'Espresso con leche fría y hielo.', precio: 16, provisional: true,
            idea: 'Los hielos son las barras de un vibráfono.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Leche fría', toca: 'Piano', audio: ['piano'] },
              { de: 'Hielo', toca: 'Vibráfono', audio: ['vibrafono'] }
            ]
          }
        ]
      },
      {
        id: 'cafe', titulo: 'Café', corto: 'Café', fondo: 'borgona',
        nota: 'En grano y molido en el momento. Todo se puede pedir para llevar.',
        productos: [
          {
            id: 'capuchino', nombre: 'Capuchino',
            detalle: 'Espresso, leche al vapor y espuma.', precio: 13, provisional: true, destacado: 'El más pedido',
            idea: 'La espuma es un disco y la aguja la está tocando.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Leche', toca: 'Trompeta', audio: ['trompeta'] },
              { de: 'Espuma', toca: 'Escobillas', audio: ['escobillas'] }
            ]
          },
          {
            id: 'latte', nombre: 'Latte',
            detalle: 'Más leche y menos espuma.', precio: 15, provisional: true,
            idea: 'Las teclas blancas se vuelven leche.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Leche', toca: 'Piano', audio: ['piano-solo'] },
              { de: 'Espuma', toca: 'Escobillas', audio: ['escobillas'] }
            ]
          },
          {
            id: 'mocaccino', nombre: 'Mocaccino',
            detalle: 'Capuchino con chocolate.', precio: 16, provisional: true,
            idea: 'El cacao dibuja un chelo: sus efes y sus cuatro cuerdas.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Leche', toca: 'Piano', audio: ['piano'] },
              { de: 'Chocolate', toca: 'Chelo', audio: ['chelo'] }
            ]
          },
          {
            id: 'americano', nombre: 'Americano',
            detalle: 'Espresso con agua caliente.', precio: 12, provisional: true,
            idea: 'El platito es un platillo.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Agua', toca: 'Platillo', audio: ['platillo'] }
            ]
          },
          {
            id: 'espresso', nombre: 'Espresso',
            detalle: 'Corto e intenso, 30 ml.', precio: 9, provisional: true,
            idea: 'Un solo golpe, y tiembla toda la crema.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', audio: ['contrabajo'] },
              { de: 'Crema', toca: 'Redoblante', audio: ['redoblante'] }
            ]
          },
          {
            id: 'te', nombre: 'Té',
            detalle: 'Frutos rojos, canela y naranja, o manzanilla con hierbabuena. Caliente o frío.', precio: 8, provisional: true,
            idea: 'El hilo del té se afina como una cuerda.',
            pistas: [
              { de: 'Té', toca: 'Guitarra', audio: ['guitarra-bossa'] },
              { de: 'Agua', toca: 'Flauta', audio: ['flauta-bossa'] }
            ]
          }
        ]
      },
      {
        id: 'jugos', titulo: 'Jugos', corto: 'Jugos', fondo: 'hielo',
        nota: 'Exprimidos en el momento.',
        productos: [
          {
            id: 'jugo-de-naranja', nombre: 'Jugo de naranja',
            detalle: 'Naranja recién exprimida.', precio: 10, provisional: true,
            idea: 'La trompeta no suena: sirve.',
            pistas: [
              { de: 'Naranja', toca: 'Trompeta y platillo', audio: ['trompeta', 'platillo'] }
            ]
          },
          {
            id: 'limonada', nombre: 'Limonada con hierbabuena',
            detalle: 'Limón recién exprimido, hierbabuena fresca y mucho hielo.', precio: 8, provisional: true,
            idea: 'La bombilla es una flauta.',
            pistas: [
              { de: 'Limón', toca: 'Flauta', audio: ['flauta'] },
              { de: 'Hierbabuena', toca: 'Marimba', audio: ['marimba'] },
              { de: 'Hielo', toca: 'Platillo', audio: ['platillo'] }
            ]
          }
        ]
      },
      {
        id: 'postres', titulo: 'Postres', corto: 'Postres', fondo: 'borgona',
        nota: 'Caliente y frío en la misma cuchara.',
        productos: [
          {
            id: 'affogato', nombre: 'Affogato',
            detalle: 'Helado de vainilla bañado en espresso.', precio: 14, grande: true, provisional: true,
            idea: 'El saxo sirve el espresso.',
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo y saxo', audio: ['contrabajo', 'saxo'] },
              { de: 'Helado', toca: 'Piano', audio: ['piano'] }
            ]
          },
          {
            id: 'brownie-con-helado', nombre: 'Brownie con helado',
            detalle: 'Con una bola de helado de vainilla.', precio: 13, provisional: true,
            idea: 'Los brownies son las teclas negras.',
            pistas: [
              { de: 'Brownie', toca: 'Piano y contrabajo', audio: ['piano-solo', 'contrabajo'] },
              { de: 'Helado', toca: 'Vibráfono', audio: ['vibrafono'] }
            ]
          },
          {
            id: 'brownie', nombre: 'Brownie',
            detalle: '', precio: 8,
            idea: 'Un bloque de chocolate con volumen propio.',
            pistas: [
              { de: 'Brownie', toca: 'Guitarra eléctrica y bombo', audio: ['guitarra-electrica', 'bombo'] }
            ]
          }
        ]
      },
      {
        id: 'horno', titulo: 'Del horno', corto: 'Horno', fondo: 'borgona', sinFotos: true,
        nota: 'Para acompañar lo que pidas.',
        productos: [
          {
            id: 'croissant', nombre: 'Croissant',
            detalle: '', precio: 9,
            pistas: [
              { de: 'Croissant', toca: 'Armónica y escobillas', audio: ['armonica-acordes', 'escobillas'] }
            ]
          },
          {
            id: 'saltena', nombre: 'Salteña',
            detalle: '', precio: 7,
            pistas: [
              { de: 'Salteña', toca: 'Bombo', audio: ['bombo'] }
            ]
          },
          {
            id: 'empanada-de-queso', nombre: 'Empanada de queso',
            detalle: '', precio: 5,
            pistas: [
              { de: 'Empanada', toca: 'Pandereta', audio: ['pandereta'] }
            ]
          },
          {
            id: 'pan-de-arroz', nombre: 'Pan de arroz',
            detalle: '', precio: 5,
            pistas: [
              { de: 'Pan de arroz', toca: 'Marimba', audio: ['marimba'] }
            ]
          }
        ]
      }
    ],

    combos: [
      { id: 'combo-entrada', nombre: 'Capuchino y croissant', detalle: 'Para la entrada.', precio: null, productos: ['capuchino', 'croissant'] },
      { id: 'combo-salida', nombre: 'Frappé y brownie', detalle: 'Para la salida.', precio: null, productos: ['frappe-de-cafe', 'brownie'] }
    ],

    almuerzo: {
      nombre: 'Almuerzo del día', precio: null,
      detalle: 'De lunes a viernes. Reserva por WhatsApp hasta las 10:00.'
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
