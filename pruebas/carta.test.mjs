// Pruebas de la carta, sin dependencias:  node --test pruebas/carta.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import '../js/datos.js';

const { MENU } = globalThis;
const productos = MENU.secciones.flatMap((s) => s.productos);
const VOCES = {
  bajo: /^[.0-3]+$/, sub: /^[.0-3]+$/, chelo: /^[.0-3]+$/, silbo: /^[.0-6]+$/, bateria: /^[.bchpstog]+$/,
  teclas: /^[.x0-7]+$/, colchon: /^[.x0-7]+$/, cuerda: /^[.x0-7]+$/, metal: /^[.x0-7]+$/, marimba: /^[.x0-7]+$/,
};

test('cada producto tiene nombre, precio entero y un id único', () => {
  assert.equal(new Set(productos.map((p) => p.id)).size, productos.length);
  for (const p of productos) {
    assert.ok(p.nombre, p.id);
    assert.ok(Number.isInteger(p.precio) && p.precio > 0, `${p.id}: ${p.precio}`);
  }
});

test('cada canción es un compás de 16 pasos que su instrumento sabe tocar', () => {
  for (const p of productos) for (const x of p.pistas) {
    assert.equal(x.patron.length, 16, `${p.id}, ${x.de}`);
    assert.match(x.patron, VOCES[x.voz], `${p.id}, ${x.de}`);
  }
});

test('cada producto tiene sus dos fotos, o dice que todavía no tiene', () => {
  for (const p of productos.filter((p) => !p.sinFoto)) for (const lado of [640, 1280]) {
    assert.ok(existsSync(new URL(`../fotos/${p.id}-${lado}.webp`, import.meta.url)), `${p.id}-${lado}`);
  }
});

test('los combos apuntan a productos que existen y que tienen foto', () => {
  for (const c of MENU.combos) for (const id of c.productos) {
    assert.ok(productos.some((p) => p.id === id), id);
    assert.ok(existsSync(new URL(`../fotos/${id}-640.webp`, import.meta.url)), id);
  }
});
