/*
  Graba en pentagrama los cuatro primeros compases del saxo (los mismos de banda.py) y los guarda en js/tema.js,
  para la tapa de la carta en papel. Uso:  npm i verovio  y después  node herramientas/grabar_partitura.cjs
*/
const { writeFileSync } = require('node:fs'), { join } = require('node:path'), verovio = require('verovio');
const TEMA = 'X:1\nL:1/8\nM:4/4\nK:F\nz2 Ac- cA F2 | _A3 F D4 | zC DF AG F2 | _E6 z2 |\n';

verovio.module.onRuntimeInitialized = () => {
  const t = new verovio.toolkit();
  t.setOptions({ inputFrom: 'abc', font: 'Leland', breaks: 'none', header: 'none', footer: 'none', adjustPageHeight: true, adjustPageWidth: true, svgViewBox: true, svgRemoveXlink: true,
    pageMarginLeft: 0, pageMarginRight: 0, pageMarginTop: 20, pageMarginBottom: 20, staffLineWidth: 0.1, stemWidth: 0.15, barLineWidth: 0.15, spacingLinear: 0.36, spacingNonLinear: 0.55 });
  t.loadData(TEMA);
  let svg = t.renderToSVG(1), lineas = 0, grosor;
  svg = svg.replace(/<path d="M0 (\d+) L(\d+) \1" stroke-width="(\d+)" \/>/g, (_, y, x, w) => { lineas++; grosor = w; return `<path d="M-30000 ${y} L60000 ${y}" stroke-width="${w}" />`; })   // las líneas siguen hasta el borde del papel
    .replace(/<path d="M([1-9]\d*) (\d+) L(\d+) \2" stroke-width="(\d+)" \/>/g, (todo, a, y, b, w) => w === grosor ? '' : todo)      // y con una sola tanda alcanza
    .replace('color="black"', '').replace(/<desc>[^]*?<\/desc>|<style[^]*?<\/style>/g, '').replace(/<ellipse[^>]*rx="90"[^>]*\/>/g, '').replace(/ id="[a-z0-9]+" class/g, ' class').replace(/\s*\n\s*/g, '')
    .replace('<svg ', '<svg role="img" aria-label="Cuatro compases en pentagrama" ');
  const barras = [...svg.matchAll(/<g class="barLine">.*?<\/g>/g)], ultima = barras[barras.length - 1];
  svg = svg.slice(0, ultima.index) + svg.slice(ultima.index + ultima[0].length);        // sin barra final: la canción sigue
  if (lineas !== 5) throw new Error('Se esperaban 5 líneas y hay ' + lineas);
  writeFileSync(join(__dirname, '..', 'js', 'tema.js'), '/* Los cuatro primeros compases del saxo, hechos con herramientas/grabar_partitura.cjs. No se edita a mano. */\nwindow.TEMA = ' + JSON.stringify(svg) + ';\n');
  console.log('js/tema.js', svg.length, 'caracteres');
};
