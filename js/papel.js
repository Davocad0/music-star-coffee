/* La carta en papel: dos caras de hoja carta, con los mismos datos y las mismas fotos que el celular. */
(function () {
  var M = window.MENU, pide = new URLSearchParams(location.search), productos = {};
  M.secciones.forEach(function (s) { s.productos.forEach(function (p) { productos[p.id] = p; }); });
  var seccion = function (id) { return M.secciones.find(function (s) { return s.id === id; }); };

  var foto = function (id) { return '<img src="fotos/' + id + '-1280.webp" alt="">'; };
  var precio = function (n) { return n ? ' <span class="precio">' + n + '</span>' : ''; };
  var texto = function (p) {
    return '<p class="nombre">' + p.nombre + precio(p.precio) + '</p>' + (p.detalle ? '<p class="detalle">' + p.detalle + '</p>' : '') + (p.destacado ? '<p class="favorito">' + p.destacado + '</p>' : '');
  };
  var pieza = function (p) { return '<li>' + foto(p.id) + '<div class="pie-foto">' + texto(p) + '</div></li>'; };
  var pentagrama = '<svg class="pentagrama" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">' +
    [0, 4, 8, 12, 16].map(function (y) { return '<line x1="0" x2="100" y1="' + y + '" y2="' + y + '" vector-effect="non-scaling-stroke"/>'; }).join('') + '</svg>';

  function qr(direccion) {   // 4 módulos de margen blanco: sin eso, muchos celulares no lo leen
    var q = qrcode(0, 'M'); q.addData(direccion); q.make();
    var n = q.getModuleCount(), d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    return '<svg class="qr" viewBox="-4 -4 ' + (n + 8) + ' ' + (n + 8) + '" role="img" aria-label="Código QR de la carta" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h' + (n + 8) + 'v' + (n + 8) + 'h-' + (n + 8) + 'z"/><path d="' + d + '"/></svg>';
  }
  var direccion = pide.get('url') || M.url;

  var cafe = seccion('cafe'), horno = seccion('horno'), frios = seccion('frios'), jugos = seccion('jugos');
  var estrella = cafe.productos[0];
  var sinPrecio = !M.almuerzo.precio || M.combos.some(function (c) { return !c.precio; });

  document.getElementById('hojas').innerHTML =
    '<section class="hoja borgona"><div class="lienzo">' +
      '<header class="portada">' + pentagrama +
        '<img class="disco" src="fotos/portada-disco.webp" alt=""><img class="taza" src="fotos/portada-taza.webp" alt="">' +
        '<h1><span>Music Star</span> <span>Coffee</span></h1><div class="estrella">' + texto(estrella) + '</div></header>' +
      '<ul class="tira tira--cafe">' + cafe.productos.slice(1).map(pieza).join('') + '</ul>' +
      '<div class="horno">' + foto('croissant') + '<div class="horno-lista"><h2>' + horno.titulo + '</h2><ul>' + horno.productos.map(function (p) {
        return '<li><span class="nombre">' + p.nombre + '</span><span class="nombre precio">' + p.precio + '</span></li>';
      }).join('') + '</ul></div></div>' +
    '</div></section>' +

    '<section class="hoja hielo"><div class="lienzo">' +
      '<header class="cabeza"><h2>' + frios.titulo + '</h2><p>' + frios.nota + ' Con ' + frios.extra.nombre.toLowerCase() + ', ' + frios.extra.precio + ' más.</p></header>' +
      '<ul class="tira tira--frios">' + frios.productos.map(pieza).join('') + '</ul>' +
      '<ul class="tira tira--jugos"><li class="rotulo"><h2>' + jugos.titulo + '</h2><p>' + jugos.nota + '</p></li>' + jugos.productos.map(pieza).join('') + '</ul>' +
      '<footer class="pie"><div><h3>Combos</h3>' + M.combos.map(function (c) {
          return '<p class="nombre">' + c.nombre + precio(c.precio) + '</p><p class="detalle">' + c.detalle + '</p>';
        }).join('') + '</div>' +
        '<div><h3>' + M.almuerzo.nombre + precio(M.almuerzo.precio) + '</h3><p class="detalle">' + M.almuerzo.detalle + '</p>' +
          '<p class="letra-chica">' + (sinPrecio ? 'Pregunta el precio de los combos y del almuerzo. ' : '') + 'Precios en bolivianos (Bs). Pago en efectivo o con QR. Fotos referenciales.</p></div>' +
        '<div class="escanea">' + (direccion && window.qrcode ? qr(direccion) + '<p>La carta en tu celular. Cada bebida tiene su canción.</p>' : '<p class="falta">Aquí va el QR cuando la página esté publicada.</p>') + '</div></footer>' +
    '</div></section>';

  // ?imprenta: agrega 3 mm de sangrado por lado, para que el corte no deje un filo blanco.
  if (pide.has('imprenta')) document.documentElement.classList.add('imprenta');
  var medida = document.createElement('style');
  medida.textContent = '@page { margin: 0; size: ' + (pide.has('imprenta') ? '221.9mm 285.4mm' : '215.9mm 279.4mm') + '; }';
  document.head.append(medida);
})();
