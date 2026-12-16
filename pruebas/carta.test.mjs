// Pruebas de la carta, sin dependencias:  node --test pruebas/carta.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

globalThis.window = globalThis;
await import('../js/datos.js');
await import('../js/musica.js');

const { MENU, Musica } = globalThis;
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

test('cada ingrediente toca instrumentos que existen y que la banda conoce', () => {
  for (const x of [...MENU.portada, ...productos.flatMap((p) => p.pistas)]) {
    assert.ok(x.audio.length, x.de);
    for (const n of x.audio) {
      assert.ok(Musica.BANDA[n], n);
      assert.ok(existsSync(ruta(`audio/${n}.mp3`)), n);
    }
  }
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

test('el espresso siempre es el contrabajo', () => {
  for (const p of productos) for (const x of p.pistas.filter((x) => /espresso/i.test(x.de))) assert.match(x.audio[0], /^contrabajo/, p.id);
});

test('en un pedido con varios solistas, se cuentan para que se turnen', () => {
  const pistas = (...ids) => ids.flatMap((id) => productos.find((p) => p.id === id).pistas);
  assert.equal(Musica.solistas(pistas('americano')), 0);
  assert.equal(Musica.solistas(pistas('capuchino')), 1);
  assert.equal(Musica.solistas(pistas('capuchino', 'affogato', 'affogato')), 2);
});

test('cada producto con foto tiene sus dos tamaños, y los combos apuntan a productos que existen', () => {
  for (const p of conFoto) for (const lado of [640, 1024]) assert.ok(existsSync(ruta(`fotos/${p.id}-${lado}.webp`)), `${p.id}-${lado}`);
  for (const c of MENU.combos) {
    for (const id of c.productos) assert.ok(productos.some((p) => p.id === id), id);
    assert.ok(conFoto.some((p) => p.id === c.productos[0]), `${c.id}: el primero pone la foto`);
  }
});
