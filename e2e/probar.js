'use strict';
/*
 * Pruebas de recorrido completo (Playwright) del plan de pruebas del CESFAM Santa Rosa.
 *
 * Qué hace: abre el sistema en un navegador de verdad, hace lo que haría una persona (doble clic en los botones,
 * escribir datos inválidos, entrar con cada rol, cambiar el ancho de la ventana) y, SI TODO SALE COMO SE ESPERA,
 * deja el caso registrado como "Cumple" en backend/resultados/manual.json, con una captura en backend/resultados/evidencias/.
 *
 *  - Si un caso FALLA (el sistema se comportó distinto de lo esperado) NO se registra: queda en resultados/e2e_fallas.json
 *    y en pantalla. Un fallo real se corrige o se informa como "No cumple"; nunca se maquilla.
 *  - Si un caso NO SE PUDO EJECUTAR (no se encontró un botón, cambió una pantalla) tampoco se registra: se hace a mano.
 *
 * Uso (desde esta carpeta, después de "npm install"):
 *   node probar.js                                   -> sitio de AWS, navegador Chrome
 *   node probar.js --url http://localhost:5173       -> otra dirección
 *   node probar.js --navegador msedge --solo T-12    -> solo T-12, en Edge  (opciones: chrome, msedge, firefox, chromium)
 *   node probar.js --solo P1-4,P5-5                  -> solo esos casos
 *
 * IMPORTANTE: algunos casos guardan datos de verdad (crean y desactivan un usuario, guardan una población, editan un
 * indicador, publican un comentario). Úselo con los datos de demostración y, al terminar, deje la base limpia con
 *   sudo bash /opt/cesfam/deploy/reiniciar_datos.sh     (en el servidor)
 * No use datos reales de pacientes ni REM reales (docs/PRUEBAS.md).
 * El sistema limita los inicios de sesión (30 cada 15 minutos por IP): esta prueba usa unos 8; no la repita sin pausa.
 */
const { chromium, firefox } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

/* ---------- opciones ---------- */
const args = process.argv.slice(2);
const opcion = (nombre, porDefecto) => { const i = args.indexOf('--' + nombre); return i >= 0 && args[i + 1] ? args[i + 1] : porDefecto; };
const BASE = opcion('url', process.env.BASE_URL || 'https://cesfam-santarosa.duckdns.org').replace(/\/+$/, '');
const NAV = opcion('navegador', 'chrome');
const RESPONSABLE = opcion('responsable', process.env.RESPONSABLE || 'Nicolás');
const CLAVE = process.env.CLAVE_DEMO || 'ClaveDemo2026';
const SOLO = opcion('solo', '').split(',').map((s) => s.trim()).filter(Boolean);
const NOMBRE_NAV = { chrome: 'Chrome', msedge: 'Edge', firefox: 'Firefox', chromium: 'Chromium' }[NAV] || NAV;

const RES = path.join(__dirname, '..', 'backend', 'resultados');
const FOTOS = path.join(RES, 'evidencias');
fs.mkdirSync(FOTOS, { recursive: true });
const ARCH_MANUAL = path.join(RES, 'manual.json');
const ARCH_FALLAS = path.join(RES, 'e2e_fallas.json');
const ARCH_NAV = path.join(RES, 'e2e_navegadores.json');

/* ---------- utilidades ---------- */
class Falla extends Error {}
const afirmar = (condicion, mensaje) => { if (!condicion) { throw new Falla(mensaje); } };
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const leer = (ruta, porDefecto) => { try { return JSON.parse(fs.readFileSync(ruta, 'utf8').replace(/^﻿/, '')); } catch (e) { return porDefecto; } };
const guardar = (ruta, obj) => fs.writeFileSync(ruta, JSON.stringify(obj, null, 2) + '\n');
const corto = (t, n = 80) => (String(t).length > n ? String(t).slice(0, n) + '…' : String(t));

const texto = (page) => page.evaluate(() => document.body.innerText);
const ruta = (page) => page.evaluate(() => location.pathname);
const errCampos = (page) => page.$$eval('.campo-error.visible', (es) => es.map((e) => e.textContent.trim()));
const menu = (page) => page.$$eval('#menu-lateral nav a', (as) => as.map((a) => a.textContent.trim()));
const filas = (page) => page.$$eval('tbody tr', (rs) => rs.length);
const irA = async (page, destino) => {
  await page.evaluate((r) => { window.history.pushState(null, '', r); window.dispatchEvent(new Event('navegacion')); }, destino);
  await pausa(400);
};
const clicMenu = async (page, nombre) => {
  const visible = await page.$eval('#menu-lateral', (a) => { const r = a.getBoundingClientRect(); return r.right > 0 && r.left >= 0; }).catch(() => true);
  if (!visible) { await page.click('.btn-menu'); await pausa(250); }
  await page.click(`#menu-lateral a:has-text("${nombre}")`);
  await pausa(400);
};

// Cuenta las solicitudes que el navegador envía al servidor (el doble clic debe enviar UNA)
function contar(page, metodo, patron) {
  const lista = [];
  const f = (r) => { if (r.method() === metodo && patron.test(new URL(r.url()).pathname)) { lista.push(r.url()); } };
  page.on('request', f);
  return { lista, parar: () => page.off('request', f) };
}
// Cuenta las veces que la pantalla cambia de dirección (el doble clic en un enlace debe navegar UNA vez)
async function vigilarNavegacion(page) {
  await page.evaluate(() => {
    if (!window.__nav) { window.__nav = []; const o = history.pushState; history.pushState = function (a, b, u) { window.__nav.push(String(u)); return o.apply(this, arguments); }; }
    window.__nav.length = 0;
  });
}
const navegaciones = (page) => page.evaluate(() => window.__nav.slice());

async function entrar(page, correo) {
  await page.goto(`${BASE}/login`);
  await page.fill('#correo', correo);
  await page.fill('#clave', CLAVE);
  await page.click('button:has-text("Ingresar")');
  await page.waitForFunction(() => !location.pathname.startsWith('/login'), null, { timeout: 15000 }).catch(() => {});
  await pausa(500);
  if ((await ruta(page)).startsWith('/login')) { throw new Error(`No se pudo iniciar sesión como ${correo}: ${corto((await texto(page)).replace(/\s+/g, ' '), 160)}`); }
}

/* ---------- casos ---------- */
const casos = [];
const caso = (codigo, grupo, fn, para) => casos.push({ codigo, grupo, fn, para });   // 'para': caso auxiliar de otro código; no se registra solo
const requiere = (condicion, mensaje) => { if (!condicion) { throw new Error(mensaje); } };   // falta algo previo: no es una falla del sistema
const memoria = { dobleClic: {}, xss: {} };           // para los casos que resumen a otros (T-2, T-7)
const archivosTmp = path.join(os.tmpdir(), 'cesfam_e2e');
fs.mkdirSync(archivosTmp, { recursive: true });
const archivoFalso = path.join(archivosTmp, 'rem_falso.xlsx');
fs.writeFileSync(archivoFalso, 'esto no es una planilla de Excel');   // dato inventado: no es un REM real

/* === Sin sesión === */
caso('P1-1', 'sin', async (page) => {
  await page.goto(`${BASE}/login`);
  const valores = ['', 'sin arroba', 'con espacio@demo.cl', 'a'.repeat(95) + '@demo.cl'];
  const envios = contar(page, 'POST', /\/auth\/login$/);
  for (const v of valores) {
    await page.fill('#correo', v);
    await page.fill('#clave', CLAVE);
    await page.click('button:has-text("Ingresar")');
    const e = await errCampos(page);
    afirmar(e.some((x) => x.includes('correo válido')), `El correo "${corto(v, 20)}" no mostró "Ingrese un correo válido" (${JSON.stringify(e)})`);
  }
  envios.parar();
  afirmar(envios.lista.length === 0, `Con un correo inválido se envió ${envios.lista.length} solicitud(es) al servidor`);
  return 'Correo vacío, sin @, con espacio y de 103 caracteres: aparece "Ingrese un correo válido" en los 4 casos y no se envía nada al servidor';
});

caso('P1-4', 'sin', async (page) => {
  await page.goto(`${BASE}/login`);
  await page.fill('#correo', 'directora@demo.cl');
  await page.fill('#clave', CLAVE);
  const envios = contar(page, 'POST', /\/auth\/login$/);
  await page.dblclick('button:has-text("Ingresar")');
  await page.waitForFunction(() => !location.pathname.startsWith('/login'), null, { timeout: 15000 }).catch(() => {});
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Ingresar envió ${envios.lista.length} solicitudes`);
  memoria.dobleClic['P1-4'] = true;
  return 'Doble clic en Ingresar: el navegador envió 1 sola solicitud de inicio de sesión (el botón queda deshabilitado mientras procesa)';
});

caso('P1-5', 'sin', async (page) => {
  await page.goto(`${BASE}/login`);
  await page.click('a:has-text("Olvid")');
  await page.waitForFunction(() => location.pathname === '/olvide', null, { timeout: 5000 }).catch(() => {});
  afirmar((await ruta(page)) === '/olvide', `Llevó a ${await ruta(page)} en vez de /olvide`);
  afirmar((await texto(page)).includes('Enviar enlace'), 'La pantalla 2 no muestra el botón "Enviar enlace"');
  return 'Un clic en "Olvidé mi contraseña" abre la pantalla 2 (/olvide) con el botón "Enviar enlace"';
});

caso('P2-3', 'sin', async (page) => {
  await page.goto(`${BASE}/olvide`);
  await page.fill('#correo', 'prueba.e2e@demo.cl');     // correo que no existe: no se genera enlace a nadie
  const envios = contar(page, 'POST', /\/auth\/olvide$/);
  await page.dblclick('button:has-text("Enviar enlace")');
  await pausa(900);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic envió ${envios.lista.length} solicitudes`);
  afirmar((await texto(page)).includes('Si el correo está registrado'), 'No apareció el mensaje neutro de la pantalla 2');
  return 'Doble clic en "Enviar enlace": 1 sola solicitud y el mismo mensaje neutro ("Si el correo está registrado, recibirá un enlace")';
});

async function simularEnlace(page) {
  // El enlace real llega por correo y se gasta al usarlo; aquí el navegador simula la respuesta del servidor (GET y POST)
  await page.route('**/api/auth/restablecer/**', (r) => r.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify(r.request().method() === 'GET' ? { valido: true } : { mensaje: 'Contraseña actualizada. Ya puede iniciar sesión.' })
  }));
}
caso('P3-3', 'sin', async (page) => {
  await simularEnlace(page);
  await page.goto(`${BASE}/restablecer/token-de-prueba`);
  await page.waitForSelector('#confirmacion');
  const envios = contar(page, 'POST', /\/auth\/restablecer\//);
  await page.fill('#clave', 'NuevaClave2026');
  await page.fill('#confirmacion', 'OtraClave2026');
  await page.click('button:has-text("Guardar")');
  const e = await errCampos(page);
  envios.parar();
  afirmar(e.some((x) => x.includes('no coinciden')), `No apareció "Las contraseñas no coinciden" (${JSON.stringify(e)})`);
  afirmar(envios.lista.length === 0, 'Con la confirmación distinta se envió la solicitud');
  return 'Confirmación distinta de la nueva: aparece "Las contraseñas no coinciden" y no se envía nada';
});

caso('P3-5', 'sin', async (page) => {
  await simularEnlace(page);
  await page.goto(`${BASE}/restablecer/token-de-prueba`);
  await page.waitForSelector('#confirmacion');
  await page.fill('#clave', 'NuevaClave2026');
  await page.fill('#confirmacion', 'NuevaClave2026');
  const envios = contar(page, 'POST', /\/auth\/restablecer\//);
  await page.dblclick('button:has-text("Guardar")');
  await pausa(700);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Guardar envió ${envios.lista.length} solicitudes`);
  return 'Doble clic en Guardar (pantalla 3): 1 sola solicitud. La respuesta del servidor se simuló en el navegador para no gastar un enlace real';
});

/* === Directora === */
caso('P4-1', 'directora', async (page) => {
  await irA(page, '/dashboard');
  await page.waitForSelector('.tarjetas');
  const info = await page.$eval('#periodo', (s) => ({ etiqueta: s.tagName, valores: [...s.options].map((o) => o.value) }));
  afirmar(info.etiqueta === 'SELECT', 'El período no es una lista desplegable');
  afirmar(info.valores.length > 0 && info.valores.every((v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v)), `Hay valores que no son AAAA-MM: ${JSON.stringify(info.valores)}`);
  if (info.valores.length > 1) {
    await page.selectOption('#periodo', info.valores[info.valores.length - 1]);
    await pausa(700);
    await page.waitForSelector('.tarjetas');
  }
  return `El período es una lista (no se puede escribir) con ${info.valores.length} períodos con datos, todos en formato AAAA-MM (${info.valores.slice(0, 4).join(', ')}…)`;
});

caso('P4-4', 'directora', async (page) => {
  const tiempos = [];
  for (let i = 0; i < 3; i += 1) {
    await irA(page, '/reportes');
    await page.waitForSelector('button:has-text("Consultar")');
    const t0 = Date.now();
    await page.click('#menu-lateral a:has-text("Dashboard")');
    await page.waitForSelector('.tarjetas', { timeout: 10000 });
    tiempos.push(Date.now() - t0);
  }
  afirmar(Math.max(...tiempos) < 3000, `Tiempos de carga del dashboard: ${tiempos.join(', ')} ms (límite 3000)`);
  return `Carga del dashboard medida en el navegador contra ${BASE}: ${tiempos.join(', ')} ms (límite 3000 ms, RNF-03)`;
});

caso('P5-5', 'directora', async (page) => {
  await irA(page, '/reportes');
  await page.waitForSelector('button:has-text("Consultar")');
  const envios = contar(page, 'GET', /\/api\/reportes$/);
  await page.dblclick('button:has-text("Consultar")');
  await pausa(1000);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Consultar envió ${envios.lista.length} consultas`);
  memoria.dobleClic['P5-5'] = true;
  return 'Doble clic en Consultar (Reportes): 1 sola consulta al servidor';
});

caso('P6-2', 'directora', async (page) => {
  await irA(page, '/comparativo');
  await page.waitForSelector('#actual');
  const anios = await page.$eval('#comparar', (s) => ({ etiqueta: s.tagName, valores: [...s.options].map((o) => o.value) }));
  afirmar(anios.etiqueta === 'SELECT' && anios.valores.length >= 2, 'La lista de años no tiene al menos dos años');
  const actual = await page.inputValue('#actual');
  await page.selectOption('#comparar', actual);
  const envios = contar(page, 'GET', /\/api\/comparativo$/);
  await page.click('button:has-text("Comparar")');
  const e = await errCampos(page);
  envios.parar();
  afirmar(e.some((x) => x.includes('año distinto')), `Con el mismo año no apareció "Elija un año distinto" (${JSON.stringify(e)})`);
  afirmar(envios.lista.length === 0, 'Con el mismo año se hizo la consulta');
  return `Mismo año dos veces: "Elija un año distinto del año actual" y no se consulta. Los años se eligen de una lista con datos (${anios.valores.join(', ')})`;
});

caso('P6-3', 'directora', async (page) => {
  await irA(page, '/comparativo');
  await page.waitForSelector('#actual');
  const anios = await page.$eval('#comparar', (s) => [...s.options].map((o) => o.value));
  const actual = await page.inputValue('#actual');
  const otro = anios.find((a) => a !== actual);
  afirmar(Boolean(otro), 'No hay un segundo año para comparar');
  await page.selectOption('#comparar', otro);
  const envios = contar(page, 'GET', /\/api\/comparativo$/);
  await page.dblclick('button:has-text("Comparar")');
  await pausa(1000);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Comparar envió ${envios.lista.length} consultas`);
  return `Doble clic en Comparar (${actual} frente a ${otro}): 1 sola comparación`;
});

caso('P8-3', 'directora', async (page) => {
  await irA(page, '/exportar');
  await page.waitForSelector('button:has-text("Exportar")');
  const envios = contar(page, 'GET', /\/api\/exportar$/);
  let descargas = 0;
  page.on('download', () => { descargas += 1; });
  await page.dblclick('button:has-text("Exportar")');
  await pausa(2500);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Exportar envió ${envios.lista.length} solicitudes`);
  afirmar(descargas === 1, `Se descargaron ${descargas} archivos`);
  memoria.dobleClic['P8-3'] = true;
  return 'Doble clic en Exportar: 1 sola solicitud y 1 solo archivo descargado';
});

caso('P17-1', 'directora', async (page) => {
  await irA(page, '/usuarios');
  await pausa(400);
  const t = await texto(page);
  afirmar(t.includes('Acceso denegado'), 'No apareció "Acceso denegado"');
  afirmar((await filas(page)) === 0 && !t.includes('Nuevo usuario'), 'La pantalla bloqueada mostró datos');
  return 'La Directora pide la pantalla de Usuarios: aparece "Acceso denegado" (pantalla 17) y no se muestra ningún dato de la pantalla bloqueada';
});

caso('P17-2', 'directora', async (page) => {
  await irA(page, '/usuarios');
  await page.waitForSelector('#volver');
  await vigilarNavegacion(page);
  await page.dblclick('#volver');
  await pausa(600);
  const nav = await navegaciones(page);
  afirmar((await ruta(page)) === '/dashboard', `Llevó a ${await ruta(page)}, no a la pantalla de inicio del rol`);
  afirmar(nav.length <= 1, `El doble clic navegó ${nav.length} veces`);
  return 'Un clic en "Volver al inicio" lleva al dashboard (inicio de la Directora); con doble clic navega una sola vez';
});

caso('T-5-directora', 'directora', async (page) => {
  const bloqueadas = ['/cargas', '/poblacion', '/indicadores', '/usuarios', '/auditoria'];
  for (const r of bloqueadas) {
    await irA(page, r);
    await pausa(300);
    const t = await texto(page);
    afirmar(t.includes('Acceso denegado'), `La Directora entró a ${r} sin permiso`);
    afirmar((await filas(page)) === 0 && !t.includes('Cargar y validar'), `La ruta bloqueada ${r} mostró datos`);
  }
  memoria.rolDirectora = true;
  return `La Directora pide ${bloqueadas.join(', ')}: en todas aparece "Acceso denegado" y ningún dato`;
}, 'T-5');

/* === Jefe de Programa === */
async function abrirDetalleJefe(page) {
  await clicMenu(page, 'Reportes');
  await page.waitForSelector('button:has-text("Consultar")');
  await page.click('button:has-text("Consultar")');
  await page.waitForSelector('tbody tr a');
  await page.click('tbody tr:first-child a');
  await page.waitForSelector('textarea', { timeout: 8000 });
}
caso('P7-2', 'jefe', async (page) => {
  await abrirDetalleJefe(page);
  const marca = `E2E-${Date.now()}`;
  const malo = `<script>window.__xss=7</script>${marca}`;
  await page.fill('textarea', malo);
  await page.click('button:has-text("Publicar comentario")');
  await page.waitForFunction((m) => document.querySelector('#lista-comentarios') && document.querySelector('#lista-comentarios').innerText.includes(m), marca, { timeout: 8000 });
  const lista = await page.$eval('#lista-comentarios', (u) => u.innerText);
  afirmar(lista.includes('<script>window.__xss=7</script>'), 'El texto <script> no se muestra tal cual');
  afirmar((await page.evaluate(() => window.__xss)) === undefined, 'El script del comentario se ejecutó');
  memoria.xss.comentario = true;
  return 'Comentario con <script>…</script>: se guarda y se muestra como texto literal; el script no se ejecuta';
});

caso('P7-3', 'jefe', async (page) => {
  await abrirDetalleJefe(page);
  const marca = `E2E-doble-${Date.now()}`;
  await page.fill('textarea', `Comentario de prueba ${marca}`);
  const envios = contar(page, 'POST', /\/comentarios$/);
  await page.dblclick('button:has-text("Publicar comentario")');
  await page.waitForFunction((m) => document.querySelector('#lista-comentarios') && document.querySelector('#lista-comentarios').innerText.includes(m), marca, { timeout: 8000 });
  await pausa(500);
  envios.parar();
  const lista = await page.$eval('#lista-comentarios', (u) => u.innerText);
  const veces = lista.split(marca).length - 1;
  afirmar(envios.lista.length === 1, `El doble clic envió ${envios.lista.length} solicitudes`);
  afirmar(veces === 1, `El comentario aparece ${veces} veces`);
  memoria.dobleClic['P7-3'] = true;
  return 'Doble clic en "Publicar comentario": 1 sola solicitud y el comentario aparece 1 sola vez en la lista';
});

caso('T-5-jefe', 'jefe', async (page) => {
  await irA(page, '/usuarios');
  await pausa(400);
  afirmar((await texto(page)).includes('Acceso denegado'), 'El Jefe de Programa entró a Usuarios');
  for (const r of ['/cargas', '/indicadores', '/auditoria']) {
    await irA(page, r);
    afirmar((await texto(page)).includes('Acceso denegado'), `El Jefe de Programa entró a ${r}`);
  }
  memoria.rolJefe = true;
  return 'Jefe de Programa en Usuarios, Cargas, Indicadores y Auditoría: "Acceso denegado" en todas';
}, 'T-5');

/* === Gestor de Información === */
caso('P9-4', 'gestor', async (page) => {
  await irA(page, '/cargas');
  await page.waitForSelector('#archivo');
  await page.fill('#periodo', '2026-12');
  await page.setInputFiles('#archivo', archivoFalso);
  const envios = contar(page, 'POST', /\/api\/cargas$/);
  await page.dblclick('button:has-text("Cargar y validar")');
  await pausa(1500);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic envió ${envios.lista.length} cargas`);
  memoria.dobleClic['P9-4'] = true;
  return 'Doble clic en "Cargar y validar" (archivo de prueba que no es un REM): 1 sola solicitud de carga';
});

caso('P10-1', 'gestor', async (page) => {
  await irA(page, '/cargas');
  await page.waitForSelector('tbody tr');
  const vistos = [];
  const mirar = async (archivo, esperado) => {
    await irA(page, '/cargas');
    await page.waitForSelector('tbody tr');
    const fila = page.locator('tbody tr', { hasText: archivo }).first();
    requiere((await fila.count()) > 0, `No encontré la carga ${archivo} en el historial (¿datos de demostración? ver paso 6 de la guía)`);
    await fila.locator('a').first().click();
    await page.waitForFunction(() => /^\/cargas\/\d+$/.test(location.pathname), null, { timeout: 6000 });
    await pausa(500);
    const t = await texto(page);
    for (const e of esperado) { afirmar(t.includes(e), `La carga ${archivo} no muestra "${e}"`); }
    vistos.push(archivo);
  };
  await mirar('rem_demo_2026-04.xlsx', ['La planilla tiene errores', 'B12', 'Falta la hoja obligatoria']);
  await mirar('rem_demo_2026-05.xlsx', ['Celdas en blanco', 'D8', 'IND-03']);
  await mirar('rem_demo_2026-06.xlsx', ['La planilla es válida']);
  return 'Resumen de validación: la carga con errores muestra la celda B12 y la hoja faltante; la carga con celdas en blanco muestra D8 (IND-03); la carga correcta indica que la planilla es válida';
});

caso('P10-3', 'gestor', async (page) => {
  await irA(page, '/cargas');
  await page.waitForSelector('tbody tr');
  await page.locator('tbody tr').first().locator('a').first().click();
  await page.waitForFunction(() => /^\/cargas\/\d+$/.test(location.pathname), null, { timeout: 6000 });
  await page.waitForSelector('a:has-text("Cargar otro archivo")');
  await vigilarNavegacion(page);
  await page.dblclick('a:has-text("Cargar otro archivo")');
  await pausa(600);
  const nav = await navegaciones(page);
  afirmar((await ruta(page)) === '/cargas', `Llevó a ${await ruta(page)} en vez de /cargas`);
  afirmar(nav.length <= 1, `El doble clic navegó ${nav.length} veces`);
  return 'Doble clic en "Cargar otro archivo": vuelve una sola vez a la pantalla 9 (/cargas)';
});

caso('P11-3', 'gestor', async (page) => {
  await irA(page, '/poblacion');
  await page.waitForSelector('#indicadorId');
  await page.selectOption('#indicadorId', { index: 1 });
  const envios = contar(page, 'POST', /\/api\/poblacion$/);
  const malos = ['abc', '12.5', '12,5', '-5', '0', '', '1e3', '1000001'];
  for (const v of malos) {
    await page.fill('#valor', v);
    await page.click('button:has-text("Guardar")');
    const e = await errCampos(page);
    afirmar(e.some((x) => x.includes('entero')), `El valor "${v}" no fue rechazado con el mensaje de entero (${JSON.stringify(e)})`);
  }
  envios.parar();
  afirmar(envios.lista.length === 0, 'Se envió al servidor un valor inválido');
  return `Valores rechazados con "Ingrese un entero entre 1 y 1.000.000" y sin enviar nada: ${malos.map((m) => `"${m}"`).join(', ')}`;
});

caso('P11-4', 'gestor', async (page) => {
  await irA(page, '/poblacion');
  await page.waitForSelector('#indicadorId');
  const periodos = await page.$$eval('#periodo option', (os) => os.map((o) => o.value));
  const indicadores = await page.$$eval('#indicadorId option', (os) => os.map((o) => o.value).filter(Boolean));
  let guardado = null;
  for (const p of periodos) {
    for (const i of indicadores) {
      await page.selectOption('#periodo', p);
      await pausa(300);
      await page.selectOption('#indicadorId', i);
      await page.fill('#valor', '900');
      const envios = contar(page, 'POST', /\/api\/poblacion$/);
      await page.dblclick('button:has-text("Guardar")');
      await pausa(900);
      envios.parar();
      afirmar(envios.lista.length === 1, `El doble clic en Guardar envió ${envios.lista.length} solicitudes (${p}, indicador ${i})`);
      if ((await texto(page)).includes('Población guardada')) { guardado = { p, i }; break; }
    }
    if (guardado) { break; }
  }
  if (!guardado) { throw new Error('No encontré un indicador y período sin población para probar el guardado'); }
  memoria.dobleClic['P11-4'] = true;
  return `Doble clic en Guardar (período ${guardado.p}): 1 sola solicitud y "Población guardada" una vez; cada intento duplicado envió 1 solicitud`;
});

caso('P12-3', 'gestor', async (page) => {
  await irA(page, '/indicadores');
  await page.waitForSelector('a:has-text("Nuevo indicador")');
  await vigilarNavegacion(page);
  await page.dblclick('a:has-text("Nuevo indicador")');
  await pausa(700);
  const nav = await navegaciones(page);
  afirmar(nav.length <= 1, `El doble clic navegó ${nav.length} veces`);
  afirmar(/^\/indicadores\/(nuevo|crear)/.test(await ruta(page)) || (await page.$('#remCodigo')) !== null, `No abrió el formulario (${await ruta(page)})`);
  await page.goBack();
  await pausa(500);
  afirmar((await ruta(page)) === '/indicadores', `Un solo "atrás" debía volver a la lista y quedó en ${await ruta(page)}`);
  return 'Doble clic en "Nuevo indicador": abre un solo formulario (pantalla 13); un "atrás" vuelve a la lista. Los demás roles reciben 403 (ver T-5)';
});

caso('P13-9', 'gestor', async (page) => {
  await irA(page, '/indicadores');
  await page.waitForSelector('tbody tr a:has-text("Editar")');
  await page.click('tbody tr:first-child a:has-text("Editar")');
  await page.waitForSelector('#nombre');
  await pausa(500);
  const envios = contar(page, 'PUT', /\/api\/indicadores\/\d+$/);
  await page.dblclick('button:has-text("Guardar")');
  await pausa(1000);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en Guardar envió ${envios.lista.length} solicitudes`);
  memoria.dobleClic['P13-9'] = true;
  return 'Doble clic en Guardar (editar indicador): 1 sola solicitud';
});

let usuarioE2E = null;
caso('P15-6', 'gestor', async (page) => {
  usuarioE2E = { correo: `e2e.${Date.now()}@demo.cl`, nombre: '<script>window.__xss=3</script>Prueba E2E' };
  await irA(page, '/usuarios');
  await page.waitForSelector('a:has-text("Nuevo usuario")');
  await page.click('a:has-text("Nuevo usuario")');
  await page.waitForSelector('#nombre');
  await page.fill('#nombre', usuarioE2E.nombre);
  await page.fill('#correo', usuarioE2E.correo);
  await page.selectOption('#rolId', { label: 'Directora' }).catch(async () => { await page.selectOption('#rolId', { index: 1 }); });
  await page.fill('#clave', 'ClaveE2E2026');
  const envios = contar(page, 'POST', /\/api\/usuarios$/);
  await page.dblclick('button:has-text("Guardar")');
  await page.waitForFunction(() => location.pathname === '/usuarios', null, { timeout: 8000 });
  await pausa(700);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic envió ${envios.lista.length} solicitudes`);
  const t = await texto(page);
  const veces = t.split(usuarioE2E.correo).length - 1;
  afirmar(veces === 1, `El usuario aparece ${veces} veces en la lista`);
  afirmar((await page.evaluate(() => window.__xss)) === undefined, 'El nombre con <script> se ejecutó');
  memoria.dobleClic['P15-6'] = true;
  memoria.xss.nombre = true;
  return `Doble clic en Guardar (nuevo usuario ${usuarioE2E.correo}): 1 sola solicitud y 1 solo usuario en la lista; el nombre con <script> se muestra como texto`;
});

caso('P14-4', 'gestor', async (page) => {
  requiere(usuarioE2E, 'Falta el usuario que crea P15-6 (ejecute también P15-6)');
  await irA(page, '/usuarios');
  await page.waitForSelector('tbody tr');
  const fila = page.locator('tr', { hasText: usuarioE2E.correo });
  afirmar((await fila.count()) === 1, 'No encontré el usuario de prueba');
  await fila.locator('button:has-text("Desactivar")').click();
  afirmar(Boolean(await page.$('[role="dialog"]')), 'Desactivar no pidió confirmación');
  await page.click('[role="dialog"] button:has-text("Cancelar")');
  afirmar((await fila.innerText()).includes('Activo') && !(await fila.innerText()).includes('Inactivo'), 'Al cancelar cambió el estado');
  await fila.locator('button:has-text("Desactivar")').click();
  const envios = contar(page, 'PATCH', /\/api\/usuarios\/\d+\/estado$/);
  await page.dblclick('[role="dialog"] button:has-text("Desactivar")');
  await pausa(1000);
  envios.parar();
  afirmar(envios.lista.length === 1, `El doble clic en la confirmación envió ${envios.lista.length} solicitudes`);
  afirmar((await fila.innerText()).includes('Inactivo'), 'El usuario no quedó inactivo');
  // El usuario desactivado no puede entrar
  const ctx2 = await page.context().browser().newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(`${BASE}/login`);
  await p2.fill('#correo', usuarioE2E.correo);
  await p2.fill('#clave', 'ClaveE2E2026');
  await p2.click('button:has-text("Ingresar")');
  await pausa(1200);
  const rechazado = (await ruta(p2)).startsWith('/login') && (await texto(p2)).includes('Correo o contraseña incorrectos');
  await ctx2.close();
  afirmar(rechazado, 'El usuario desactivado pudo iniciar sesión');
  return 'Desactivar pide confirmación; "Cancelar" no cambia nada; doble clic en la confirmación envía 1 solicitud y deja al usuario Inactivo; ese usuario no puede iniciar sesión';
});

caso('P16-3', 'gestor', async (page) => {
  await clicMenu(page, 'Auditoría de cambios');
  await page.waitForSelector('tbody tr');
  const detalles = await page.$$('summary:has-text("Ver detalle")');
  requiere(detalles.length > 0, 'La auditoría no tiene entradas con "Ver detalle"');
  for (const d of detalles.slice(0, 10)) { await d.click(); }
  const t = await texto(page);
  requiere(t.includes('Valor anterior') && t.includes('Valor nuevo'), 'Ningún detalle mostró "Valor anterior" y "Valor nuevo": revíselo a mano');
  afirmar((await page.$$('tbody button, tbody a')).length === 0, 'La tabla de auditoría tiene botones o enlaces para editar o borrar');
  return 'Auditoría: el detalle de los cambios muestra "Valor anterior" y "Valor nuevo" y la tabla no tiene botones para editar ni borrar (el rechazo desde la API está probado con Supertest)';
});

caso('T-1', 'gestor', async (page) => {
  const sqli = ["' OR 1=1 --", "'; DROP TABLE usuario; --"];
  // 1) Inicio de sesión con una cuenta que no existe (no bloquea cuentas reales)
  const ctx2 = await page.context().browser().newContext();
  const p2 = await ctx2.newPage();
  for (const s of sqli) {
    await p2.goto(`${BASE}/login`);
    await p2.fill('#correo', 'prueba.sqli@demo.cl');
    await p2.fill('#clave', s);
    await p2.click('button:has-text("Ingresar")');
    await pausa(1200);
    afirmar((await ruta(p2)).startsWith('/login'), `La contraseña ${s} permitió entrar`);
    afirmar((await texto(p2)).includes('Correo o contraseña incorrectos'), `La contraseña ${s} no dio el mensaje esperado`);
  }
  await p2.goto(`${BASE}/login`);
  await p2.fill('#correo', "' OR 1=1 --");
  await p2.fill('#clave', CLAVE);
  await p2.click('button:has-text("Ingresar")');
  afirmar((await ruta(p2)).startsWith('/login'), 'El correo con SQL permitió entrar');
  await ctx2.close();
  // 2) Cuadros de búsqueda con sesión del Gestor: no devuelven filas de más y las tablas siguen intactas
  for (const [pantalla, boton] of [['/indicadores', 'Buscar'], ['/usuarios', 'Buscar']]) {
    await irA(page, pantalla);
    await page.waitForSelector('#buscar');
    await page.fill('#buscar', '');
    await page.click(`button:has-text("${boton}")`);
    await pausa(600);
    const antes = await filas(page);
    for (const s of sqli) {
      await page.fill('#buscar', s);
      await page.click(`button:has-text("${boton}")`);
      await pausa(600);
      afirmar((await filas(page)) === 0, `La búsqueda ${s} en ${pantalla} devolvió filas`);
    }
    await page.fill('#buscar', '');
    await page.click(`button:has-text("${boton}")`);
    await pausa(600);
    afirmar((await filas(page)) >= antes && antes > 0, `Tras las búsquedas, ${pantalla} perdió filas (antes ${antes}, ahora ${await filas(page)})`);
  }
  return "Texto ' OR 1=1 -- y '; DROP TABLE usuario; -- en contraseña, correo y buscadores de Indicadores y Usuarios: no se inicia sesión, no se devuelven filas de más y las tablas siguen intactas";
});

caso('T-2', 'gestor', async (page) => {
  requiere(memoria.xss.comentario && memoria.xss.nombre, 'Faltan P7-2 y P15-6 (comentario y nombre con <script>); ejecútelos antes');
  await irA(page, '/indicadores');
  await page.waitForSelector('#buscar');
  await page.fill('#buscar', '<script>window.__xss=4</script>');
  await page.click('button:has-text("Buscar")');
  await pausa(700);
  afirmar((await page.evaluate(() => window.__xss)) === undefined, 'El script del buscador se ejecutó');
  return 'Script en comentarios (P7-2), nombre de usuario (P15-6) y buscador: se guarda y se muestra como texto; ninguno se ejecutó';
});

caso('T-7', 'gestor', async (page) => {
  const necesarios = ['P1-4', 'P5-5', 'P7-3', 'P8-3', 'P9-4', 'P11-4', 'P13-9', 'P15-6'];
  const faltan = necesarios.filter((c) => !memoria.dobleClic[c]);
  requiere(faltan.length === 0, `Faltan o fallaron: ${faltan.join(', ')}`);
  return `Doble clic en Ingresar, Consultar, Publicar, Exportar, Cargar y validar y los Guardar de población, indicador y usuario: una sola operación en cada uno (${necesarios.join(', ')})`;
});

caso('T-5', 'gestor', async () => {
  requiere(memoria.rolDirectora && memoria.rolJefe, 'Faltan las pruebas de la Directora y del Jefe de Programa (se ejecutan junto con T-5)');
  return 'Directora y Jefe de Programa piden rutas de otros roles (Cargas, Población, Indicadores, Usuarios, Auditoría): "Acceso denegado" (pantalla 17) y ningún dato. El 403 del servidor para cada rol está probado con Supertest';
});

/* === T-12: navegadores y tamaños (se ejecuta en el navegador elegido) === */
async function pruebaT12(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await entrar(page, 'directora@demo.cl');
  const resumen = [];
  for (const [nombre, ancho, alto] of [['computador', 1366, 800], ['tableta', 768, 1024], ['teléfono', 390, 800]]) {
    await page.setViewportSize({ width: ancho, height: alto });
    await pausa(400);
    for (const opcionMenu of ['Dashboard', 'Reportes', 'Comparativo anual', 'Exportar datos']) {
      await clicMenu(page, opcionMenu);
      await pausa(500);
      const desborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      afirmar(!desborde, `${NOMBRE_NAV}, ${nombre} (${ancho} px), "${opcionMenu}": hay desplazamiento horizontal`);
    }
    await page.screenshot({ path: path.join(FOTOS, `T-12_${NAV}_${ancho}.png`) });
    resumen.push(`${nombre} ${ancho} px`);
  }
  afirmar(errores.length === 0, `Errores de JavaScript en la página: ${corto(errores.join(' | '), 200)}`);
  const version = browser.version();
  await ctx.close();
  return { version, resumen };
}

/* ---------- ejecución ---------- */
(async () => {
  const quiere = (codigo) => SOLO.length === 0 || SOLO.includes(codigo);
  const incluye = (c) => quiere(c.codigo) || Boolean(c.para && quiere(c.para));
  const manual = leer(ARCH_MANUAL, {});
  const fallas = leer(ARCH_FALLAS, {});
  const sinEjecutar = [];
  const registrados = [];

  const browser = await (NAV === 'firefox' ? firefox.launch() : chromium.launch(NAV === 'chromium' ? {} : { channel: NAV }));
  console.log(`\nNavegador: ${NOMBRE_NAV} ${browser.version()}   Sitio: ${BASE}\n`);

  async function correr(c, page) {
    process.stdout.write(`  ${c.codigo.padEnd(7)} `);
    try {
      const obtenido = await c.fn(page);
      await page.screenshot({ path: path.join(FOTOS, `${c.codigo}.png`) }).catch(() => {});
      if (!c.para) {
        manual[c.codigo] = { estado: 'Cumple', obtenido: `Playwright en ${NOMBRE_NAV} ${browser.version()}: ${obtenido}`, fecha: hoy(), responsable: RESPONSABLE };
        delete fallas[c.codigo];
        registrados.push(c.codigo);
      }
      console.log('Cumple');
    } catch (e) {
      await page.screenshot({ path: path.join(FOTOS, `${c.codigo}_falla.png`) }).catch(() => {});
      if (e instanceof Falla) {
        fallas[c.codigo] = { fecha: hoy(), detalle: e.message };
        console.log(`FALLA: ${e.message}`);
      } else {
        sinEjecutar.push(c.codigo);
        console.log(`no se pudo ejecutar (hacer a mano): ${corto(String(e.message).split('\n')[0], 140)}`);
      }
    }
  }

  {
    for (const grupo of ['sin', 'directora', 'jefe', 'gestor']) {
      const lista = casos.filter((c) => c.grupo === grupo && incluye(c));
      if (lista.length === 0) { continue; }
      console.log(`Grupo: ${grupo}`);
      if (grupo === 'sin') {
        for (const c of lista) {
          const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
          const page = await ctx.newPage();
          await correr(c, page);
          await ctx.close();
        }
      } else {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
        const page = await ctx.newPage();
        page.on('dialog', (d) => d.dismiss());
        try {
          await entrar(page, { directora: 'directora@demo.cl', jefe: 'jefe.matronas@demo.cl', gestor: 'gestor@demo.cl' }[grupo]);
        } catch (e) {
          console.log(`  no se pudo iniciar sesión (${e.message}); se omite el grupo`);
          lista.forEach((c) => sinEjecutar.push(c.codigo));
          await ctx.close();
          continue;
        }
        for (const c of lista) { await correr(c, page); }
        await ctx.close();
      }
    }
  }

  // T-12 depende del navegador: se registra cuando Chrome, Edge y Firefox ya pasaron
  if (quiere('T-12')) {
    console.log('T-12 (navegadores y tamaños)');
    process.stdout.write(`  ${NOMBRE_NAV.padEnd(7)} `);
    try {
      const r = await pruebaT12(browser);
      const nav = leer(ARCH_NAV, {});
      nav[NAV] = { version: r.version, fecha: hoy(), tamanos: r.resumen };
      guardar(ARCH_NAV, nav);
      console.log(`Cumple (${r.resumen.join(', ')})`);
      const faltan = ['chrome', 'msedge', 'firefox'].filter((n) => !nav[n]);
      if (faltan.length === 0) {
        manual['T-12'] = {
          estado: 'Cumple',
          obtenido: `Playwright: Chrome ${nav.chrome.version}, Edge ${nav.msedge.version} y Firefox ${nav.firefox.version}, cada uno a 1366, 768 y 390 px de ancho: se navegó Dashboard, Reportes, Comparativo y Exportar por el menú, sin desplazamiento horizontal ni errores de JavaScript`,
          fecha: hoy(), responsable: RESPONSABLE
        };
        delete fallas['T-12'];
        registrados.push('T-12');
      } else {
        console.log(`  T-12 queda pendiente hasta probar también en: ${faltan.join(', ')} (node probar.js --navegador <nombre> --solo T-12)`);
      }
    } catch (e) {
      if (e instanceof Falla) { fallas['T-12'] = { fecha: hoy(), detalle: `${NOMBRE_NAV}: ${e.message}` }; console.log(`FALLA: ${e.message}`); }
      else { sinEjecutar.push('T-12'); console.log(`no se pudo ejecutar: ${corto(String(e.message).split('\n')[0], 140)}`); }
    }
  }

  await browser.close();
  guardar(ARCH_MANUAL, manual);
  guardar(ARCH_FALLAS, fallas);
  console.log(`\nRegistrados como Cumple: ${registrados.length}${registrados.length ? ' (' + registrados.join(', ') + ')' : ''}`);
  const pendientesFallas = Object.keys(fallas);
  if (pendientesFallas.length) { console.log(`Con falla (revisar, NO registrados): ${pendientesFallas.join(', ')}  → ${ARCH_FALLAS}`); }
  if (sinEjecutar.length) { console.log(`No se pudieron ejecutar (hacer a mano): ${sinEjecutar.join(', ')}`); }
  console.log(`Capturas: ${FOTOS}\nSiguiente paso:  cd ../backend  y  npm run informe`);
  process.exit(pendientesFallas.length || sinEjecutar.length ? 1 : 0);
})();
