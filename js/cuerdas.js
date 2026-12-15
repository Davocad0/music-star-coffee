/*
  Las cuerdas: cinco líneas finas, como un pentagrama, que se tocan con el dedo.

  Cada línea vibra como una cuerda de verdad: se deforma más cerca de donde la tocaste, oscila
  y se va apagando. Cuando suena una canción, también las mueve lo que se escucha.
  Si la persona pidió menos movimiento en su celular, las líneas se quedan quietas.
*/
(function (global) {
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');

  function Cuerdas(lienzo) {
    var c = lienzo.getContext('2d'), ancho, alto, dpr, corriendo = false, ultimo = null, t0 = 0;
    var lineas = [0, 1, 2, 3, 4].map(function (i) { return { fuerza: 0, punto: 0.5, fase: 0, ritmo: 46 + i * 7 }; });

    function medir() {
      dpr = Math.min(3, global.devicePixelRatio || 1); ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
      lienzo.width = ancho * dpr; lienzo.height = alto * dpr; dibujar();
    }
    function altura(i) { return alto * (0.18 + 0.16 * i); }
    function dibujar() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, ancho, alto);
      c.strokeStyle = getComputedStyle(lienzo).color; c.lineWidth = 1;
      lineas.forEach(function (l, i) {
        var y = altura(i), a = l.fuerza * Math.sin(l.fase);
        c.beginPath(); c.moveTo(0, y);
        if (Math.abs(l.fuerza) < 0.15) c.lineTo(ancho, y);
        else for (var x = 0; x <= ancho; x += 4) {
          var u = x / ancho;
          // forma de la cuerda: un triángulo suave con la punta donde se tocó, más un armónico
          var v = u < l.punto ? u / l.punto : (1 - u) / (1 - l.punto);
          c.lineTo(x, y + a * Math.sin(v * Math.PI / 2) + a * 0.28 * Math.sin(u * Math.PI * 3) * Math.cos(l.fase * 1.7));
        }
        c.stroke();
      });
    }
    function cuadro(t) {
      var dt = Math.min(0.04, (t - t0) / 1000); t0 = t;
      var suena = !!global.Musica.clave, n = suena ? global.Musica.niveles(5) : null, viva = suena;
      lineas.forEach(function (l, i) {
        l.fase += l.ritmo * dt; l.fuerza *= Math.exp(-2.6 * dt);
        if (n) l.fuerza = Math.max(l.fuerza, Math.pow(n[4 - i], 2) * alto * 0.15);
        if (l.fuerza > 0.15) viva = true;
      });
      dibujar();
      if (viva && lienzo.isConnected && lienzo.clientWidth) requestAnimationFrame(cuadro); else { corriendo = false; dibujar(); }
    }
    function mover() { if (corriendo || quieto.matches) return; corriendo = true; t0 = performance.now(); requestAnimationFrame(cuadro); }
    function tocar(i, x, fuerza, callada) {
      var l = lineas[i]; l.punto = Math.min(0.92, Math.max(0.08, x / ancho)); l.fase = Math.PI / 2; l.fuerza = alto * (0.05 + 0.13 * fuerza);
      if (!callada) global.Musica.puntear(4 - i, fuerza);
      mover();
    }

    // Se toca cada línea que el dedo cruza. Al bajar la página con el dedo no suena: eso es desplazarse.
    function lugar(e) { var r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; }
    lienzo.addEventListener('pointerdown', function (e) {
      ultimo = lugar(e); var cerca = 0;
      lineas.forEach(function (l, i) { if (Math.abs(altura(i) - ultimo.y) < Math.abs(altura(cerca) - ultimo.y)) cerca = i; });
      tocar(cerca, ultimo.x, 0.6);
    });
    lienzo.addEventListener('pointermove', function (e) {
      if (!ultimo) { if (e.pointerType === 'mouse') ultimo = lugar(e); return; }
      var p = lugar(e), v = Math.min(1, Math.hypot(p.x - ultimo.x, p.y - ultimo.y) / Math.max(1, p.t - ultimo.t) / 1.6);
      var suena = e.buttons > 0 || (navigator.userActivation && navigator.userActivation.hasBeenActive);
      lineas.forEach(function (l, i) { var y = altura(i); if ((ultimo.y < y) !== (p.y < y)) tocar(i, p.x, 0.25 + v * 0.75, !suena); });
      ultimo = p;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { lienzo.addEventListener(n, function () { ultimo = null; }); });

    new ResizeObserver(medir).observe(lienzo); medir();
    // Un solo rasgueo, sin sonido, para mostrar que están vivas.
    this.saludar = function () { lineas.forEach(function (l, i) { setTimeout(function () { tocar(i, ancho * 0.7, 0.9, true); }, i * 70); }); };
    this.mover = mover;
  }
  global.Cuerdas = Cuerdas;
})(window);
