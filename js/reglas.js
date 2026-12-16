/*
  Las reglas de la venta: cuánto es, qué se sugiere, qué combo toca a esta hora y si está abierto.
  No tocan la página, así se prueban solas (pruebas/carta.test.mjs).
*/
(function (global) {
  var M = global.MENU, DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], NOTAS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  var productos = {}, seccion = {};
  M.secciones.forEach(function (s) { s.productos.forEach(function (p) { p.fondo = s.fondo; p.sinFoto = !!s.sinFotos; productos[p.id] = p; seccion[p.id] = s; }); });
  var combos = M.combos.filter(function (c) { return c.precio; });
  var suelto = function (c) { return c.productos.reduce(function (n, id) { return n + productos[id].precio; }, 0); };
  var veces = function (c, lista) { return Math.min.apply(null, c.productos.map(function (id) { return lista[id] || 0; })); };

  // La hora de Santa Cruz, esté donde esté el celular: Bolivia va cuatro horas detrás de la universal, todo el año.
  function reloj(fecha) { var d = new Date((fecha || new Date()).getTime() - 4 * 3600000); return { dia: d.getUTCDay(), minutos: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
  function minutos(hora) { var p = hora.split(':'); return p[0] * 60 + +p[1]; }
  // El próximo día de la lista que todavía no pasó esa hora: 'hoy', 'mañana' o 'el lunes'.
  function proximo(dias, hora, r) {
    for (var n = 0; n < 8; n++) if (dias.indexOf((r.dia + n) % 7) >= 0 && (n || r.minutos < minutos(hora))) return n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'el ' + DIAS[(r.dia + n) % 7];
  }

  global.Reglas = {
    productos: productos,
    seccion: function (id) { return seccion[id]; },
    veces: veces,
    cuenta: function (lista) {
      var r = combos.map(function (c) { var n = veces(c, lista); return { id: c.id, nombre: c.nombre, veces: n, rebaja: n * (suelto(c) - c.precio) }; }).filter(function (c) { return c.veces; });
      var sueltos = Object.keys(lista).reduce(function (n, id) { return n + lista[id] * productos[id].precio; }, 0);
      return { total: r.reduce(function (n, c) { return n - c.rebaja; }, sueltos), combos: r };
    },
    // Una sola cosa, y solo si le falta para tomar o para comer. Primero, la mitad que completa un combo.
    sugerencia: function (lista) {
      var ids = Object.keys(lista), toma = ids.filter(function (id) { return seccion[id].bebida; }).length;
      if (!ids.length || (toma && toma < ids.length)) return null;
      var c = combos.find(function (c) { return c.productos.some(function (id) { return lista[id]; }); });
      var id = c ? c.productos.find(function (id) { return !lista[id]; }) : seccion[ids[0]].sugiere;
      return { id: id, mas: productos[id].precio - (c ? suelto(c) - c.precio : 0), combo: !!c };
    },
    combosDeAhora: function (fecha) {
      var ahora = reloj(fecha).minutos, i = M.combos.findIndex(function (c) { return !c.hasta || ahora < minutos(c.hasta); });
      return M.combos.slice(i).concat(M.combos.slice(0, i));
    },
    diaDelAlmuerzo: function (fecha) { return proximo(M.almuerzo.dias, M.almuerzo.hasta, reloj(fecha)); },
    horario: function () {
      var h = M.horario; if (!h) return '';
      var t = DIAS[h.dias[0]] + ' a ' + DIAS[h.dias[h.dias.length - 1]] + ', de ' + h.abre + ' a ' + h.cierra;
      return t[0].toUpperCase() + t.slice(1);
    },
    estado: function (fecha) {
      var h = M.horario, r = reloj(fecha); if (!h) return null;
      if (h.dias.indexOf(r.dia) >= 0 && r.minutos >= minutos(h.abre) && r.minutos < minutos(h.cierra)) return { abierto: true };
      return { abierto: false, dia: proximo(h.dias, h.abre, r), hora: h.abre };
    },
    // La hora que se propone para pasar: dentro de media hora, redonda.
    enUnRato: function (fecha) { var m = Math.ceil((reloj(fecha).minutos + 30) / 10) * 10 % 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); },
    revisarHora: function (hora, fecha) {
      var h = M.horario, e = this.estado(fecha), m = minutos(hora);
      if (h && m < minutos(h.abre)) return 'Abrimos a las ' + h.abre + '.';
      if (h && m >= minutos(h.cierra)) return 'Cerramos a las ' + h.cierra + '.';
      return (!e || e.abierto || e.dia === 'hoy') && m < reloj(fecha).minutos ? 'Esa hora ya pasó.' : '';
    },
    // Para llamar el pedido en voz alta y reconocer su comprobante: "Sol 47". Sale al azar en cada celular.
    codigo: function (a, b) {
      a = a === undefined ? Math.random() : a; b = b === undefined ? Math.random() : b;
      return NOTAS[Math.floor(a * 7)] + ' ' + (10 + Math.floor(b * 90));
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
