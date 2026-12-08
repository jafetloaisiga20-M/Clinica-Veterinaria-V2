# Clinica Veterinaria V2

Sistema de gestion para una clinica veterinaria con **3 sucursales**, **12
veterinarios** y cobertura de guardia **24/7**. Backend en **ASP.NET Core
(.NET 10)** con arquitectura por capas y frontend en **React + Vite**.

## Estructura

```
DOMAIN/          Entidades del negocio
APLICATION/      DTOs, interfaces, servicios
INFRASTRUCTURE/  Repositorios ADO.NET y conexion a SQL Server
PRESENTATION/    API + vistas MVC (proyecto de arranque)
Frontend/        React + Vite
database/        Scripts de esquema, procedimientos y datos de ejemplo
scripts/         Utilidades de base de datos y respaldos
docs/            Documentacion de infraestructura y del equipo
```

## Alcance de la Fase 4

- **Catalogo publico dinamico**: sucursales, servicios y 12 perfiles de
  veterinarios consumidos desde la API (sin listas hardcodeadas en React).
- **Reserva publica**: crea cliente, mascota y cita en una sola transaccion;
  filtra veterinarios por sucursal y servicio; registra el origen `Web`.
- **WhatsApp**: webhook real con menu `AGENDAR|...` y confirmacion de cita.
- **Administrador**: catalogo y precios (`POST/PUT /api/Servicio`), clientes y
  mascotas, supervision de las 3 clinicas, citas filtrables por clinica y
  veterinario, guardias 24/7, historial de facturas con emision y reimpresion.
- **Recepcion**: agenda, edita y cancela citas en las 3 clinicas; registra
  clientes y mascotas; atiende la bandeja de WhatsApp; emite facturas.
- **Veterinario**: ve su nombre y clinica, unicamente sus citas
  (`GET /api/Citas/MisCitas`), crea expedientes y agrega enmiendas sin poder
  modificar ni borrar el registro clinico original.
- **Facturacion**: folio, sucursal, cliente, mascota, veterinario, detalle,
  subtotal, IVA 15% y total en cordobas; modal imprimible con `window.print()`
  y CSS `@media print` que oculta el resto de la interfaz.

## Levantar todo con Docker (recomendado para QA)

Requisitos: Docker Desktop.

```powershell
copy .env.example .env
docker compose up --build
```

- Frontend: http://localhost:8080
- API: http://localhost:8081
- Health check: http://localhost:8081/health
- SQL Server: `localhost,14330` (usuario `sa`, contrasena en `.env`)

Para borrar la base y empezar de cero: `docker compose down -v`.

## Levantar en local (sin Docker)

Requisitos: .NET 10 SDK, Node 24 y SQL Server.

```powershell
# 1. Crear/cargar la base (ajusta -Server si tu instancia tiene otro nombre)
.\scripts\init-db.ps1 -Server ".\SQLEXPRESS" -WindowsAuth

# Para QA limpio, borra y vuelve a cargar todo (12 veterinarios y 63 guardias)
.\scripts\reset-db.ps1 -WindowsAuth -Force

# 2. API (usa la cadena de appsettings.json)
dotnet run --project PRESENTATION\PRESENTATION.csproj

# 3. Frontend, en otra terminal
cd Frontend
copy .env.example .env
npm install
npm run dev
```

Frontend: http://localhost:5173

> Si tu instancia de SQL Server no se llama `.\SQLEXPRESS`, cambia la cadena
> `ConnectionStrings:default` en `PRESENTATION/appsettings.json` o define la
> variable `ConnectionStrings__default`.

> Guia detallada para instalar en otra PC:
> [GUIA-ABRIR-EN-OTRA-PC.md](GUIA-ABRIR-EN-OTRA-PC.md)
>
> Guia paso a paso con dos terminales, reset, LAN y Docker:
> [docs/GUIA-EJECUCION-VSCODE.md](docs/GUIA-EJECUCION-VSCODE.md)

## Roles y credenciales de prueba

Todas las cuentas usan bcrypt. El login es `POST /api/Auth/Login` con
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

## API principal

| Metodo | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| GET | `/health` | Publico | Estado de la API y de SQL Server |
| POST | `/api/Auth/Login` | Publico | Devuelve JWT con rol, sucursal y `ID_VETERINARIO` |
| GET | `/api/Sucursal` | Publico | Catalogo de las 3 clinicas |
| GET | `/api/Veterinario` | Publico | 12 perfiles con area, CV, foto y guardias |
| GET | `/api/TurnoGuardia` | Publico | Guardias 24/7 (filtro `idSucursal`) |
| GET | `/api/Servicio` | Publico | Catalogo de servicios y precios |
| POST / PUT | `/api/Servicio` | Administrador | Crear o editar servicios y precios |
| GET | `/api/Cliente` | Admin/Recepcion/Vet | Listado de clientes |
| POST | `/api/Cliente/NuevoCliente` | Admin/Recepcion | Registrar cliente |
| GET | `/api/Paciente` | Admin/Recepcion/Vet | Listado de mascotas |
| POST | `/api/Paciente/NuevaCita` | Admin/Recepcion | Registrar mascota |
| GET | `/api/Citas` | Admin/Recepcion/Vet | Agenda; el veterinario solo ve la propia |
| GET | `/api/Citas/MisCitas` | Veterinario | Agenda personal aislada |
| POST | `/api/Citas/NuevaCita` | Admin/Recepcion | Agendar cita |
| PUT / DELETE | `/api/Citas/{id}` | Admin/Recepcion | Editar o cancelar cita |
| POST | `/api/Citas/ReservaPublica` | Publico | Cliente + mascota + cita transaccional |
| GET | `/api/Expediente` | Admin/Recepcion/Vet | Historial clinico |
| GET | `/api/Expediente/paciente/{id}` | Admin/Recepcion/Vet | Expedientes por mascota |
| POST | `/api/Expediente` | Admin/Veterinario | Crear expediente inmutable |
| GET | `/api/Enmienda` | Admin/Recepcion/Vet | Enmiendas |
| GET | `/api/Enmienda/expediente/{id}` | Admin/Recepcion/Vet | Enmiendas por expediente |
| POST | `/api/Enmienda` | Admin/Veterinario | Agregar enmienda anexa |
| GET | `/api/Factura` | Admin/Recepcion | Historial de facturas |
| GET | `/api/Factura/{id}` | Admin/Recepcion | Factura con detalle para imprimir |
| POST | `/api/Factura` | Admin/Recepcion | Emitir factura (409 si ya existe) |
| GET | `/api/MensajeSocial` | Admin/Recepcion | Bandeja de mensajes |
| POST | `/api/MensajeSocial/webhooks/whatsapp` | Publico | Webhook y simulador `AGENDAR` |

> El expediente y las enmiendas son inmutables: no existen rutas `PUT` ni
> `DELETE`; el intento responde `405`. La base tambien lo impide con triggers.

## Verificar que todo responde

Con la API arriba en `http://localhost:5000` y la base recien reseteada:

```powershell
.\scripts\smoke-test.ps1 -BaseUrl "http://localhost:5000"
```

El smoke test de Fase 4 valida health, login de los 6 roles, claims del JWT,
catalogos publicos, 12 veterinarios (4 por clinica), cobertura 24/7, RBAC,
aislamiento de citas por veterinario, cambio de precios, emision y consulta de
facturas con IVA, bloqueo de doble facturacion, inmutabilidad del expediente,
enmiendas, webhook de WhatsApp y reserva publica. Debe terminar con
`0` verificaciones fallidas.

## APK Android (misma Wi-Fi)

El APK ya compilado esta en `release\SaludAnimal.apk` y tambien en el
Escritorio. Es una app Android que muestra la misma interfaz React y consume la
misma API; no guarda una base de datos aparte.

- Servidor inicial compilado: `http://10.38.63.212:5000/api`.
- Si la IP de la PC cambia, dentro de la app se abre el boton **Servidor** y se
  escribe la nueva direccion. No hace falta recompilar.
- La API debe arrancar escuchando en toda la red, no solo en localhost:

  ```powershell
  $env:ASPNETCORE_URLS = "http://0.0.0.0:5000"
  dotnet run --project PRESENTATION\PRESENTATION.csproj --no-launch-profile
  ```

- Permitir TCP 5000 en el firewall de Windows para la red privada.
- El telefono y la PC deben estar en la misma Wi-Fi.

Guia completa de instalacion, firewall, selector de servidor, compilacion y
problemas comunes:
[docs/EQUIPO/APK-ANDROID.md](docs/EQUIPO/APK-ANDROID.md).

## Documentacion

- [Resumen de cambios Fases 1-4](docs/RESUMEN-CAMBIOS-4-FASES.md)
- [Guia de ejecucion local en VS Code](docs/GUIA-EJECUCION-VSCODE.md)
- [Guia de defensa para 6 integrantes](docs/GUIA-DEFENSA-EQUIPO-6.md)
- [Infraestructura y despliegue](docs/INFRAESTRUCTURA.md)
- [Base de datos](database/README.md)
- [Backlog y trazabilidad Fase 4](docs/EQUIPO/BACKLOG-RF-RNF.md)
- [APK Android](docs/EQUIPO/APK-ANDROID.md)
- [Avance de Yeskel y acuerdos del equipo](docs/EQUIPO/AVANCE-YESKEL.md)

## Estado

Fase 4 cerrada funcionalmente. La API expone endpoints REST bajo `/api/*` y el
frontend consume `VITE_API_URL`. El health check `/health` valida tambien la
conexion a la base. Pendientes no bloqueantes: pruebas de carga (RNF-01),
monitoreo de disponibilidad (RNF-02), HTTPS/HSTS fuera de local (RNF-03),
pruebas unitarias (RNF-05) y el aviso `tar` de desarrollo que arrastra
`@capacitor/cli` (requiere un cambio mayor para resolverse).
