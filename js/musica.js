/*
  La música de la portada: un cuarteto que toca un blues de 12 compases y se repite sin corte.
  Son cuatro grabaciones reales de 30 segundos (audio/, hechas con herramientas/banda.py). Se bajan recién al tocar "Poner música".
  Con la página abierta como archivo suelto (file://) el navegador no deja leer el audio: entonces suenan con reproductores comunes.
*/
(function (global) {
  var VUELTA = 30, BORDE = 0.25;   // 12 compases; el pedacito que se repite en cada punta del archivo
  var BANDA = { contrabajo: 0, piano: -0.3, platillo: -0.35, saxo: 0.15 };   // dónde se para cada músico: -1 izquierda, 1 derecha
  var archivo = function (n) { return 'audio/' + n + '.mp3'; };
  var ctx, entrada, analizador, fuentes = [], sueltos = [], oyentes = [], sonidos = {}, turno = 0;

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
    sala.buffer = eco; cola.gain.value = 0.16; entra.gain.value = 0.76;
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
  function sonido(n) {
    return sonidos[n] || (sonidos[n] = fetch(archivo(n)).then(function (r) { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
      .then(function (b) { return ctx.decodeAudioData(b); }).catch(function (e) { delete sonidos[n]; throw e; }));
  }
  function avisar() { oyentes.forEach(function (f) { f(); }); }

  var Musica = global.Musica = {
    BANDA: BANDA,
    suena: false,
    cargando: false,   // los músicos todavía están llegando
    tocar: function () {
      var mio = ++turno; encender(); Musica.suena = Musica.cargando = true; avisar();
      Promise.all(Object.keys(BANDA).map(function (n) { return sonido(n).then(function (b) { return [n, b]; }); })).then(function (todos) {
        if (mio !== turno) return;
        var cuando = ctx.currentTime + 0.06;
        fuentes = todos.map(function (x) {
          var f = ctx.createBufferSource(), g = ctx.createGain(), lado = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
          if (lado.pan) lado.pan.value = BANDA[x[0]];
          f.buffer = x[1]; f.loop = true; f.loopStart = BORDE; f.loopEnd = BORDE + VUELTA;
          f.connect(g); g.connect(lado); lado.connect(entrada); f.start(cuando, BORDE);
          return { f: f, g: g };
        });
      }, function () {
        if (mio !== turno) return;
        sueltos = Object.keys(BANDA).map(function (n) { var a = new Audio(archivo(n)); a.loop = true; a.volume = 0.6; a.currentTime = BORDE; a.play().catch(function () { /* el navegador no quiso */ }); return a; });
      }).then(function () { if (mio === turno) { Musica.cargando = false; avisar(); } });
    },
    parar: function () {
      turno++;
      fuentes.forEach(function (x) { x.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); x.f.stop(ctx.currentTime + 0.4); });
      sueltos.forEach(function (a) { a.pause(); });
      fuentes = []; sueltos = []; Musica.suena = Musica.cargando = false; avisar();
    },
    // Niveles de 0 a 1 en n bandas, de graves a agudos, de lo que suena de verdad. Con ellos se mueven las cuerdas.
    niveles: function (n) {
      var r = [], k;
      if (sueltos.length) { var t = (performance.now() / 625) % 1; for (k = 0; k < n; k++) r.push(0.75 * Math.exp(-3 * ((t + k * 0.37) % 1))); return r; }
      var b = new Uint8Array(analizador.frequencyBinCount), desde = 45, hasta = 7000, paso = ctx.sampleRate / analizador.fftSize;
      analizador.getByteFrequencyData(b);
      for (k = 0; k < n; k++) {
        var d = Math.floor(desde * Math.pow(hasta / desde, k / n) / paso), h = Math.ceil(desde * Math.pow(hasta / desde, (k + 1) / n) / paso), m = 0;
        for (var j = d; j < h; j++) m = Math.max(m, b[j]);
        r.push(m / 255);
      }
      return r;
    },
    // Una cuerda del pentagrama (0 es la de abajo): una guitarra de verdad. Cuanto más rápido pasa el dedo, más clara suena.
    // Solo suena sobre la música: quien no la puso no tiene que oír nada, aunque roce las cuerdas al bajar.
    puntear: function (linea, fuerza) {
      if (!Musica.suena) return;
      sonido('cuerda-' + (linea + 1)).then(function (b) {
        var f = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
        f.buffer = b; q.type = 'lowpass'; q.frequency.value = 900 + fuerza * 5000; g.gain.value = 0.25 + fuerza * 0.6;
        f.connect(q); q.connect(g); g.connect(entrada); f.start();
      }, function () { var a = new Audio(archivo('cuerda-' + (linea + 1))); a.volume = 0.25 + fuerza * 0.6; a.play().catch(function () { /* sin audio, la cuerda igual vibra */ }); });
    },
    alCambiar: function (f) { oyentes.push(f); }
  };
})(window);
