// Pruebas de la carta, sin dependencias:  node --test pruebas/carta.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

globalThis.window = globalThis;
await import('../js/datos.js');
await import('../js/musica.js');
await import('../js/reglas.js');

const { MENU, Musica, Reglas } = globalThis;
const productos = MENU.secciones.flatMap((s) => s.productos);
const conFoto = MENU.secciones.filter((s) => !s.sinFotos).flatMap((s) => s.productos);
const ruta = (r) => new URL('../' + r, import.meta.url);

test('cada producto tiene nombre, precio entero y un id único, y cada foto tiene su idea', () => {
  assert.equal(new Set(productos.map((p) => p.id)).size, productos.length);
  for (const p of productos) {
    assert.ok(p.nombre, p.id);
    assert.ok(Number.isInteger(p.precio) && p.precio > 0, `${p.id}: ${p.precio}`);
  }
  for (const p of conFoto) assert.ok(p.idea, p.id);
});

test('los datos del local no están en los archivos que van a GitHub', () => {
  assert.equal(MENU.whatsapp, '');
  assert.equal(MENU.cobro, null);
  const fuera = readFileSync(ruta('.gitignore'), 'utf8').split(/\r?\n/);
  for (const f of ['js/negocio.js', 'fotos/pago-qr.png']) assert.ok(fuera.includes(f), f);
});

test('la música de la portada tiene a sus cuatro músicos, y no sobra ninguna grabación', () => {
  const hay = readdirSync(ruta('audio')).filter((f) => !f.startsWith('cuerda-')).sort();
  assert.deepEqual(hay, Object.keys(Musica.BANDA).map((n) => n + '.mp3').sort());
});

test('las grabaciones duran lo mismo: si no, se desfasan', () => {
  // La cabecera "Info" de cada MP3 dice cuántos cuadros de sonido trae.
  const cuadros = readdirSync(ruta('audio')).filter((f) => !f.startsWith('cuerda-')).map((f) => {
    const b = readFileSync(ruta('audio/' + f)), i = Math.max(b.indexOf('Info'), b.indexOf('Xing'));
    assert.ok(i > 0 && i < 4096, f);
    return b.readUInt32BE(i + 8);
  });
  assert.equal(new Set(cuadros).size, 1, cuadros.join(' '));
});

test('cada producto con foto y cada combo tienen sus dos tamaños, y los combos apuntan a productos que existen', () => {
  for (const p of [...conFoto, ...MENU.combos]) for (const lado of [640, 1024]) assert.ok(existsSync(ruta(`fotos/${p.id}-${lado}.webp`)), `${p.id}-${lado}`);
  for (const c of MENU.combos) {
    assert.ok(c.idea, c.id);
    for (const id of c.productos) assert.ok(productos.some((p) => p.id === id), id);
  }
});

test('las cuerdas no suenan si la persona no puso la música', () => {
  let encendido = false;
  globalThis.AudioContext = class { constructor() { encendido = true; } };
  Musica.puntear(2, 1);
  assert.equal(encendido, false);
});

// 16-12-2026 fue miércoles. Santa Cruz va cuatro horas detrás de la hora universal.
const enSantaCruz = (dia, hora) => new Date(`2026-12-${dia}T${hora}:00-04:00`);

test('el combo se cobra solo: llevar las dos cosas sueltas cuesta lo mismo que el combo', () => {
  assert.deepEqual(Reglas.cuenta({ capuchino: 1, croissant: 1 }), { total: 21, combos: [{ id: 'combo-entrada', nombre: 'Capuchino y croissant', veces: 1, rebaja: 1 }] });
  assert.equal(Reglas.cuenta({ 'frappe-de-cafe': 1, brownie: 1 }).total, 25);
  assert.equal(Reglas.cuenta({ capuchino: 2, croissant: 1 }).total, 34);
  assert.equal(Reglas.cuenta({ capuchino: 2, croissant: 2, te: 1 }).total, 50);
  assert.deepEqual(Reglas.cuenta({ capuchino: 1 }), { total: 13, combos: [] });
  for (const c of MENU.combos) assert.ok(c.precio < c.productos.reduce((n, id) => n + Reglas.productos[id].precio, 0), c.id);
});

test('sugiere una sola cosa: la mitad que falta del combo, o algo para acompañar', () => {
  assert.deepEqual(Reglas.sugerencia({ capuchino: 1 }), { id: 'croissant', mas: 8, combo: true });
  assert.deepEqual(Reglas.sugerencia({ 'frappe-de-cafe': 2 }), { id: 'brownie', mas: 7, combo: true });
  assert.deepEqual(Reglas.sugerencia({ croissant: 1 }), { id: 'capuchino', mas: 12, combo: true });
  assert.deepEqual(Reglas.sugerencia({ latte: 1 }), { id: 'croissant', mas: 9, combo: false });
  assert.equal(Reglas.sugerencia({ latte: 1, saltena: 1 }), null);   // ya lleva para tomar y para comer
  assert.equal(Reglas.sugerencia({}), null);
  for (const p of productos) assert.ok(Reglas.sugerencia({ [p.id]: 1 }), p.id);
});

test('lo que dice que va a costar de más es lo que sube el total', () => {
  for (const p of productos) {
    const antes = { [p.id]: 1 }, s = Reglas.sugerencia(antes);
    assert.equal(Reglas.cuenta({ ...antes, [s.id]: 1 }).total - Reglas.cuenta(antes).total, s.mas, p.id);
  }
});

test('el primer combo es el de esa hora, con la hora de Santa Cruz', () => {
  const primero = (h) => Reglas.combosDeAhora(enSantaCruz(16, h))[0].id;
  assert.equal(primero('07:10'), 'combo-entrada');
  assert.equal(primero('09:59'), 'combo-entrada');
  assert.equal(primero('10:00'), 'combo-salida');
  assert.equal(primero('18:00'), 'combo-salida');
  assert.equal(Reglas.combosDeAhora(enSantaCruz(16, '18:00')).length, MENU.combos.length);
});

test('el almuerzo se reserva para hoy hasta las 10:00, y después para el próximo día de clases', () => {
  const dia = (d, h) => Reglas.diaDelAlmuerzo(enSantaCruz(d, h));
  assert.equal(dia(16, '09:59'), 'hoy');
  assert.equal(dia(16, '10:00'), 'mañana');
  assert.equal(dia(18, '11:00'), 'el lunes');   // viernes
  assert.equal(dia(20, '08:00'), 'mañana');     // domingo
});

test('con el horario puesto sabe si está abierto y cuándo abre; sin horario no dice nada', () => {
  const antes = MENU.horario;
  MENU.horario = null;
  assert.equal(Reglas.estado(enSantaCruz(16, '12:00')), null);
  assert.equal(Reglas.horario(), '');
  MENU.horario = { dias: [1, 2, 3, 4, 5], abre: '7:00', cierra: '18:30' };
  assert.equal(Reglas.horario(), 'Lunes a viernes, de 7:00 a 18:30');
  assert.deepEqual(Reglas.estado(enSantaCruz(16, '07:00')), { abierto: true });
  assert.deepEqual(Reglas.estado(enSantaCruz(16, '06:59')), { abierto: false, dia: 'hoy', hora: '7:00' });
  assert.deepEqual(Reglas.estado(enSantaCruz(16, '18:30')), { abierto: false, dia: 'mañana', hora: '7:00' });
  assert.deepEqual(Reglas.estado(enSantaCruz(18, '20:00')), { abierto: false, dia: 'el lunes', hora: '7:00' });
  const reparo = (h, d, ahora) => Reglas.revisarHora(h, enSantaCruz(d, ahora));
  assert.equal(reparo('8:00', 16, '07:30'), '');
  assert.equal(reparo('7:10', 16, '07:30'), 'Esa hora ya pasó.');
  assert.equal(reparo('7:10', 16, '20:00'), '');   // es para mañana
  assert.equal(reparo('6:00', 16, '20:00'), 'Abrimos a las 7:00.');
  assert.equal(reparo('19:00', 16, '12:00'), 'Cerramos a las 18:30.');
  MENU.horario = antes;
});

test('para pasar más tarde propone dentro de media hora, redonda', () => {
  assert.equal(Reglas.enUnRato(enSantaCruz(16, '06:47')), '7:20');
  assert.equal(Reglas.enUnRato(enSantaCruz(16, '23:50')), '0:20');
});

test('el número de pedido es una nota y dos cifras', () => {
  assert.equal(Reglas.codigo(0, 0), 'Do 10');
  assert.equal(Reglas.codigo(0.999, 0.999), 'Si 99');
  assert.match(Reglas.codigo(), /^(Do|Re|Mi|Fa|Sol|La|Si) [1-9]\d$/);
});

test('al compartir el enlace sale una foto: con la dirección puesta, tiene que ser completa', () => {
  const html = readFileSync(ruta('index.html'), 'utf8'), imagen = /property="og:image" content="([^"]+)"/.exec(html)[1];
  assert.ok(imagen.endsWith('fotos/compartir.jpg'));
  assert.ok(existsSync(ruta('fotos/compartir.jpg')));
  if (MENU.url) assert.ok(imagen.startsWith(MENU.url), 'WhatsApp necesita la dirección completa: ' + MENU.url + 'fotos/compartir.jpg');
});
