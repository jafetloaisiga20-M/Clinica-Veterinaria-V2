# Guia de ejecucion local en VS Code

> **Proyecto:** Clinica Veterinaria Salud Animal
> **Objetivo:** levantar la base, la API .NET y el frontend React desde Visual
> Studio Code usando **solo PowerShell** y **dos terminales divididas**.
> **Fecha:** 05/12/2026

## 1. Ruta correcta del proyecto

La carpeta raiz del proyecto es:

```text
C:\Users\Jafet González\OneDrive\Desktop\Clinica-Veterinaria-V2-infra-yeskel\Clinica-Veterinaria-V2-infra-yeskel
```

Abre **esa** carpeta en VS Code, no la carpeta `Frontend` ni una carpeta
superior. En VS Code:

1. `File > Open Folder...`
2. Selecciona la ruta anterior.
3. Confirma que en el explorador se vean `PRESENTATION`, `Frontend`,
   `database`, `scripts` y `README.md`.

> Si el proyecto se movio, usa la ruta nueva. Todos los comandos de esta guia
> se ejecutan desde la raiz del proyecto, salvo cuando se indique `cd
> Frontend`.

## 2. Requisitos

| Herramienta | Version recomendada | Verificar con |
| --- | --- | --- |
| Windows | 10 u 11, 64 bits | `winver` |
| .NET SDK | 10.0 | `dotnet --version` |
| Node.js | 22 LTS o 24 | `node -v` |
| npm | Incluido con Node | `npm -v` |
| SQL Server | 2022 o superior (Express o Developer) | Servicio de SQL Server activo |
| sqlcmd | Incluido con SQL Server o Command Line Utilities | `sqlcmd -?` |
| VS Code | Version reciente | `code --version` |

Si `sqlcmd` no esta instalado, puedes usar SSMS para ejecutar los scripts en
orden o usar Docker (seccion 9).

## 3. Preparar las dos terminales

1. Abre VS Code en la raiz del proyecto.
2. Abre la terminal integrada: `Terminal > New Terminal` o `Ctrl + ñ`.
3. Verifica que el perfil sea **PowerShell**. En la esquina derecha de la
   terminal debe decir `powershell` o `pwsh`.
4. Si aparece `cmd`, cambia el perfil:
   - Flecha hacia abajo al lado del boton `+`.
   - `Select Default Profile`.
   - Elige **Windows PowerShell** o **PowerShell**.
   - Cierra la terminal y abre una nueva.
5. Divide la terminal: `Terminal > Split Terminal` o `Ctrl + Shift + 5`.
6. Tendras **Terminal 1** (izquierda) y **Terminal 2** (derecha). No uses CMD.

> Todos los comandos de esta guia son de PowerShell. No hace falta abrir una
> consola de CMD.

## 4. Terminal 1 - Base de datos y API

### 4.1 Ubicarse en la raiz

Si la terminal no abrio en la raiz:

```powershell
Set-Location "C:\Users\Jafet González\OneDrive\Desktop\Clinica-Veterinaria-V2-infra-yeskel\Clinica-Veterinaria-V2-infra-yeskel"
```

Comprueba que estas en el lugar correcto:

```powershell
Get-ChildItem
```

Deben aparecer `PRESENTATION`, `Frontend`, `database`, `scripts` y `README.md`.

### 4.2 Habilitar scripts de PowerShell (solo si hace falta)

Si al ejecutar un script aparece un error de "la ejecucion de scripts esta
deshabilitada", ejecuta esto **solo en esta terminal**:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Esto no cambia la politica global de Windows; solo la sesion actual.

### 4.3 Resetear la base antes de presentar

El reset **borra** la base `Veterinaria_SaludAnimal` y la vuelve a crear con
los datos de la Fase 4. Es el paso recomendado antes de una presentacion o
ronda de QA.

Primero detén la API si esta corriendo con `Ctrl + C`. Luego ejecuta:

```powershell
.\scripts\reset-db.ps1 -WindowsAuth -Force
```

El comando anterior usa la instancia `.\SQLEXPRESS` por defecto. Si tu
instancia es la predeterminada, usa:

```powershell
.\scripts\reset-db.ps1 -Server "." -WindowsAuth -Force
```

Si tu instancia tiene otro nombre:

```powershell
.\scripts\reset-db.ps1 -Server ".\MIINSTANCIA" -WindowsAuth -Force
```

Que hace:

- Elimina la base `Veterinaria_SaludAnimal`.
- Ejecuta `00_create_database.sql`, `01_schema.sql`,
  `02_stored_procedures.sql` y `03_seed.sql`.
- Deja 3 clinicas, 12 veterinarios, 63 bloques de guardia, 8 servicios, 14
  usuarios y 14 citas de ejemplo.
- Genera la semana de guardias a partir de la fecha del reset.

`-Force` evita la confirmacion. Si lo omites, el script pide escribir
`BORRAR`.

> **No ejecutes el reset con la API corriendo** y **nunca** lo apuntes a una
> base compartida o de produccion. Es destructivo.

Si es la primera vez y solo quieres crear/cargar la base sin borrarla:

```powershell
.\scripts\init-db.ps1 -WindowsAuth
```

### 4.4 Arrancar la API en el puerto 5000

```powershell
dotnet run --project PRESENTATION\PRESENTATION.csproj --urls http://localhost:5000
```

Espera a ver algo similar a:

```text
Now listening on: http://localhost:5000
Application started. Press Ctrl+C to shut down.
```

La API usa la cadena de `PRESENTATION/appsettings.json`, que por defecto apunta
a `.\SQLEXPRESS`. Si tu instancia es distinta, define la variable antes de
arrancar:

```powershell
$env:ConnectionStrings__default = "Server=.;Database=Veterinaria_SaludAnimal;Integrated Security=True;TrustServerCertificate=True"
dotnet run --project PRESENTATION\PRESENTATION.csproj --urls http://localhost:5000
```

No cierres esta terminal: la API debe quedar corriendo.

## 5. Terminal 2 - Frontend

### 5.1 Entrar a Frontend y crear el `.env`

```powershell
cd Frontend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

El archivo `Frontend/.env` debe contener:

```text
VITE_API_URL=http://localhost:5000/api
```

Si ya existia un `.env` con otra URL (por ejemplo, una IP LAN) y quieres
volver a local:

```powershell
Copy-Item .env.example .env -Force
```

### 5.2 Verificar la API antes de arrancar Vite

Puedes comprobar la API desde la misma Terminal 2:

```powershell
Invoke-RestMethod http://localhost:5000/health | ConvertTo-Json
```

Debe responder con estado correcto y la base en `ok`. Tambien puedes abrir
`http://localhost:5000/health` en el navegador.

### 5.3 Instalar dependencias y arrancar Vite

Primera vez (o si cambio `package.json`):

```powershell
npm install
```

Si prefieres una instalacion limpia y reproducible con `package-lock.json`:

```powershell
npm ci
```

Arranca el frontend:

```powershell
npm run dev
```

Espera a ver:

```text
Local:   http://localhost:5173/
```

Abre `http://localhost:5173` en el navegador.

## 6. Orden exacto recomendado

Para la presentacion:

1. **Terminal 1:** `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`
   (solo si hace falta).
2. **Terminal 1:** `.\scripts\reset-db.ps1 -WindowsAuth -Force`.
3. **Terminal 1:** `dotnet run --project PRESENTATION\PRESENTATION.csproj --urls http://localhost:5000`.
4. **Terminal 2:** `cd Frontend`.
5. **Terminal 2:** `if (-not (Test-Path .env)) { Copy-Item .env.example .env }`.
6. **Terminal 2:** `Invoke-RestMethod http://localhost:5000/health | ConvertTo-Json`.
7. **Terminal 2:** `npm install` (solo la primera vez) y `npm run dev`.
8. Navegador: `http://localhost:5173`.

Para el dia a dia, si la base ya esta cargada, omite el paso 2.

## 7. Iniciar sesion

Credenciales rapidas:

| Rol | Usuario | Contrasena |
| --- | --- | --- |
| Administrador | `admin` | `Admin123!` |
| Recepcion | `recepcion` | `Recepc123!` |
| Veterinario Central | `vet.maria` | `Maria2026!` |
| Veterinario Carretera Sur | `vet.luis` | `Luis2026!` |
| Veterinario Norte | `vet.elena` | `Elena2026!` |

La tabla completa de los 12 veterinarios, con sede, area y guardias, esta en
[README.md](../README.md#roles-y-credenciales-de-prueba) y en
[RESUMEN-CAMBIOS-4-FASES.md](RESUMEN-CAMBIOS-4-FASES.md#9-credenciales-de-prueba).

> **Importante:** la contrasena vigente de Recepcion es `Recepc123!`. Si el
> boton de cuenta demo del login autocompleta `Recep123!`, borra ese valor y
> escribe `Recepc123!` manualmente. El comentario del seed y ese boton quedaron
> desactualizados; el hash bcrypt y el login verificado usan `Recepc123!`.

## 8. Acceso desde otra PC o celular en la misma Wi-Fi

Esto sirve para mostrar el sistema desde otro equipo o usar el APK Android.
La PC y el telefono deben estar en la **misma red Wi-Fi** y no en una red de
invitados con aislamiento de clientes.

### 8.1 Obtener la IP local de la PC

En PowerShell:

```powershell
ipconfig
```

Busca la seccion de **Wi-Fi** o **Ethernet** y anota la **Direccion IPv4**.
Ejemplo: `192.168.1.50`.

Tambien puedes usar:

```powershell
Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' } |
  Select-Object InterfaceAlias, IPAddress
```

### 8.2 Arrancar la API para la red

Detén la API actual con `Ctrl + C` y vuelve a arrancarla escuchando en todas
las interfaces:

```powershell
$env:ASPNETCORE_URLS = "http://0.0.0.0:5000"
dotnet run --project PRESENTATION\PRESENTATION.csproj --no-launch-profile
```

Debe aparecer:

```text
Now listening on: http://0.0.0.0:5000
```

En la PC sigue funcionando `http://localhost:5000`; el `0.0.0.0` permite que
otro equipo entre por `http://IP-DE-LA-PC:5000`.

### 8.3 Configurar el frontend para LAN

Edita `Frontend/.env` y cambia la URL:

```text
VITE_API_URL=http://IP-DE-LA-PC:5000/api
```

Ejemplo:

```text
VITE_API_URL=http://192.168.1.50:5000/api
```

Reinicia Vite (`Ctrl + C` y `npm run dev`) para que tome el cambio. Vite ya
tiene `host: true` en `vite.config.js`, pero tambien puedes forzar la escucha
en todas las interfaces:

```powershell
npm run dev -- --host 0.0.0.0
```

### 8.4 Abrir el firewall de Windows

En una PowerShell **como administrador** (no en la terminal normal de VS Code):

```powershell
New-NetFirewallRule -DisplayName "Salud Animal API 5000" -Direction Inbound -Protocol TCP -LocalPort 5000 -Action Allow -Profile Private
New-NetFirewallRule -DisplayName "Salud Animal Frontend 5173" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow -Profile Private
```

Si Windows muestra el aviso "Permitir acceso", marca **Red privada**.

> El perfil **Public** no se abre por seguridad. Si la red de la clinica esta
> marcada como Publica, cambiala a Privada en `Configuracion > Red e Internet`.

### 8.5 Probar desde el otro equipo o telefono

Desde la otra PC o el navegador del telefono:

```text
Frontend: http://IP-DE-LA-PC:5173
API:      http://IP-DE-LA-PC:5000/health
```

Si usas el APK, abre el boton **Servidor** dentro de la app y configura:

```text
http://IP-DE-LA-PC:5000/api
```

La prueba de conexion del APK consulta `/health` y verifica que la base
responda.

### 8.6 CORS y puertos

- En local, la API permite `http://localhost:5173`.
- Para LAN, `Cors:AllowLanOrigins` esta en `true` y `Cors:LanPort` en `5173`
  dentro de `PRESENTATION/appsettings.json`.
- Si cambias el puerto del frontend, agrega el origen exacto en
  `Cors:AllowedOrigins` o ajusta `Cors:LanPort`.
- Si la API se arranca con `--urls http://localhost:5000`, el telefono **no**
  podra entrar. Para LAN usa `http://0.0.0.0:5000`.

## 9. Docker (opcional)

Docker es la forma mas rapida de QA si no quieres instalar SQL Server ni .NET.
El archivo existente de infraestructura es
[INFRAESTRUCTURA.md](INFRAESTRUCTURA.md); alli estan los detalles de despliegue
y respaldo. Esta seccion solo resume los comandos y puertos actuales.

### 9.1 Arrancar

Desde la raiz del proyecto:

```powershell
Copy-Item .env.example .env
# Edita .env y define una contrasena segura en MSSQL_SA_PASSWORD
docker compose up --build
```

No copies el `.env` de `Frontend`; Docker usa el `.env` de la **raiz**.

### 9.2 URLs y puertos

| Servicio | URL / puerto |
| --- | --- |
| Frontend | `http://localhost:8080` |
| API | `http://localhost:8081` |
| Health check | `http://localhost:8081/health` |
| SQL Server | `localhost,14330` (usuario `sa`, contrasena de `.env`) |

### 9.3 Detener y resetear

Detener sin borrar la base:

```powershell
docker compose down
```

Borrar la base y empezar de cero:

```powershell
docker compose down -v
docker compose up --build
```

En Docker no se ejecuta `scripts/reset-db.ps1`: el servicio `db-init` corre
los scripts de `database/` automaticamente.

### 9.4 Diferencias con local

- Docker usa **frontend 8080**, **API 8081** y **SQL 14330**.
- Local usa **frontend 5173** y **API 5000**.
- El frontend de Docker se sirve con nginx y consume `/api`; no tiene hot
  reload de Vite.
- El puerto **5098** de versiones anteriores no se usa en ninguno de los dos
  entornos.

## 10. Detener todo limpiamente

1. En **Terminal 2** (frontend), presiona `Ctrl + C`.
2. En **Terminal 1** (API), presiona `Ctrl + C`.
3. Si aparece una confirmacion, acepta (`Y` o `S`).
4. Verifica que los puertos quedaron libres:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 5000,5173 -ErrorAction SilentlyContinue
```

Si no devuelve nada, ambos servidores estan detenidos.

Si un puerto queda ocupado:

```powershell
$p = (Get-NetTCPConnection -State Listen -LocalPort 5000 -ErrorAction SilentlyContinue).OwningProcess
if ($p) { Stop-Process -Id $p -Force }

$p = (Get-NetTCPConnection -State Listen -LocalPort 5173 -ErrorAction SilentlyContinue).OwningProcess
if ($p) { Stop-Process -Id $p -Force }
```

## 11. Problemas comunes

| Sintoma | Causa probable | Solucion |
| --- | --- | --- |
| `dotnet` no se reconoce | Falta .NET 10 SDK o la terminal es vieja | Instala .NET 10, cierra y abre VS Code. |
| `npm` no se reconoce | Falta Node.js | Instala Node 22 LTS o 24 y reabre VS Code. |
| `sqlcmd` no se reconoce | Faltan las Command Line Utilities | Instala `sqlcmd`, usa SSMS o usa Docker. |
| El reset falla con "No se pudo eliminar la base" | La API sigue conectada | Detén la API con `Ctrl + C` y vuelve a intentar. |
| `/health` responde 503 | SQL Server apagado o instancia incorrecta | Inicia SQL Server y revisa `ConnectionStrings__default`. |
| La API no arranca | Puerto 5000 ocupado | Detén el proceso anterior o usa el comando de la seccion 10. |
| El navegador muestra `Failed to fetch` | API apagada o `.env` con URL incorrecta | Verifica `VITE_API_URL` y reinicia Vite. |
| Error de CORS | Origen no permitido | Usa `http://localhost:5173` o agrega el origen en `Cors:AllowedOrigins`. |
| Vite no arranca | Puerto 5173 ocupado | Detén el proceso anterior o cambia el puerto. |
| El telefono no conecta | Firewall, red de invitados o API en localhost | Abre TCP 5000/5173 en red privada y arranca la API en `0.0.0.0`. |
| El login de Recepcion falla | El boton demo usa `Recep123!` | Escribe manualmente `Recepc123!`. |
| El script de PowerShell esta bloqueado | Politica de ejecucion | `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`. |

## 12. Checklist antes de presentar

- [ ] SQL Server esta corriendo.
- [ ] `.\scripts\reset-db.ps1 -WindowsAuth -Force` termino sin errores.
- [ ] La API responde en `http://localhost:5000/health`.
- [ ] El frontend abre en `http://localhost:5173`.
- [ ] Se probo el login de `admin`, `recepcion` y al menos un veterinario.
- [ ] Se probo una reserva publica y una factura.
- [ ] Se probo el simulador de WhatsApp.
- [ ] Se probo el expediente y una enmienda con un veterinario.
- [ ] Se restauro el precio original si se cambio durante un ensayo.
- [ ] Las dos terminales quedan visibles y sin errores en rojo.
- [ ] Se tiene a mano la tabla de credenciales del README.
