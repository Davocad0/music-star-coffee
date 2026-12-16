/* La carta del celular: arma las secciones, abre cada producto y lleva el pedido. */
(function () {
  var M = window.MENU, $ = function (s, r) { return (r || document).querySelector(s); };
  var productos = {};
  M.secciones.forEach(function (s) { s.productos.forEach(function (p) { p.seccion = s.id; p.fondo = s.fondo; p.sinFoto = !!s.sinFotos; productos[p.id] = p; }); });
  // Un combo con precio se pide como un producto más.
  M.combos.forEach(function (c) {
    if (c.precio) productos[c.id] = { id: c.id, nombre: c.nombre, precio: c.precio, sinFoto: true, combo: true, pistas: c.productos.reduce(function (t, id) { return t.concat(productos[id].pistas); }, []) };
  });

  var TOCAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="ico-tocar" d="M8 3v34l29-17z"/><path class="ico-pausa" d="M7 4h9v32H7zM24 4h9v32h-9z"/></svg>';
  var descripcion = function (p) { return p.nombre + '. ' + p.idea; };
  var JAM = 'Los solistas se turnan cada cuatro compases, como en una jam.';
  // Cada mesa tiene su QR: index.html?mesa=4 ya sabe de dónde viene el pedido.
  // Quien entra por el QR de la carta, que no es de ninguna mesa, escribe su número en el pedido.
  var numeroDeMesa = function (t) { var n = +(/^[1-9]\d?$/.exec(t) || [0])[0]; return M.mesas && n > M.mesas ? 0 : n; };
  var mesaDelQr = numeroDeMesa(new URLSearchParams(location.search).get('mesa')), mesa = mesaDelQr;
  var porWhatsapp = function (texto) { return 'https://wa.me/' + M.whatsapp + '?text=' + encodeURIComponent(texto); };
  // Dos tamaños de cada foto: el celular baja la chica, salvo que la pantalla la pida grande.
  function foto(p, medidas, pronto) {
    return '<img src="fotos/' + p.id + '-640.webp" srcset="fotos/' + p.id + '-640.webp 640w, fotos/' + p.id + '-1024.webp 1024w" sizes="' + medidas + '" width="1024" height="1024" alt="' + descripcion(p) + '"' + (pronto ? '' : ' loading="lazy"') + ' decoding="async">';
  }

  // ---------- Secciones ----------
  // El "+" suma sin abrir nada. Cuando ya llevas uno, muestra cuántos y deja quitar.
  function mas(p) {
    var b = function (d, texto, linea) { return '<button type="button" data-d="' + d + '" aria-label="' + texto + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + linea + '"/></svg></button>'; };
    return '<span class="mas" data-mas="' + p.id + '">' + b(-1, 'Quitar uno: ' + p.nombre, 'M1 8h14') + '<b aria-hidden="true"></b>' + b(1, 'Agregar ' + p.nombre + ' a mi pedido', 'M8 1v14M1 8h14') + '</span>';
  }
  var enFoto = function (p) { return '<div class="marco">' + mas(p) + '</div>'; };
  function pieza(p, i, todos) {
    var conGrande = todos[0].destacado || todos[0].grande ? 1 : 0, grande = conGrande && i === 0;   // en el celular: una grande y el resto en dos columnas
    var sola = !grande && i === todos.length - 1 && (todos.length - conGrande) % 2 === 1, derecha = (i + conGrande) % 2 === 1;
    return '<li class="' + (grande ? 'grande' : sola ? 'sola' : derecha ? 'derecha' : 'izquierda') + '"><a class="pieza" href="#' + p.id + '" data-producto="' + p.id + '">' +
      '<span class="foto">' + foto(p, grande ? '(min-width: 760px) 25vw, 100vw' : '(min-width: 760px) 33vw, 50vw', i === 0) + '</span><span class="pie-foto">' +
      (p.destacado ? '<span class="favorito">' + p.destacado + '</span>' : '') +
      '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio + '</span></span>' + (p.detalle ? '<span class="detalle">' + p.detalle + '</span>' : '') + '</span></a>' + enFoto(p) + '</li>';
  }
  function renglon(p) {
    return '<li><a href="#' + p.id + '" data-producto="' + p.id + '"><span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio + '</span></span>' + (p.detalle ? '<span class="detalle">' + p.detalle + '</span>' : '') + '</a>' + mas(p) + '</li>';
  }
  function cabeza(s) {
    return '<div class="cabeza"><h2>' + s.titulo + '</h2><p>' + s.nota + (s.extra ? ' Con ' + s.extra.nombre.toLowerCase() + ', ' + s.extra.precio + ' más.' : '') + '</p></div>';
  }
  var sonar = function (clave, ids, texto) { return '<button class="enlace" type="button" data-suena="' + clave + '" data-ids="' + ids.join() + '" data-escuchar="' + texto + '">' + TOCAR + '<span>' + texto + '</span></button>'; };
  function casa(s) {
    var p = s.productos[0];
    return '<section class="casa ' + s.fondo + '" id="' + s.id + '"><a class="pieza" href="#' + p.id + '" data-producto="' + p.id + '"><span class="foto">' + foto(p, '(min-width: 760px) 55vw, 100vw', true) + '</span></a>' +
      '<div class="casa-texto"><p class="favorito">La especialidad de la casa</p><h2>' + p.nombre + ' <span class="precio">' + p.precio + '</span></h2><p class="detalle">' + p.detalle + '</p><p>' + p.historia + '</p>' +
      '<p class="casa-botones"><button class="boton" type="button" data-agregar="' + p.id + '">Agregar a mi pedido</button>' + sonar(p.id, [p.id], 'Escuchar la ' + p.nombre) + '</p></div></section>';
  }
  $('#menu').innerHTML = M.secciones.map(function (s) {
    if (s.id === 'casa') return casa(s);
    return '<section class="seccion ' + s.fondo + '" id="' + s.id + '">' + cabeza(s) + (s.sinFotos ? '<ul class="lista">' + s.productos.map(renglon).join('') + '</ul></section>' : '<ul class="galeria' + ({ 2: ' galeria--dos', 3: ' galeria--tres', 6: ' galeria--tres' }[s.productos.length] || '') + '">' + s.productos.map(pieza).join('') + '</ul></section>');
  }).join('') +
    '<section class="seccion hielo" id="combos"><div class="cabeza"><h2>Combos</h2><p>Dos que ya suenan bien juntos.</p></div><div class="duos">' + M.combos.map(function (c) {
      return '<div class="duo"><div class="duo-foto">' + foto(productos[c.productos[0]], '(min-width: 760px) 50vw, 100vw') + (c.precio ? enFoto(c) : '') + '</div><div class="duo-texto"><p><span class="nombre">' + c.nombre + (c.precio ? ' <span class="precio">' + c.precio + '</span>' : '') + '</span><span class="detalle">' + c.detalle + (c.precio ? '' : ' Pregunta el precio.') + '</span></p>' +
        sonar(c.id, c.productos, 'Escuchar') + '</div></div>';
    }).join('') + '</div></section>' +
    '<section class="almuerzo borgona" id="almuerzo"><h2>' + M.almuerzo.nombre + (M.almuerzo.precio ? ' <span class="precio">' + M.almuerzo.precio + '</span>' : '') + '</h2><p>' + M.almuerzo.detalle + (M.almuerzo.precio ? '' : ' Pregunta el precio.') + '</p>' + (M.whatsapp ? '<a class="enlace" target="_blank" rel="noopener" href="' + porWhatsapp('Hola, quiero reservar el almuerzo del día.') + '">Reservar por WhatsApp</a>' : '') + '</section>';

  $('.pie').innerHTML = '<p class="pie-nombre">' + M.nombre + '</p><p>' + M.direccion + '.' + (M.horario ? '<br>' + M.horario + '.' : '') + '</p><p>Precios en bolivianos (Bs). Pago ' + M.pago + '. Las fotos son referenciales.</p>';
  if (mesa) { $('#mesa').textContent = 'Mesa ' + mesa; $('#mesa').hidden = false; }

  // ---------- Índice ----------
  var partes = M.secciones.map(function (s) { return { id: s.id, t: s.corto }; }).concat([{ id: 'combos', t: 'Combos' }, { id: 'almuerzo', t: 'Almuerzo' }]);
  var indice = $('.indice');
  indice.innerHTML = partes.map(function (f) { return '<a href="#' + f.id + '">' + f.t + '</a>'; }).join('');
  function marcar() {
    var y = indice.getBoundingClientRect().bottom + 80, actual = -1, fin = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    partes.forEach(function (f, i) { if (document.getElementById(f.id).getBoundingClientRect().top <= y) actual = i; });
    if (fin) actual = partes.length - 1;
    Array.from(indice.children).forEach(function (a, i) { if (i !== actual) return a.removeAttribute('aria-current'); if (a.hasAttribute('aria-current')) return; a.setAttribute('aria-current', 'true'); indice.scrollTo({ left: a.offsetLeft - (indice.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); });
  }
  addEventListener('scroll', marcar, { passive: true });

  // ---------- Música ----------
  var principales = new Cuerdas($('#cuerdas')), activas = principales;
  var alternar = function (clave, pistas) { if (Musica.clave === clave) Musica.parar(); else Musica.tocar(clave, pistas); };
  var sumar = function (ids) { return ids.reduce(function (t, id) { return t.concat(productos[id].pistas); }, []); };
  $('#poner').addEventListener('click', function () { alternar('portada', M.portada); });
  $('#menu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-suena]'); if (b) alternar(b.dataset.suena, sumar(b.dataset.ids.split(',')));
    if ((b = e.target.closest('[data-agregar]'))) {
      cambiar(b.dataset.agregar, 1); confirmar(b, lista[b.dataset.agregar]);
    }
    if ((b = e.target.closest('[data-d]'))) {
      var m = b.parentNode, id = m.dataset.mas; cambiar(id, +b.dataset.d);
      if (lista[id]) latir($('b', m)); else $('[data-d="1"]', m).focus({ preventScroll: true });
    }
  });
  function confirmar(b, n) {
    b.textContent = 'Agregado. Llevas ' + n;
    clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = 'Agregar otro'; }, 1500);
  }
  function boton(b, si, texto) { b.classList.toggle('tocando', si); b.lastElementChild.textContent = !si ? texto : Musica.cargando ? 'Llegan los músicos' : 'Pausar'; }
  Musica.alCambiar(function (clave) {
    document.documentElement.classList.toggle('suena', clave === 'portada' && !Musica.cargando);
    boton($('#poner'), clave === 'portada', 'Poner música');
    document.querySelectorAll('[data-suena]').forEach(function (b) { boton(b, b.dataset.suena === clave, b.dataset.escuchar); });
    document.querySelectorAll('.lamina [data-escuchar]').forEach(function (b) { boton(b, clave === b.dataset.clave, b.dataset.escuchar); });
    if (clave) activas.mover();
  });
  addEventListener('load', function () { setTimeout(Musica.preparar, 1500); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Musica.clave) Musica.parar(); });

  // ---------- El pedido ----------
  // Queda guardado en este celular, y en ningún otro lado: si la persona se va sin pedir, al volver sigue ahí.
  // Solo se guardan productos y cantidades. Los precios siempre salen de datos.js.
  function leer(clave) {
    var r = {};
    try { var g = JSON.parse(localStorage.getItem(clave)) || {}; Object.keys(g).forEach(function (id) { if (productos[id] && g[id] > 0 && g[id] < 100) r[id] = Math.floor(g[id]); }); } catch (e) { /* sin almacenamiento, el pedido vive solo en la página */ }
    return r;
  }
  function guardar(clave, valor) { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* igual que arriba */ } }
  var lista = leer('pedido'), ultimo = leer('ultimo-pedido');
  var enPalabras = function (l) { return Object.keys(l).map(function (id) { return l[id] + ' ' + productos[id].nombre; }).join(', ').replace(/, ([^,]*)$/, ' y $1'); };
  var cuantos = function () { return Object.keys(lista).reduce(function (n, id) { return n + lista[id]; }, 0); };
  var total = function () { return Object.keys(lista).reduce(function (n, id) { return n + lista[id] * productos[id].precio; }, 0); };
  function cambiar(id, d) {
    lista[id] = Math.min(99, (lista[id] || 0) + d); if (lista[id] <= 0) delete lista[id];
    guardar('pedido', lista);
    $('#aviso').textContent = productos[id].nombre + ': ' + (lista[id] || 0) + ' en tu pedido. Total, ' + total() + ' bolivianos.';
    pintarBarra();
  }
  function pintarBarra() {
    var n = cuantos(), b = $('#barra'), nueva = b.hidden; document.body.classList.toggle('con-barra', !!n);
    b.innerHTML = '<span>Ver mi pedido (' + n + ')</span><b>Bs ' + total() + '</b>'; if (nueva !== !n) b.hidden = !n; else if (n) latir(b.lastElementChild);
    document.querySelectorAll('[data-mas]').forEach(function (m) { var k = lista[m.dataset.mas]; m.classList.toggle('lleva', !!k); if (k) $('b', m).textContent = k; });
    pintarRepetir();
  }
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');
  function latir(x) { if (!quieto.matches) x.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  // Al volver otro día: lo mismo de la última vez, con un toque.
  function pintarRepetir() {
    var r = $('#repetir'), ver = !cuantos() && Object.keys(ultimo).length > 0, alto = r.offsetHeight; r.hidden = !ver;
    if (ver) r.innerHTML = '<p>La última vez pediste ' + enPalabras(ultimo) + '.</p><button class="enlace" type="button">Pedir lo mismo</button>';
    // Aparece o se va más arriba de donde está el dedo: la carta no tiene que saltar.
    if (r.offsetHeight !== alto && scrollY > $('.portada').offsetHeight) scrollBy({ top: r.offsetHeight - alto, behavior: 'instant' });
  }
  function empezarOtro() {
    ultimo = lista; guardar('ultimo-pedido', ultimo); lista = {}; guardar('pedido', lista);
    $('#aviso').textContent = 'Listo, tu pedido quedó guardado para la próxima.'; pintarBarra(); cerrar();
  }
  function mensaje() {
    return (mesa ? 'Hola, somos la mesa ' + mesa + '. Queremos pedir:\n' : 'Hola, quiero pedir para llevar:\n') + Object.keys(lista).map(function (id) { return lista[id] + ' × ' + productos[id].nombre; }).join('\n') + '\nTotal: Bs ' + total();
  }
  // El QR de pago no trae el monto: la persona lo escribe en la app de su banco.
  function pagar(abierto) {
    return '<details class="pagar"' + (abierto ? ' open' : '') + '><summary>Pagar con QR</summary>' +
      '<img src="' + M.cobro.qr + '" width="955" height="955" alt="Código QR para pagar">' +
      '<p>Guarda este QR, súbelo en la app de tu banco y escribe <b>Bs ' + total() + '</b>. Sale a nombre de ' + M.cobro.nombre + '.</p>' +
      (M.whatsapp ? '<p>Después manda el comprobante por el mismo WhatsApp.</p>' : '') +
      '<a class="enlace" href="' + M.cobro.qr + '" download="pago-music-star-coffee.png">Guardar el QR</a></details>';
  }
  function pintarPedido() {
    var ids = Object.keys(lista), pagando = !!$('.pagar[open]', pedido);
    if (!ids.length) return cerrar();
    pedido.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button><div class="info"><h2 id="pedido-titulo">Tu pedido</h2>' + (mesaDelQr ? '<p class="favorito">Mesa ' + mesa + '</p>' : '') +
      '<ul class="renglones">' + ids.map(function (id) {
        var p = productos[id], b = function (d, t) { return '<button type="button" data-cambiar="' + d + '" data-id="' + id + '" aria-label="' + t + ' ' + p.nombre + '">' + (d > 0 ? '+' : '−') + '</button>'; };
        return (p.sinFoto ? '<li class="sin-foto">' : '<li>' + foto(p, '64px')) + '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio * lista[id] + '</span></span><span class="pasos">' + b(-1, 'Quitar uno:') + '<b>' + lista[id] + '</b>' + b(1, 'Agregar otro:') + '</span></li>';
      }).join('') + '</ul><p class="suma"><span>Total</span><span>Bs ' + total() + '</span></p>' +
      (M.whatsapp && !mesaDelQr ? '<label class="donde"><span>¿En qué mesa estás?<small>Déjalo vacío si es para llevar.</small></span><input id="donde" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="' + (mesa || '') + '"></label>' : '') +
      (M.whatsapp ? '<a class="boton" id="enviar" target="_blank" rel="noopener" href="' + porWhatsapp(mensaje()) + '">Enviar el pedido por WhatsApp</a><p class="muestra">Se abre WhatsApp con el pedido ya escrito. Solo falta enviarlo.</p>' : '<p class="muestra">Muestra esta pantalla en el mostrador para pedir.</p>') +
      (M.cobro ? pagar(pagando) : '') +
      '<button class="enlace" type="button" data-otro>Ya lo pedí, empezar otro</button>' +
      '<button class="enlace" type="button" data-clave="pedido" data-escuchar="Escuchar cómo suena mi pedido">' + TOCAR + '<span>Escuchar cómo suena mi pedido</span></button>' + (Musica.solistas(sumar(ids)) > 1 ? '<p>' + JAM + '</p>' : '') + '<canvas class="cuerdas" aria-hidden="true"></canvas></div>';
    activas = new Cuerdas($('.cuerdas', pedido));
  }

  // ---------- Láminas: el producto abierto y el pedido. Cada una tiene su dirección (#frappe-oreo). ----------
  var disco = $('#disco'), pedido = $('#pedido'), abierto = null, origen = null;

  function pintarProducto(p) {
    var varias = p.pistas.length > 1, jam = Musica.solistas(p.pistas) > 1;
    disco.className = 'lamina ' + p.fondo + (p.sinFoto ? ' sin-foto' : '');
    disco.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button>' + (p.sinFoto ? '' : '<div class="lamina-foto">' + foto(p, '(min-width: 760px) 55vw, 100vw', true) + '</div>') +
      '<div class="info"><canvas class="cuerdas" aria-hidden="true"></canvas><h2 id="disco-nombre">' + p.nombre + '</h2>' + (p.idea ? '<p class="idea">' + p.idea + '</p>' : '') +
      '<p class="resumen"><span>' + (p.detalle || M.secciones.find(function (s) { return s.id === p.seccion; }).nota) + '</span><span class="precio">Bs ' + p.precio + '</span></p>' +
      '<button class="boton" type="button" data-sumar>Agregar a mi pedido</button>' + (p.historia ? '<p class="historia">' + p.historia + '</p>' : '') + (p.alergia ? '<p class="historia">' + p.alergia + '</p>' : '') +
      '<div class="mezcla"><button class="enlace" type="button" data-clave="' + p.id + '" data-escuchar="Escuchar a qué suena">' + TOCAR + '<span>Escuchar a qué suena</span></button>' +
      (varias ? '<p>Cada ingrediente toca un instrumento. Apágalos y préndelos: cambia la canción, no tu pedido.' + (jam ? ' ' + JAM : '') + '</p>' : '') +
      p.pistas.map(function (x, i) {
        return varias ? '<button type="button" class="pista" aria-pressed="true" data-pista="' + i + '"><span class="llave"></span><span class="de">' + x.de + '</span><span class="toca">' + x.toca + '</span></button>'
          : '<p class="pista"><span class="de">' + x.de + '</span><span class="toca">' + x.toca + '</span></p>';
      }).join('') + '</div></div>';
  }
  function despegar(desde) {   // la foto crece desde su lugar en la carta
    var f = $('.lamina-foto', disco);
    if (quieto.matches || !desde || !f) return;
    var a = desde.getBoundingClientRect(), b = f.getBoundingClientRect();
    f.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function mostrar() {
    var id = decodeURIComponent(location.hash.slice(1)), p = productos[id]; if (p && p.combo) p = null;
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
  $('#repetir').addEventListener('click', function (e) {
    if (!e.target.closest('button')) return;
    lista = Object.assign({}, ultimo); guardar('pedido', lista); pintarBarra(); ir('#mi-pedido');
  });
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
      cambiar(p.id, 1); confirmar(b, lista[p.id]);
    }
  });
  pedido.addEventListener('input', function (e) {
    if (e.target.id !== 'donde') return;
    e.target.value = e.target.value.replace(/\D|^0+/g, ''); mesa = numeroDeMesa(e.target.value);
    $('#enviar').href = porWhatsapp(mensaje());
    $('small', e.target.parentNode).textContent = e.target.value && !mesa ? 'Hay mesas del 1 al ' + M.mesas + '.' : 'Déjalo vacío si es para llevar.';
  });
  pedido.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cambiar]');
    if (e.target.closest('[data-escuchar]')) alternar('pedido', sumar(Object.keys(lista)));
    else if (e.target.closest('[data-otro]')) empezarOtro();
    else if (b) {
      var id = b.dataset.id, d = b.dataset.cambiar; if (Musica.clave) Musica.parar(); cambiar(id, +d); pintarPedido();
      var f = $('[data-id="' + id + '"][data-cambiar="' + d + '"]', pedido); if (f) f.focus();
    }
  });

  // ---------- Arranque ----------
  pintarBarra(); marcar(); setTimeout(principales.saludar, 500);
  if (productos[location.hash.slice(1)] || location.hash === '#mi-pedido') mostrar();
})();
