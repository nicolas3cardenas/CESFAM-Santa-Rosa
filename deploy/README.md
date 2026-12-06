# Despliegue de CESFAM Santa Rosa en AWS (Academy Learner Lab)

Esta carpeta deja el sistema funcionando en la nube, con HTTPS, respaldos diarios y un servicio que se enciende solo. Está pensada para una instancia EC2 con Ubuntu 24.04 dentro del AWS Academy Learner Lab. Tiempo estimado la primera vez: 45 a 60 minutos, de los cuales la instalación automática toma unos 10.

## Cómo queda armado

```
Navegador
   │  HTTPS (puerto 443)
   ▼
 Caddy ─┬─ archivos del frontend (React compilado)
        └─ /api/*  ──▶  API Node.js (127.0.0.1:3001)  ──▶  PostgreSQL (localhost)

 Todo en una instancia EC2 · IP elástica · disco cifrado · respaldo diario
```

| Pieza | Qué hace | Por qué esta |
|---|---|---|
| EC2 (Ubuntu 24.04, t3.small) | El servidor | Es lo que el Learner Lab permite sin configurar nada más |
| IP elástica | Dirección fija | Sin ella la IP cambia cada vez que se apaga el lab |
| Caddy | Entrega el frontend, reenvía `/api` y obtiene el certificado HTTPS solo | Un archivo de configuración corto y renovación automática |
| Node.js 22 + Express | La API | Es el backend del proyecto |
| PostgreSQL 17 | La base de datos | Solo acepta conexiones locales; el usuario de la API no puede borrar filas |
| systemd | Mantiene la API encendida y la reinicia si se cae | Arranque automático |
| cron | Respaldo todas las noches a las 02:30 | Plan de mantención |

## Antes de empezar

- Cuenta de AWS Academy con el Learner Lab funcionando.
- El proyecto en un repositorio de GitHub (público, o privado con un token de solo lectura), o bien el proyecto en un .zip (ver 5.B).
- Un nombre de dominio gratis de DuckDNS (se crea en el paso 4).

## 1. Encender el laboratorio

1. Entre a AWS Academy, abra el curso y vaya a **Learner Lab**.
2. Pulse **Start Lab** y espere a que el círculo junto a "AWS" se ponga verde.
3. Pulse **AWS** para abrir la consola. Confirme arriba a la derecha que la región es **N. Virginia (us-east-1)**.

El laboratorio dura 4 horas por sesión. El reloj aparece en la misma pantalla.

## 2. Crear la instancia (EC2)

En la consola: **EC2 → Launch instance**.

| Campo | Valor |
|---|---|
| Name | `cesfam-santa-rosa` |
| Imagen (AMI) | Ubuntu Server 24.04 LTS, 64 bits x86 |
| Tipo de instancia | `t3.small` (2 GiB de memoria). Con menos memoria la compilación del frontend puede fallar |
| Key pair | `vockey` (ya existe en el Learner Lab) |
| Red | Editar → crear un grupo de seguridad nuevo con tres reglas. HTTP (80) y HTTPS (443) desde "Anywhere". SSH (22) **solo** desde `18.206.107.24/29`, que es el rango de EC2 Instance Connect en us-east-1 (el botón "Connect" del navegador entra por ahí). Así el puerto 22 no queda abierto a internet |
| Almacenamiento | 20 GiB, tipo `gp3`. Abra "Advanced" y en **Encrypted** elija **Yes** (llave `aws/ebs`) |

Pulse **Launch instance**. Si AWS rechaza el cifrado del disco por permisos del laboratorio, lance la instancia sin cifrar y dígalo con honestidad en la presentación (es un punto de mejora de la versión 2.0).

## 3. IP elástica

**Si ya tiene una IP elástica** (por ejemplo la que usó en otra asignatura), puede reutilizarla: **EC2 → Elastic IPs →** seleccione la IP **→ Actions → Associate Elastic IP address →** elija la instancia `cesfam-santa-rosa`, marque **Allow reassociation** y pulse **Associate**. Ojo: al hacerlo se la quita al servidor anterior. Si ese servidor todavía se necesita, mejor use una IP nueva:

1. **EC2 → Elastic IPs → Allocate Elastic IP address → Allocate**.
2. Seleccione la IP → **Actions → Associate Elastic IP address** → elija la instancia `cesfam-santa-rosa` → **Associate**.

En ambos casos, anote la IP. Es la dirección fija del servidor.

No reutilice la instancia de la otra asignatura: aquel servidor usa Amazon Linux y estos scripts están hechos para Ubuntu 24.04.

## 4. Nombre de dominio (DuckDNS)

HTTPS necesita un nombre, no una IP.

1. Entre a <https://www.duckdns.org> e inicie sesión (GitHub o Google).
2. Escriba un nombre, por ejemplo `cesfam-santarosa`, y pulse **add domain**.
3. En el campo **current ip** escriba la IP elástica del paso 3 y pulse **update ip**.
4. Su dominio queda como `cesfam-santarosa.duckdns.org`. Anótelo.

Alternativa sin cuenta: `sslip.io` convierte la IP en nombre. Con la IP `3.91.10.20` el dominio es `3-91-10-20.sslip.io`. Funciona, pero su certificado puede toparse con límites compartidos; deje DuckDNS como primera opción.

## 5. Poner el proyecto en el servidor

Conéctese: **EC2 → seleccione la instancia → Connect → EC2 Instance Connect → Connect**. Se abre una terminal en el navegador.

**5.A Con GitHub (recomendado, porque `actualizar.sh` usa git):**

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/USUARIO/REPOSITORIO.git cesfam
cd cesfam
ls          # debe verse backend  deploy  frontend ...
```

Si el repositorio tiene el proyecto dentro de otra carpeta (por ejemplo `cesfam-santa-rosa`), entre a ella con `cd`. Si es privado, use `https://USUARIO:TOKEN@github.com/USUARIO/REPOSITORIO.git` con un token de solo lectura.

**5.B Con un .zip, desde su computador:** como el puerto 22 solo admite EC2 Instance Connect, agregue antes una regla SSH (22) con origen **My IP** en el grupo de seguridad y elimínela al terminar. Descargue la llave desde el Learner Lab (**AWS Details → Download PEM**) y ejecute en su computador:

```bash
scp -i labsuser.pem cesfam.zip ubuntu@IP_ELASTICA:~
```

Luego, en la terminal del servidor: `sudo apt-get install -y unzip && unzip cesfam.zip -d cesfam && cd cesfam`.

## 6. Instalar

Desde la carpeta que contiene `backend`, `frontend` y `deploy`:

```bash
cd deploy
sudo bash instalar.sh cesfam-santarosa.duckdns.org
```

Cambie el dominio por el suyo. El script hace todo solo: instala Node, PostgreSQL y Caddy, genera claves aleatorias, crea la base con los datos de demostración, compila el frontend, deja la API como servicio y programa el respaldo. Puede ejecutarlo de nuevo sin riesgo: conserva claves y datos.

Si el dominio todavía no apunta a la IP, el script avisa al final que HTTPS no respondió. Corrija el dominio y vuelva a ejecutarlo.

Para subir cambios después: en su computador haga `git commit` y `git push`; en el servidor, desde `cesfam/deploy`, ejecute `sudo bash actualizar.sh`.

## 7. Comprobar

1. Abra `https://su-dominio` en el navegador: debe aparecer el candado y la pantalla de ingreso.
2. Ingrese con `subdireccion@demo.cl` y la clave `ClaveDemo2026`.
3. En el servidor ejecute `sudo bash /opt/cesfam/deploy/verificar.sh`. Todo debe decir `[ok]`.

Cuentas de demostración (clave `ClaveDemo2026`): `directora@demo.cl`, `subdireccion@demo.cl`, `gestor@demo.cl`, `jefe.matronas@demo.cl`, `jefe.saludmental@demo.cl`.

## 8. El día de la evaluación

Antes (idealmente el día anterior):

1. Encienda el laboratorio (paso 1) y verifique que la instancia esté en **running**. Si está detenida, selecciónela y use **Instance state → Start instance**.
2. Compruebe que la IP elástica siga asociada a la instancia (EC2 → Elastic IPs).
3. Abra `https://su-dominio` desde su computador y desde el teléfono con datos móviles.
4. Ejecute `sudo bash /opt/cesfam/deploy/verificar.sh`.
5. Para partir con los datos limpios: `sudo bash /opt/cesfam/deploy/reiniciar_datos.sh` (borra todo lo cargado y vuelve a los datos de demostración).

El día de la evaluación:

6. Encienda el laboratorio al menos 45 minutos antes, porque la sesión dura 4 horas.
7. Deje abierta la pestaña con la aplicación ya con sesión iniciada y una segunda con el login.
8. Tenga un video corto grabado como respaldo por si falla la conexión de la sala.

## 9. Después de la instalación y de la evaluación

- Compruebe que en el grupo de seguridad el puerto 22 siga limitado a `18.206.107.24/29` y que los únicos puertos abiertos a todo internet sean el 80 y el 443.
- Las cuentas de demostración tienen clave conocida. Después de la evaluación detenga la instancia (**Instance state → Stop**) o elimínela.
- Cuide el presupuesto del laboratorio: una instancia detenida no cobra cómputo, pero la IP elástica y el disco sí tienen un costo pequeño.

## Mantención: qué hace cada script

| Archivo | Qué hace | Cuándo |
|---|---|---|
| `instalar.sh DOMINIO` | Instala y configura todo | Una vez (o para cambiar de dominio) |
| `respaldo.sh` | Respaldo comprimido de la base, lo verifica y borra los de más de 14 días | Solo cada noche a las 02:30 |
| `verificar.sh` | Servicios, API, HTTPS, vencimiento del certificado, disco, memoria, último respaldo | Una vez por semana y antes de cada presentación |
| `actualizar.sh` | Respaldo, `git pull`, recompila y reinicia | Cada vez que haya una versión nueva |
| `reiniciar_datos.sh` | Deja la base con los datos de demostración | Antes de una presentación |

Rutina sugerida: **diaria** (automática) respaldo; **semanal** `verificar.sh` y revisión de la auditoría; **mensual** `sudo apt-get update && sudo apt-get upgrade`, prueba de restauración en una base aparte y revisión de usuarios activos; **por versión** `actualizar.sh`; **trimestral** cambiar `JWT_SECRET` (cierra todas las sesiones) y revisar el uso de disco.

Restaurar un respaldo (detenga antes la API):

```bash
sudo systemctl stop cesfam-api
ls /var/backups/cesfam
sudo sh -c 'runuser -u postgres -- pg_restore --clean --if-exists --no-owner -d cesfam_santa_rosa < /var/backups/cesfam/ARCHIVO.dump'
sudo systemctl start cesfam-api
```

Ver qué pasó cuando algo falla:

```bash
sudo journalctl -u cesfam-api -n 50 --no-pager     # la API
sudo journalctl -u caddy -n 50 --no-pager          # el servidor web y el certificado
```

## Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| El navegador no carga la página (tiempo agotado) | Puertos cerrados, instancia detenida o IP elástica sin asociar | Revise el grupo de seguridad (80 y 443 abiertos), que la instancia esté en running y la IP asociada |
| Error de certificado o "conexión no segura" | El dominio todavía no apunta a la IP, o Let's Encrypt aún no emitió el certificado | Compruebe el dominio en DuckDNS; espere 2 minutos; `sudo journalctl -u caddy -n 40 --no-pager`. Tras muchos intentos fallidos, espere una hora |
| La página carga pero el ingreso dice error de conexión | El dominio del archivo de configuración no coincide con el que se usa | Ejecute otra vez `sudo bash instalar.sh SU-DOMINIO` desde `deploy` |
| 502 Bad Gateway en `/api` | La API está apagada | `sudo systemctl status cesfam-api` y `sudo journalctl -u cesfam-api -n 50 --no-pager` |
| La instalación se corta en la compilación (`Killed`) | Poca memoria | Cree un swap: `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile` y vuelva a ejecutar `instalar.sh` |
| Tras reiniciar el lab la página no abre | La instancia quedó detenida | EC2 → seleccione la instancia → Instance state → Start. Con la IP elástica asociada, la dirección no cambia |
| La recuperación de clave no envía correo | El envío real de correo es de la versión 2.0 | Úselo solo con las cuentas de demostración |
| "Permission denied (publickey)" al conectar | Se usó SSH sin la llave | Use EC2 Instance Connect desde la consola |
| `$'\r': orden no encontrada` o `bash\r` al ejecutar un script | Los archivos se guardaron en Windows con saltos de línea CRLF | En `deploy`: `sed -i 's/\r$//' *` y vuelva a ejecutar. Para que no vuelva a pasar, el repositorio incluye `.gitattributes`; en su computador ejecute `git add --renormalize .`, haga commit y push |

## Para la presentación: seguridad y cifrado

Lo que existe hoy y se puede mostrar:

- **En tránsito:** HTTPS con certificado emitido y renovado automáticamente; cabecera HSTS, política de contenido (CSP) y protección contra incrustación en otras páginas.
- **En reposo:** las contraseñas se guardan con bcrypt (hash con sal, no se pueden descifrar); el disco del servidor se cifra al crear la instancia, y los respaldos quedan en ese disco.
- **Control de acceso:** inicio de sesión con token que vence a los 30 minutos (máximo 8 horas), permisos por rol, límite de intentos de ingreso y acceso a la API restringido al dominio del sistema.
- **Base de datos:** solo escucha en el propio servidor. El usuario de la API no puede borrar filas y el registro de auditoría solo admite insertar y consultar.
- **Auditoría en dos capas:** la del sistema (cada acción relevante queda registrada con usuario, fecha y detalle) y la de la nube (CloudTrail registra quién encendió la instancia, asoció la IP o cambió el grupo de seguridad).
- **Red:** el grupo de seguridad solo deja entrar por 80 y 443 a todo internet; el 22 queda limitado al rango de EC2 Instance Connect.

Para respuestas a la comisión, lo que queda para la versión 2.0: envío real de correo, autenticación en dos pasos, copia de los respaldos fuera del servidor (S3) y cifrado a nivel de columna.
