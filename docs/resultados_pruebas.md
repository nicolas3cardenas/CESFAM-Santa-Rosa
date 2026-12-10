# Resultados de las pruebas: esperado frente a obtenido

Sistema de metas sanitarias del CESFAM Santa Rosa. Informe generado automáticamente el 10 de diciembre de 2026 a las 8:08 p. m. con `npm run informe`.

## 1. Resumen

| Medida | Resultado |
|---|---|
| Pruebas automáticas ejecutadas | 668 |
| Aprobadas | 668 |
| Con falla | 0 |
| Casos del plan de pruebas | 88 |
| Casos que cumplen | 88 |
| Casos parciales (la parte automática pasa; falta registrar la manual, Playwright o k6) | 0 |
| Casos pendientes de ejecutar | 0 |
| Casos sin prueba con su código | 0 |
| Casos que no cumplen | 0 |

## 2. Cobertura del código por las pruebas automáticas

| Sentencias | Ramas | Funciones | Líneas |
|---|---|---|---|
| 97.6 % | 88.8 % | 99.6 % | 98.8 % |

## 3. Cobertura del plan de pruebas por tipo

| Tipo de prueba | Casos del plan | Cumplen |
|---|---|---|
| Unitaria (Jest) | 25 | 25 |
| Integral (Supertest) | 53 | 53 |
| Recorrido completo (Playwright) | 18 | 18 |
| Manual / pgAdmin | 15 | 15 |
| Rendimiento (k6) | 3 | 3 |

Un caso puede tener más de un tipo (por ejemplo, unitaria y manual), por eso las filas no suman el total.

## 4. Comparación entre lo esperado y lo obtenido

| Código | Qué se prueba | Resultado esperado | Si el dato no es válido | Tipo | Resultado obtenido | Estado |
|---|---|---|---|---|---|---|
| P1-1 | Correo | Correo válido de hasta 100 caracteres | Vacío, sin @, con espacios o de más de 100 caracteres: mensaje "Ingrese un correo válido" y no se envía | Unitaria (Jest) y manual | Automática: 5 de 5 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Correo vacío, sin @, con espacio y de 103 caracteres: aparece "Ingrese un correo válido" en los 4 casos y no se envía nada al servidor | **Cumple** |
| P1-2 | Contraseña | De 8 a 64 caracteres | Vacía, de menos de 8 o de más de 64: mensaje de error y no se envía | Unitaria (Jest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P1-3 | Credenciales | Correo y contraseña de una cuenta activa | Mensaje "Correo o contraseña incorrectos", igual si el correo no existe; tras 5 intentos seguidos la cuenta se bloquea 15 minutos | Integral (Supertest) | Automática: 9 de 9 pruebas aprobadas | **Cumple** |
| P1-4 | Botón Ingresar | Un clic | Con doble clic se envía una sola solicitud: queda deshabilitado mientras procesa | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Ingresar: el navegador envió 1 sola solicitud de inicio de sesión (el botón queda deshabilitado mientras procesa) | **Cumple** |
| P1-5 | Enlace "Olvidé mi contraseña" | Un clic | Abre la pantalla 2 | Manual | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Un clic en "Olvidé mi contraseña" abre la pantalla 2 (/olvide) con el botón "Enviar enlace" | **Cumple** |
| P2-1 | Correo | Correo válido de hasta 100 caracteres | Vacío, sin @ o de más de 100 caracteres: mensaje y no se envía | Unitaria (Jest) | Automática: 12 de 12 pruebas aprobadas | **Cumple** |
| P2-2 | Respuesta al enviar | Correo registrado o no | El mensaje es el mismo en ambos casos ("Si el correo está registrado, recibirá un enlace") | Integral (Supertest) | Automática: 12 de 12 pruebas aprobadas | **Cumple** |
| P2-3 | Botón Enviar enlace | Un clic | El doble clic no genera dos enlaces | Recorrido completo (Playwright) | Automática: 12 de 12 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en "Enviar enlace": 1 sola solicitud y el mismo mensaje neutro ("Si el correo está registrado, recibirá un enlace") | **Cumple** |
| P3-1 | Contraseña actual | La contraseña vigente de la cuenta | Incorrecta o vacía: mensaje de error y no cambia | Integral (Supertest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P3-2 | Contraseña nueva | De 8 a 64 caracteres y distinta de la actual | Menos de 8, más de 64 o igual a la actual: mensaje de error | Unitaria (Jest) | Automática: 6 de 6 pruebas aprobadas | **Cumple** |
| P3-3 | Confirmar contraseña | Igual a la nueva | Distinta: mensaje "Las contraseñas no coinciden" | Unitaria (Jest) y manual | Automática: 6 de 6 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Confirmación distinta de la nueva: aparece "Las contraseñas no coinciden" y no se envía nada | **Cumple** |
| P3-4 | Enlace de recuperación | Enlace vigente y no usado | Vencido (más de 30 minutos), ya usado o alterado: mensaje "Enlace no válido" y no permite cambiar | Integral (Supertest) | Automática: 12 de 12 pruebas aprobadas | **Cumple** |
| P3-5 | Botón Guardar | Un clic | El doble clic guarda una sola vez | Recorrido completo (Playwright) | Automática: 1 de 1 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Guardar (pantalla 3): 1 sola solicitud. La respuesta del servidor se simuló en el navegador para no gastar un enlace real | **Cumple** |
| P4-1 | Lista Período | Solo períodos con datos, en formato AAAA-MM; no se puede escribir | Período sin datos: mensaje "Sin datos para el período" | Manual | Automática: 7 de 7 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: El período es una lista (no se puede escribir) con 6 períodos con datos, todos en formato AAAA-MM (2026-06, 2026-05, 2026-04, 2026-03…) | **Cumple** |
| P4-2 | Lista Programa | Solo los programas que el rol puede ver; el Jefe de Programa ve únicamente el suyo | Pedir otro programa modificando la solicitud: error 403 | Integral (Supertest) | Automática: 3 de 3 pruebas aprobadas | **Cumple** |
| P4-3 | Gráficos y metas | Valores del período elegido | Si falta la población de un indicador: aviso "Falta ingresar la población" en lugar del resultado | Integral (Supertest) | Automática: 8 de 8 pruebas aprobadas | **Cumple** |
| P4-4 | Carga de la pantalla | Uso normal | Responde en menos de 3 segundos (RNF-03) | Rendimiento (k6) | Automática: 1 de 1 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Carga del dashboard medida en el navegador contra https://cesfam-santarosa.duckdns.org: 265, 341, 255 ms (límite 3000 ms, RNF-03) | **Cumple** |
| P5-1 | Lista Mes | Meses con datos | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P5-2 | Fechas Desde y Hasta | Fechas existentes; Hasta no anterior a Desde | Fecha inexistente (por ejemplo, 31-02) o Hasta anterior a Desde: mensaje y no consulta | Unitaria (Jest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P5-3 | Lista Corte IAAPS | Cortes definidos en el sistema | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 2 de 2 pruebas aprobadas | **Cumple** |
| P5-4 | Lista Programa | Igual que P4-2 | Igual que P4-2 | Integral (Supertest) | Automática: 2 de 2 pruebas aprobadas | **Cumple** |
| P5-5 | Botón Consultar | Un clic | El doble clic ejecuta una sola consulta | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Consultar (Reportes): 1 sola consulta al servidor | **Cumple** |
| P5-6 | Tiempo de respuesta | Consulta estándar | Menos de 3 segundos (RNF-03) | Rendimiento (k6) | Automática: 4 de 4 pruebas aprobadas. k6 con 10 usuarios: p(95) = 31 ms, máximo = 1319 ms (límite 3000 ms); solicitudes con error: 0.00 % | **Cumple** |
| P6-1 | Lista Año actual | Años con datos | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 3 de 3 pruebas aprobadas | **Cumple** |
| P6-2 | Lista Año a comparar | Años con datos y distinto del año actual | Mismo año o año sin datos: mensaje y no genera la comparación | Unitaria (Jest) y manual | Automática: 1 de 1 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Mismo año dos veces: "Elija un año distinto del año actual" y no se consulta. Los años se eligen de una lista con datos (2026, 2025, 2024) | **Cumple** |
| P6-3 | Botón Comparar | Un clic | El doble clic genera una sola comparación | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Comparar (2026 frente a 2025): 1 sola comparación | **Cumple** |
| P7-1 | Cuadro de comentario (solo Jefe de Programa) | Texto de 1 a 500 caracteres sobre un indicador de su programa | Vacío, solo espacios o de más de 500 caracteres: mensaje y no se guarda | Unitaria (Jest) e integral (Supertest) | Automática: 6 de 6 pruebas aprobadas | **Cumple** |
| P7-2 | Texto con HTML o código | Cualquier carácter dentro del largo permitido | <script> se guarda y se muestra como texto; no se ejecuta | Integral (Supertest) y manual | Automática: 2 de 2 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Comentario con <script>…</script>: se guarda y se muestra como texto literal; el script no se ejecuta | **Cumple** |
| P7-3 | Botón Publicar comentario | Un clic | El doble clic publica un solo comentario | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en "Publicar comentario": 1 sola solicitud y el comentario aparece 1 sola vez en la lista | **Cumple** |
| P7-4 | Cuadro de comentario en otros roles | No se muestra a la Directora ni a la Subdirección | Si envían un comentario directo a la API: error 403 | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P7-5 | Lista de comentarios | Comentarios del indicador | El Jefe de Programa no ve comentarios de otro programa | Integral (Supertest) | Automática: 2 de 2 pruebas aprobadas | **Cumple** |
| P8-1 | Lista Formato | CSV o XLSX | Otro formato, modificando la solicitud: error 400 | Integral (Supertest) | Automática: 2 de 2 pruebas aprobadas | **Cumple** |
| P8-2 | Lista Período | Períodos con datos | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 1 de 1 pruebas aprobadas | **Cumple** |
| P8-3 | Botón Exportar | Un clic | El doble clic descarga un solo archivo; el archivo del Jefe de Programa solo tiene datos de su programa | Recorrido completo (Playwright) e integral (Supertest) | Automática: 5 de 5 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Exportar: 1 sola solicitud y 1 solo archivo descargado | **Cumple** |
| P9-1 | Lista Período | Período en formato AAAA-MM, con mes de 01 a 12 | Otro formato (por ejemplo 2026-13): mensaje de error y no se envía; si llegara al servidor, la base lo rechaza por la restricción de formato | Unitaria (Jest) e integral (Supertest) | Automática: 12 de 12 pruebas aprobadas | **Cumple** |
| P9-2 | Selector de archivo | Un archivo .xlsx o .xlsm de hasta 10 MB | Otra extensión (.pdf, .exe), archivo vacío o de más de 10 MB: mensaje de rechazo y no se sube (NS-06) | Unitaria (Jest) e integral (Supertest) | Automática: 18 de 18 pruebas aprobadas | **Cumple** |
| P9-3 | Contenido del archivo | Una planilla REM real, con las hojas y celdas que usan los indicadores | Archivo con extensión válida pero que no es Excel, o .xlsm con macros: se rechaza o se lee sin ejecutar las macros | Integral (Supertest) | Automática: 15 de 15 pruebas aprobadas | **Cumple** |
| P9-4 | Botón Cargar y validar | Un clic | Con doble clic se crea una sola carga: el botón queda deshabilitado mientras procesa | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en "Cargar y validar" (archivo de prueba que no es un REM): 1 sola solicitud de carga | **Cumple** |
| P9-5 | Acceso a la pantalla | Solo Subdirección y Gestor de Información | Directora o Jefe de Programa: error 403 y pantalla 17 | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P10-1 | Resumen de validación | Hojas leídas, celdas vacías y errores, tomados del campo resumen_validacion (JSONB) | Planilla con celdas no numéricas u hojas obligatorias faltantes: muestra el detalle y no crea resultados | Integral (Supertest) y manual | Automática: 24 de 24 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Resumen de validación: la carga con errores muestra la celda B12 y la hoja faltante; la carga con celdas en blanco muestra D8 (IND-03); la carga correcta indica que la planilla es válida | **Cumple** |
| P10-2 | Dirección de la pantalla | Solo lectura; se llega desde la pantalla 9 | Abrir una carga que no existe cambiando la dirección: mensaje "Carga no encontrada" | Integral (Supertest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P10-3 | Botón Cargar otro archivo | Un clic | El doble clic vuelve una sola vez a la pantalla 9 | Manual | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en "Cargar otro archivo": vuelve una sola vez a la pantalla 9 (/cargas) | **Cumple** |
| P11-1 | Lista Indicador | Solo indicadores activos con origen de denominador "Población" | Indicador inexistente, inactivo o con origen REM, modificando la solicitud: error 400 | Integral (Supertest) | Automática: 21 de 21 pruebas aprobadas | **Cumple** |
| P11-2 | Lista Período | Período AAAA-MM válido | Formato inválido: error 400. Si ya hay población para ese indicador y período: mensaje "Ya existe población para ese período" y no se sobrescribe (restricción única de la base) | Unitaria (Jest) e integral (Supertest) | Automática: 10 de 10 pruebas aprobadas | **Cumple** |
| P11-3 | Campo Población | Solo números enteros de 1 a 1.000.000 | Letras, punto o coma decimal, negativos, cero, vacío, notación científica (1e3) o más de 1.000.000: mensaje "Ingrese un entero entre 1 y 1.000.000" y no guarda; la base también lo rechaza | Unitaria (Jest), integral (Supertest) y manual | Automática: 36 de 36 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Valores rechazados con "Ingrese un entero entre 1 y 1.000.000" y sin enviar nada: "abc", "12.5", "12,5", "-5", "0", "", "1e3", "1000001" | **Cumple** |
| P11-4 | Botón Guardar | Un clic | Queda deshabilitado tras el primer clic; el doble clic guarda un solo registro y una sola entrada de auditoría | Recorrido completo (Playwright) | Automática: 2 de 2 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Guardar (período 2026-06): 1 sola solicitud y "Población guardada" una vez; cada intento duplicado envió 1 solicitud | **Cumple** |
| P11-5 | Registro de auditoría | Cada guardado deja usuario, fecha y valor ingresado | Si el guardado es rechazado, no se escribe auditoría | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P11-6 | Acceso a la pantalla | Solo Subdirección y Gestor de Información | Directora o Jefe de Programa: error 403 y pantalla 17 | Integral (Supertest) | Automática: 6 de 6 pruebas aprobadas | **Cumple** |
| P12-1 | Cuadro Buscar | Texto de hasta 100 caracteres | Más de 100 caracteres: mensaje y no consulta. Comillas, apóstrofes y signos como ' " < > se tratan como texto, sin error ni inyección | Unitaria (Jest) e integral (Supertest) | Automática: 14 de 14 pruebas aprobadas | **Cumple** |
| P12-2 | Lista Programa | Programas existentes o "Todos" | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 9 de 9 pruebas aprobadas | **Cumple** |
| P12-3 | Botones Nuevo y Editar | Un clic; solo Subdirección y Gestor de Información | El doble clic abre un solo formulario (pantalla 13); Directora o Jefe de Programa: error 403 | Manual e integral (Supertest) | Automática: 4 de 4 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en "Nuevo indicador": abre un solo formulario (pantalla 13); un "atrás" vuelve a la lista. Los demás roles reciben 403 (ver T-5) | **Cumple** |
| P13-1 | Nombre | Texto de 1 a 200 caracteres | Vacío, solo espacios o de más de 200 caracteres: marca el campo y no guarda | Unitaria (Jest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P13-2 | Lista Programa | Programas existentes | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P13-3 | Código REM | Texto de 1 a 20 caracteres | Vacío o de más de 20 caracteres: mensaje y no guarda | Unitaria (Jest) | Automática: 3 de 3 pruebas aprobadas | **Cumple** |
| P13-4 | Celda del numerador | Referencia de celda en formato Excel (por ejemplo B12), hasta 50 caracteres | Vacía o con otro formato (12B, B-12): mensaje y no guarda | Unitaria (Jest) | Automática: 8 de 8 pruebas aprobadas | **Cumple** |
| P13-5 | Lista Origen del denominador y Celda del denominador | REM o Población. Con REM la celda del denominador es obligatoria; con Población queda vacía y deshabilitada | Combinación inconsistente enviada directamente a la API: error 400, y la base la rechaza por la restricción del indicador | Unitaria (Jest) e integral (Supertest) | Automática: 6 de 6 pruebas aprobadas | **Cumple** |
| P13-6 | Meta nacional | Número mayor o igual a 0, con hasta 2 decimales | Letras, negativos o más de 2 decimales: mensaje y no guarda | Unitaria (Jest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P13-7 | Peso relativo | Número de 0 a 100, con hasta 2 decimales | Letras, negativos o mayor a 100: mensaje y no guarda | Unitaria (Jest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P13-8 | Sección, Código de prestación y Referente responsable (opcionales) | Hasta 50, 50 y 100 caracteres; pueden quedar vacíos | Más largos que el máximo: mensaje y no guarda | Unitaria (Jest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P13-9 | Botón Guardar | Un clic | El doble clic guarda una sola vez y deja en auditoría el valor anterior y el nuevo | Recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Guardar (editar indicador): 1 sola solicitud | **Cumple** |
| P14-1 | Acceso a la pantalla | Solo Gestor de Información | Directora, Subdirección o Jefe de Programa: error 403 y pantalla 17 | Integral (Supertest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P14-2 | Cuadro Buscar | Texto de hasta 100 caracteres | Más de 100 caracteres: mensaje; los caracteres especiales se tratan como texto | Unitaria (Jest) e integral (Supertest) | Automática: 18 de 18 pruebas aprobadas | **Cumple** |
| P14-3 | Lista Rol | Los 4 roles o "Todos" | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 17 de 17 pruebas aprobadas | **Cumple** |
| P14-4 | Botón Activar / Desactivar | Un clic, con confirmación | Si cancela, no cambia nada; el doble clic procesa una sola vez; un usuario desactivado no puede iniciar sesión | Integral (Supertest) y recorrido completo (Playwright) | Automática: 15 de 15 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Desactivar pide confirmación; "Cancelar" no cambia nada; doble clic en la confirmación envía 1 solicitud y deja al usuario Inactivo; ese usuario no puede iniciar sesión | **Cumple** |
| P15-1 | Nombre | Texto de 1 a 100 caracteres | Vacío, solo espacios o de más de 100 caracteres: mensaje y no guarda | Unitaria (Jest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P15-2 | Correo | Correo válido, de hasta 100 caracteres y no repetido | Sin @, con espacios, de más de 100 caracteres o ya registrado: mensaje y no guarda; la base también rechaza el correo repetido | Unitaria (Jest) e integral (Supertest) | Automática: 12 de 12 pruebas aprobadas | **Cumple** |
| P15-3 | Lista Rol | Los 4 roles | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 4 de 4 pruebas aprobadas | **Cumple** |
| P15-4 | Lista Programa | Obligatoria solo para el rol Jefe de Programa | Jefe de Programa sin programa, u otro rol con programa: mensaje y no guarda; el trigger de la base también lo rechaza | Integral (Supertest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P15-5 | Contraseña inicial | De 8 a 64 caracteres | Menos de 8 o más de 64: mensaje y no guarda; en la base solo se almacena el hash | Unitaria (Jest) e integral (Supertest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| P15-6 | Botón Guardar | Un clic | El doble clic crea o actualiza una sola vez y queda en auditoría | Recorrido completo (Playwright) | Automática: 1 de 1 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Guardar (nuevo usuario e2e.1796943878517@demo.cl): 1 sola solicitud y 1 solo usuario en la lista; el nombre con <script> se muestra como texto | **Cumple** |
| P16-1 | Fechas Desde y Hasta | Fechas existentes; Hasta no anterior a Desde | Fecha inexistente o Hasta anterior a Desde: mensaje y no consulta | Unitaria (Jest) | Automática: 11 de 11 pruebas aprobadas | **Cumple** |
| P16-2 | Listas Usuario y Entidad | Usuarios y entidades existentes | Valor fuera de la lista: error 400 | Integral (Supertest) | Automática: 20 de 20 pruebas aprobadas | **Cumple** |
| P16-3 | Detalle del cambio | Solo lectura: muestra el valor anterior y el nuevo (JSONB) | No hay botones para editar ni borrar; intentar modificar o borrar un registro desde la API se rechaza y el registro no cambia | Manual e integral (Supertest) | Automática: 6 de 6 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Auditoría: el detalle de los cambios muestra "Valor anterior" y "Valor nuevo" y la tabla no tiene botones para editar ni borrar (el rechazo desde la API está probado con Supertest) | **Cumple** |
| P16-4 | Acceso a la pantalla | Solo Gestor de Información | Otros roles: error 403 y pantalla 17 | Integral (Supertest) | Automática: 5 de 5 pruebas aprobadas | **Cumple** |
| P17-1 | Mensaje de acceso denegado | Aparece cuando el servidor responde 403 por una ruta sin permiso | Se prueba con cada rol en rutas ajenas (por ejemplo, un Jefe de Programa en la pantalla 14); no se muestra ningún dato de la pantalla bloqueada | Integral (Supertest) y recorrido completo (Playwright) | Automática: 4 de 4 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: La Directora pide la pantalla de Usuarios: aparece "Acceso denegado" (pantalla 17) y no se muestra ningún dato de la pantalla bloqueada | **Cumple** |
| P17-2 | Botón Volver al inicio | Un clic | Lleva a la pantalla de inicio del rol; el doble clic navega una sola vez | Manual y recorrido completo (Playwright) | Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Un clic en "Volver al inicio" lleva al dashboard (inicio de la Directora); con doble clic navega una sola vez | **Cumple** |
| T-1 | Inyección SQL | Escribir ' OR 1=1 -- y '; DROP TABLE usuario; -- en cada cuadro de texto y en el correo del inicio de sesión | Se trata como texto: no se inicia sesión, no se devuelven filas de más y no se altera ninguna tabla, porque las consultas son parametrizadas (sección 6.4) | Integral (Supertest) y manual | Automática: 19 de 19 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Texto ' OR 1=1 -- y '; DROP TABLE usuario; -- en contraseña, correo y buscadores de Indicadores y Usuarios: no se inicia sesión, no se devuelven filas de más y las tablas siguen intactas | **Cumple** |
| T-2 | Script en un campo (XSS) | Escribir <script>alert(1)</script> en comentarios, búsquedas y nombres | Se guarda y se muestra como texto; no se ejecuta | Integral (Supertest) y recorrido completo (Playwright) | Automática: 13 de 13 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Script en comentarios (P7-2), nombre de usuario (P15-6) y buscador: se guarda y se muestra como texto; ninguno se ejecutó | **Cumple** |
| T-3 | Solicitud sin sesión | Pedir una ruta protegida sin enviar el token | Error 401 y la pantalla lleva al inicio de sesión | Integral (Supertest) | Automática: 11 de 11 pruebas aprobadas | **Cumple** |
| T-4 | Token vencido o alterado | Usar un token de más de 30 minutos o con un carácter cambiado | Error 401 y se pide iniciar sesión de nuevo | Integral (Supertest) | Automática: 11 de 11 pruebas aprobadas | **Cumple** |
| T-5 | Rol sin permiso | Con cada rol, pedir rutas de otro rol modificando la solicitud (por ejemplo, la Directora intentando cargar un REM) | Error 403, pantalla 17 y ningún dato de la ruta bloqueada | Integral (Supertest) y recorrido completo (Playwright) | Automática: 31 de 31 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Directora y Jefe de Programa piden rutas de otros roles (Cargas, Población, Indicadores, Usuarios, Auditoría): "Acceso denegado" (pantalla 17) y ningún dato. El 403 del servidor para cada rol está probado con Supertest | **Cumple** |
| T-6 | Alcance por programa | Un Jefe de Programa pide indicadores, comentarios o exportación de otro programa | Solo recibe datos de su programa; lo ajeno se rechaza | Integral (Supertest) | Automática: 11 de 11 pruebas aprobadas | **Cumple** |
| T-7 | Doble clic en botones que guardan | Hacer doble clic en cada botón Guardar, Cargar, Publicar y Exportar | Una sola operación y un solo registro | Recorrido completo (Playwright) | Automática: 7 de 7 pruebas aprobadas. Registro de Nicolás (2026-12-10): Playwright en Chrome 158.0.8127.108: Doble clic en Ingresar, Consultar, Publicar, Exportar, Cargar y validar y los Guardar de población, indicador y usuario: una sola operación en cada uno (P1-4, P5-5, P7-3, P8-3, P9-4, P11-4, P13-9, P15-6) | **Cumple** |
| T-8 | Bloqueo de cuenta | Cinco contraseñas incorrectas seguidas | Cuenta bloqueada 15 minutos y mensaje igual al de un error normal | Integral (Supertest) | Automática: 7 de 7 pruebas aprobadas | **Cumple** |
| T-9 | Archivo no válido o con macros | Subir un .exe renombrado como .xlsx y un .xlsm con macro | Se rechaza el primero; las macros del segundo no se ejecutan (NS-06) | Integral (Supertest) | Automática: 10 de 10 pruebas aprobadas | **Cumple** |
| T-10 | Integridad de la base de datos | Ejecutar el bloque E de 03_verificar_tablas.sql en pgAdmin | La base rechaza los 8 casos inválidos, cada uno con su mensaje | pgAdmin (manual) | Automática: 4 de 4 pruebas aprobadas. Registro de Nicolás (2026-12-10): Servidor AWS: 8 de 8 intentos inválidos rechazados por la base (07_verificar_integridad_demo.sql) | **Cumple** |
| T-11 | Rendimiento | 10 usuarios simultáneos consultando dashboard, reportes, comparativo y exportación | Cada respuesta en menos de 3 segundos (RNF-03) | k6 | Automática: 4 de 4 pruebas aprobadas. k6 con 10 usuarios: p(95) = 31 ms, máximo = 1319 ms (límite 3000 ms); solicitudes con error: 0.00 % | **Cumple** |
| T-12 | Navegadores y tamaños de pantalla | Recorrer el sistema en Chrome, Edge y Firefox, y en ancho de computador, tableta y teléfono | Menús y botones usables, sin desplazamiento horizontal (RNF-07) | Recorrido completo (Playwright) y manual | Registro de Nicolás (2026-12-10): Playwright: Chrome 158.0.8127.108, Edge 158.0.4370.61 y Firefox 155.0, cada uno a 1366, 768 y 390 px de ancho: se navegó Dashboard, Reportes, Comparativo y Exportar por el menú, sin desplazamiento horizontal ni errores de JavaScript | **Cumple** |

## 5. Pruebas automáticas con falla

Ninguna.

## 6. Pruebas automáticas adicionales al plan

156 de las 668 pruebas no llevan el código de un caso del plan: son comprobaciones extra (límites, concurrencia, auditoría, privilegios de la base de datos).

| Archivo de pruebas | Pruebas | Aprobadas |
|---|---|---|
| auditoria.test.js | 51 | 51 |
| auth.test.js | 46 | 46 |
| bd.test.js | 34 | 34 |
| calculo.test.js | 14 | 14 |
| cargas.test.js | 61 | 61 |
| concurrencia.test.js | 12 | 12 |
| consultas.test.js | 41 | 41 |
| csv.test.js | 6 | 6 |
| indicadores.test.js | 84 | 84 |
| permisos.test.js | 35 | 35 |
| planilla.test.js | 18 | 18 |
| poblacion.test.js | 76 | 76 |
| rem.test.js | 17 | 17 |
| seguridad.test.js | 59 | 59 |
| usuarios.test.js | 81 | 81 |
| validaciones.test.js | 33 | 33 |

## 7. Cómo se obtuvieron estos resultados

1. `npm run db:crear:test` crea la base de pruebas (nombre terminado en `_test`).
2. `npm run test:cobertura` ejecuta todas las pruebas automáticas y mide la cobertura.
3. `k6 run --summary-export=resultados/k6.json ../k6/carga.js` mide los tiempos con 10 usuarios simultáneos.
4. Lo probado a mano o con Playwright se anota en `resultados/manual.json` (ejemplo en `docs/PRUEBAS.md`).
5. `npm run informe` genera este documento.
