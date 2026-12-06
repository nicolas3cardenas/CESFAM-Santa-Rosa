'use strict';
const config = require('./config');
const db = require('./db');
const { crearApp } = require('./app');

async function iniciar() {
  try {
    await db.consultar('SELECT 1');
  } catch (err) {
    console.error('No se pudo conectar a la base de datos. Revise DATABASE_URL en el archivo .env y que PostgreSQL esté encendido.');
    console.error('Detalle:', err.message);
    process.exit(1);
  }
  const app = crearApp();
  // HOST=127.0.0.1 (servidor en la nube): la API solo recibe peticiones desde el propio servidor (Caddy).
  // Sin HOST (computador de desarrollo) escucha como siempre.
  const host = process.env.HOST || undefined;
  const servidor = app.listen(config.puerto, host, () => {
    console.log(`CESFAM Santa Rosa · API escuchando en http://${host || 'localhost'}:${config.puerto} (entorno: ${config.entorno})`);
  });
  const cerrar = () => {
    console.log('Cerrando...');
    servidor.close(() => { db.cerrar().then(() => process.exit(0)); });
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
}

iniciar();
