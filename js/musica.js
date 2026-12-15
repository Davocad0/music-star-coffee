/*
  El motor de música. No hay archivos de audio: todo se sintetiza con Web Audio.

  Todas las canciones van al mismo tempo y sobre los mismos cuatro acordes. Por eso cualquier
  combinación de bebidas y masas suena bien junta, y un pedido se puede escuchar como una sola canción.

  Un patrón es un compás de 16 pasos. En los instrumentos con nota, cada número es una nota del acorde
  y "x" es el acorde entero. En la batería, cada letra es un golpe (ver GOLPES).
*/
(function (global) {
  var BPM = 96, PASO = 60 / BPM / 4, SWING = PASO * 0.16;
  // Am7, Fmaj7, C, G: nota del bajo y notas del acorde, en números MIDI.
  var ACORDES = [
    { raiz: 33, notas: [57, 60, 64, 67] }, { raiz: 29, notas: [57, 60, 64, 65] },
    { raiz: 36, notas: [55, 60, 64, 67] }, { raiz: 31, notas: [55, 59, 62, 67] }
  ];
  var BAJO = [0, 7, 12, 10];
  var MELODIA = [69, 72, 74, 76, 79, 81, 84];
  var CUERDAS = [57, 60, 64, 67, 72];   // la, do, mi, sol, do
  var hz = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  // Con más pistas, cada una baja un poco: un pedido grande suena igual de fuerte que una bebida sola.
  var volumen = function (pistas) { return 0.42 / Math.sqrt(Math.max(1, pistas / 3)); };

  function crearMotor(ctx) {
    var salida = ctx.createGain(), compresor = ctx.createDynamicsCompressor(), analizador = ctx.createAnalyser(), tope = ctx.createWaveShaper();
    salida.gain.value = volumen(3); compresor.threshold.value = -16; compresor.ratio.value = 6;
    analizador.fftSize = 1024; analizador.smoothingTimeConstant = 0.72;
    // El tope redondea los picos: por más bebidas que suenen juntas, nunca se oye roto.
    tope.curve = Float32Array.from({ length: 1025 }, function (_, i) { return 0.95 * Math.tanh((i / 512 - 1) * 1.6); });
    salida.connect(compresor); compresor.connect(tope); tope.connect(analizador); analizador.connect(ctx.destination);

    var ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), datos = ruido.getChannelData(0);
    for (var i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

    // ---------- Piezas ----------
    function sobre(t, pico, ataque, caida, a) {
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(pico, t + ataque);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
      g.connect(a); return g;
    }
    function osc(tipo, f, t, dur, a, desafine) {
      var o = ctx.createOscillator();
      o.type = tipo; o.frequency.setValueAtTime(f, t); if (desafine) o.detune.value = desafine;
      o.connect(a); o.start(t); o.stop(t + dur); return o;
    }
    function filtro(tipo, f, q, a) {
      var b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(a); return b;
    }
    function soplo(t, tipo, f, q, pico, caida, a) {
      var s = ctx.createBufferSource(); s.buffer = ruido;
      s.connect(filtro(tipo, f, q, sobre(t, pico, 0.001, caida, a)));
      s.start(t, Math.random() * 0.5, caida + 0.05);
    }
    function golpe(t, desde, hasta, caida, pico, a) {
      var o = osc('sine', desde, t, caida + 0.1, sobre(t, pico, 0.002, caida, a));
      o.frequency.exponentialRampToValueAtTime(hasta, t + caida * 0.5);
    }

    // ---------- Instrumentos ----------
    var GOLPES = {
      b: function (t, a) { golpe(t, 130, 44, 0.3, 0.95, a); },                                            // bombo
      c: function (t, a) { soplo(t, 'highpass', 1500, 0.6, 0.34, 0.14, a); golpe(t, 220, 160, 0.1, 0.3, a); },   // caja
      h: function (t, a) { soplo(t, 'highpass', 8000, 0.8, 0.15, 0.05, a); },                             // platillo
      p: function (t, a) { [0, 0.012, 0.026].forEach(function (d) { soplo(t + d, 'bandpass', 1300, 1.4, 0.5, 0.1, a); }); },   // palmas
      s: function (t, a) { soplo(t, 'bandpass', 6200, 1.2, 0.26, 0.045, a); },                            // maraca
      t: function (t, a) { golpe(t, 1900, 1500, 0.04, 0.24, a); },                                        // metrónomo
      o: function (t, a) { golpe(t, 340, 250, 0.13, 0.5, a); },                                           // bongó
      g: function (t, a) { golpe(t, 210, 130, 0.24, 0.7, a); }                                            // conga
    };
    var VOCES = {
      bajo: function (t, f, a) { var g = sobre(t, 0.5, 0.006, 0.34, a), q = filtro('lowpass', 900, 3, g); q.frequency.setValueAtTime(1300, t); q.frequency.exponentialRampToValueAtTime(180, t + 0.3); osc('sawtooth', f * 2, t, 0.45, q); osc('sine', f, t, 0.45, g); },
      sub: function (t, f, a) { var g = sobre(t, 0.75, 0.01, 0.8, a); osc('sine', f * 2, t, 0.9, g); osc('triangle', f * 4, t, 0.25, sobre(t, 0.12, 0.004, 0.2, a)); },
      teclas: function (t, f, a) { osc('sine', f, t, 1, sobre(t, 0.15, 0.004, 0.85, a)); osc('sine', f * 2, t, 0.5, sobre(t, 0.05, 0.002, 0.3, a)); osc('sine', f * 7, t, 0.1, sobre(t, 0.02, 0.001, 0.06, a)); },
      colchon: function (t, f, a) { var g = sobre(t, 0.075, 0.25, 1.9, a), q = filtro('lowpass', 1400, 0.7, g); osc('sawtooth', f, t, 2.3, q, -7); osc('sawtooth', f, t, 2.3, q, 7); },
      chelo: function (t, f, a) { var g = sobre(t, 0.2, 0.12, 1, a), q = filtro('lowpass', 1500, 1.2, g), v = ctx.createOscillator(), p = ctx.createGain(); v.frequency.value = 5; p.gain.value = f * 0.008; v.connect(p); [-4, 4].forEach(function (d) { p.connect(osc('sawtooth', f, t, 1.2, q, d).frequency); }); v.start(t); v.stop(t + 1.2); },
      cuerda: function (t, f, a) { var g = sobre(t, 0.2, 0.002, 0.24, a), q = filtro('lowpass', 3200, 2, g); q.frequency.setValueAtTime(4200, t); q.frequency.exponentialRampToValueAtTime(500, t + 0.2); osc('square', f, t, 0.3, q); },
      metal: function (t, f, a) { var g = sobre(t, 0.12, 0.03, 0.26, a), q = filtro('lowpass', 800, 2, g); q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(3400, t + 0.07); q.frequency.exponentialRampToValueAtTime(700, t + 0.28); osc('sawtooth', f, t, 0.36, q, -6); osc('sawtooth', f, t, 0.36, q, 6); },
      silbo: function (t, f, a) { var g = sobre(t, 0.17, 0.03, 0.42, a), o = osc('triangle', f, t, 0.55, g), v = ctx.createOscillator(), p = ctx.createGain(); v.frequency.value = 5.5; p.gain.value = 5; v.connect(p); p.connect(o.frequency); v.start(t); v.stop(t + 0.55); },
      marimba: function (t, f, a) { osc('sine', f, t, 0.5, sobre(t, 0.3, 0.002, 0.36, a)); osc('sine', f * 4, t, 0.12, sobre(t, 0.09, 0.001, 0.07, a)); }
    };

    function notas(voz, signo, acorde) {
      if (signo === 'x') return acorde.notas;
      var n = +signo;
      if (voz === 'bajo' || voz === 'sub') return [acorde.raiz + BAJO[n % 4]];
      if (voz === 'chelo') return [acorde.raiz + 12 + BAJO[n % 4]];
      if (voz === 'silbo') return [MELODIA[n]];
      return [acorde.notas[n % 4] + (n > 3 ? 12 : 0)];
    }

    // Toca un paso de una pista. "paso" cuenta desde el inicio de la canción.
    function tocarPaso(pista, paso, t, a) {
      var signo = pista.patron[paso % 16];
      if (signo === '.') return;
      if (pista.voz === 'bateria') return GOLPES[signo](t, a);
      notas(pista.voz, signo, ACORDES[Math.floor(paso / 16) % 4]).forEach(function (m) { VOCES[pista.voz](t, hz(m), a); });
    }
    function arpa(t, f, fuerza) {
      var q = filtro('lowpass', 900 + fuerza * 2600, 0.8, salida);
      osc('triangle', f, t, 2.2, sobre(t, 0.1 + fuerza * 0.2, 0.003, 2, q));
      osc('sine', f * 2, t, 1.1, sobre(t, 0.03 + fuerza * 0.06, 0.002, 0.9, q));
    }
    return { salida: salida, analizador: analizador, tocarPaso: tocarPaso, arpa: arpa };
  }
  function momento(inicio, paso) { return inicio + paso * PASO + (paso % 2 ? SWING : 0); }

  // ---------- Transporte: programa las notas un poco antes de que suenen ----------
  var ctx, motor, reloj, inicio, paso, canales = [], oyentes = [];

  function encender() {
    if (!ctx) { ctx = new (global.AudioContext || global.webkitAudioContext)(); motor = crearMotor(ctx); }
    if (ctx.state !== 'running') ctx.resume();
  }
  function avisar() { oyentes.forEach(function (f) { f(Musica.clave); }); }
  function agenda() {
    while (momento(inicio, paso) < ctx.currentTime + 0.14) {
      canales.forEach(function (c) { motor.tocarPaso(c.pista, paso, momento(inicio, paso), c.ganancia); });
      paso++;
    }
  }

  var Musica = global.Musica = {
    clave: null,   // qué está sonando: el id de un producto, "pedido" o null
    tocar: function (clave, pistas) {
      Musica.parar(true); encender();
      canales = pistas.map(function (p) {
        var g = ctx.createGain(); g.gain.value = p.callada ? 0 : 1; g.connect(motor.salida);
        return { pista: p, ganancia: g };
      });
      motor.salida.gain.setTargetAtTime(volumen(pistas.length), ctx.currentTime, 0.01);
      inicio = ctx.currentTime + 0.08; paso = 0; Musica.clave = clave;
      agenda(); reloj = setInterval(agenda, 30); avisar();
    },
    parar: function (sinAviso) {
      clearInterval(reloj);
      canales.forEach(function (c) { c.ganancia.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(function () { c.ganancia.disconnect(); }, 250); });
      canales = []; Musica.clave = null; if (!sinAviso) avisar();
    },
    callar: function (i, si) { if (canales[i]) canales[i].ganancia.gain.setTargetAtTime(si ? 0 : 1, ctx.currentTime, 0.02); },
    // Niveles de 0 a 1 en n bandas, de graves a agudos, de lo que suena de verdad.
    niveles: function (n) {
      var b = new Uint8Array(motor.analizador.frequencyBinCount), r = [];
      motor.analizador.getByteFrequencyData(b);
      for (var i = 0; i < n; i++) {
        var d = Math.floor(Math.pow(260, i / n)), h = Math.max(d + 1, Math.floor(Math.pow(260, (i + 1) / n))), m = 0;
        for (var j = d; j < h; j++) m = Math.max(m, b[j]);
        r.push(m / 255);
      }
      return r;
    },
    // Una cuerda del pentagrama (0 es la de abajo). Cada línea tiene su nota y todas suenan bien juntas.
    puntear: function (linea, fuerza) {
      encender(); motor.arpa(ctx.currentTime, hz(CUERDAS[linea % CUERDAS.length]), fuerza);
    },
    alCambiar: function (f) { oyentes.push(f); },
    // Graba una canción sin parlantes. Lo usan las pruebas.
    grabar: function (pistas, compases) {
      var pasos = compases * 16, fuera = new OfflineAudioContext(1, Math.ceil((pasos * PASO + 0.5) * 22050), 22050), m = crearMotor(fuera);
      m.salida.gain.value = volumen(pistas.length);
      for (var p = 0; p < pasos; p++) pistas.forEach(function (x) { m.tocarPaso(x, p, momento(0.02, p), m.salida); });
      return fuera.startRendering();
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
