/* La carta en papel: una hoja carta de dos caras, solo letra. La tapa lleva cuatro compases de la música que suena en el celular. */
(function () {
  var M = window.MENU, pide = new URLSearchParams(location.search);
  var seccion = function (id) { return M.secciones.find(function (s) { return s.id === id; }); };
  var precio = function (n) { return ' <span class="precio">' + n + '</span>'; };
  var renglon = function (p) { return '<li><p class="nombre">' + p.nombre + precio(p.precio) + '</p>' + (p.detalle ? '<p class="detalle">' + p.detalle + '</p>' : '') + '</li>'; };
  var bloque = function (titulo, lista, nota) { return '<section><h2>' + titulo + '</h2>' + (nota ? '<p class="nota">' + nota + '</p>' : '') + '<ul>' + lista.map(renglon).join('') + '</ul></section>'; };
  var parte = function (id) { var s = seccion(id); return bloque(s.titulo, s.productos, s.extra && 'Con ' + s.extra.nombre.toLowerCase() + ', ' + s.extra.precio + ' más.'); };

  function qr(direccion) {   // 4 módulos de margen blanco: sin eso, muchos celulares no lo leen
    var q = qrcode(0, 'M'); q.addData(direccion); q.make();
    var n = q.getModuleCount(), d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg class="qr" viewBox="-4 -4 ' + (n + 8) + ' ' + (n + 8) + '" role="img" aria-label="Código QR de la carta" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h' + (n + 8) + 'v' + (n + 8) + 'h-' + (n + 8) + 'z"/><path fill="#38000c" d="' + d + '"/></svg>';
  }
  var direccion = pide.get('url') || M.url, casa = seccion('casa').productos[0];

  // ?mesas=6: en vez de la carta, una tarjeta por mesa con su propio QR, y una para la caja con el QR de pago.
  if (pide.has('mesas')) {
    var cuantas = +pide.get('mesas') || M.mesas, tarjetas = [], hojas = [];
    for (var i = 1; i <= cuantas; i++) {
      var deMesa = direccion && new URL(direccion); if (deMesa) deMesa.searchParams.set('mesa', i);
      tarjetas.push('<li><h2>Mesa ' + i + '</h2>' + (deMesa && window.qrcode ? qr(deMesa.href) : '<p class="falta">Aquí va el QR cuando la página esté publicada</p>') + '<p>Escanea, elige y pide.<br>Te lo llevamos a esta mesa.</p></li>');
    }
    if (M.cobro) tarjetas.push('<li><h2>Paga aquí</h2><img class="qr" src="' + M.cobro.qr + '" alt="QR de pago"><p>Escribe el total de tu pedido.<br>Sale a nombre de ' + M.cobro.nombre + '.</p></li>');
    while (tarjetas.length) hojas.push('<section class="hoja"><ul class="lienzo tarjetas">' + tarjetas.splice(0, 4).join('') + '</ul></section>');
    document.getElementById('hojas').innerHTML = hojas.join('');
    document.querySelector('.aviso-pantalla').textContent = 'Tarjetas para las mesas y la caja, cuatro por hoja carta. Se cortan por las líneas. Pega cada una en su mesa: el número va dentro del QR.';
    document.head.insertAdjacentHTML('beforeend', '<style>@page { margin: 0; size: letter; }</style>');
    return;
  }

  // Lo que no tiene precio no se imprime: entra solo cuando el precio esté puesto en datos.js.
  // De los combos va solo el nombre y el precio: se entienden sin explicar. El almuerzo va al pie, en una línea.
  var combos = M.combos.filter(function (c) { return c.precio; }).map(function (c) { return { nombre: c.nombre, precio: c.precio }; });

  document.getElementById('hojas').innerHTML =
    '<section class="hoja tapa"><div class="lienzo">' +
      '<h1>Music Star<br>Coffee</h1>' +
      '<figure class="tema">' + window.TEMA + '</figure>' +
      '<div class="escanea">' + (direccion && window.qrcode ? qr(direccion) + '<p>Este blues suena en tu celular.<br>Escanea, escúchalo y pide.</p>' : '<p class="falta">Aquí va el QR cuando la página esté publicada</p>') + '</div>' +
      '<p class="lugar">' + M.direccion + (M.horario ? '<br>' + Reglas.horario() : '') + '</p>' +
    '</div></section>' +

    '<section class="hoja carta"><div class="lienzo">' +
      '<header class="casa"><div><p class="especial">La especialidad de la casa</p><h2>' + casa.nombre + precio(casa.precio) + '</h2></div>' +
        '<div><p class="lema">' + casa.detalle + '</p>' + (casa.alergia ? '<p class="alergia">' + casa.alergia + '</p>' : '') + '</div></header>' +
      '<div class="pentagrama" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="columnas"><div>' + parte('frios') + parte('jugos') + parte('horno') + '</div><div>' + parte('cafe') + parte('postres') +
        (combos.length ? bloque('Combos', combos) : '') + '</div></div>' +
      '<footer>' + (M.almuerzo.precio ? '<b>' + M.almuerzo.nombre + ', ' + M.almuerzo.precio + '.</b> ' + M.almuerzo.detalle + '<br>' : '') + 'Precios en bolivianos (Bs). Pago ' + M.pago + '. Todo el café se puede pedir para llevar.</footer>' +
    '</div></section>';

  var porConfirmar = M.secciones.reduce(function (t, s) { return t.concat(s.productos); }, []).filter(function (p) { return p.provisional; });
  if (porConfirmar.length) document.querySelector('.aviso-pantalla').insertAdjacentHTML('beforeend', ' <b>Precios por confirmar antes de imprimir: ' + porConfirmar.map(function (p) { return p.nombre + ' ' + p.precio; }).join(', ') + '.</b>');

  // Si se agregan productos y la lista pisa el pie, avisa antes de imprimir.
  document.fonts.ready.then(function () {
    if (document.querySelector('.columnas').getBoundingClientRect().bottom > document.querySelector('footer').getBoundingClientRect().top) document.querySelector('.aviso-pantalla').insertAdjacentHTML('beforeend', ' <b>La lista no entra en la hoja: saca un producto o acorta una descripción.</b>');
  });

  // ?imprenta: agrega 3 mm de sangrado por lado, para que el corte no deje un filo blanco.
  if (pide.has('imprenta')) document.documentElement.classList.add('imprenta');
  var medida = document.createElement('style');
  medida.textContent = '@page { margin: 0; size: ' + (pide.has('imprenta') ? '221.9mm 285.4mm' : '215.9mm 279.4mm') + '; }';
  document.head.append(medida);
})();
