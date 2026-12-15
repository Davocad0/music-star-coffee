/* La carta del celular: arma las secciones, abre cada producto y lleva el pedido. */
(function () {
  var M = window.MENU, $ = function (s, r) { return (r || document).querySelector(s); };
  var productos = {};
  M.secciones.forEach(function (s) { s.productos.forEach(function (p) { p.seccion = s.id; p.fondo = s.fondo; productos[p.id] = p; }); });

  var TOCAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="ico-tocar" d="M8 3v34l29-17z"/><path class="ico-pausa" d="M7 4h9v32H7zM24 4h9v32h-9z"/></svg>';
  var descripcion = function (p) { return p.nombre + (p.escena ? ', en una foto con ' + p.escena : ''); };
  // Dos tamaños de cada foto: el celular baja la chica, salvo que la pantalla la pida grande.
  function foto(p, medidas, pronto) {
    if (p.sinFoto) return '';
    var f = p.foto || p.id;
    return '<img src="fotos/' + f + '-640.webp" srcset="fotos/' + f + '-640.webp 640w, fotos/' + f + '-1280.webp 1280w" sizes="' + medidas + '" width="1280" height="1280" alt="' + descripcion(p) + '"' + (pronto ? '' : ' loading="lazy"') + ' decoding="async">';
  }

  // ---------- Secciones ----------
  function pieza(p, i, todos) {
    var grande = i === 0 && p.destacado, sola = !grande && i === todos.length - 1 && (todos.length - (todos[0].destacado ? 1 : 0)) % 2 === 1;
    var derecha = (i + (todos[0].destacado ? 1 : 0)) % 2 === 1;   // en el celular hay dos columnas
    return '<li class="' + (grande ? 'grande' : sola ? 'sola' : derecha ? 'derecha' : 'izquierda') + '"><a class="pieza" href="#' + p.id + '" data-producto="' + p.id + '">' +
      '<span class="foto">' + foto(p, grande ? '(min-width: 760px) 25vw, 125vw' : '(min-width: 760px) 33vw, 50vw', i === 0) + '</span><span class="pie-foto">' +
      (p.destacado ? '<span class="favorito">' + p.destacado + '</span>' : '') +
      '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio + '</span></span>' + (p.detalle ? '<span class="detalle">' + p.detalle + '</span>' : '') + '</span></a></li>';
  }
  function cabeza(s) {
    return '<div class="cabeza"><h2>' + s.titulo + '</h2><p>' + s.nota + (s.extra ? ' Con ' + s.extra.nombre.toLowerCase() + ', ' + s.extra.precio + ' más.' : '') + '</p></div>';
  }
  function horno(s) {
    return '<section class="seccion horno ' + s.fondo + '" id="' + s.id + '"><div class="horno-foto">' + foto({ nombre: 'Croissant recién horneado', foto: 'croissant' }, '(min-width: 760px) 50vw, 100vw') + '</div><div class="horno-lista">' + cabeza(s) +
      '<ul class="programa">' + s.productos.map(function (p) {
        return '<li><a class="pieza" href="#' + p.id + '" data-producto="' + p.id + '"><span class="nombre">' + p.nombre + '</span><span class="precio">' + p.precio + '</span></a></li>';
      }).join('') + '</ul></div></section>';
  }
  $('#menu').innerHTML = M.secciones.map(function (s) {
    if (s.id === 'horno') return horno(s);
    return '<section class="seccion ' + s.fondo + '" id="' + s.id + '">' + cabeza(s) + '<ul class="galeria' + (s.productos.length % 3 ? '' : ' galeria--tres') + '">' + s.productos.map(pieza).join('') + '</ul></section>';
  }).join('') +
    '<section class="seccion hielo" id="combos"><div class="cabeza"><h2>Combos</h2><p>Dos que ya suenan bien juntos.</p></div><div class="duos">' + M.combos.map(function (c) {
      return '<div class="duo"><div class="duo-fotos">' + c.productos.map(function (id) { return foto(productos[id], '(min-width: 760px) 25vw, 60vw'); }).join('') + '</div><div class="duo-texto"><p><span class="nombre">' + c.nombre + (c.precio ? ' <span class="precio">' + c.precio + '</span>' : '') + '</span><span class="detalle">' + c.detalle + (c.precio ? '' : ' Pregunta el precio.') + '</span></p>' +
        '<button class="enlace" type="button" data-combo="' + c.id + '" data-escuchar="Escuchar">' + TOCAR + '<span>Escuchar</span></button></div></div>';
    }).join('') + '</div></section>' +
    '<section class="almuerzo borgona" id="almuerzo"><h2>' + M.almuerzo.nombre + (M.almuerzo.precio ? ' <span class="precio">' + M.almuerzo.precio + '</span>' : '') + '</h2><p>' + M.almuerzo.detalle + (M.almuerzo.precio ? '' : ' Pregunta el precio.') + '</p></section>';

  $('.pie').innerHTML = '<p class="pie-nombre">' + M.nombre + '</p><p>' + M.direccion + '.' + (M.horario ? '<br>' + M.horario + '.' : '') + '</p><p>Precios en bolivianos (Bs). Pago en efectivo o con QR. Las fotos son referenciales.</p>';

  // ---------- Índice ----------
  var partes = M.secciones.map(function (s) { return { id: s.id, t: s.corto }; }).concat([{ id: 'combos', t: 'Combos' }, { id: 'almuerzo', t: 'Almuerzo' }]);
  var indice = $('.indice');
  indice.innerHTML = partes.map(function (f) { return '<a href="#' + f.id + '">' + f.t + '</a>'; }).join('');
  function marcar() {
    var y = indice.getBoundingClientRect().bottom + 80, actual = -1, fin = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    partes.forEach(function (f, i) { if (document.getElementById(f.id).getBoundingClientRect().top <= y) actual = i; });
    if (fin) actual = partes.length - 1;
    Array.from(indice.children).forEach(function (a, i) { if (i === actual) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', marcar, { passive: true });

  // ---------- Música ----------
  var principales = new Cuerdas($('#cuerdas')), activas = principales;
  var estrella = productos['capuchino'];
  var alternar = function (clave, pistas) { if (Musica.clave === clave) Musica.parar(); else Musica.tocar(clave, pistas); };
  var sumar = function (ids) { return ids.reduce(function (t, id) { return t.concat(productos[id].pistas); }, []); };
  $('#poner').addEventListener('click', function () { alternar('portada', estrella.pistas); });
  $('#menu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-combo]'); if (!b) return;
    var c = M.combos.find(function (x) { return x.id === b.dataset.combo; });
    alternar(c.id, sumar(c.productos));
  });
  function boton(b, si, texto) { b.classList.toggle('tocando', si); b.lastElementChild.textContent = si ? 'Pausar' : texto; }
  Musica.alCambiar(function (clave) {
    document.documentElement.classList.toggle('suena', clave === 'portada');
    boton($('#poner'), clave === 'portada', 'Poner música');
    document.querySelectorAll('[data-combo]').forEach(function (b) { boton(b, b.dataset.combo === clave, 'Escuchar'); });
    document.querySelectorAll('.lamina [data-escuchar]').forEach(function (b) { boton(b, clave === b.dataset.clave, b.dataset.escuchar); });
    if (clave) activas.mover();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Musica.clave) Musica.parar(); });

  // ---------- El pedido ----------
  var lista = {};
  try { lista = JSON.parse(sessionStorage.getItem('pedido')) || {}; } catch (e) { /* sin almacenamiento, el pedido vive solo en la página */ }
  Object.keys(lista).forEach(function (id) { if (!productos[id]) delete lista[id]; });
  var cuantos = function () { return Object.keys(lista).reduce(function (n, id) { return n + lista[id]; }, 0); };
  var total = function () { return Object.keys(lista).reduce(function (n, id) { return n + lista[id] * productos[id].precio; }, 0); };
  function cambiar(id, d) {
    lista[id] = (lista[id] || 0) + d; if (lista[id] <= 0) delete lista[id];
    try { sessionStorage.setItem('pedido', JSON.stringify(lista)); } catch (e) { /* igual que arriba */ }
    $('#aviso').textContent = productos[id].nombre + ': ' + (lista[id] || 0) + ' en tu pedido. Total, ' + total() + ' bolivianos.';
    pintarBarra();
  }
  function pintarBarra() {
    var n = cuantos(), b = $('#barra'), nueva = b.hidden; document.body.classList.toggle('con-barra', !!n);
    b.innerHTML = '<span>Ver mi pedido (' + n + ')</span><b>Bs ' + total() + '</b>'; if (nueva !== !n) b.hidden = !n;
  }
  function pintarPedido() {
    var ids = Object.keys(lista), texto = 'Hola, quiero pedir:\n' + ids.map(function (id) { return lista[id] + ' × ' + productos[id].nombre; }).join('\n') + '\nTotal: Bs ' + total();
    if (!ids.length) return cerrar();
    pedido.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button><div class="info"><h2 id="pedido-titulo">Tu pedido</h2>' +
      '<ul class="renglones">' + ids.map(function (id) {
        var p = productos[id], b = function (d, t) { return '<button type="button" data-cambiar="' + d + '" data-id="' + id + '" aria-label="' + t + ' ' + p.nombre + '">' + (d > 0 ? '+' : '−') + '</button>'; };
        return '<li>' + (foto(p, '64px') || '<span class="hueco"></span>') + '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio * lista[id] + '</span></span><span class="pasos">' + b(-1, 'Quitar un') + '<b>' + lista[id] + '</b>' + b(1, 'Agregar otro') + '</span></li>';
      }).join('') + '</ul><p class="suma"><span>Total</span><span>Bs ' + total() + '</span></p>' +
      (M.whatsapp ? '<a class="boton" target="_blank" rel="noopener" href="https://wa.me/' + M.whatsapp + '?text=' + encodeURIComponent(texto) + '">Pedir por WhatsApp</a>' : '<p class="muestra">Muestra esta pantalla en el mostrador para pedir.</p>') +
      '<button class="enlace" type="button" data-clave="pedido" data-escuchar="Escuchar cómo suena mi pedido">' + TOCAR + '<span>Escuchar cómo suena mi pedido</span></button><canvas class="cuerdas" aria-hidden="true"></canvas></div>';
    activas = new Cuerdas($('.cuerdas', pedido));
  }

  // ---------- Láminas: el producto abierto y el pedido. Cada una tiene su dirección (#frappe-oreo). ----------
  var disco = $('#disco'), pedido = $('#pedido'), abierto = null, origen = null;

  function pintarProducto(p) {
    var varias = p.pistas.length > 1;
    disco.className = 'lamina ' + p.fondo + (p.sinFoto ? ' lamina--letra' : '');
    disco.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button>' + (p.sinFoto ? '' : '<div class="lamina-foto">' + foto(p, '(min-width: 760px) 55vw, 100vw', true) + '</div>') +
      '<div class="info"><canvas class="cuerdas" aria-hidden="true"></canvas><h2 id="disco-nombre">' + p.nombre + '</h2>' +
      '<p class="resumen"><span>' + (p.detalle || M.secciones.find(function (s) { return s.id === p.seccion; }).nota) + '</span><span class="precio">Bs ' + p.precio + '</span></p>' +
      '<button class="boton" type="button" data-sumar>Agregar a mi pedido</button>' +
      '<div class="mezcla"><button class="enlace" type="button" data-clave="' + p.id + '" data-escuchar="Escuchar a qué suena">' + TOCAR + '<span>Escuchar a qué suena</span></button>' +
      (varias ? '<p>Cada ingrediente toca un instrumento. Apágalos y préndelos: cambia la canción, no tu pedido.</p>' : '') +
      p.pistas.map(function (x, i) {
        return varias ? '<button type="button" class="pista" aria-pressed="true" data-pista="' + i + '"><span class="llave"></span><span class="de">' + x.de + '</span><span class="toca">' + x.toca + '</span></button>'
          : '<p class="pista"><span class="de">' + x.de + '</span><span class="toca">' + x.toca + '</span></p>';
      }).join('') + '</div></div>';
  }
  function despegar(desde) {   // la foto crece desde su lugar en la carta
    var f = $('.lamina-foto', disco);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !desde || !f) return;
    var a = desde.getBoundingClientRect(), b = f.getBoundingClientRect();
    f.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function mostrar() {
    var id = decodeURIComponent(location.hash.slice(1)), p = productos[id];
    if (Musica.clave && (abierto || pedido.open || p || id === 'mi-pedido')) Musica.parar();
    if (disco.open && !p) disco.close();
    if (pedido.open && id !== 'mi-pedido') pedido.close();
    abierto = p ? id : null; activas = principales;
    if (p) {
      pintarProducto(p); if (!disco.open) disco.showModal();
      disco.scrollTop = 0; despegar(origen); activas = new Cuerdas($('.cuerdas', disco));
    } else if (id === 'mi-pedido' && cuantos()) { if (!pedido.open) pedido.showModal(); pintarPedido(); }
    document.documentElement.classList.toggle('con-lamina', disco.open || pedido.open);
    origen = null;
  }
  function ir(hash) { history.pushState({ lamina: true }, '', hash); mostrar(); }
  function cerrar() { if (history.state && history.state.lamina) history.back(); else { history.replaceState(null, '', location.pathname + location.search); mostrar(); } }

  addEventListener('popstate', mostrar);
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-producto]');
    if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); origen = $('.foto', a); ir('#' + a.dataset.producto); }
  });
  $('#barra').addEventListener('click', function () { ir('#mi-pedido'); });
  [disco, pedido].forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); cerrar(); });
    d.addEventListener('click', function (e) { if (e.target === d && d === disco && matchMedia('(min-width: 760px)').matches) { var r = d.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) return; cerrar(); } else if (e.target.closest('[data-cerrar]')) cerrar(); });
  });
  disco.addEventListener('click', function (e) {
    var p = productos[abierto], b;
    if (!p) return;
    if (e.target.closest('[data-escuchar]')) {
      alternar(p.id, p.pistas.map(function (x, i) { var t = $('[data-pista="' + i + '"]', disco); return Object.assign({ callada: !!t && t.getAttribute('aria-pressed') === 'false' }, x); }));
    } else if ((b = e.target.closest('[data-pista]'))) {
      var prendida = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', prendida);
      if (Musica.clave === p.id) Musica.callar(+b.dataset.pista, !prendida);
    } else if ((b = e.target.closest('[data-sumar]'))) {
      cambiar(p.id, 1); b.textContent = 'Agregado. Llevas ' + lista[p.id];
      clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = 'Agregar otro'; }, 1500);
    }
  });
  pedido.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cambiar]');
    if (e.target.closest('[data-escuchar]')) alternar('pedido', sumar(Object.keys(lista)));
    else if (b) {
      var id = b.dataset.id, d = b.dataset.cambiar; if (Musica.clave) Musica.parar(); cambiar(id, +d); pintarPedido();
      var f = $('[data-id="' + id + '"][data-cambiar="' + d + '"]', pedido); if (f) f.focus();
    }
  });

  // ---------- Arranque ----------
  pintarBarra(); marcar(); setTimeout(principales.saludar, 500);
  if (productos[location.hash.slice(1)] || location.hash === '#mi-pedido') mostrar();
})();
