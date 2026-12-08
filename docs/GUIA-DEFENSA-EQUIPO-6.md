# Guia de defensa - equipo de 6

> **Proyecto:** Clinica Veterinaria Salud Animal (Fase 4 cerrada)
> **Fecha de preparacion:** 05/12/2026
> **Objetivo:** defender el sistema en 6 bloques iguales, con una demo en vivo
> ordenada y respuestas tecnicas verificables.
> **Documentos de apoyo:**
> [Resumen de cambios Fases 1-4](RESUMEN-CAMBIOS-4-FASES.md),
> [Guia de ejecucion en VS Code](GUIA-EJECUCION-VSCODE.md) y
> [README principal](../README.md).

## 1. Formato de la defensa

- **6 bloques de 4 minutos** (24 minutos de demo).
- **Apertura y transiciones:** 2 minutos.
- **Preguntas del jurado:** 6 a 10 minutos.
- **Duracion total:** 32 a 36 minutos.
- **Orden obligatorio de la demo:**
  1. Sitio publico y reserva web.
  2. WhatsApp.
  3. Recepcion y factura PDF.
  4. Veterinario y expediente inmutable.
  5. Administrador y cambio de precio.
  6. Cierre tecnico: arquitectura, base de datos y seguridad.

Reglas para los 6 presentadores:

- Cada bloque tiene un solo responsable y un solo mensaje central.
- Nadie improvisa credenciales: se usan las de esta guia.
- El que termina su bloque dice la frase de transicion y cede la palabra.
- No se modifica codigo, base de datos ni precios durante la defensa, salvo
  el cambio de precio controlado del Bloque 5, que se restaura al final.
- Si algo falla, se aplica el plan de contingencia de la seccion 13. No se
  reinicia todo delante del jurado sin explicar que se esta haciendo.

## 2. Reparto y orden

| Bloque | Tema | Presentador | Tiempo | Credencial |
| --- | --- | --- | --- | --- |
| 1 | Sitio publico y reserva web | Presentador 1 | 4 min | Ninguna |
| 2 | WhatsApp y canales digitales | Presentador 2 | 4 min | Ninguna; opcional `recepcion` |
| 3 | Recepcion, agenda y factura PDF | Presentador 3 | 4 min | `recepcion` / `Recepc123!` |
| 4 | Veterinario y expediente inmutable | Presentador 4 | 4 min | `vet.maria` / `Maria2026!` |
| 5 | Administrador, precio y 24/7 | Presentador 5 | 4 min | `admin` / `Admin123!` |
| 6 | Arquitectura, base de datos y cierre | Presentador 6 | 4 min | Ninguna |

> Los nombres se asignan antes del ensayo. Lo importante es que cada bloque
> tenga un responsable y que el orden no cambie.

## 3. Antes de empezar (10 minutos)

### 3.1 Resetear la base el mismo dia de la defensa

Abrir PowerShell en la raiz del proyecto:

```powershell
$root = "C:\Users\Jafet González\OneDrive\Desktop\Clinica-Veterinaria-V2-infra-yeskel\Clinica-Veterinaria-V2-infra-yeskel"
Set-Location $root
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\reset-db.ps1 -WindowsAuth -Force
```

Esto deja la base limpia con 3 clinicas, 12 veterinarios, 63 guardias, 8
servicios, 14 usuarios y 14 citas de ejemplo. **No** ejecutar el reset con la
API corriendo.

### 3.2 Abrir las dos terminales

**Terminal 1 - API:**

```powershell
Set-Location $root
dotnet run --project PRESENTATION\PRESENTATION.csproj --urls http://localhost:5000
```

Esperar:

```text
Now listening on: http://localhost:5000
```

**Terminal 2 - Frontend:**

```powershell
Set-Location $root
cd Frontend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Esperar:

```text
Local:   http://localhost:5173/
```

### 3.3 Verificar API y base

En la Terminal 2:

```powershell
Invoke-RestMethod http://localhost:5000/health | ConvertTo-Json
```

Debe responder:

```json
{
  "status": "ok",
  "database": "ok",
  "environment": "Development"
}
```

Si `database` no es `ok`, no empezar la defensa: revisar SQL Server y la cadena
`ConnectionStrings__default`.

### 3.4 Pestanas del navegador

Abrir de antemano:

1. **Ventana normal:** `http://localhost:5173` (sitio publico).
2. **Ventana de incognito:** `http://localhost:5173` (panel interno).
3. **Pestana de apoyo:** `http://localhost:5000/health`.

Usar una ventana normal para el sitio publico y una de incognito para el panel
interno evita mezclar la sesion publica con la del personal. Dentro del panel
interno se cambia de rol con **Cerrar sesion**.

### 3.5 Datos exactos para la demo

**Bloque 1 - reserva publica:**

| Campo | Valor |
| --- | --- |
| Nombre completo | `Demo Publico` |
| Telefono | `8888-9900` |
| Correo | `demo.publico@example.com` |
| Direccion | `Managua` |
| Mascota | `Nube` |
| Especie | `Perro` |
| Raza | `Mestizo` |
| Sexo | `Hembra` |
| Fecha de nacimiento | `2022-01-15` |
| Peso | `12` |
| Servicio | `Consulta general` |
| Clinica | `Clinica Veterinaria Central` |
| Veterinario | `Dra. Maria Lopez` |
| Fecha y hora | manana a las 12:00 |

**Bloque 2 - WhatsApp:** dejar los valores por defecto del simulador
(`Maria Fernandez`, `8888-7788`, `Toby`, `Perro`, `Mestizo`, Central,
Dra. Maria Lopez, Consulta general, manana 10:00).

**Bloque 3 - factura:** buscar la mascota `Nube`, metodo de pago `Efectivo`.
Totales esperados: subtotal C$350.00, IVA C$52.50, total C$402.50.

**Bloque 4 - expediente:** usar la cita de `Nube`.
- Motivo: `Control anual`.
- Sintomas: `Picazon en el oido derecho`.
- Diagnostico: `Otitis externa leve`.
- Tratamiento: `Limpieza del oido y gotas antibioticadas`.
- Receta: `Gotas 2 veces al dia por 7 dias`.
- Enmienda: `Se confirma mejoria al dia siguiente.`

**Bloque 5 - cambio de precio:** cambiar `Consulta general` de C$350.00 a
C$400.00. Facturar la cita de `Toby` (creada por WhatsApp) y mostrar:
subtotal C$400.00, IVA C$60.00, total C$460.00. Luego reabrir la factura de
`Nube` y mostrar que sigue en C$350.00. **Restaurar el precio a C$350.00 al
final del bloque.**

## 4. Guion unico de demostracion

| # | Momento | Presentador | Pantalla | Accion clave | Credencial | Tiempo |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Apertura + Publico | P1 | `http://localhost:5173` | Mostrar inicio, servicios, equipo y reservar `Nube` | Ninguna | 4 min |
| 2 | WhatsApp | P2 | `http://localhost:5173` > WhatsApp | Enviar `AGENDAR` y mostrar confirmacion | Ninguna | 4 min |
| 3 | Recepcion + factura PDF | P3 | Login interno | Buscar `Nube`, generar factura e imprimir a PDF | `recepcion` | 4 min |
| 4 | Veterinario + expediente inmutable | P4 | Login interno | Crear expediente de `Nube` y agregar enmienda | `vet.maria` | 4 min |
| 5 | Administrador + precio + 24/7 | P5 | Login interno | Cambiar precio, facturar `Toby`, reimprimir `Nube`, ver guardias | `admin` | 4 min |
| 6 | Cierre tecnico | P6 | VS Code + `/health` | Arquitectura, triggers, SP, puertos y cierre | Ninguna | 4 min |

---

## 5. Bloque 1 - Sitio publico y reserva web

**Presentador:** Presentador 1
**Tiempo:** 4 minutos
**Pantalla:** ventana normal en `http://localhost:5173`

### Que se muestra

- Inicio con las 3 clinicas, los 12 veterinarios y la cobertura 24/7.
- Servicios y precios que vienen de la API, no de listas fijas.
- Perfiles publicos con area, especialidad, CV y guardias.
- Reserva publica que crea cliente, mascota y cita en una sola operacion.

### Flujo en vivo (paso a paso)

1. Abrir `http://localhost:5173`. Senalar que el inicio muestra 3 clinicas,
   12 veterinarios y guardias 24/7.
2. Clic en **Servicios**. Mostrar los 8 servicios activos y sus precios.
   Decir: "Estos precios se leen de `GET /api/Servicio`."
3. Clic en **Equipo**. Mostrar los 12 perfiles y filtrar por clinica o
   especialidad. Abrir un perfil y mostrar area, CV, telefono y proximos
   turnos.
4. Clic en **Agendar cita**. Llenar los datos de la tabla de la seccion 3.5:
   `Demo Publico`, `Nube`, `Consulta general`, Central, Dra. Maria Lopez,
   manana 12:00.
5. Enviar el formulario. Mostrar la confirmacion con numero de cita, clinica,
   veterinario, servicio y fecha/hora.
6. Abrir las herramientas de desarrollo (F12) > **Network** y mostrar
   `POST /api/Citas/ReservaPublica` con respuesta `201`. Mostrar tambien
   `GET /api/Sucursal`, `GET /api/Veterinario` y `GET /api/Servicio`.

### Credenciales

- Ninguna. El sitio publico no requiere login.

### Frase de cierre

"El sitio publico no tiene catalogos hardcodeados: todo sale de la API, y la
reserva crea cliente, mascota y cita en una sola transaccion."

### 3 preguntas dificiles y respuesta

**P1. Si la cita falla por choque de horario, que pasa con el cliente y la
mascota que se acaban de crear?**

- Respuesta: se revierte todo. `ReservaPublicaRepository.CrearReservaAsync`
  abre una conexion y una `SqlTransaction`, ejecuta `SP_NUEVO_CLIENTE`,
  `SP_NUEVO_PACIENTE` y `SP_NUEVA_CITA`, y hace `ROLLBACK` si cualquiera falla.
  No quedan clientes ni mascotas huerfanos.
- Evidencia: `INFRASTRUCTURE/Repository/ReservaPublicaRepository.cs` y la
  respuesta `201` solo cuando existen los tres IDs.

**P2. Dos personas reservan el mismo veterinario a la misma hora al mismo
tiempo. Como se evita a nivel de base de datos?**

- Respuesta: `SP_NUEVA_CITA` bloquea la fila con `UPDLOCK, HOLDLOCK`, rechaza
  cualquier cita en el intervalo semiabierto de +/-30 minutos (`THROW 50023`) y
  el indice unico filtrado `UX_CITA_VETERINARIO_FECHA_ACTIVA` es la ultima
  barrera. La API traduce el choque a `409 Conflict`.
- Evidencia: `database/02_stored_procedures.sql` y `database/01_schema.sql`.

**P3. Como demuestras que los 12 veterinarios y las 3 clinicas no estan
hardcodeados en React?**

- Respuesta: el frontend consume `GET /api/Sucursal`, `GET /api/Veterinario`,
  `GET /api/Servicio` y `GET /api/TurnoGuardia`; los filtros se calculan con
  `useMemo` sobre esos datos. No hay arreglos de sucursales o veterinarios en
  el codigo. La fuente es `database/03_seed.sql`.
- Evidencia: `Frontend/src/App.jsx` y `Frontend/src/components/VetProfiles.jsx`.

**Transicion:** "Con la reserva publica creada, el Presentador 2 muestra el
mismo flujo desde WhatsApp."

---

## 6. Bloque 2 - WhatsApp y canales digitales

**Presentador:** Presentador 2
**Tiempo:** 4 minutos
**Pantalla:** `http://localhost:5173` > pestana **WhatsApp**

### Que se muestra

- El simulador construye el comando real `AGENDAR|...`.
- El comando se envia a `POST /api/MensajeSocial/webhooks/whatsapp`.
- El webhook crea la cita con la misma transaccion de la reserva publica.
- El mensaje queda en la bandeja de Recepcion con estado `Cita agendada`.

### Flujo en vivo (paso a paso)

1. Abrir la pestana **WhatsApp**. Mostrar el comando que se enviara:
   `AGENDAR|Maria Fernandez|8888-7788|Toby|Perro|Mestizo|1|1|1|...`.
2. Clic en **Enviar AGENDAR al webhook**. Mostrar la respuesta con `OK`,
   `ID_CITA`, sucursal, veterinario, fecha/hora y servicio.
3. Clic en **Probar mensaje generico**. Mostrar que responde con el menu de
   ayuda y que **no** crea una cita.
4. Opcional: iniciar sesion como `recepcion` / `Recepc123!`, ir a la pestana
   **WhatsApp** y mostrar el mensaje con estado `Cita agendada` y su `ID_CITA`.
5. Senalar que el mensaje generico queda como lead para que Recepcion lo
   atienda; no se pierde.

### Credenciales

- Simulador: ninguna.
- Bandeja de mensajes: `recepcion` / `Recepc123!` (opcional).

### Frase de cierre

"El simulador no simula la logica: llama al webhook real y reutiliza la misma
transaccion de la reserva publica."

### 3 preguntas dificiles y respuesta

**P1. El webhook es publico. Como evitas que cualquiera cree citas?**

- Respuesta: la verificacion `GET` exige `hub.mode=subscribe` y compara
  `hub.verify_token` con `Social:WhatsApp:VerifyToken`. La recepcion `POST`
  valida la firma HMAC `X-Hub-Signature-256` cuando
  `Social:WhatsApp:AppSecret` esta configurado. En desarrollo, sin secreto, se
  acepta para pruebas locales; en produccion el secreto es obligatorio.
- Evidencia: `PRESENTATION/Controllers/MensajeSocialController.cs`.

**P2. Que pasa si el mensaje no trae todos los campos o el veterinario no
pertenece a la sucursal?**

- Respuesta: `ParsearAgenda` valida nombre, telefono, mascota, sucursal,
  veterinario, servicio y fecha. Si falta algo, devuelve error y no crea
  registros. Si el veterinario no pertenece a la sucursal, `SP_NUEVA_CITA`
  lanza `50021` y la transaccion se revierte. El mensaje queda como solicitud
  para seguimiento.
- Evidencia: `APLICATION/Servicios/MensajeSocialServices.cs` y
  `database/02_stored_procedures.sql`.

**P3. Por que no duplicaron la logica de reserva para WhatsApp?**

- Respuesta: `MensajeSocialServices` construye un `ReservaPublicaDTOs` y llama
  a `ReservaPublicaServices.Crear`, que usa la misma transaccion y los mismos
  SP. Luego marca el mensaje como `Cita agendada` y guarda `ID_CITA`. Una sola
  fuente de verdad evita que web y WhatsApp apliquen reglas distintas.
- Evidencia: `APLICATION/Servicios/MensajeSocialServices.cs`, linea 122.

**Transicion:** "La cita de WhatsApp ya existe. El Presentador 3 entra a
Recepcion para facturarla."

---

## 7. Bloque 3 - Recepcion, agenda y factura PDF

**Presentador:** Presentador 3
**Tiempo:** 4 minutos
**Pantalla:** ventana de incognito en `http://localhost:5173` > **Acceso interno**

### Que se muestra

- Recepcion ve agenda, clientes, mascotas, WhatsApp y facturas.
- No ve catalogo de precios ni expediente clinico.
- La factura se calcula en SQL Server, no en React.
- El modal de factura se imprime o se guarda como PDF con `window.print()`.

### Flujo en vivo (paso a paso)

1. Iniciar sesion con `recepcion` / `Recepc123!`.
2. Mostrar las pestanas disponibles: **Citas**, **Clientes y mascotas**,
   **WhatsApp** y **Facturas**. Senalar que no aparece **Catalogo y precios**.
3. Ir a **Citas**. Buscar `Nube`. Mostrar que la cita creada en el Bloque 1
   aparece con origen `Web`, veterinario Dra. Maria Lopez y servicio
   Consulta general.
4. Elegir metodo de pago `Efectivo` y clic en **Generar factura**.
5. Mostrar el modal: folio, cliente, mascota, veterinario, cita, detalle,
   subtotal C$350.00, IVA 15% C$52.50 y total C$402.50.
6. Clic en **Imprimir factura**. En el dialogo del navegador elegir
   **Guardar como PDF** (Chrome) o **Microsoft Print to PDF** (Edge). Guardar
   como `factura-demo.pdf` y abrirlo para mostrar que solo aparece la factura.
7. Cerrar el modal. Ir a **Facturas** y mostrar el historial con la factura
   emitida y el boton **Ver / Imprimir**.
8. Opcional: intentar **Generar factura** otra vez sobre `Nube`. Mostrar el
   aviso de que la cita ya tiene factura activa (la API responde `409`).

### Credenciales

- `recepcion` / `Recepc123!`

> Si el boton de cuenta demo del login autocompleta una contrasena antigua que
> no funciona, borrar ese valor y escribir `Recepc123!` manualmente.

### Frase de cierre

"Recepcion puede agendar y facturar, pero no puede cambiar precios ni tocar el
expediente clinico: el rol se aplica en la API, no solo en la pantalla."

### 3 preguntas dificiles y respuesta

**P1. Como garantizas que el IVA y el total no se manipulen desde el
navegador?**

- Respuesta: el frontend solo muestra lo que devuelve la API.
  `SP_EMITIR_FACTURA` toma el precio vigente, calcula
  `SUBTOTAL = PRECIO * CANTIDAD`, `IMPUESTOS = ROUND(SUBTOTAL * 0.15, 2)` y
  `TOTAL = SUBTOTAL + IMPUESTOS`. El detalle guarda `PRECIO_UNITARIO` y
  `SUBTOTAL_LINEA` como snapshot.
- Evidencia: `database/02_stored_procedures.sql`, lineas 628-720.

**P2. Dos recepcionistas hacen clic en facturar al mismo tiempo. Como evitas
la doble factura?**

- Respuesta: el SP bloquea la cita con `UPDLOCK, HOLDLOCK`, revisa si ya existe
  una factura activa y lanza `50031`; ademas, el indice unico filtrado
  `UX_FACTURA_CITA_ACTIVA` impide dos facturas activas para la misma cita. La
  API responde `409 Conflict`.
- Evidencia: `SP_EMITIR_FACTURA` y `database/01_schema.sql`.

**P3. Por que Recepcion no puede cambiar precios ni crear expedientes?**

- Respuesta: el backend aplica `[Authorize(Roles = "Administrador")]` en
  `POST/PUT /api/Servicio` y `[Authorize(Roles = "Administrador,Veterinario")]`
  en `POST /api/Expediente`. Aunque Recepcion llame la API directamente,
  recibe `403`. La interfaz tambien oculta esas pestanas.
- Evidencia: `PRESENTATION/Controllers/ServicioController.cs` y
  `ExpedienteController.cs`.

**Transicion:** "La factura ya esta emitida. El Presentador 4 entra como
veterinario para registrar el expediente clinico."

---

## 8. Bloque 4 - Veterinario y expediente inmutable

**Presentador:** Presentador 4
**Tiempo:** 4 minutos
**Pantalla:** misma ventana de incognito, cerrar sesion y entrar como veterinario

### Que se muestra

- El veterinario solo ve su agenda y sus guardias.
- El expediente se crea una vez y no se puede editar ni borrar.
- Las correcciones se agregan como enmiendas anexas.
- La inmutabilidad se protege en la base con triggers.

### Flujo en vivo (paso a paso)

1. Cerrar sesion de Recepcion. Iniciar sesion con `vet.maria` /
   `Maria2026!`.
2. Mostrar el perfil: nombre, clinica Central, area, especialidad, CV,
   telefono y estado. Senalar que solo aparecen **Mi agenda** y
   **Mis guardias**.
3. Abrir **Mi agenda**. Mostrar solo las citas de la Dra. Maria Lopez:
   `Firulais` (si sigue vigente), `Nube` y `Toby`. No aparecen citas de otros
   veterinarios.
4. En la cita de `Nube`, clic en **Historial clinico**. Llenar motivo,
   sintomas, diagnostico, tratamiento y receta con los datos de la seccion
   3.5.
5. Clic en **Crear expediente inmutable**. Mostrar el aviso "Registro
   inmutable desde..." y que no hay botones de editar ni eliminar.
6. Escribir la enmienda `Se confirma mejoria al dia siguiente.` y clic en
   **Agregar enmienda**. Mostrar que se agrega debajo del registro original.
7. Opcional (prueba fuerte): en PowerShell, obtener un token de `vet.maria` e
   intentar `PUT /api/Expediente`. Debe responder `405 Method Not Allowed`.
8. Opcional (solo con base desechable): en SSMS ejecutar un `UPDATE` sobre
   `dbo.EXPEDIENTE_MEDICO`. Debe fallar con `THROW 51001`.

### Credenciales

- `vet.maria` / `Maria2026!`

### Frase de cierre

"El expediente no se edita ni se borra: se corrige con enmiendas, y la base lo
impide con triggers aunque alguien entre por SSMS."

### 3 preguntas dificiles y respuesta

**P1. Si el veterinario se equivoca en el diagnostico, como se corrige sin
romper la inmutabilidad?**

- Respuesta: se crea una fila nueva en `ENMIENDA` asociada al
  `ID_EXPEDIENTE`, con la nota y la fecha. El registro original no cambia.
  La UI muestra el original y las enmiendas en orden; no existe `UPDATE` ni
  `DELETE`.
- Evidencia: `database/01_schema.sql` y `Frontend/src/components/Dashboard.jsx`
  (panel `VetAgendaPanel`).

**P2. Que impide que un DBA o alguien con SSMS modifique o borre un
expediente?**

- Respuesta: los triggers `TR_EXPEDIENTE_MEDICO_INMUTABLE` y
  `TR_ENMIENDA_INMUTABLE` son `INSTEAD OF UPDATE, DELETE` y lanzan
  `THROW 51001` y `THROW 51002`. La API no expone `PUT` ni `DELETE`; el
  intento responde `405`. La proteccion vive en la base, no solo en React.
- Evidencia: `database/01_schema.sql`, lineas 348-365.

**P3. Como garantizas que un veterinario no vea las citas de otro?**

- Respuesta: el JWT incluye el claim `ID_VETERINARIO`.
  `GET /api/Citas/MisCitas` lee ese claim y filtra por el ID.
  `GET /api/Citas` detecta el rol Veterinario y fuerza el filtro a su propio
  ID, aunque el cliente envie otro `idVeterinario`. La UI solo muestra
  **Mi agenda** y **Mis guardias**.
- Evidencia: `PRESENTATION/Controllers/CitasController.cs` y
  `APLICATION/Servicios/AuthServices.cs`.

**Transicion:** "El expediente quedo registrado. El Presentador 5 entra como
Administrador para cambiar un precio y supervisar las guardias."

---

## 9. Bloque 5 - Administrador, cambio de precio y 24/7

**Presentador:** Presentador 5
**Tiempo:** 4 minutos
**Pantalla:** misma ventana de incognito, cerrar sesion y entrar como admin

### Que se muestra

- El Administrador ve las 3 clinicas, el catalogo, las citas, las guardias y
  las facturas.
- El cambio de precio aplica a facturas nuevas, no a las ya emitidas.
- La cobertura 24/7 se ve como 63/63 bloques con titular.
- El precio se restaura al final para no dejar datos raros.

### Flujo en vivo (paso a paso)

1. Cerrar sesion del veterinario. Iniciar sesion con `admin` / `Admin123!`.
2. Mostrar las pestanas: **Catalogo y precios**, **Clientes y mascotas**,
   **Citas**, **Turnos 24/7** y **Facturas**.
3. Ir a **Catalogo y precios**. Ubicar `Consulta general` en C$350.00.
   Cambiar el precio a `400` y clic en **Guardar**. Mostrar el aviso de precio
   actualizado.
4. Ir a **Citas**. Buscar `Toby` (la cita creada por WhatsApp) y clic en
   **Generar factura**. Mostrar subtotal C$400.00, IVA C$60.00 y total
   C$460.00. Esto demuestra que el precio nuevo aplica a facturas nuevas.
5. Ir a **Facturas**. Abrir la factura de `Nube` (emitida antes del cambio).
   Mostrar que sigue en C$350.00, IVA C$52.50 y total C$402.50. Esto demuestra
   el snapshot historico.
6. Ir a **Turnos 24/7**. Mostrar 100% de cobertura, 63/63 bloques, 12
   veterinarios activos y 3 clinicas. Senalar los tres turnos de 8 horas y la
   rotacion del cuarto veterinario como relevo.
7. Volver a **Catalogo y precios** y restaurar `Consulta general` a C$350.00.
   Decir: "Restauramos el precio para dejar la base como estaba."

### Credenciales

- `admin` / `Admin123!`

### Frase de cierre

"El precio nuevo aplica a facturas nuevas; las ya emitidas conservan su precio
y su IVA, y la cobertura 24/7 se supervisa como 63 bloques con titular."

### 3 preguntas dificiles y respuesta

**P1. Que pasa con las facturas ya emitidas cuando el Administrador cambia un
precio?**

- Respuesta: no cambian. `DETALLE_FACTURA` guarda `PRECIO_UNITARIO` y
  `SUBTOTAL_LINEA` al momento de emitir. La reimpresion usa esos valores, no
  el precio actual del catalogo. El precio nuevo solo se usa en facturas
  emitidas despues del cambio.
- Evidencia: `SP_EMITIR_FACTURA` y `SP_OBTENER_FACTURA`.

**P2. Como se cubren las 24 horas con solo 4 veterinarios por clinica?**

- Respuesta: son 3 turnos de 8 horas por dia (00:00-08:00, 08:00-16:00,
  16:00-23:59:59), 7 dias, 3 clinicas: 63 bloques. Cada dia, 3 veterinarios
  son titulares y el cuarto queda como relevo. La rotacion sigue
  `RN = ((dia + turno) % 4) + 1`, ordenando por `ID_VETERINARIO`. El panel
  administrativo muestra 63/63 y 100% de cobertura.
- Evidencia: `database/03_seed.sql`, lineas 500-545, y `ShiftsPanel` en
  `Dashboard.jsx`.

**P3. Como evitas que un veterinario o Recepcion cambien los precios?**

- Respuesta: `POST /api/Servicio` y `PUT /api/Servicio` tienen
  `[Authorize(Roles = "Administrador")]`. Un veterinario o Recepcion recibe
  `403` aunque llame la API directamente. La interfaz tambien oculta la
  pestana de catalogo a esos roles.
- Evidencia: `PRESENTATION/Controllers/ServicioController.cs`.

**Transicion:** "La demo funcional termino. El Presentador 6 cierra con la
arquitectura, la base de datos y la seguridad."

---

## 10. Bloque 6 - Arquitectura, base de datos y cierre

**Presentador:** Presentador 6
**Tiempo:** 4 minutos
**Pantalla:** VS Code en la raiz del proyecto + navegador en `/health`

### Que se muestra

- Arquitectura por capas y separacion de responsabilidades.
- Base de datos con 14 tablas y 42 procedimientos almacenados.
- Triggers de inmutabilidad, indices unicos y transacciones.
- Puertos oficiales y diferencias entre local y Docker.
- Evidencia de validacion: 63/63 smoke checks, builds limpios, 14 logins.

### Flujo en vivo (paso a paso)

1. En VS Code, mostrar el arbol: `DOMAIN`, `APLICATION`, `INFRASTRUCTURE`,
   `PRESENTATION`, `Frontend`, `database` y `scripts`.
2. Abrir `PRESENTATION/Program.cs` y mostrar `UseAuthentication`,
   `UseAuthorization`, `MapControllers` y `/health`.
3. Abrir el navegador en `http://localhost:5000/health` y mostrar
   `status: ok` y `database: ok`.
4. Abrir `database/01_schema.sql` y mostrar:
   - `UX_CITA_VETERINARIO_FECHA_ACTIVA`.
   - `UX_FACTURA_CITA_ACTIVA`.
   - `TR_EXPEDIENTE_MEDICO_INMUTABLE` y `TR_ENMIENDA_INMUTABLE`.
5. Abrir `database/02_stored_procedures.sql` y mostrar `SP_NUEVA_CITA` y
   `SP_EMITIR_FACTURA` (bloqueos, IVA 15%, `COMMIT`/`ROLLBACK`).
6. Abrir `docker-compose.yml` y senalar los puertos: frontend 8080, API 8081,
   SQL 14330. Recordar que local usa 5173 y 5000, y que 5098 ya no se usa.
7. Cerrar con la evidencia: `dotnet build` 0 errores, `npm run build`
   correcto, smoke test 63/63 y 14 logins verificados.

### Credenciales

- Ninguna. `/health` es publico.

### Frase de cierre

"La seguridad no vive solo en React: esta en el JWT, en los `[Authorize]`, en
los procedimientos almacenados y en los triggers de SQL Server."

### 3 preguntas dificiles y respuesta

**P1. Por que una sola base central para las 3 clinicas y no replicacion?**

- Respuesta: el alcance actual usa una base central
  `Veterinaria_SaludAnimal`; eso evita conflictos de sincronizacion y permite
  que las transacciones, los indices unicos y los triggers sean la autoridad
  final. La replicacion/sincronizacion entre nodos esta documentada como
  pendiente no bloqueante (RF-01). El trade-off es que una clinica sin enlace
  a la base no puede operar.
- Evidencia: `docs/EQUIPO/BACKLOG-RF-RNF.md` y `docs/RESUMEN-CAMBIOS-4-FASES.md`,
  seccion 11.

**P2. Cuales son los puertos oficiales y por que 5098 ya no se usa?**

- Respuesta: local usa frontend `5173` y API `5000`; Docker usa frontend
  `8080`, API `8081` y SQL `14330`. El puerto `5098` era de una configuracion
  anterior y no se usa en ninguno de los dos entornos. La API permite CORS
  para `localhost:5173` y, en LAN, para el puerto `5173`.
- Evidencia: `PRESENTATION/appsettings.json`, `docker-compose.yml` y
  `docs/GUIA-EJECUCION-VSCODE.md`.

**P3. Cual es el mayor riesgo tecnico y que queda pendiente?**

- Respuesta: no hay pruebas de carga concurrente (RNF-01), monitoreo con
  alertas (RNF-02), HTTPS/HSTS en un hosting real (RNF-03), pruebas unitarias
  (RNF-05), reporte agregado de ingresos (US-03) ni replicacion entre sedes
  (RF-01). Tambien queda un aviso `tar` de desarrollo en `@capacitor/cli`.
  Nada de esto bloquea la demo; estan documentados como pendientes no
  bloqueantes.
- Evidencia: `docs/RESUMEN-CAMBIOS-4-FASES.md`, seccion 11.

**Cierre:** "Con esto cerramos la defensa: sistema funcional, base protegida,
roles separados y evidencia de 63/63 pruebas."

---

## 11. Credenciales completas

Todas las cuentas estan activas y usan bcrypt. Login:
`POST /api/Auth/Login` con `{ "username": "...", "password": "..." }`.

| Rol | Usuario | Contrasena | Nombre | Clinica / area |
| --- | --- | --- | --- | --- |
| Administrador | `admin` | `Admin123!` | Administrador | Las 3 clinicas |
| Recepcion | `recepcion` | `Recepc123!` | Recepcion | Las 3 clinicas |
| Veterinario | `vet.maria` | `Maria2026!` | Dra. Maria Lopez | Central / Medicina preventiva |
| Veterinario | `vet.carlos` | `Carlos2026!` | Dr. Carlos Ruiz | Central / Cirugia |
| Veterinario | `vet.ana` | `Ana2026!` | Dra. Ana Torres | Central / Dermatologia |
| Veterinario | `vet.pablo` | `Pablo2026!` | Dr. Pablo Herrera | Central / Medicina interna |
| Veterinario | `vet.luis` | `Luis2026!` | Dr. Luis Mendoza | Carretera Sur / Cardiologia |
| Veterinario | `vet.sofia` | `Sofia2026!` | Dra. Sofia Ramirez | Carretera Sur / Oftalmologia |
| Veterinario | `vet.jorge` | `Jorge2026!` | Dr. Jorge Castillo | Carretera Sur / Ortopedia |
| Veterinario | `vet.valentina` | `Valentina2026!` | Dra. Valentina Cruz | Carretera Sur / Diagnostico por imagen |
| Veterinario | `vet.elena` | `Elena2026!` | Dra. Elena Vargas | Norte / Medicina felina |
| Veterinario | `vet.roberto` | `Roberto2026!` | Dr. Roberto Silva | Norte / Medicina interna |
| Veterinario | `vet.andres` | `Andres2026!` | Dr. Andres Molina | Norte / Emergencias |
| Veterinario | `vet.lucia` | `Lucia2026!` | Dra. Lucia Rios | Norte / Odontologia |

Guardias de los veterinarios usados en la demo (semana del 05/12/2026 al
11/12/2026):

| Veterinario | Guardias |
| --- | --- |
| Dra. Maria Lopez (`vet.maria`) | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |
| Dr. Luis Mendoza (`vet.luis`) | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |
| Dra. Elena Vargas (`vet.elena`) | Sab 00-08; Lun 16-24; Mar 08-16; Mie 00-08; Vie 16-24 |

La tabla completa de guardias por veterinario esta en
[RESUMEN-CAMBIOS-4-FASES.md](RESUMEN-CAMBIOS-4-FASES.md#9-credenciales-de-prueba).
Si se resetea la base en otra fecha, la rotacion se recalcula.

> **Nota:** el comentario del seed y el boton de cuenta demo del login pueden
> mostrar una contrasena antigua de Recepcion. La contrasena vigente es
> `Recepc123!`; si el boton no funciona, escribirla manualmente.

## 12. Preguntas transversales de respaldo

Si el jurado quiere salir del guion, estas respuestas cortas ayudan:

1. **Que pasa si SQL Server se cae?** `/health` responde `503` con
   `database: error`; la UI muestra error de conexion. No se pierden datos
   porque las operaciones son transaccionales. Al volver SQL Server, la API se
   recupera sin reiniciar.
2. **Por que ADO.NET y no Entity Framework?** El equipo opto por ADO.NET y
   procedimientos almacenados para controlar transacciones, bloqueos y
   reglas de negocio en la base. El trade-off es mas codigo manual en los
   repositorios.
3. **Como se protegen las contrasenas?** bcrypt con factor 11; la base guarda
   el hash, nunca la contrasena. El JWT expira a las 8 horas y lleva rol,
   sucursal y `ID_VETERINARIO`.
4. **Que pasa si dos personas facturan la misma cita?** Una gana y la otra
   recibe `409` por el bloqueo del SP y el indice unico filtrado.
5. **Se puede escalar?** La API es stateless y usa JWT; se pueden levantar
   varias instancias detras de un balanceador. La base central es el limite
   actual; la replicacion entre sedes es un pendiente.
6. **Que falta para produccion?** HTTPS/HSTS, monitoreo con alertas, pruebas
   de carga, pruebas unitarias, backups probados y una cuenta de hosting.

## 13. Plan de contingencia

| Riesgo | Senal | Plan |
| --- | --- | --- |
| La API no responde | `Failed to fetch` o `/health` falla | Revisar Terminal 1; reiniciar con `dotnet run ...`; confirmar puerto 5000. |
| El frontend no carga | Vite no muestra `Local: 5173` | Revisar Terminal 2; `npm install`; confirmar que no haya otro proceso en 5173. |
| Login de Recepcion falla | El boton demo llena una contrasena antigua | Borrar el campo y escribir `Recepc123!`. |
| La reserva publica da `409` | Choque de horario | Elegir otra hora o otro veterinario; no insistir con la misma. |
| La factura da `409` | La cita ya tiene factura activa | Usar la otra cita (`Toby` o `Nube`) o resetear antes de la defensa. |
| No aparece "Guardar como PDF" | El navegador usa otro dialogo | Usar `Ctrl+P`, elegir "Guardar como PDF" o "Microsoft Print to PDF". |
| El expediente ya existe | La cita ya fue usada en el ensayo | Usar otra cita de la agenda o resetear la base. |
| El precio quedo cambiado | Se olvido restaurar | Volver a `Consulta general` y guardar C$350.00. |
| Datos sucios por ensayos | Citas o facturas duplicadas | Detener la API, `.\scripts\reset-db.ps1 -WindowsAuth -Force`, reiniciar API y frontend. |
| Se cae la internet | La demo es local | No afecta: API, SQL Server y frontend corren en la misma PC. |

## 14. Cierre de la defensa

El Presentador 6 cierra con estas tres ideas:

1. **Funcional:** 3 clinicas, 12 veterinarios, 63 guardias, reserva web,
   WhatsApp, facturacion con IVA y expediente inmutable.
2. **Seguro:** JWT con roles, bcrypt, `[Authorize]`, triggers e indices unicos;
   Recepcion y Veterinario tienen limites reales, no solo visuales.
3. **Verificable:** 63/63 smoke checks, builds sin errores y 14 logins
   probados. Los pendientes estan documentados y no bloquean la entrega.

Frase final sugerida:

"Salud Animal queda como un sistema funcional y demostrable, con una base que
protege la informacion clinica y una API que aplica las reglas de negocio en
el servidor."

## 15. Checklist final (5 minutos antes)

- [ ] SQL Server esta corriendo.
- [ ] `.\scripts\reset-db.ps1 -WindowsAuth -Force` termino sin errores.
- [ ] Terminal 1 muestra la API en `http://localhost:5000`.
- [ ] Terminal 2 muestra Vite en `http://localhost:5173`.
- [ ] `/health` responde `status: ok` y `database: ok`.
- [ ] La ventana normal esta en el sitio publico.
- [ ] La ventana de incognito esta en el login interno.
- [ ] Se probo el login de `recepcion`, `vet.maria` y `admin`.
- [ ] `Consulta general` esta en C$350.00 antes de empezar.
- [ ] Las citas `Nube` y `Toby` no existen aun (base recien reseteada).
- [ ] El PDF de prueba se guardo y se puede abrir.
- [ ] Las credenciales de la seccion 11 estan a la vista.
- [ ] El plan de contingencia esta a la vista.
- [ ] Cada presentador sabe su bloque y su frase de transicion.
