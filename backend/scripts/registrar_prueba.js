'use strict';
// Anota en resultados/manual.json el resultado de un caso del plan que se probó a mano (o con otra herramienta).
// Después, "npm run informe" lo incorpora a docs/resultados_pruebas.md y .csv.
//
//   npm run registrar -- T-10 cumple "Bloque ejecutado en el servidor: 8 de 8 intentos inválidos rechazados (captura T-10.png)"
//   npm run registrar -- P4-1 nocumple "Con el período 2026-03 la pantalla quedó en blanco"
//
// Solo se anota lo que de verdad se probó: el resultado "obtenido" es obligatorio y se imprime para que lo revise.
const fs = require('fs');
const path = require('path');
const casos = require('../test/casos_plan.json');

const [codigo, estadoTexto, ...resto] = process.argv.slice(2).filter((a) => !a.startsWith('--responsable='));
const responsableArg = process.argv.find((a) => a.startsWith('--responsable='));
const obtenido = resto.join(' ').trim();

function salir(msg) { console.error(msg); process.exit(1); }
if (!codigo || !estadoTexto || !obtenido) {
  salir('Uso:  npm run registrar -- <código> <cumple|nocumple> "<qué se obtuvo>"\nEjemplo:  npm run registrar -- T-10 cumple "8 de 8 intentos inválidos rechazados por la base"');
}
const caso = casos.find((c) => c.codigo.toLowerCase() === codigo.toLowerCase());
if (!caso) { salir(`No existe el caso "${codigo}" en el plan de pruebas (por ejemplo P4-1 o T-10).`); }
const estado = { cumple: 'Cumple', nocumple: 'No cumple', 'no-cumple': 'No cumple' }[estadoTexto.toLowerCase().replace(/\s+/g, '')];
if (!estado) { salir('El resultado debe ser "cumple" o "nocumple".'); }

const carpeta = path.join(__dirname, '..', 'resultados');
fs.mkdirSync(carpeta, { recursive: true });
const archivo = path.join(carpeta, 'manual.json');
let manual = {};
if (fs.existsSync(archivo)) { manual = JSON.parse(fs.readFileSync(archivo, 'utf8').replace(/^﻿/, '')); }
const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const responsable = (responsableArg && responsableArg.split('=')[1]) || process.env.RESPONSABLE || 'Nicolás';
manual[caso.codigo] = { estado, obtenido, fecha, responsable };
fs.writeFileSync(archivo, JSON.stringify(manual, null, 2) + '\n');
console.log(`${caso.codigo} (${caso.control}) → ${estado}\n  Esperado: ${caso.esperado}\n  Obtenido: ${obtenido}\n  ${fecha}, ${responsable}\nGuardado en ${archivo}`);
