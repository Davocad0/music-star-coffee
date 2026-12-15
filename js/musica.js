/*
  La banda. Cada instrumento es una grabación real de 30 segundos (audio/, hechas con herramientas/banda.py)
  y todas tocan el mismo blues de 12 compases. Por eso cualquier combinación de bebidas suena a una sola banda.

  - Los músicos se bajan recién cuando hacen falta, y entran a tiempo aunque lleguen tarde.
  - Si hay más de un solista, se turnan cada cuatro compases, como en una jam.
  - Con la carta abierta como archivo suelto (file://) el navegador no deja leer el audio:
    entonces suenan con reproductores comunes, y toca un solo solista.
*/
(function (global) {
  var VUELTA = 30, BORDE = 0.25, TURNO = 10;   // 12 compases; el borde que se repite en cada archivo; cuatro compases
  // lado: dónde se para cada músico (-1 izquierda, 1 derecha). nivel: cuánto se acerca al micrófono.
  // turno: es solista. papel: de estos toca uno solo a la vez.
  var BANDA = {
    'contrabajo': { papel: 'bajo' }, 'contrabajo-bossa': { papel: 'bajo' },
    'piano': { lado: -0.3 }, 'piano-solo': { lado: -0.2, turno: 'piano' },
    'saxo': { lado: 0.15, turno: 'saxo' }, 'trompeta': { lado: 0.2, nivel: 1.65, turno: 'trompeta' }, 'armonica': { nivel: 1.45, turno: 'armonica' },
    'flauta': { lado: 0.25, turno: 'flauta' }, 'chelo': { lado: 0.15, nivel: 1.2, turno: 'chelo' }, 'vibrafono': { lado: 0.35, turno: 'vibrafono' },
    'guitarra': { lado: 0.3, turno: 'guitarra' }, 'guitarra-electrica': { lado: 0.25, turno: 'electrica' },
    'guitarra-bossa': { lado: -0.25, turno: 'bossa' }, 'flauta-bossa': { lado: 0.25, turno: 'bossa' },
    'marimba': { lado: 0.4 }, 'armonica-acordes': { lado: 0.3, nivel: 1.5 },
    'escobillas': { lado: -0.15 }, 'platillo': { lado: -0.35 }, 'hihat': { lado: -0.3 }, 'redoblante': { lado: -0.1 },
    'bombo': {}, 'pandereta': { lado: 0.45, nivel: 1.5 }, 'semillas': { lado: 0.35 }
  };
  // Un pedido grande suena igual de fuerte que una bebida sola.
  var volumen = function (n) { return 0.85 / Math.pow(Math.max(0.6, n / 3), 0.4); };
  var archivo = function (n) { return 'audio/' + n + '.mp3'; };

  var ctx, entrada, analizador, inicio = 0, canales = [], oyentes = [], bytes = {}, sonidos = {};

  // La consola: un poco de sala, un compresor suave y un tope redondo que evita la distorsión.
  function consola(x) {
    var entra = x.createGain(), compresor = x.createDynamicsCompressor(), tope = x.createWaveShaper(), sala = x.createConvolver(), cola = x.createGain();
    compresor.threshold.value = -16; compresor.ratio.value = 2.5; compresor.knee.value = 12; compresor.attack.value = 0.008; compresor.release.value = 0.2;
    tope.curve = Float32Array.from({ length: 4097 }, function (_, i) { var v = i / 2048 - 1, a = Math.abs(v); return a < 0.75 ? v : Math.sign(v) * (0.75 + 0.2 * Math.tanh((a - 0.75) / 0.2)); });
    // La sala: un cuarto chico y tibio, distinto en cada oído.
    var largo = x.sampleRate * 1.3, eco = x.createBuffer(2, largo, x.sampleRate);
    for (var c = 0; c < 2; c++) for (var d = eco.getChannelData(c), y = 0, i = x.sampleRate * 0.012 | 0; i < largo; i++) {
      var t = i / largo; y += (Math.random() * 2 - 1 - y) * (0.5 - 0.38 * t); d[i] = y * Math.pow(1 - t, 3.2);
    }
    sala.buffer = eco; cola.gain.value = 0.16;
    entra.connect(compresor); entra.connect(sala); sala.connect(cola); cola.connect(compresor); compresor.connect(tope);
    return { entra: entra, sale: tope };
  }
  function encender() {
    if (!ctx) {
      ctx = new (global.AudioContext || global.webkitAudioContext)();
      var mesa = consola(ctx); entrada = mesa.entra; analizador = ctx.createAnalyser();
      analizador.fftSize = 2048; analizador.smoothingTimeConstant = 0.7;
      mesa.sale.connect(analizador); analizador.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  function bajar(n) {
    return bytes[n] || (bytes[n] = fetch(archivo(n)).then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(function (e) { delete bytes[n]; throw e; }));
  }
  function sonido(n) {
    return sonidos[n] || (sonidos[n] = bajar(n).then(function (b) { return ctx.decodeAudioData(b.slice(0)); }).catch(function (e) { delete sonidos[n]; throw e; }));
  }
  function avisar() { oyentes.forEach(function (f) { f(Musica.clave); }); }

  // Quién toca ahora y quién espera. Un canal está prendido si alguna de las bebidas que lo piden lo tiene prendido.
  function repartir() {
    var solistas = [];
    canales.forEach(function (c) { c.prendido = c.pistas.some(function (p) { return !p.callada; }); if (c.turno && c.prendido && solistas.indexOf(c.turno) < 0) solistas.push(c.turno); });
    canales.forEach(function (c) {
      var toca = function (vuelta) { return c.prendido && (!c.turno || solistas[vuelta % solistas.length] === c.turno) ? BANDA[c.nombre].nivel || 1 : 0; };
      if (c.suelto) { c.suelto.volume = Math.min(1, toca(0) * 0.6); return; }
      if (!c.ganancia) return;
      var ahora = ctx.currentTime, v = Math.max(0, Math.floor((ahora - inicio + 0.05) / TURNO)), g = c.ganancia.gain;
      g.cancelScheduledValues(ahora); g.setTargetAtTime(toca(v), ahora, 0.02);
      if (c.turno && c.prendido && solistas.length > 1) for (var k = v + 1; k < v + 120; k++) g.setTargetAtTime(toca(k), inicio + k * TURNO - 0.05, 0.015);   // veinte minutos de jam
    });
  }
  function entrar(c, buffer) {
    var ahora = ctx.currentTime + 0.06; if (!inicio) inicio = ahora;
    var cuando = Math.max(ahora, inicio), lado = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (lado.pan) lado.pan.value = BANDA[c.nombre].lado || 0;
    c.ganancia = ctx.createGain(); c.ganancia.gain.value = 0; c.fuente = ctx.createBufferSource();
    c.fuente.buffer = buffer; c.fuente.loop = true; c.fuente.loopStart = BORDE; c.fuente.loopEnd = BORDE + VUELTA;
    c.fuente.connect(c.ganancia); c.ganancia.connect(lado); lado.connect(entrada);
    c.fuente.start(cuando, BORDE + (cuando - inicio) % VUELTA);
  }
  function sueltos(mios) {
    mios.forEach(function (c) { if (c.ganancia) return; c.suelto = new Audio(archivo(c.nombre)); c.suelto.loop = true; c.suelto.currentTime = BORDE; c.suelto.play().catch(function () { /* el navegador no quiso */ }); });
    repartir();
  }

  var Musica = global.Musica = {
    BANDA: BANDA, consola: consola, volumen: volumen,
    clave: null,       // qué está sonando: el id de un producto, "pedido" o null
    cargando: false,   // la banda todavía está llegando
    tocar: function (clave, pistas) {
      Musica.parar(true); encender();
      var mios = canales = []; inicio = 0;
      pistas.forEach(function (p, i) {
        p.audio.forEach(function (n) {
          var info = BANDA[n], c = mios.find(function (x) { return x.nombre === n || (info.papel && x.papel === info.papel); });
          if (!c) mios.push(c = { nombre: n, papel: info.papel, turno: info.turno, pistas: [] });
          c.pistas.push(pistas[i]);
        });
      });
      entrada.gain.setTargetAtTime(volumen(mios.length), ctx.currentTime, 0.01);
      Musica.clave = clave; Musica.cargando = true; Musica.pistas = pistas; avisar();
      var listos = [], vigente = function () { return canales === mios; };
      var arrancar = function () {
        if (!vigente() || !listos.length) return;
        listos.splice(0).forEach(function (x) { entrar(x[0], x[1]); }); repartir();
        if (Musica.cargando) { Musica.cargando = false; avisar(); }
      };
      // Arrancan juntos. Si alguno demora más de un segundo, los demás empiezan y él se suma en su lugar.
      var espera = setTimeout(arrancar, 1200), faltan = mios.length;
      mios.forEach(function (c) {
        sonido(c.nombre).then(function (b) { listos.push([c, b]); }, function () { c.fallo = true; }).then(function () {
          if (--faltan === 0) { clearTimeout(espera); if (vigente() && mios.every(function (x) { return x.fallo; })) { Musica.cargando = false; sueltos(mios); avisar(); } }
          if (faltan === 0 || inicio) arrancar();
        });
      });
    },
    parar: function (sinAviso) {
      canales.forEach(function (c) {
        if (c.suelto) c.suelto.pause();
        if (c.ganancia) { c.ganancia.gain.cancelScheduledValues(ctx.currentTime); c.ganancia.gain.setTargetAtTime(0, ctx.currentTime, 0.04); c.fuente.stop(ctx.currentTime + 0.4); }
      });
      canales = []; Musica.clave = null; Musica.cargando = false; if (!sinAviso) avisar();
    },
    callar: function (i, si) { if (Musica.pistas && Musica.pistas[i]) { Musica.pistas[i].callada = si; repartir(); } },
    // Cuántos solistas distintos hay en una lista de pistas.
    solistas: function (pistas) {
      var s = {}; pistas.forEach(function (p) { p.audio.forEach(function (n) { if (BANDA[n].turno) s[BANDA[n].turno] = 1; }); }); return Object.keys(s).length;
    },
    // Niveles de 0 a 1 en n bandas, de graves a agudos, de lo que suena de verdad.
    niveles: function (n) {
      var b = new Uint8Array(analizador.frequencyBinCount), r = [], desde = 45, hasta = 7000, paso = ctx.sampleRate / analizador.fftSize;
      if (canales.some(function (c) { return c.suelto; })) { var t = (performance.now() / 625) % 1; for (var k = 0; k < n; k++) r.push(0.75 * Math.exp(-3 * ((t + k * 0.37) % 1))); return r; }
      analizador.getByteFrequencyData(b);
      for (var i = 0; i < n; i++) {
        var d = Math.floor(desde * Math.pow(hasta / desde, i / n) / paso), h = Math.ceil(desde * Math.pow(hasta / desde, (i + 1) / n) / paso), m = 0;
        for (var j = d; j < h; j++) m = Math.max(m, b[j]);
        r.push(m / 255);
      }
      return r;
    },
    // Una cuerda del pentagrama (0 es la de abajo): una guitarra de verdad. Cuanto más rápido pasa el dedo, más clara suena.
    puntear: function (linea, fuerza) {
      encender();
      sonido('cuerda-' + (linea + 1)).then(function (b) {
        var f = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
        f.buffer = b; q.type = 'lowpass'; q.frequency.value = 900 + fuerza * 5000; g.gain.value = 0.25 + fuerza * 0.6;
        f.connect(q); q.connect(g); g.connect(entrada); f.start();
      }, function () { var a = new Audio(archivo('cuerda-' + (linea + 1))); a.volume = 0.25 + fuerza * 0.6; a.play().catch(function () { /* sin audio, la cuerda igual vibra */ }); });
    },
    preparar: function () { for (var i = 1; i < 6; i++) bajar('cuerda-' + i).catch(function () { /* se intenta de nuevo al tocarla */ }); },
    alCambiar: function (f) { oyentes.push(f); }
  };
})(window);
