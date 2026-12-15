/*
  Los datos del menú. El celular (index.html) y el papel (imprimir.html) leen este archivo.

  - Para cambiar un precio, cambia "precio". Con precio: null sale "Pregunta el precio".
  - La foto de cada producto está en fotos/<id>-640.webp y fotos/<id>-1280.webp. "escena" es el instrumento con el que se retrató.
    Si todavía no tiene foto, lleva sinFoto: true y se muestra solo con letra y cuerdas.
  - "pistas" es la canción de la bebida: cada ingrediente toca un instrumento (js/musica.js).
*/
(function (global) {
  global.MENU = {
    nombre: 'Music Star Coffee',
    direccion: 'Av. Mateo Fernández, frente al Colegio Caritas II, Santa Cruz',
    horario: '',     // Ejemplo: 'Lunes a viernes, de 7:00 a 18:30'
    whatsapp: '',    // Solo números, con código de país. Ejemplo: '591XXXXXXXX'
    url: '',         // La dirección publicada de index.html, para el QR del papel
    pago: 'Efectivo o QR',

    secciones: [
      {
        id: 'frios', titulo: 'Frappés y fríos', corto: 'Frappés', fondo: 'hielo',
        nota: 'Licuados con hielo, para el calor de Santa Cruz.',
        extra: { nombre: 'Crema batida', precio: 3 },
        productos: [
          {
            id: 'frappe-de-cafe', escena: 'un micrófono', nombre: 'Frappé de café',
            detalle: 'Espresso, leche y hielo licuados.', precio: 22, destacado: 'El más pedido',
            pistas: [
              { de: 'Espresso', toca: 'Bajo', voz: 'bajo', patron: '0.2.0.2.0.2.0.21' },
              { de: 'Leche', toca: 'Voz', voz: 'silbo', patron: '..4...3.2...1...' },
              { de: 'Hielo', toca: 'Batería', voz: 'bateria', patron: 'b.h.c.h.b.h.c.hh' }
            ]
          },
          {
            id: 'frappe-oreo', escena: 'un parlante', nombre: 'Frappé Oreo',
            detalle: 'Galleta Oreo, leche y hielo.', precio: 24,
            pistas: [
              { de: 'Galleta', toca: 'Subwoofer', voz: 'sub', patron: '0.....0...2.0...' },
              { de: 'Leche', toca: 'Cuerdas', voz: 'colchon', patron: 'x...............' },
              { de: 'Hielo', toca: 'Platillos', voz: 'bateria', patron: 'h.hhh.h.c.hhh.hh' }
            ]
          },
          {
            id: 'frappe-de-frutos-rojos', escena: 'una guitarra eléctrica', nombre: 'Frappé de frutos rojos',
            detalle: 'Sin café. Con leche y hielo.', precio: 20,
            pistas: [
              { de: 'Frutos rojos', toca: 'Guitarra eléctrica', voz: 'cuerda', patron: '4.2.5.2.6.2.5.2.' },
              { de: 'Leche', toca: 'Cuerdas', voz: 'colchon', patron: 'x.......x.......' },
              { de: 'Hielo', toca: 'Palmas', voz: 'bateria', patron: 'b...p...b.b.p...' }
            ]
          },
          {
            id: 'latte-frio', escena: 'un tambor', nombre: 'Latte frío',
            detalle: 'Espresso con leche fría y hielo.', precio: 22,
            pistas: [
              { de: 'Espresso', toca: 'Contrabajo', voz: 'bajo', patron: '0...1...2...1...' },
              { de: 'Leche fría', toca: 'Piano', voz: 'teclas', patron: 'x.....x.....x...' },
              { de: 'Hielo', toca: 'Tambor', voz: 'bateria', patron: 'b..cb..cb.b.c..c' }
            ]
          }
        ]
      },
      {
        id: 'cafe', titulo: 'Café', corto: 'Café', fondo: 'borgona',
        nota: 'En grano y molido en el momento. Todo se puede pedir para llevar.',
        productos: [
          {
            id: 'capuchino', escena: 'un disco de vinilo', nombre: 'Capuchino',
            detalle: 'Espresso, leche al vapor y espuma.', precio: 15, destacado: 'El más pedido',
            pistas: [
              { de: 'Espresso', toca: 'Bajo', voz: 'bajo', patron: '0.....0.2.....2.' },
              { de: 'Leche', toca: 'Teclado', voz: 'teclas', patron: 'x.......x...x...' },
              { de: 'Espuma', toca: 'Silbido', voz: 'silbo', patron: '4...3.2.....3.1.' }
            ]
          },
          {
            id: 'latte', escena: 'un piano', nombre: 'Latte',
            detalle: 'Más leche y menos espuma.', precio: 19,
            pistas: [
              { de: 'Espresso', toca: 'Bajo', voz: 'bajo', patron: '0.......2.......' },
              { de: 'Leche', toca: 'Piano', voz: 'teclas', patron: 'x.....x.x.....x.' },
              { de: 'Espuma', toca: 'Silbido', voz: 'silbo', patron: '5.4.2...3.2.1...' }
            ]
          },
          {
            id: 'mocaccino', escena: 'un chelo', nombre: 'Mocaccino',
            detalle: 'Capuchino con chocolate.', precio: 20,
            pistas: [
              { de: 'Espresso', toca: 'Piano', voz: 'teclas', patron: 'x...x...x...x...' },
              { de: 'Leche', toca: 'Chelo', voz: 'chelo', patron: '0.......2...1...' },
              { de: 'Chocolate', toca: 'Bombo', voz: 'bateria', patron: 'b......bb...c...' }
            ]
          },
          {
            id: 'americano', escena: 'un platillo de batería', nombre: 'Americano',
            detalle: 'Espresso con agua caliente.', precio: 14,
            pistas: [
              { de: 'Espresso', toca: 'Platillos', voz: 'bateria', patron: 'b.hhh.h.b.hhh.hh' },
              { de: 'Agua', toca: 'Marimba', voz: 'marimba', patron: '0..1..2...3...2.' }
            ]
          },
          {
            id: 'espresso', escena: 'un redoblante', nombre: 'Espresso',
            detalle: 'Corto e intenso, 30 ml.', precio: 11,
            pistas: [
              { de: 'Espresso', toca: 'Solo de redoblante', voz: 'bateria', patron: 'c.cc.c.cc..ccccc' }
            ]
          },
          {
            id: 'infusion', escena: 'una guitarra', nombre: 'Infusión',
            detalle: 'Té o hierbas, sin café.', precio: 12,
            pistas: [
              { de: 'Té o hierbas', toca: 'Guitarra', voz: 'cuerda', patron: '0.1.2.3.4.3.2.1.' },
              { de: 'Agua', toca: 'Marimba', voz: 'marimba', patron: '4.......5.......' }
            ]
          }
        ]
      },
      {
        id: 'jugos', titulo: 'Jugos y licuados', corto: 'Jugos', fondo: 'hielo',
        nota: 'Hechos en el momento.',
        productos: [
          {
            id: 'jugo-de-naranja', escena: 'un corno', nombre: 'Jugo de naranja',
            detalle: '', precio: 13,
            pistas: [
              { de: 'Naranja', toca: 'Cornos', voz: 'metal', patron: 'x..x..x.....x.x.' }
            ]
          },
          {
            id: 'limonada-con-menta', escena: 'un metrónomo', nombre: 'Limonada con menta',
            detalle: 'Limón, menta y hielo.', precio: 15,
            pistas: [
              { de: 'Limón', toca: 'Marimba', voz: 'marimba', patron: '4.5.6.5.4.5.7.5.' },
              { de: 'Menta', toca: 'Guitarra', voz: 'cuerda', patron: '..x...x...x...x.' },
              { de: 'Hielo', toca: 'Metrónomo', voz: 'bateria', patron: 't...t...t...t...' }
            ]
          },
          {
            id: 'licuado-de-platano-y-chocolate', escena: 'una conga', nombre: 'Licuado de plátano y chocolate',
            detalle: 'Con leche.', precio: 15,
            pistas: [
              { de: 'Plátano', toca: 'Guitarra', voz: 'cuerda', patron: 'x.xx..x.x.xx.x..' },
              { de: 'Chocolate', toca: 'Conga', voz: 'bateria', patron: 'g..og.o.g..og.oo' },
              { de: 'Leche', toca: 'Contrabajo', voz: 'bajo', patron: '0...2...0..3..2.' }
            ]
          }
        ]
      },
      {
        id: 'horno', titulo: 'Del horno', corto: 'Horno', fondo: 'borgona',
        nota: 'Para acompañar lo que pidas.',
        productos: [
          { id: 'croissant', nombre: 'Croissant', detalle: '', precio: 9,
            pistas: [{ de: 'Croissant', toca: 'Maraca', voz: 'bateria', patron: 's.sss.sss.sss.ss' }] },
          { id: 'saltena', sinFoto: true, nombre: 'Salteña', detalle: '', precio: 7,
            pistas: [{ de: 'Salteña', toca: 'Bombo', voz: 'bateria', patron: 'b...b..bb...b...' }] },
          { id: 'empanada-de-queso', sinFoto: true, nombre: 'Empanada de queso', detalle: '', precio: 5,
            pistas: [{ de: 'Empanada', toca: 'Palmas', voz: 'bateria', patron: '....p.......p..p' }] },
          { id: 'pan-de-arroz', sinFoto: true, nombre: 'Pan de arroz', detalle: '', precio: 5,
            pistas: [{ de: 'Pan de arroz', toca: 'Caja', voz: 'bateria', patron: '..t...t...t..tt.' }] },
          { id: 'brownie', nombre: 'Brownie', detalle: '', precio: 8,
            pistas: [{ de: 'Brownie', toca: 'Bongó', voz: 'bateria', patron: 'o..o..o.o..o.oo.' }] }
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
