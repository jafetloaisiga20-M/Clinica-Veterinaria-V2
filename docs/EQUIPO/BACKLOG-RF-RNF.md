# Backlog trazable - Salud Animal (Fase 4)

Mapeo de los requerimientos de la especificacion contra el estado actual del
repositorio despues de cerrar la Fase 4. Sirve para priorizar sin perder de
vista el objetivo final y para no "quemar" datos ni funcionalidad ya validada.

## Leyenda de estado

- **Hecho**: implementado y probado.
- **Parcial**: existe la base (tabla/SP/repo) pero falta controller, validacion,
  prueba o regla.
- **Pendiente**: no existe.
- **Infra**: cubierto por infraestructura (deploy, backup, CI/CD).

## Alcance cerrado en Fase 4

- 3 sucursales: `Clinica Veterinaria Central`, `Clinica Veterinaria Carretera
  Sur` y `Clinica Veterinaria Norte`.
- 12 veterinarios, 4 por sucursal, con area, especialidad, CV, foto, telefono y
  cuenta individual bcrypt.
- Guardias 24/7: 63 bloques de 8 horas (3 clinicas x 7 dias x 3 turnos), con un
  titular por clinica/turno/dia y rotacion del cuarto veterinario como relevo.
- Frontend sin catalogos hardcodeados: consume `/api/Sucursal`,
  `/api/Veterinario`, `/api/TurnoGuardia` y `/api/Servicio`.
- Reserva publica transaccional con filtro por clinica y servicio.
- Facturacion con IVA 15%, folio, historial, reimpresion y bloqueo de duplicados.
- Expediente clinico inmutable con enmiendas anexas.
- RBAC real y aislamiento de citas por veterinario.

## Requerimientos funcionales

| RF | Descripcion | Estado | Responsable | Nota |
| --- | --- | --- | --- | --- |
| RF-01 | Sincronizacion multi-sucursal | Hecho/Parcial | Jean | 3 sucursales operativas, catalogo dinamico y filtros. La replicacion/sincronizacion entre nodos sigue siendo infraestructura. |
| RF-02 | Registrar >= 8 veterinarios con especialidad y CV | Hecho | Jean | 12 veterinarios (4 por clinica), `AREA`, especialidad, CV, foto, telefono y usuario bcrypt. |
| RF-03 | Expediente clinico (EHR) inmutable + enmiendas | Hecho | Jean | Controllers `Expediente`/`Enmienda`; triggers `TR_EXPEDIENTE_MEDICO_INMUTABLE` y `TR_ENMIENDA_INMUTABLE`; sin PUT/DELETE (405). |
| RF-04 | Agendar cita con canal y choque de horarios | Hecho | Jean | `SP_NUEVA_CITA` valida colision de +/-30 min; indice unico `UX_CITA_VETERINARIO_FECHA_ACTIVA`; canales Llamada/WhatsApp/Web/Presencial/Telefono. |
| RF-05 | Turnos de guardia diurno/nocturno | Hecho | Jean | 63 turnos de 8 h (`00:00-08:00`, `08:00-16:00`, `16:00-23:59:59`), 7 dias, 3 clinicas. |
| RF-06 | Factura detallada + impresion | Hecho | Jean | `SP_EMITIR_FACTURA` atomico, IVA 15%, `POST /api/Factura`, `GET /api/Factura/{id}` y modal imprimible. |

## Historias de usuario

| US | Descripcion | Estado | Responsable |
| --- | --- | --- | --- |
| US-01 | Recepcionista agenda cita con canal | Hecho | Jean + Alfredo |
| US-02 | Veterinario registra diagnostico inalterable | Hecho | Jean + Alfredo |
| US-03 | Administrador genera reporte de ingresos | Hecho/Parcial | Jean + Alfredo |

> US-03: el historial de facturas y los totales ya estan disponibles. Falta un
> reporte agregado por periodo/sucursal si se solicita formalmente.

## Capacidades por rol

| Rol | Puede hacer | Restricciones |
| --- | --- | --- |
| Publico | Ver sucursales, servicios, 12 perfiles con guardias; reservar cita; simular WhatsApp. | No ve clientes, expedientes ni facturas. |
| Administrador | Gestionar servicios/precios; clientes y mascotas; supervisar las 3 clinicas; filtrar citas por clinica/veterinario; ver guardias; emitir, consultar y reimprimir facturas; crear expedientes y enmiendas. | No modifica ni borra expedientes/enmiendas. |
| Recepcion | Agendar, editar y cancelar citas en las 3 clinicas; filtrar por clinica; registrar clientes/mascotas; bandeja de WhatsApp; emitir y reimprimir facturas. | No crea expedientes ni enmiendas; no cambia precios. |
| Veterinario | Ver su nombre/clinica; `GET /api/Citas/MisCitas`; crear expediente; agregar enmiendas. | Solo ve sus propias citas; no agenda; no ve facturacion ni mensajes sociales; no modifica el expediente. |

## Requerimientos no funcionales

| RNF | Descripcion | Estado | Responsable | Nota |
| --- | --- | --- | --- | --- |
| RNF-01 | Respuesta <= 2s | Parcial | Yeskel + Jean | Smoke test funcional aprobado; faltan pruebas de carga concurrente. |
| RNF-02 | Disponibilidad 99.9% | Infra | Yeskel | Docker/Azure y health check; monitoreo y alertas a definir. |
| RNF-03 | bcrypt + HTTPS/TLS 1.2+ | Hecho/Parcial | Jean + Yeskel | bcrypt en las 14 cuentas. HTTPS/HSTS se configura en el hosting (fuera de local). |
| RNF-04 | RBAC y aislamiento por clinica | Hecho | Jean | Roles Administrador/Recepcion/Veterinario; JWT con `ID_VETERINARIO` y `sucursal`; `MisCitas` aislado. |
| RNF-05 | SOLID + Clean Architecture | Hecho/Parcial | Equipo | Separacion Domain/Application/Infrastructure/Presentation. Faltan pruebas unitarias. |

## API expuesta

### Publica

- `GET /health`
- `POST /api/Auth/Login`
- `GET /api/Sucursal`
- `GET /api/Veterinario`
- `GET /api/TurnoGuardia` (`idSucursal` opcional)
- `GET /api/Servicio`
- `POST /api/Citas/ReservaPublica`
- `GET/POST /api/MensajeSocial/webhooks/whatsapp`

### Administrador y Recepcion

- `POST/PUT /api/Servicio` (solo Administrador)
- `GET /api/Cliente`, `POST /api/Cliente/NuevoCliente`
- `GET /api/Paciente`, `POST /api/Paciente/NuevaCita`
- `GET /api/Citas`, `POST /api/Citas/NuevaCita`, `PUT/DELETE /api/Citas/{id}`
- `GET /api/Factura`, `GET /api/Factura/{id}`, `POST /api/Factura`
- `GET /api/MensajeSocial`, `POST /api/MensajeSocial`

### Veterinario

- `GET /api/Citas/MisCitas`
- `GET /api/Citas` (forzado a su propio `ID_VETERINARIO`)
- `GET /api/Expediente`, `GET /api/Expediente/paciente/{id}`, `POST /api/Expediente`
- `GET /api/Enmienda`, `GET /api/Enmienda/expediente/{id}`, `POST /api/Enmienda`

> `POST /api/Expediente` y `POST /api/Enmienda` tambien admiten Administrador.
> Recepcion recibe `403`. No existen rutas de edicion/borrado clinico.

## Credenciales de prueba

Todas las cuentas usan bcrypt. Login: `POST /api/Auth/Login` con
`{ "username": "...", "password": "..." }`.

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

## Cobertura del smoke test

`scripts/smoke-test.ps1` valida:

1. Health y conexion a la base.
2. Login de `admin`, `recepcion` y 4 veterinarios (Central, Carretera Sur y
   Norte), incluido el claim `ID_VETERINARIO`.
3. Catalogos publicos: 3 sucursales, 12 veterinarios, 4 por clinica, perfiles
   completos y servicios activos.
4. Guardias: 63 bloques y cobertura 24/7 de 3 clinicas x 7 dias x 3 turnos.
5. RBAC: Recepcion no crea servicios ni cambia precios; Veterinario no ve
   facturas/mensajes ni agenda citas; Recepcion no crea expedientes.
6. Aislamiento: `MisCitas` y `GET /api/Citas` solo devuelven citas propias.
7. Administrador cambia y restaura el precio de un servicio.
8. Factura: emision `201`, IVA 15%, consulta con datos de impresion, historial,
   y `409` al intentar duplicar.
9. Expediente: creacion, consulta, `405` en PUT/DELETE, enmienda y verificacion
   de que el diagnostico original queda intacto.
10. WhatsApp: menu `AGENDAR` y agendamiento real visible en la agenda.
11. Reserva publica: crea cliente/mascota/cita con origen `Web` y rechaza un
    veterinario de otra clinica.

## Calidad y seguridad

- `dotnet build` y `npm run build` deben terminar sin errores.
- `npm run lint` debe terminar con `0` errores; quedan advertencias no
  bloqueantes `react(set-state-in-effect)` en componentes del dashboard.
- `npm audit`: sin vulnerabilidades criticas. Queda 1 aviso alto de `tar`
  transitivo de `@capacitor/cli` (solo desarrollo); resolverlo exige un cambio
  mayor/override y no se aplico para no romper la cadena de Android.
- Passwords bcrypt; JWT con expiracion; errores neutros en los controllers.
- HTTPS/HSTS, monitoreo y pruebas de carga quedan como tareas de infraestructura.

## Regla de no quemar datos

- Toda prueba manual debe usar datos con prefijo `QA` o `Demo`.
- Limpiar al terminar o usar `scripts/reset-db.ps1 -WindowsAuth -Force` en local.
- Antes de cada ronda de QA, ejecutar el workflow "Backup base de datos".
- No modificar datos de produccion sin respaldo verificado.
- `Veterinaria_SaludAnimal_PRUEBA` no se toca desde estos scripts.

## Orden sugerido de trabajo (post Fase 4)

1. Pruebas de carga y monitoreo (RNF-01/RNF-02).
2. HTTPS/HSTS y hardening del hosting (RNF-03).
3. Pruebas unitarias de dominio/aplicacion (RNF-05).
4. Reporte agregado de ingresos por periodo/sucursal (US-03).
5. Replicacion/sincronizacion multi-sucursal si el negocio la requiere (RF-01).
