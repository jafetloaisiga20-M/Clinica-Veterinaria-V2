# Resumen de cambios - Fases 1 a 4

> **Proyecto:** Clinica Veterinaria Salud Animal
> **Fecha de cierre:** 05/12/2026
> **Alcance:** documentacion del estado real al terminar la Fase 4.
> **Fuente de verdad:** `database/03_seed.sql`, `database/01_schema.sql`,
> `database/02_stored_procedures.sql`, controladores de `PRESENTATION/` y
> componentes de `Frontend/src/`.
>
> Este documento es solo de lectura: no modifica codigo fuente ni la base de
> datos.

## 1. Resumen ejecutivo

El sistema paso de un CRUD basico de clinica veterinaria a una plataforma con
**3 clinicas interconectadas**, **12 veterinarios (4 por sede)**, cobertura de
guardia **24/7**, catalogos publicos dinamicos, reserva publica transaccional,
agendamiento por WhatsApp, facturacion con **IVA del 15%** e historial clinico
**inmutable** con enmiendas anexas.

Al cierre de la Fase 4:

- La API compila con **0 errores y 0 advertencias**.
- El frontend compila correctamente (28 modulos, JS 338.73 kB, CSS 53.56 kB).
- El lint termina con **0 errores** y 10 advertencias no bloqueantes
  `react(set-state-in-effect)`.
- El smoke test funcional pasa **63/63** verificaciones.
- La base limpia queda con **12 veterinarios activos**, **63 bloques de
  guardia**, **14 usuarios activos**, **8 servicios activos** y **14 citas de
  ejemplo**.
- Los 14 inicios de sesion fueron verificados manualmente.

## 2. Las cuatro fases

| Fase | Objetivo | Entregado principal |
| --- | --- | --- |
| Fase 1 | Base funcional y arquitectura | Solucion .NET 10 por capas, SQL Server, React + Vite, CRUD inicial, Docker y health check. |
| Fase 2 | Seguridad y expediente clinico | bcrypt, JWT, RBAC, triggers de inmutabilidad, enmiendas, indices unicos, reglas de agenda. |
| Fase 3 | Facturacion y catalogo | Servicios/precios dinamicos, factura atomica con IVA 15%, folio, historial, reimpresion y CSS de impresion. |
| Fase 4 | Red 24/7 y canales digitales | 3 clinicas, 12 veterinarios, guardias 24/7, catalogos publicos, reserva publica, WhatsApp y vistas por rol. |

### Fase 1 - Base funcional y arquitectura

- Se consolido la solucion por capas:
  - `DOMAIN/`: entidades del negocio.
  - `APLICATION/`: DTOs, interfaces y servicios.
  - `INFRASTRUCTURE/`: repositorios ADO.NET y conexion a SQL Server.
  - `PRESENTATION/`: API ASP.NET Core y proyecto de arranque.
  - `Frontend/`: React + Vite.
- Se creo la base `Veterinaria_SaludAnimal` con scripts ordenados:
  `00_create_database.sql`, `01_schema.sql`, `02_stored_procedures.sql` y
  `03_seed.sql`.
- Se implementaron los flujos base de clientes, mascotas, citas, usuarios,
  servicios, veterinarios y sucursales con procedimientos almacenados.
- Se agrego infraestructura de ejecucion: `Dockerfile`, `docker-compose.yml`,
  health check `/health`, CORS configurable y variables de entorno.
- Se corrigieron nombres de columnas y rutas que venian de versiones
  anteriores (por ejemplo `ID_VETERINARIO`, `ESTADO_CITA` y `NuevaCita`), y se
  estandarizo la respuesta JSON en PascalCase para los DTOs.
- Se dejo una semilla idempotente para desarrollo y QA.

### Fase 2 - Seguridad y expediente clinico

- Se reemplazaron los hashes pendientes por **bcrypt con factor 11** en las 14
  cuentas.
- Se implemento login `POST /api/Auth/Login` con JWT firmado (HMAC SHA256),
  expiracion de 8 horas y claims de rol, sucursal, usuario y, para
  veterinarios, `ID_VETERINARIO`.
- Se aplico RBAC real con `[Authorize(Roles = "...")]` en los controladores.
- Se creo el expediente clinico `EXPEDIENTE_MEDICO` y las enmiendas
  `ENMIENDA`.
- Se agregaron los triggers `TR_EXPEDIENTE_MEDICO_INMUTABLE` y
  `TR_ENMIENDA_INMUTABLE`, que bloquean `UPDATE` y `DELETE` incluso si se
  ejecutan directamente en SQL Server.
- Se eliminaron las rutas de edicion/borrado clinico: un `PUT` o `DELETE`
  sobre expediente/enmienda responde `405`.
- Se agregaron indices unicos para evitar citas, expedientes y facturas
  duplicadas.
- Se valido el choque de horarios en bloques de 30 minutos y la consistencia
  sucursal-veterinario.

### Fase 3 - Facturacion y catalogo

- El Administrador puede crear y editar servicios y precios con
  `POST /api/Servicio` y `PUT /api/Servicio`; el catalogo publico los lee con
  `GET /api/Servicio`.
- Se implemento `SP_EMITIR_FACTURA` como operacion atomica:
  - valida la cita y el servicio activo;
  - evita doble facturacion;
  - toma el precio vigente;
  - calcula subtotal, IVA del 15% y total;
  - inserta la factura, genera el folio e inserta el detalle;
  - hace `COMMIT` o `ROLLBACK` completo.
- Se agrego historial y reimpresion con `GET /api/Factura` y
  `GET /api/Factura/{id}`.
- Se creo el modal de factura con `window.print()` y reglas `@media print` que
  ocultan el resto de la interfaz y dejan solamente la factura.
- Se bloqueo la doble factura activa de una misma cita con el indice
  `UX_FACTURA_CITA_ACTIVA` y respuesta `409`.

### Fase 4 - Red 24/7 y canales digitales

- Se configuraron **3 clinicas**:
  - Clinica Veterinaria Central.
  - Clinica Veterinaria Carretera Sur.
  - Clinica Veterinaria Norte.
- Se registraron **12 veterinarios**, 4 por sede, con area, especialidad, CV,
  foto, telefono y cuenta individual.
- Se generaron **63 bloques de guardia** (3 clinicas x 7 dias x 3 turnos de 8
  horas), con un titular por clinica/turno/dia y el cuarto veterinario como
  relevo.
- El sitio publico consume sucursales, servicios, veterinarios y guardias
  desde la API; ya no hay listas hardcodeadas en React.
- La reserva publica crea cliente, mascota y cita en una sola transaccion, con
  rollback si falla cualquier paso.
- Se implemento el webhook real de WhatsApp con el comando `AGENDAR|...`, que
  usa la misma logica transaccional de la reserva publica.
- Se separaron las vistas internas por rol: Administrador, Recepcion y
  Veterinario, ademas de la vista publica sin login.
- Se agrego la bandeja de mensajes de WhatsApp/redes para Recepcion y
  Administracion.

## 3. Base de datos y reglas de negocio

### 3.1 Inmutabilidad del historial clinico

| Objeto | Tipo | Regla |
| --- | --- | --- |
| `TR_EXPEDIENTE_MEDICO_INMUTABLE` | Trigger `INSTEAD OF UPDATE, DELETE` en `EXPEDIENTE_MEDICO` | Lanza `THROW 51001` y cancela cualquier intento de modificar o borrar un expediente. |
| `TR_ENMIENDA_INMUTABLE` | Trigger `INSTEAD OF UPDATE, DELETE` en `ENMIENDA` | Lanza `THROW 51002` y cancela cualquier intento de modificar o borrar una enmienda. |

Consecuencias:

- El expediente se crea una sola vez.
- Las correcciones se agregan como una **enmienda nueva**, no sobrescriben el
  registro original.
- La proteccion vive en la base de datos, no solo en la interfaz: tambien
  bloquea `UPDATE`/`DELETE` hechos desde SSMS, `sqlcmd` o una aplicacion
  externa.
- La API no expone `PUT` ni `DELETE` para estas entidades; responde `405`.

### 3.2 Indices unicos contra duplicados

| Indice | Tabla | Que evita |
| --- | --- | --- |
| `UX_CITA_VETERINARIO_FECHA_ACTIVA` | `CITA` | Dos citas activas del mismo veterinario en la misma fecha/hora. Es filtrado: `ESTADO_CITA <> 'Cancelada'`, por lo que cancelar libera el cupo. |
| `UX_EXPEDIENTE_CITA` | `EXPEDIENTE_MEDICO` | Dos expedientes para la misma cita. |
| `UX_FACTURA_CITA_ACTIVA` | `FACTURA` | Dos facturas activas para la misma cita. Es filtrado: `ESTADO_FACTURA <> 'Anulada'`, por lo que anular permite reemitir. |
| `UX_FACTURA_NUMERO` | `FACTURA` | Numeros de factura duplicados (la columna admite `NULL` mientras se genera el folio). |
| `UX_USUARIO_NOMBRE` | `USUARIO` | Nombres de usuario duplicados. |
| `UX_VETERINARIO_USUARIO` | `VETERINARIO` | Dos perfiles de veterinario para la misma cuenta. |

### 3.3 Validacion de horarios en bloques de 30 minutos

`SP_NUEVA_CITA` y `SP_EDITAR_CITA`:

- Rechazan fechas pasadas.
- Verifican que el paciente, la sucursal, el veterinario y el servicio existan.
- Verifican que el veterinario pertenezca a la sucursal seleccionada.
- Verifican que el servicio este activo.
- Bloquean la fila con `UPDLOCK, HOLDLOCK` mientras revisan la agenda.
- Rechazan cualquier cita del mismo veterinario en el intervalo semiabierto
  `[fecha - 30 min, fecha + 30 min)`.
- La regla permite, por ejemplo, citas a las 10:00 y 10:30, pero rechaza una a
  las 10:15.
- Si dos recepcionistas intentan agendar al mismo tiempo, el indice unico
  `UX_CITA_VETERINARIO_FECHA_ACTIVA` es la ultima barrera; la API responde
  `409 Conflict`.

### 3.4 Consistencia sucursal-veterinario

Antes de crear o editar una cita, el procedimiento compara
`VETERINARIO.ID_SUCURSAL` con el `ID_SUCURSAL` recibido. Si no coinciden,
responde con el error de negocio `50021`:
`"El veterinario no pertenece a la sucursal seleccionada."`

Esto evita que el frontend o un cliente externo armen una cita con un
veterinario de otra clinica.

### 3.5 Reserva publica transaccional

`ReservaPublicaRepository.CrearReservaAsync` abre una conexion y una
`SqlTransaction`, y ejecuta en orden:

1. `SP_NUEVO_CLIENTE`.
2. `SP_NUEVO_PACIENTE`.
3. `SP_NUEVA_CITA`.

Si cualquiera falla (choque de horario, fecha invalida, sucursal incorrecta,
servicio inactivo), se ejecuta `ROLLBACK` y no quedan clientes ni mascotas
huerfanos. Si todo sale bien, se hace `COMMIT` y se devuelven los tres IDs:
`ID_CLIENTE`, `ID_PACIENTE` e `ID_CITAS`.

### 3.6 Facturacion atomica

`SP_EMITIR_FACTURA` usa `SET XACT_ABORT ON` y una transaccion explicita:

1. Bloquea la cita con `UPDLOCK, HOLDLOCK`.
2. Rechaza citas inexistentes o canceladas.
3. Rechaza una factura activa existente.
4. Toma el precio vigente del servicio activo.
5. Calcula `SUBTOTAL = PRECIO * CANTIDAD`.
6. Calcula `IMPUESTOS = ROUND(SUBTOTAL * 0.15, 2)`.
7. Calcula `TOTAL_PAGAR = SUBTOTAL + IMPUESTOS`.
8. Inserta `FACTURA`, genera el folio `FAC-AAAAMMDD-0001` e inserta
   `DETALLE_FACTURA`.
9. Hace `COMMIT`; ante cualquier error hace `ROLLBACK` y relanza.

El detalle guarda `PRECIO_UNITARIO` y `SUBTOTAL_LINEA`, por lo que una factura
historica conserva el precio con el que se emitio aunque luego cambie el
catalogo.

## 4. Seguridad y accesos

### 4.1 JWT

- Login: `POST /api/Auth/Login` con `{ "username": "...", "password": "..." }`.
- Hash de contrasena: bcrypt, factor 11.
- Firma: HMAC SHA256.
- Expiracion: 8 horas.
- Claims principales:
  - `Name`: nombre de usuario.
  - `Role`: Administrador, Recepcion o Veterinario.
  - `sucursal`: `ID_SUCURSAL` del usuario.
  - `usuario`: `ID_USUARIO`.
  - `ID_VETERINARIO`: solo para cuentas de veterinario.
- El claim `ID_VETERINARIO` es la base del aislamiento de la agenda: no se
  confia en un ID enviado por el cliente.

### 4.2 Matriz RBAC real

| Capacidad | Publico | Administrador | Recepcion | Veterinario |
| --- | --- | --- | --- | --- |
| Ver sucursales, servicios, perfiles y guardias | Si | Si | Si | Si |
| Reservar cita publica | Si | Si | Si | No |
| Ver agenda de todas las sedes | No | Si | Si | No: solo la propia |
| Crear, editar o cancelar citas | No | Si | Si | No |
| Registrar clientes y mascotas | No | Si | Si | No |
| Ver clientes y mascotas | No | Si | Si | Si, solo lectura |
| Crear expediente y enmiendas | No | Si | No | Si |
| Editar o borrar expediente/enmiendas | No | No | No | No |
| Emitir, consultar y reimprimir facturas | No | Si | Si | No |
| Gestionar servicios y precios | No | Si | No | No |
| Bandeja de WhatsApp/redes | No | Si | Si | No |
| Ver guardias | Si | Si | Si | Si, las propias en el panel |

La matriz se aplica en dos capas:

- **Backend:** `[Authorize(Roles = "...")]`; una peticion sin el rol recibe
  `403`.
- **Frontend:** cada rol ve solo sus pestanas y acciones; no se muestran los
  botones de facturacion al veterinario ni los de precios a Recepcion.

### 4.3 Aislamiento de la agenda del veterinario

- `GET /api/Citas/MisCitas` lee el claim `ID_VETERINARIO` y filtra por ese ID.
- `GET /api/Citas` detecta el rol Veterinario y fuerza el filtro a su propio
  ID, aunque el cliente intente enviar otro `idVeterinario`.
- El panel del veterinario solo muestra `Mi agenda` y `Mis guardias`.
- Recepcion y Administracion si pueden ver las tres clinicas.

## 5. Operacion 24/7

### 5.1 Las 3 clinicas

| Sede | Direccion | Ciudad | Telefono |
| --- | --- | --- | --- |
| Clinica Veterinaria Central | Km 5 Carretera Norte | Managua | 2255-1001 |
| Clinica Veterinaria Carretera Sur | Km 9 Carretera Sur | Managua | 2255-2002 |
| Clinica Veterinaria Norte | Km 12 Carretera Norte | Managua | 2255-3003 |

### 5.2 Cobertura de guardias

- 3 clinicas x 7 dias x 3 turnos = **63 bloques**.
- Turnos de 8 horas:
  - `00:00 - 08:00` (madrugada).
  - `08:00 - 16:00` (manana).
  - `16:00 - 23:59:59` (tarde/noche).
- Cada clinica tiene 4 veterinarios:
  - 3 son titulares de los 3 turnos del dia.
  - El cuarto queda como **relevo** y cubre descansos, fines de semana o
    ausencias.
- La rotacion se calcula por dia `d` (0 a 6) y turno `t` (0 a 2):
  `RN = ((d + t) % 4) + 1`, donde `RN` es el numero de orden del veterinario
  dentro de su sede, ordenado por `ID_VETERINARIO`.
- La semana que genera el reset del **05/12/2026** va del **05/12/2026** al
  **11/12/2026**. Si se resetea la base otro dia, la rotacion se recalcula para
  esa nueva semana.

### 5.3 Perfiles publicos y agenda privada

- `GET /api/Veterinario` devuelve los 12 perfiles con:
  - nombre, sede, area, especialidad, CV, foto y telefono;
  - guardias proximas.
- El sitio publico permite filtrar por sede y especialidad/area.
- La agenda clinica detallada y los expedientes **no** son publicos.
- El veterinario ve solo sus citas y sus guardias; no ve facturacion ni la
  bandeja de mensajes.

## 6. Modulos nuevos

### 6.1 Servicios y precios dinamicos

- `GET /api/Servicio` es publico y devuelve el catalogo activo.
- `POST /api/Servicio` y `PUT /api/Servicio` son exclusivos de Administrador.
- El cambio de precio aplica a nuevas citas y a facturas emitidas despues del
  cambio.
- Las facturas ya emitidas conservan su precio unitario y su subtotal.
- La semilla deja 8 servicios activos:

| Servicio | Categoria | Precio (C$) |
| --- | --- | --- |
| Consulta general | Consulta | 350.00 |
| Vacunacion | Preventivo | 500.00 |
| Desparasitacion | Preventivo | 250.00 |
| Bano y corte | Estetica | 300.00 |
| Cirugia menor | Cirugia | 2500.00 |
| Rayos X | Diagnostico | 1200.00 |
| Ultrasonido | Diagnostico | 1800.00 |
| Consulta de emergencia 24/7 | Emergencia | 600.00 |

### 6.2 Facturacion con IVA 15% e impresion limpia

- Folio: `FAC-AAAAMMDD-0001`.
- La factura incluye:
  - sucursal, cliente, mascota, veterinario y cita;
  - detalle de servicios con cantidad, precio unitario y subtotal;
  - subtotal, IVA 15%, total y metodo de pago.
- `POST /api/Factura` responde `201` al emitir y `409` si la cita ya tiene una
  factura activa.
- `GET /api/Factura/{id}` devuelve los datos listos para imprimir.
- El boton **Imprimir factura** llama a `window.print()`.
- Las reglas `@media print` ocultan la navegacion, los botones y el resto del
  panel; solo queda visible el area de la factura.
- El navegador permite **Guardar como PDF** desde el mismo dialogo de
  impresion.

### 6.3 WhatsApp real con `AGENDAR|...`

- Verificacion del webhook:
  `GET /api/MensajeSocial/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...`
- Recepcion:
  `POST /api/MensajeSocial/webhooks/whatsapp`
- Acepta el sobre de Meta (`entry/changes/messages`) y, para pruebas locales,
  un cuerpo directo:
  `{ "from": "8888-7788", "text": "AGENDAR|..." }`.
- Formato del comando:

```text
AGENDAR|Nombre|Telefono|Mascota|Especie|Raza|ID_SUCURSAL|ID_VETERINARIO|ID_SERVICIO|AAAA-MM-DD HH:mm
```

Ejemplo en una base recien reseteada:

```text
AGENDAR|Maria Fernandez|8888-7788|Toby|Perro|Mestizo|1|1|1|2026-12-06 10:00
```

- El webhook:
  1. Parsea y valida el comando.
  2. Crea cliente, mascota y cita con la misma transaccion de la reserva
     publica.
  3. Guarda el mensaje en `MENSAJE_SOCIAL` con estado `Cita agendada` y el
     `ID_CITA`.
  4. Devuelve una confirmacion con cita, sucursal, veterinario, fecha, servicio
     y precio.
- Si el mensaje no es `AGENDAR`, se guarda como lead y se responde con el menu
  de ayuda, incluyendo IDs de sucursales, veterinarios y servicios.
- La firma HMAC `X-Hub-Signature-256` se valida cuando
  `Social:WhatsApp:AppSecret` esta configurado.

## 7. Frontend

- Se eliminaron los catalogos hardcodeados de sucursales, servicios,
  veterinarios y guardias; ahora se cargan desde la API.
- Vistas publicas:
  - Inicio.
  - Servicios.
  - Agendar cita.
  - Equipo (12 perfiles con filtros).
  - WhatsApp (simulador del webhook real).
  - Contacto.
- Vista interna con login y cuatro experiencias separadas:
  1. **Publico:** sin login, solo catalogo y reserva.
  2. **Administrador:** catalogo y precios, citas, clientes/mascotas, turnos,
     facturas.
  3. **Recepcion:** citas, clientes/mascotas, WhatsApp, facturas.
  4. **Veterinario:** mi agenda, historial clinico inmutable, enmiendas y mis
     guardias.
- El panel del veterinario muestra su nombre, sede, area, especialidad, CV,
  telefono y estado.
- El modal de factura y el simulador de WhatsApp son componentes dedicados
  (`InvoiceModal.jsx` y `WhatsAppSimulator.jsx`).

## 8. Puertos oficiales

| Entorno | Frontend | API | SQL Server | Health check |
| --- | --- | --- | --- | --- |
| Local sin Docker | `http://localhost:5173` | `http://localhost:5000` | Instancia local (por defecto `.\SQLEXPRESS`, puerto 1433) | `http://localhost:5000/health` |
| Docker | `http://localhost:8080` | `http://localhost:8081` | `localhost,14330` | `http://localhost:8081/health` |

Cambios respecto a versiones anteriores:

- La configuracion actual usa **API 5000** y **frontend 5173** en local.
- **Docker** usa **frontend 8080**, **API 8081** y **SQL 14330**.
- El puerto **5098** de versiones anteriores ya no se usa.
- En local, Vite permite acceso LAN por el puerto 5173; la API debe arrancar
  en `0.0.0.0:5000` para que otro equipo o telefono pueda entrar.

## 9. Credenciales de prueba

Todas las cuentas estan activas y usan bcrypt. Login:
`POST /api/Auth/Login`.

| Rol | Usuario | Contrasena | Nombre | Sede | Area / especialidad | Guardia semana 05-11/12/2026 |
| --- | --- | --- | --- | --- | --- | --- |
| Administrador | `admin` | `Admin123!` | Administrador | Las 3 sedes | Administracion | No aplica |
| Recepcion | `recepcion` | `Recepc123!` | Recepcion | Las 3 sedes | Recepcion | No aplica |
| Veterinario | `vet.maria` | `Maria2026!` | Dra. Maria Lopez | Central | Medicina preventiva | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |
| Veterinario | `vet.carlos` | `Carlos2026!` | Dr. Carlos Ruiz | Central | Cirugia | Sab 08-16; Dom 00-08; Mar 16-24; Mie 08-16; Jue 00-08 |
| Veterinario | `vet.ana` | `Ana2026!` | Dra. Ana Torres | Central | Dermatologia | Sab 16-24; Dom 08-16; Lun 00-08; Mie 16-24; Jue 08-16; Vie 00-08 |
| Veterinario | `vet.pablo` | `Pablo2026!` | Dr. Pablo Herrera | Central | Medicina interna | Dom 16-24; Lun 08-16; Mar 00-08; Jue 16-24; Vie 08-16 |
| Veterinario | `vet.luis` | `Luis2026!` | Dr. Luis Mendoza | Carretera Sur | Cardiologia | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |
| Veterinario | `vet.sofia` | `Sofia2026!` | Dra. Sofia Ramirez | Carretera Sur | Oftalmologia | Sab 08-16; Dom 00-08; Mar 16-24; Mie 08-16; Jue 00-08 |
| Veterinario | `vet.jorge` | `Jorge2026!` | Dr. Jorge Castillo | Carretera Sur | Ortopedia | Sab 16-24; Dom 08-16; Lun 00-08; Mie 16-24; Jue 08-16; Vie 00-08 |
| Veterinario | `vet.valentina` | `Valentina2026!` | Dra. Valentina Cruz | Carretera Sur | Diagnostico por imagen | Dom 16-24; Lun 08-16; Mar 00-08; Jue 16-24; Vie 08-16 |
| Veterinario | `vet.elena` | `Elena2026!` | Dra. Elena Vargas | Norte | Medicina felina | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |
| Veterinario | `vet.roberto` | `Roberto2026!` | Dr. Roberto Silva | Norte | Medicina interna | Sab 08-16; Dom 00-08; Mar 16-24; Mie 08-16; Jue 00-08 |
| Veterinario | `vet.andres` | `Andres2026!` | Dr. Andres Molina | Norte | Emergencias | Sab 16-24; Dom 08-16; Lun 00-08; Mie 16-24; Jue 08-16; Vie 00-08 |
| Veterinario | `vet.lucia` | `Lucia2026!` | Dra. Lucia Rios | Norte | Odontologia | Dom 16-24; Lun 08-16; Mar 00-08; Jue 16-24; Vie 08-16 |

Notas:

- `24` en la columna de guardia significa `23:59:59`.
- La guardia listada es la que genera el reset del **05/12/2026**. Si se
  resetea la base en otra fecha, la rotacion cambia.
- El cuarto veterinario de cada sede no aparece como titular en ese bloque;
  queda como relevo.

> **Nota de consistencia:** la contrasena vigente de `recepcion` es
> **`Recepc123!`**. El comentario interno de `database/03_seed.sql` (linea 91)
> y el boton de cuenta demo de `LoginView.jsx` aun muestran `Recep123!`; no los
> uses. El hash bcrypt del seed y el login verificado corresponden a
> `Recepc123!`. Como esta tarea es solo de documentacion, no se modifico el
> codigo ni el seed.

## 10. Evidencia de validacion

| Prueba | Resultado |
| --- | --- |
| `dotnet build` | 0 errores, 0 advertencias. |
| `npm run build` | Correcto; 28 modulos; JS 338.73 kB; CSS 53.56 kB. |
| `npm run lint` | 0 errores; 10 advertencias no bloqueantes `react(set-state-in-effect)`. |
| `scripts/smoke-test.ps1` | 63/63 verificaciones correctas. |
| Login manual de las 14 cuentas | Correcto. |
| Base limpia | 12 veterinarios activos, 63 guardias, 14 usuarios, 8 servicios, 14 citas de ejemplo. |
| `npm audit` | 0 vulnerabilidades criticas; 1 aviso alto de `tar` en dependencia de desarrollo de `@capacitor/cli`; produccion sin vulnerabilidades. |

## 11. Limites y pendientes no bloqueantes

- Pruebas de carga concurrente (RNF-01).
- Monitoreo de disponibilidad y alertas (RNF-02).
- HTTPS/HSTS en un hosting real (RNF-03); en local se usa HTTP.
- Pruebas unitarias de dominio/aplicacion (RNF-05).
- Reporte agregado de ingresos por periodo/sucursal (US-03).
- Replicacion/sincronizacion entre nodos si el negocio la requiere (RF-01);
  hoy las 3 clinicas comparten una sola base central.
- Aviso `tar` de desarrollo; resolverlo exige un cambio mayor en la cadena de
  Android y no se aplico para no romper el APK.

## 12. Documentos relacionados

- [Guia de ejecucion en VS Code](GUIA-EJECUCION-VSCODE.md)
- [Guia de defensa para 6 integrantes](GUIA-DEFENSA-EQUIPO-6.md)
- [README principal](../README.md)
- [Backlog y trazabilidad Fase 4](EQUIPO/BACKLOG-RF-RNF.md)
- [Infraestructura y despliegue](INFRAESTRUCTURA.md)
