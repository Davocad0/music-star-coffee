/* La carta del celular: arma las secciones, abre cada producto y lleva el pedido. */
(function () {
  var M = window.MENU, $ = function (s, r) { return (r || document).querySelector(s); };
  var productos = Reglas.productos, combos = {};
  M.combos.forEach(function (c) { if (c.precio) combos[c.id] = c; });

  var descripcion = function (p) { return p.nombre + '. ' + p.idea; };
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
      '<span class="foto">' + foto(p, grande ? '(min-width: 760px) 25vw, 100vw' : '(min-width: 760px) 33vw, 50vw') + '</span><span class="pie-foto">' +
      (p.destacado ? '<span class="favorito">' + p.destacado + '</span>' : '') +
      '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio + '</span></span>' + (p.detalle ? '<span class="detalle">' + p.detalle + '</span>' : '') + '</span></a>' + enFoto(p) + '</li>';
  }
  function renglon(p) {
    return '<li><a href="#' + p.id + '" data-producto="' + p.id + '"><span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio + '</span></span>' + (p.detalle ? '<span class="detalle">' + p.detalle + '</span>' : '') + '</a>' + mas(p) + '</li>';
  }
  function cabeza(s) {
    return '<div class="cabeza"><h2>' + s.titulo + '</h2><p>' + s.nota + (s.extra ? ' Con ' + s.extra.nombre.toLowerCase() + ', ' + s.extra.precio + ' más.' : '') + '</p></div>';
  }
  function casa(s) {
    var p = s.productos[0];
    return '<section class="casa ' + s.fondo + '" id="' + s.id + '"><a class="pieza" href="#' + p.id + '" data-producto="' + p.id + '"><span class="foto">' + foto(p, '(min-width: 760px) 55vw, 100vw') + '</span></a>' +
      '<div class="casa-texto"><p class="favorito">La especialidad de la casa</p><h2>' + p.nombre + ' <span class="precio">' + p.precio + '</span></h2><p class="detalle">' + p.detalle + '</p><p>' + p.historia + '</p>' +
      '<p class="casa-botones"><button class="boton" type="button" data-agregar="' + p.id + '">Agregar a mi pedido</button></p></div></section>';
  }
  // Los combos van primero, y adelante el de esta hora: a la mañana uno, después el otro.
  var dia = Reglas.diaDelAlmuerzo(), almuerzo = dia.indexOf('el ') ? 'el de ' + dia : 'el del ' + dia.slice(3);
  function duo(c, i) {
    var sueltos = c.productos.reduce(function (n, id) { return n + productos[id].precio; }, 0);
    return '<div class="duo"><div class="duo-foto ' + c.fondo + '">' + foto(c, i ? '(min-width: 760px) 50vw, 50vw' : '(min-width: 760px) 50vw, 100vw', !i) + (c.precio ? enFoto(c) : '') + '</div>' +
      '<p class="duo-texto"><span class="nombre">' + c.nombre + (c.precio ? ' <span class="precio">' + c.precio + '</span>' : '') + '</span><span class="detalle">' + c.detalle + (c.precio ? ' Por separado, ' + sueltos + '.' : ' Pregunta el precio.') + '</span></p></div>';
  }
  $('#menu').innerHTML =
    '<section class="seccion hielo" id="combos"><div class="cabeza"><h2>Combos</h2><p>Dos que suenan bien juntos.</p></div><div class="duos">' + Reglas.combosDeAhora().map(duo).join('') + '</div>' +
      (dia === 'hoy' ? '<p class="recordar"><a class="enlace" href="#almuerzo">' + M.almuerzo.nombre + ': reserva hasta las ' + M.almuerzo.hasta + '</a></p>' : '') + '</section>' +
    M.secciones.map(function (s) {
      if (s.id === 'casa') return casa(s);
      return '<section class="seccion ' + s.fondo + '" id="' + s.id + '">' + cabeza(s) + (s.sinFotos ? '<ul class="lista">' + s.productos.map(renglon).join('') + '</ul></section>' : '<ul class="galeria' + ({ 2: ' galeria--dos', 3: ' galeria--tres', 6: ' galeria--tres' }[s.productos.length] || '') + '">' + s.productos.map(pieza).join('') + '</ul></section>');
    }).join('') +
    '<section class="almuerzo borgona" id="almuerzo"><h2>' + M.almuerzo.nombre + (M.almuerzo.precio ? ' <span class="precio">' + M.almuerzo.precio + '</span>' : '') + '</h2><p>' + M.almuerzo.detalle + (M.almuerzo.precio ? '' : ' Pregunta el precio.') + '</p>' + (M.whatsapp ? '<a class="enlace" target="_blank" rel="noopener" href="' + porWhatsapp('Hola, quiero reservar el almuerzo' + almuerzo.slice(2) + '.') + '">Reservar ' + almuerzo + '</a>' : '') + '</section>';

  $('.pie').innerHTML = '<p class="pie-nombre">' + M.nombre + '</p><p>' + M.direccion + '.' + (M.horario ? '<br>' + Reglas.horario() + '.' : '') + '</p><p>Precios en bolivianos (Bs). Pago ' + M.pago + '. Las fotos son referenciales.</p>';
  var cerrado = function () { var e = Reglas.estado(); return e && !e.abierto ? e : null; };
  var avisoCerrado = function () { var e = cerrado(); return e ? 'Ahora está cerrado. Abrimos ' + e.dia + ' a las ' + e.hora + '.' : ''; };
  if (cerrado()) $('.bajada').textContent = avisoCerrado();
  if (mesa) { $('#mesa').textContent = 'Mesa ' + mesa; $('#mesa').hidden = false; }

  // ---------- Índice ----------
  var partes = [{ id: 'combos', t: 'Combos' }].concat(M.secciones.map(function (s) { return { id: s.id, t: s.corto }; }), { id: 'almuerzo', t: 'Almuerzo' });
  var indice = $('.indice');
  indice.insertAdjacentHTML('beforeend', partes.map(function (f) { return '<a href="#' + f.id + '">' + f.t + '</a>'; }).join(''));
  function marcar() {
    var y = indice.getBoundingClientRect().bottom + 80, actual = -1, fin = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    partes.forEach(function (f, i) { if (document.getElementById(f.id).getBoundingClientRect().top <= y) actual = i; });
    if (fin) actual = partes.length - 1;
    indice.querySelectorAll('a').forEach(function (a, i) { if (i !== actual) return a.removeAttribute('aria-current'); if (a.hasAttribute('aria-current')) return; a.setAttribute('aria-current', 'true'); indice.scrollTo({ left: a.offsetLeft - (indice.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); });
  }
  addEventListener('scroll', marcar, { passive: true });

  // ---------- Música ----------
  // Una sola música, la de la portada. Sigue mientras la persona mira la carta, y se pausa también desde el índice.
  var cuerdas = new Cuerdas($('#cuerdas')), alternar = function () { if (Musica.suena) Musica.parar(); else Musica.tocar(); };
  $('#poner').addEventListener('click', alternar); $('#pausa').addEventListener('click', alternar);
  Musica.alCambiar(function () {
    var b = $('#poner'), si = Musica.suena;
    document.documentElement.classList.toggle('suena', si && !Musica.cargando);
    b.classList.toggle('tocando', si); b.lastElementChild.textContent = !si ? 'Poner música' : Musica.cargando ? 'Llegan los músicos' : 'Pausar';
    $('#pausa').hidden = !si; if (si) cuerdas.mover();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Musica.suena) Musica.parar(); });

  // ---------- Agregar ----------
  $('#menu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-agregar]');
    if (b) {
      cambiar(b.dataset.agregar, 1); confirmar(b, lista[b.dataset.agregar]);
    }
    if ((b = e.target.closest('[data-d]'))) {
      var m = b.parentNode, id = m.dataset.mas; cambiar(id, +b.dataset.d);
      if (lleva(id)) latir($('b', m)); else $('[data-d="1"]', m).focus({ preventScroll: true });
    }
  });
  function confirmar(b, n) {
    b.textContent = 'Agregado. Llevas ' + n;
    clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = 'Agregar otro'; }, 1500);
  }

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
  var total = function () { return Reglas.cuenta(lista).total; };
  // Un combo entra como sus dos productos, y el precio de combo sale solo. Así cuesta lo mismo pedirlo junto o suelto.
  var lleva = function (id) { return combos[id] ? Reglas.veces(combos[id], lista) : lista[id] || 0; };
  function cambiar(id, d) {
    (combos[id] ? combos[id].productos : [id]).forEach(function (uno) { lista[uno] = Math.min(99, (lista[uno] || 0) + d); if (lista[uno] <= 0) delete lista[uno]; });
    guardar('pedido', lista);
    $('#aviso').textContent = (combos[id] || productos[id]).nombre + ': ' + lleva(id) + ' en tu pedido. Total, ' + total() + ' bolivianos.';
    pintarBarra();
  }
  function pintarBarra() {
    var n = cuantos(), b = $('#barra'), nueva = b.hidden; document.body.classList.toggle('con-barra', !!n);
    b.innerHTML = '<span>Ver mi pedido (' + n + ')</span><b>Bs ' + total() + '</b>'; if (nueva !== !n) b.hidden = !n; else if (n) latir(b.lastElementChild);
    document.querySelectorAll('[data-mas]').forEach(function (m) { var k = lleva(m.dataset.mas); m.classList.toggle('lleva', !!k); if (k) $('b', m).textContent = k; });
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
  // El número del pedido (Sol 47) sirve para llamarlo y para reconocer el comprobante. Dura hasta empezar otro.
  var numero = null; try { numero = (/^[A-Z][a-z]{1,2} \d\d$/.exec(localStorage.getItem('numero-de-pedido')) || [null])[0]; } catch (e) { /* sin almacenamiento */ }
  function numerar() { if (!numero) { numero = Reglas.codigo(); try { localStorage.setItem('numero-de-pedido', numero); } catch (e) { /* vive solo en la página */ } } return numero; }
  var hora = null;          // a qué hora pasa a buscarlo; null es ahora
  var sugerir = true, sumado = null;   // se sugiere una sola vez por pedido
  function empezarOtro() {
    numero = hora = sumado = null; sugerir = true; try { localStorage.removeItem('numero-de-pedido'); } catch (e) { /* igual */ }
    ultimo = lista; guardar('ultimo-pedido', ultimo); lista = {}; guardar('pedido', lista);
    $('#aviso').textContent = 'Listo, tu pedido quedó guardado para la próxima.'; pintarBarra(); cerrar();
  }
  function paraCuando() {
    var c = cerrado(), h = hora || (c && c.hora); if (!h) return '';
    return ', para ' + (c ? c.dia + ' a las ' : 'las ') + h.replace(/^0/, '');
  }
  // "sugerido" queda en el mensaje para contar, buscándolo en WhatsApp, cuántas veces sirvió la sugerencia.
  function mensaje() {
    var c = Reglas.cuenta(lista);
    return (mesa ? 'Hola, somos la mesa ' + mesa + '. Queremos pedir:' : 'Hola, quiero pedir para llevar' + paraCuando() + ':') + '\nPedido ' + numerar() + '\n' +
      Object.keys(lista).map(function (id) { return lista[id] + ' × ' + productos[id].nombre + (id === sumado ? ' (sugerido)' : ''); }).join('\n') +
      c.combos.map(function (x) { return '\nCombo: −' + x.rebaja; }).join('') + '\nTotal: Bs ' + c.total;
  }
  // El QR de pago no trae el monto: la persona lo escribe en la app de su banco.
  function pagar(abierto) {
    return '<details class="pagar"' + (abierto ? ' open' : '') + '><summary>Pagar con QR</summary>' +
      '<img src="' + M.cobro.qr + '" width="955" height="955" alt="Código QR para pagar">' +
      '<p>Guarda este QR, súbelo en la app de tu banco y escribe <b>Bs ' + total() + '</b>. En el motivo pon <b>' + numerar() + '</b>. Sale a nombre de ' + M.cobro.nombre + '.</p>' +
      (M.whatsapp ? '<p>Después manda el comprobante por el mismo WhatsApp.</p>' : '') +
      '<a class="enlace" href="' + M.cobro.qr + '" download="pago-music-star-coffee.png">Guardar el QR</a></details>';
  }
  function ofrecer() {
    var x = sugerir && Reglas.sugerencia(lista), p = x && productos[x.id]; if (!x) return '';
    return '<div class="sugerencia"><p>¿Le sumas ' + (p.una ? 'una ' : 'un ') + p.nombre.toLowerCase() + '?<small>' + (x.combo ? 'En combo te sale a Bs ' : 'Bs ') + x.mas + '.</small></p><button class="boton" type="button" data-aceptar="' + x.id + '">Agregar</button></div>';
  }
  // Para llevar: ahora o a una hora. Con el local cerrado, solo a una hora del próximo día que abre.
  function cuando() {
    var c = cerrado(), h = hora || (c && c.hora), b = function (v, t) { return '<button type="button" data-cuando="' + v + '" aria-pressed="' + (!!hora === !!v) + '">' + t + '</button>'; };
    return '<div class="cuando"' + (mesa ? ' hidden' : '') + '><p id="cuando">¿Para cuándo?<small>' + (c ? avisoCerrado() : 'Elige una hora y te espera listo.') + '</small></p>' +
      (c ? '' : '<span class="elegir">' + b('', 'Ahora') + b('1', 'A una hora') + '</span>') +
      (h ? '<label class="hora"><span>Paso ' + (c ? c.dia + ' ' : '') + 'a las<small id="reparo">' + Reglas.revisarHora(h) + '</small></span><input id="hora" type="time" value="' + h.replace(/^(\d):/, '0$1:') + '"></label>' : '') + '</div>';
  }
  function pintarPedido() {
    var ids = Object.keys(lista), pagando = !!$('.pagar[open]', pedido), cuenta = Reglas.cuenta(lista);
    if (!ids.length) return cerrar();
    pedido.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button><div class="info"><h2 id="pedido-titulo">Tu pedido</h2><p class="favorito">Pedido ' + numerar() + (mesaDelQr ? ', mesa ' + mesa : '') + '</p>' +
      '<ul class="renglones">' + ids.map(function (id) {
        var p = productos[id], b = function (d, t) { return '<button type="button" data-cambiar="' + d + '" data-id="' + id + '" aria-label="' + t + ' ' + p.nombre + '">' + (d > 0 ? '+' : '−') + '</button>'; };
        return (p.sinFoto ? '<li class="sin-foto">' : '<li>' + foto(p, '64px')) + '<span class="nombre">' + p.nombre + ' <span class="precio">' + p.precio * lista[id] + '</span></span><span class="pasos">' + b(-1, 'Quitar uno:') + '<b>' + lista[id] + '</b>' + b(1, 'Agregar otro:') + '</span></li>';
      }).join('') + '</ul>' + ofrecer() +
      cuenta.combos.map(function (c) { return '<p class="rebaja"><span>Combo ' + c.nombre.toLowerCase() + (c.veces > 1 ? ' × ' + c.veces : '') + '</span><span>−' + c.rebaja + '</span></p>'; }).join('') +
      '<p class="suma"><span>Total</span><span>Bs ' + cuenta.total + '</span></p>' +
      (M.whatsapp && !mesaDelQr ? '<label class="donde"><span>¿En qué mesa estás?<small>Déjalo vacío si es para llevar.</small></span><input id="donde" type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="' + (mesa || '') + '"></label>' + cuando() : '') +
      (M.whatsapp ? '<a class="boton" id="enviar" target="_blank" rel="noopener" href="' + porWhatsapp(mensaje()) + '">Enviar el pedido por WhatsApp</a><p class="muestra">Se abre WhatsApp con el pedido ya escrito. Solo falta enviarlo.</p>' : '<p class="muestra">Muestra esta pantalla en el mostrador para pedir.</p>') +
      (M.cobro ? pagar(pagando) : '') +
      '<button class="enlace" type="button" data-otro>Ya lo pedí, empezar otro</button></div>';
  }

  // ---------- Láminas: el producto abierto y el pedido. Cada una tiene su dirección (#frappe-oreo). ----------
  var disco = $('#disco'), pedido = $('#pedido'), abierto = null, origen = null;

  function pintarProducto(p) {
    disco.className = 'lamina ' + p.fondo + (p.sinFoto ? ' sin-foto' : '');
    disco.innerHTML = '<button class="cerrar" type="button" data-cerrar>Cerrar</button>' + (p.sinFoto ? '' : '<div class="lamina-foto">' + foto(p, '(min-width: 760px) 55vw, 100vw', true) + '</div>') +
      '<div class="info"><h2 id="disco-nombre">' + p.nombre + '</h2>' + (p.idea ? '<p class="idea">' + p.idea + '</p>' : '') +
      '<p class="resumen"><span>' + (p.detalle || M.secciones.find(function (s) { return s.id === p.seccion; }).nota) + '</span><span class="precio">Bs ' + p.precio + '</span></p>' +
      '<button class="boton" type="button" data-sumar>Agregar a mi pedido</button>' + (p.historia ? '<p class="historia">' + p.historia + '</p>' : '') + (p.alergia ? '<p class="historia">' + p.alergia + '</p>' : '') + '</div>';
  }
  function despegar(desde) {   // la foto crece desde su lugar en la carta
    var f = $('.lamina-foto', disco);
    if (quieto.matches || !desde || !f) return;
    var a = desde.getBoundingClientRect(), b = f.getBoundingClientRect();
    f.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function mostrar() {
    var id = decodeURIComponent(location.hash.slice(1)), p = productos[id];
    if (disco.open && !p) disco.close();
    if (pedido.open && id !== 'mi-pedido') pedido.close();
    abierto = p ? id : null;
    if (p) {
      pintarProducto(p); if (!disco.open) disco.showModal();
      disco.scrollTop = 0; despegar(origen);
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
    var b = e.target.closest('[data-sumar]'); if (b && productos[abierto]) { cambiar(abierto, 1); confirmar(b, lista[abierto]); }
  });
  pedido.addEventListener('input', function (e) {
    if (e.target.id === 'hora') { if (e.target.value) hora = e.target.value; $('#reparo').textContent = Reglas.revisarHora(hora); }
    else if (e.target.id === 'donde') {
      e.target.value = e.target.value.replace(/\D|^0+/g, ''); mesa = numeroDeMesa(e.target.value);
      $('small', e.target.parentNode).textContent = e.target.value && !mesa ? 'Hay mesas del 1 al ' + M.mesas + '.' : 'Déjalo vacío si es para llevar.';
      $('.cuando', pedido).hidden = !!mesa;
    } else return;
    $('#enviar').href = porWhatsapp(mensaje());
  });
  // Si cerró el pedido sin tomar la sugerencia, no se le insiste.
  pedido.addEventListener('close', function () { if ($('.sugerencia', pedido)) sugerir = false; });
  pedido.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cambiar], [data-aceptar], [data-cuando]'), vuelve = null;
    if (e.target.closest('[data-otro]')) return empezarOtro();
    if (!b) return;
    if (b.dataset.cambiar) { cambiar(b.dataset.id, +b.dataset.cambiar); vuelve = '[data-id="' + b.dataset.id + '"][data-cambiar="' + b.dataset.cambiar + '"]'; }
    else if (b.dataset.aceptar) { sugerir = false; sumado = b.dataset.aceptar; cambiar(sumado, 1); vuelve = '[data-id="' + sumado + '"][data-cambiar="1"]'; }
    else { hora = b.dataset.cuando ? Reglas.enUnRato() : null; vuelve = hora ? '#hora' : '[data-cuando=""]'; }
    pintarPedido(); if ((b = $(vuelve, pedido))) b.focus({ preventScroll: true });
  });

  // ---------- Arranque ----------
  pintarBarra(); marcar(); setTimeout(cuerdas.saludar, 500);
  if (productos[location.hash.slice(1)] || location.hash === '#mi-pedido') mostrar();
})();
