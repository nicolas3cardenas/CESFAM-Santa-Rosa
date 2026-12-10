# Cerrar los casos parciales y pendientes del plan de pruebas

Al 10-dic-2026 el informe de `npm run informe` dice: 56 casos cumplen, 22 parciales y 10 pendientes (88 en total).
Los 32 casos que no están en "Cumple" tienen la parte automática aprobada; falta registrar la ejecución en el navegador
(Playwright), a mano o con k6. Ninguno falla.

| Cómo se cierran | Casos |
|---|---|
| `e2e/probar.js` (31 casos, con capturas) | P1-1, P1-4, P1-5, P2-3, P3-3, P3-5, P4-1, P4-4, P5-5, P6-2, P6-3, P7-2, P7-3, P8-3, P9-4, P10-1, P10-3, P11-3, P11-4, P12-3, P13-9, P14-4, P15-6, P16-3, P17-1, P17-2, T-1, T-2, T-5, T-7, T-12 |
| A mano en el servidor (1 caso) | T-10 con `database/07_verificar_integridad_demo.sql` |

## Antes de empezar

1. Inicie el Learner Lab y la instancia EC2; abra `https://cesfam-santarosa.duckdns.org` y compruebe que carga.
2. Las pruebas guardan datos de demostración (crean y desactivan un usuario, guardan una población, editan un indicador,
   publican comentarios). Al terminar se deja la base limpia con `reiniciar_datos.sh` (paso 6).
3. El sistema acepta 30 inicios de sesión cada 15 minutos por IP; el script usa unos 10. No lo repita sin esperar.

## Paso a paso

1. **Instalar (una sola vez).** En su computador, en la carpeta del proyecto:
   ```
   cd e2e
   npm install
   npx playwright install firefox
   ```
   Chrome y Edge se usan tal como están instalados en el computador.

2. **Ejecutar los casos.** En la carpeta `e2e`:
   ```
   node probar.js
   ```
   Cada línea dice `Cumple`, `FALLA: ...` o `no se pudo ejecutar`. Solo los "Cumple" quedan anotados en
   `backend/resultados/manual.json`, con captura en `backend/resultados/evidencias/`.

3. **T-12 en los tres navegadores** (Chrome ya se probó en el paso 2):
   ```
   node probar.js --navegador msedge --solo T-12
   node probar.js --navegador firefox --solo T-12
   ```
   T-12 se registra cuando Chrome, Edge y Firefox pasaron.

4. **T-10 (base de datos).** En el servidor (EC2 Instance Connect):
   ```
   sudo -u postgres psql -d cesfam_santa_rosa -f /opt/cesfam/database/07_verificar_integridad_demo.sql
   ```
   (si el archivo no está, primero `cd ~/cesfam && git pull`). Debe terminar con
   `Resultado: 8 de 8 intentos inválidos fueron rechazados por la base de datos`. Tome una captura y, en su computador:
   ```
   cd backend
   npm run registrar -- T-10 cumple "Servidor AWS: 8 de 8 intentos inválidos rechazados por la base (07_verificar_integridad_demo.sql)"
   ```
   Si aparece algún `FALLO`, no lo registre como cumple: avise.

5. **Generar el informe.**
   ```
   cd backend
   npm run informe
   ```
   (usa `resultados/jest.json` y `resultados/k6.json` de las corridas anteriores: no borre esa carpeta). Abra
   `docs/resultados_pruebas.md`: el objetivo es 88 de 88 en "Cumple".

6. **Dejar la base limpia** (en el servidor):
   ```
   sudo bash /opt/cesfam/deploy/reiniciar_datos.sh
   ```
   Hágalo también la mañana de la evaluación.

## Si algo no sale

- **FALLA**: el sistema se comportó distinto de lo esperado. Revise `backend/resultados/e2e_fallas.json` y la captura
  `<caso>_falla.png`. Si es un error real, corríjalo o regístrelo como no cumple:
  `npm run registrar -- <caso> nocumple "qué pasó"`. Un "No cumple" declarado vale más que un "Cumple" falso.
- **no se pudo ejecutar**: el script no encontró un botón o una pantalla. Haga ese caso a mano con el protocolo de
  `docs/PRUEBAS.md` y regístrelo con `npm run registrar -- <caso> cumple "lo que obtuvo"`.
- **No se pudo iniciar sesión**: espere 15 minutos o reinicie la API (`sudo systemctl restart cesfam-api`).
- **P10-1** busca las cargas `rem_demo_2026-04.xlsx`, `rem_demo_2026-05.xlsx` y `rem_demo_2026-06.xlsx` de los datos de
  demostración; si ya borró la base, repóngalos con el paso 6.
