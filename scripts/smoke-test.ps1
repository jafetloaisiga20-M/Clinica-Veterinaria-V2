#Requires -Version 5.1
<#
.SYNOPSIS
    Smoke test de la Fase 4: catalogo publico, RBAC, aislamiento de
    veterinarios, precios, facturacion, expediente inmutable y WhatsApp.
.DESCRIPTION
    Verifica que la API y la base de datos respondan. Hace login con admin,
    recepcion y cuatro veterinarios (Central, Carretera Sur y Norte), comprueba
    que cada veterinario solo vea sus propias citas y recorre los flujos clave
    de la Fase 4. Sale con codigo 1 si alguna verificacion falla.

    Se recomienda ejecutarlo despues de scripts/reset-db.ps1 para partir de
    los datos de ejemplo limpios (12 veterinarios, 4 por clinica y 63 guardias).
.EXAMPLE
    .\scripts\smoke-test.ps1 -BaseUrl "http://localhost:5000"
.EXAMPLE
    .\scripts\smoke-test.ps1 -BaseUrl "http://localhost:8081"
#>
[CmdletBinding()]
param(
    [string]$BaseUrl = "http://localhost:8081"
)

$ErrorActionPreference = "Stop"
$BaseUrl = $BaseUrl.TrimEnd("/")
$script:passed = 0
$script:failed = 0

function Write-Pass {
    param([string]$Name, [string]$Detail = "")
    $script:passed++
    if ($Detail) {
        Write-Host "[OK]   $Name -> $Detail" -ForegroundColor Green
    }
    else {
        Write-Host "[OK]   $Name" -ForegroundColor Green
    }
}

function Write-Fail {
    param([string]$Name, [string]$Detail = "")
    $script:failed++
    Write-Host "[FAIL] $Name -> $Detail" -ForegroundColor Red
}

function Test-Check {
    param(
        [bool]$Condition,
        [string]$Name,
        [string]$Detail = ""
    )
    if ($Condition) { Write-Pass -Name $Name -Detail $Detail }
    else { Write-Fail -Name $Name -Detail $Detail }
}

function Invoke-Api {
    param(
        [Parameter(Mandatory = $true)][string]$Method,
        [Parameter(Mandatory = $true)][string]$Path,
        $Body = $null,
        [string]$Token = $null,
        [int]$TimeoutSec = 30
    )

    $uri = "$BaseUrl$Path"
    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }

    $params = @{
        Uri             = $uri
        Method          = $Method
        Headers         = $headers
        UseBasicParsing = $true
        TimeoutSec      = $TimeoutSec
    }

    if ($null -ne $Body) {
        $params["ContentType"] = "application/json"
        $params["Body"] = if ($Body -is [string]) {
            $Body
        }
        else {
            $Body | ConvertTo-Json -Depth 10 -Compress
        }
    }

    try {
        $response = Invoke-WebRequest @params
        $content = $response.Content
        $json = $null
        if ($content) {
            try { $json = $content | ConvertFrom-Json } catch { }
        }
        return [pscustomobject]@{
            Status  = [int]$response.StatusCode
            Content = $content
            Json    = $json
        }
    }
    catch {
        $status = 0
        $content = $_.Exception.Message
        $response = $_.Exception.Response

        if ($null -ne $response) {
            try { $status = [int]$response.StatusCode } catch { }

            try {
                if ($response -is [System.Net.HttpWebResponse]) {
                    $stream = $response.GetResponseStream()
                    if ($stream) {
                        $reader = New-Object System.IO.StreamReader($stream)
                        $content = $reader.ReadToEnd()
                        $reader.Close()
                    }
                }
                elseif ($null -ne $response.Content) {
                    $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
                }
            }
            catch { }
        }

        $json = $null
        if ($content) {
            try { $json = $content | ConvertFrom-Json } catch { }
        }

        return [pscustomobject]@{
            Status  = $status
            Content = $content
            Json    = $json
        }
    }
}

function Login-Api {
    param([string]$User, [string]$Pass)
    return Invoke-Api -Method Post -Path "/api/Auth/Login" -Body @{
        Username = $User
        Password = $Pass
    }
}

function Get-JwtClaims {
    param([string]$Jwt)
    if (-not $Jwt) { return $null }

    try {
        $parts = $Jwt.Split('.')
        if ($parts.Count -lt 2) { return $null }

        $payload = $parts[1].Replace('-', '+').Replace('_', '/')
        switch ($payload.Length % 4) {
            2 { $payload += '==' }
            3 { $payload += '=' }
        }

        $bytes = [Convert]::FromBase64String($payload)
        $json = [Text.Encoding]::UTF8.GetString($bytes)
        return $json | ConvertFrom-Json
    }
    catch {
        return $null
    }
}

function Convert-ToDate {
    param($Value)
    if ($Value -is [datetime]) { return $Value }
    if ($null -eq $Value) { return [datetime]::MinValue }

    try {
        return [datetime]::Parse(
            [string]$Value,
            [Globalization.CultureInfo]::InvariantCulture)
    }
    catch {
        return [datetime]::MinValue
    }
}

function Get-TimeText {
    param($Value)
    if ($Value -is [datetime]) { return $Value.ToString("HH:mm:ss") }

    $text = [string]$Value
    if ($text -match '(\d{1,2}):(\d{2})') {
        return ('{0:D2}:{1}' -f [int]$Matches[1], $Matches[2])
    }
    return $text
}

function Format-ApiDate {
    param([datetime]$Date)
    return $Date.ToString("yyyy-MM-ddTHH:mm:ss")
}

Write-Host ""
Write-Host ">> Smoke test Fase 4 en $BaseUrl" -ForegroundColor Cyan
Write-Host ""

# ------------------------------------------------------------------
# 1. Health
# ------------------------------------------------------------------
$health = Invoke-Api -Method Get -Path "/health"
Test-Check `
    ($health.Status -eq 200 -and $health.Json.status -eq "ok" -and $health.Json.database -eq "ok") `
    "Health + base de datos" `
    "HTTP $($health.Status)"

# ------------------------------------------------------------------
# 2. Login de los roles y claims del JWT
# ------------------------------------------------------------------
$accounts = @(
    @{ Key = "admin";     User = "admin";      Pass = "Admin123!";   Label = "Administrador" },
    @{ Key = "recepcion"; User = "recepcion";  Pass = "Recepc123!";  Label = "Recepcion" },
    @{ Key = "maria";     User = "vet.maria";  Pass = "Maria2026!";  Label = "Veterinaria Central" },
    @{ Key = "carlos";    User = "vet.carlos"; Pass = "Carlos2026!"; Label = "Veterinario Central" },
    @{ Key = "luis";      User = "vet.luis";   Pass = "Luis2026!";   Label = "Veterinario Carretera Sur" },
    @{ Key = "elena";     User = "vet.elena";  Pass = "Elena2026!";  Label = "Veterinaria Norte" }
)

$tokens = @{}
$vetIds = @{}

foreach ($account in $accounts) {
    $login = Login-Api -User $account.User -Pass $account.Pass
    $ok = $login.Status -eq 200 -and -not [string]::IsNullOrWhiteSpace([string]$login.Json.token)
    if ($ok) {
        $tokens[$account.Key] = [string]$login.Json.token
    }
    Test-Check $ok "Login $($account.User) ($($account.Label))" "HTTP $($login.Status)"
}

foreach ($key in @("maria", "carlos", "luis", "elena")) {
    if (-not $tokens.ContainsKey($key)) { continue }

    $claims = Get-JwtClaims -Jwt $tokens[$key]
    $vetId = 0
    if ($null -ne $claims -and $null -ne $claims.ID_VETERINARIO) {
        $vetId = [int]$claims.ID_VETERINARIO
    }
    $vetIds[$key] = $vetId
    Test-Check ($vetId -gt 0) "JWT $key incluye ID_VETERINARIO" "ID $vetId"
}

# ------------------------------------------------------------------
# 3. Catalogos publicos: sucursales, 12 veterinarios, servicios y 24/7
# ------------------------------------------------------------------
$sucursalesResponse = Invoke-Api -Method Get -Path "/api/Sucursal"
$sucursales = @($sucursalesResponse.Json)
Test-Check `
    ($sucursalesResponse.Status -eq 200 -and $sucursales.Count -ge 3) `
    "Catalogo publico de sucursales" `
    "$($sucursales.Count) clinicas"

$sucursalCentral = $sucursales | Where-Object { $_.NOMBRE_SUCURSAL -like "*Central*" } | Select-Object -First 1
$sucursalSur = $sucursales | Where-Object { $_.NOMBRE_SUCURSAL -like "*Carretera Sur*" } | Select-Object -First 1
$sucursalNorte = $sucursales | Where-Object { $_.NOMBRE_SUCURSAL -like "*Norte*" } | Select-Object -First 1
Test-Check `
    ($null -ne $sucursalCentral -and $null -ne $sucursalSur -and $null -ne $sucursalNorte) `
    "Sucursales Central, Carretera Sur y Norte" `
    "IDs $($sucursalCentral.ID_SUCURSAL)/$($sucursalSur.ID_SUCURSAL)/$($sucursalNorte.ID_SUCURSAL)"

$veterinariosResponse = Invoke-Api -Method Get -Path "/api/Veterinario"
$veterinarios = @($veterinariosResponse.Json)
Test-Check `
    ($veterinariosResponse.Status -eq 200 -and $veterinarios.Count -eq 12) `
    "Catalogo publico con 12 veterinarios" `
    "$($veterinarios.Count) perfiles"

$porSucursal = @($veterinarios | Group-Object { [int]$_.ID_SUCURSAL })
$cuatroPorClinica = $porSucursal.Count -eq 3 -and @($porSucursal | Where-Object { $_.Count -ne 4 }).Count -eq 0
Test-Check `
    $cuatroPorClinica `
    "Distribucion 4 veterinarios por clinica" `
    (($porSucursal | ForEach-Object { "$($_.Name):$($_.Count)" }) -join ", ")

$perfilesCompletos = @($veterinarios | Where-Object {
    -not [string]::IsNullOrWhiteSpace([string]$_.AREA) -and
    -not [string]::IsNullOrWhiteSpace([string]$_.ESPECIALIDAD) -and
    -not [string]::IsNullOrWhiteSpace([string]$_.CV_DESCRIPCION) -and
    -not [string]::IsNullOrWhiteSpace([string]$_.TELEFONO)
}).Count
Test-Check `
    ($perfilesCompletos -eq 12) `
    "Perfiles con area, especialidad, CV y telefono" `
    "$perfilesCompletos/12"

$conGuardias = @($veterinarios | Where-Object { @($_.TURNOS).Count -gt 0 }).Count
Test-Check `
    ($conGuardias -eq 12) `
    "Perfiles publicos con guardias embebidas" `
    "$conGuardias/12"

$serviciosResponse = Invoke-Api -Method Get -Path "/api/Servicio"
$servicios = @($serviciosResponse.Json)
$serviciosActivos = @($servicios | Where-Object { $_.ESTADO -eq "Activo" })
Test-Check `
    ($serviciosResponse.Status -eq 200 -and $serviciosActivos.Count -ge 7) `
    "Catalogo publico de servicios activos" `
    "$($serviciosActivos.Count) servicios"

$servicioConsulta = $servicios | Where-Object { $_.NOMBRE_SERVICIO -eq "Consulta general" } | Select-Object -First 1
if ($null -eq $servicioConsulta) {
    $servicioConsulta = $serviciosActivos | Select-Object -First 1
}
Test-Check ($null -ne $servicioConsulta) "Servicio de consulta disponible" "ID $($servicioConsulta.ID_SERVICIO)"

$turnosResponse = Invoke-Api -Method Get -Path "/api/TurnoGuardia"
$turnos = @($turnosResponse.Json)
Test-Check `
    ($turnosResponse.Status -eq 200 -and $turnos.Count -ge 63) `
    "Guardias 24/7 registradas" `
    "$($turnos.Count) bloques"

$fechasTurno = @($turnos | ForEach-Object { (Convert-ToDate $_.FECHA).Date } | Sort-Object -Unique)
$inicioCobertura = if ($fechasTurno.Count -gt 0) { $fechasTurno[0] } else { (Get-Date).Date }
$faltantes = @()

foreach ($sucursal in $sucursales) {
    for ($dia = 0; $dia -lt 7; $dia++) {
        $fecha = $inicioCobertura.AddDays($dia)
        foreach ($bloque in @("00:00", "08:00", "16:00")) {
            $coincidencias = @($turnos | Where-Object {
                (Convert-ToDate $_.FECHA).Date -eq $fecha -and
                [int]$_.ID_SUCURSAL -eq [int]$sucursal.ID_SUCURSAL -and
                (Get-TimeText $_.HORA_INICIO).StartsWith($bloque)
            })
            if ($coincidencias.Count -eq 0) {
                $faltantes += "$($sucursal.NOMBRE_SUCURSAL) $($fecha.ToString('yyyy-MM-dd')) $bloque"
            }
        }
    }
}

Test-Check `
    ($faltantes.Count -eq 0) `
    "Cobertura 24/7: 3 clinicas x 7 dias x 3 bloques de 8 horas" `
    $(if ($faltantes.Count -eq 0) { "desde $($inicioCobertura.ToString('yyyy-MM-dd'))" } else { $faltantes -join "; " })

# ------------------------------------------------------------------
# 4. RBAC: recepcion, administrador y veterinario
# ------------------------------------------------------------------
$recepcionEndpoints = @(
    @{ Name = "Clientes";       Path = "/api/Cliente" },
    @{ Name = "Pacientes";      Path = "/api/Paciente" },
    @{ Name = "Citas";          Path = "/api/Citas" },
    @{ Name = "Facturas";       Path = "/api/Factura" },
    @{ Name = "Mensajes";       Path = "/api/MensajeSocial" }
)

foreach ($endpoint in $recepcionEndpoints) {
    $r = Invoke-Api -Method Get -Path $endpoint.Path -Token $tokens["recepcion"]
    Test-Check ($r.Status -eq 200) "Recepcion GET $($endpoint.Path)" "HTTP $($r.Status)"
}

$r = Invoke-Api -Method Post -Path "/api/Servicio" -Token $tokens["recepcion"] -Body @{
    NOMBRE_SERVICIO = "QA sin permiso"
    PRECIO = 1
}
Test-Check ($r.Status -eq 403) "Recepcion no puede crear servicios (403)" "HTTP $($r.Status)"

$r = Invoke-Api -Method Put -Path "/api/Servicio" -Token $tokens["recepcion"] -Body @{
    ID_SERVICIO = 1
    NOMBRE_SERVICIO = "QA sin permiso"
    PRECIO = 1
}
Test-Check ($r.Status -eq 403) "Recepcion no puede cambiar precios (403)" "HTTP $($r.Status)"

$r = Invoke-Api -Method Get -Path "/api/Factura" -Token $tokens["maria"]
Test-Check ($r.Status -eq 403) "Veterinario no puede ver facturacion (403)" "HTTP $($r.Status)"

$r = Invoke-Api -Method Get -Path "/api/MensajeSocial" -Token $tokens["maria"]
Test-Check ($r.Status -eq 403) "Veterinario no puede ver mensajes sociales (403)" "HTTP $($r.Status)"

$r = Invoke-Api -Method Post -Path "/api/Citas/NuevaCita" -Token $tokens["maria"] -Body @{}
Test-Check ($r.Status -eq 403) "Veterinario no puede agendar citas (403)" "HTTP $($r.Status)"

$r = Invoke-Api -Method Post -Path "/api/Expediente" -Token $tokens["recepcion"] -Body @{}
Test-Check ($r.Status -eq 403) "Recepcion no puede crear expedientes (403)" "HTTP $($r.Status)"

# ------------------------------------------------------------------
# 5. Aislamiento: cada veterinario solo ve sus propias citas
# ------------------------------------------------------------------
foreach ($key in @("maria", "carlos", "luis", "elena")) {
    if (-not $tokens.ContainsKey($key)) { continue }

    $propioId = [int]$vetIds[$key]
    $misCitas = Invoke-Api -Method Get -Path "/api/Citas/MisCitas" -Token $tokens[$key]
    $listaMisCitas = @($misCitas.Json)
    $ajenas = @($listaMisCitas | Where-Object { [int]$_.ID_VETERINARIO -ne $propioId }).Count

    Test-Check `
        ($misCitas.Status -eq 200 -and $listaMisCitas.Count -gt 0 -and $ajenas -eq 0) `
        "MisCitas $key solo muestra sus citas" `
        "$($listaMisCitas.Count) citas, $ajenas ajenas"

    $otroId = if ($propioId -eq 1) { 2 } else { 1 }
    $filtradas = Invoke-Api -Method Get -Path "/api/Citas?idVeterinario=$otroId" -Token $tokens[$key]
    $listaFiltradas = @($filtradas.Json)
    $ajenasFiltro = @($listaFiltradas | Where-Object { [int]$_.ID_VETERINARIO -ne $propioId }).Count

    Test-Check `
        ($filtradas.Status -eq 200 -and $ajenasFiltro -eq 0) `
        "GET /api/Citas ignora el filtro ajeno para $key" `
        "$($listaFiltradas.Count) citas, $ajenasFiltro ajenas"
}

if ($tokens.ContainsKey("maria") -and $vetIds["maria"] -gt 0) {
    $misMaria = @((Invoke-Api -Method Get -Path "/api/Citas/MisCitas" -Token $tokens["maria"]).Json)
    $todasMaria = @((Invoke-Api -Method Get -Path "/api/Citas" -Token $tokens["maria"]).Json)
    Test-Check `
        ($misMaria.Count -eq $todasMaria.Count) `
        "MisCitas y Citas coinciden para vet.maria" `
        "$($misMaria.Count) vs $($todasMaria.Count)"
}

# ------------------------------------------------------------------
# 6. Administrador: cambio de precio y restauracion
# ------------------------------------------------------------------
$catalogoAdmin = Invoke-Api -Method Get -Path "/api/Servicio" -Token $tokens["admin"]
$servicioObjetivo = @($catalogoAdmin.Json) | Where-Object {
    $_.NOMBRE_SERVICIO -eq "Consulta general"
} | Select-Object -First 1

if ($null -eq $servicioObjetivo) {
    $servicioObjetivo = @($catalogoAdmin.Json) | Select-Object -First 1
}

if ($null -ne $servicioObjetivo) {
    $precioOriginal = [decimal]$servicioObjetivo.PRECIO
    $precioNuevo = [decimal]($precioOriginal + 1)
    $servicioBody = @{
        ID_SERVICIO             = [int]$servicioObjetivo.ID_SERVICIO
        NOMBRE_SERVICIO         = [string]$servicioObjetivo.NOMBRE_SERVICIO
        CATEGORIA               = [string]$servicioObjetivo.CATEGORIA
        DESCRIPCION_DE_SERVICIO = [string]$servicioObjetivo.DESCRIPCION_DE_SERVICIO
        PRECIO                  = $precioNuevo
        ESTADO                  = [string]$servicioObjetivo.ESTADO
    }

    $cambio = Invoke-Api -Method Put -Path "/api/Servicio" -Token $tokens["admin"] -Body $servicioBody
    Test-Check ($cambio.Status -eq 200) "Administrador cambia el precio del servicio" "HTTP $($cambio.Status)"

    $verificacion = Invoke-Api -Method Get -Path "/api/Servicio"
    $servicioActualizado = @($verificacion.Json) | Where-Object {
        [int]$_.ID_SERVICIO -eq [int]$servicioObjetivo.ID_SERVICIO
    } | Select-Object -First 1
    Test-Check `
        ($null -ne $servicioActualizado -and [decimal]$servicioActualizado.PRECIO -eq $precioNuevo) `
        "Precio actualizado visible en el catalogo" `
        "C$ $($servicioActualizado.PRECIO)"

    $servicioBody.PRECIO = $precioOriginal
    $restauracion = Invoke-Api -Method Put -Path "/api/Servicio" -Token $tokens["admin"] -Body $servicioBody
    Test-Check ($restauracion.Status -eq 200) "Administrador restaura el precio original" "HTTP $($restauracion.Status)"

    $verificacionFinal = Invoke-Api -Method Get -Path "/api/Servicio"
    $servicioRestaurado = @($verificacionFinal.Json) | Where-Object {
        [int]$_.ID_SERVICIO -eq [int]$servicioObjetivo.ID_SERVICIO
    } | Select-Object -First 1
    Test-Check `
        ($null -ne $servicioRestaurado -and [decimal]$servicioRestaurado.PRECIO -eq $precioOriginal) `
        "Precio original restaurado" `
        "C$ $($servicioRestaurado.PRECIO)"
}

# ------------------------------------------------------------------
# 7. Facturacion: emitir, consultar, imprimir y bloquear duplicados
# ------------------------------------------------------------------
$citasResponse = Invoke-Api -Method Get -Path "/api/Citas" -Token $tokens["admin"]
$citas = @($citasResponse.Json)

$facturasResponse = Invoke-Api -Method Get -Path "/api/Factura" -Token $tokens["admin"]
$facturas = @($facturasResponse.Json)
$citasFacturadas = @($facturas | ForEach-Object { [int]$_.ID_CITA })

$citaFacturable = $citas | Where-Object {
    $_.ESTADO_CITA -ne "Cancelada" -and
    $citasFacturadas -notcontains [int]$_.ID_CITAS
} | Select-Object -First 1

if ($null -ne $citaFacturable) {
    $facturaBody = @{
        ID_CITA     = [int]$citaFacturable.ID_CITAS
        METODO_PAGO = "Efectivo"
    }

    $emision = Invoke-Api -Method Post -Path "/api/Factura" -Token $tokens["admin"] -Body $facturaBody
    Test-Check `
        ($emision.Status -eq 201 -and [int]$emision.Json.ID_FACTURA -gt 0) `
        "Emitir factura de una cita" `
        "Factura $($emision.Json.NUMERO_FACTURA), cita $($citaFacturable.ID_CITAS)"

    if ($emision.Status -eq 201) {
        $facturaId = [int]$emision.Json.ID_FACTURA
        $subtotal = [decimal]$emision.Json.SUBTOTAL
        $impuestos = [decimal]$emision.Json.IMPUESTOS
        $total = [decimal]$emision.Json.TOTAL_PAGAR
        $ivaEsperado = [math]::Round([double]$subtotal * 0.15, 2)

        Test-Check `
            ([math]::Abs([double]$impuestos - $ivaEsperado) -lt 0.01 -and
             [math]::Abs([double]$total - [double]($subtotal + $impuestos)) -lt 0.01) `
            "Factura con IVA 15% y total correcto" `
            "Subtotal C$ $subtotal + IVA C$ $impuestos = C$ $total"

        $detalle = Invoke-Api -Method Get -Path "/api/Factura/$facturaId" -Token $tokens["recepcion"]
        $detalleOk = $detalle.Status -eq 200 -and
            -not [string]::IsNullOrWhiteSpace([string]$detalle.Json.NOMBRE_SUCURSAL) -and
            -not [string]::IsNullOrWhiteSpace([string]$detalle.Json.NOMBRE_CLIENTE) -and
            -not [string]::IsNullOrWhiteSpace([string]$detalle.Json.NOMBRE_PACIENTE) -and
            -not [string]::IsNullOrWhiteSpace([string]$detalle.Json.NOMBRE_VETERINARIO) -and
            @($detalle.Json.DETALLES).Count -ge 1 -and
            [decimal]$detalle.Json.IVA_PORCENTAJE -eq 15
        Test-Check `
            $detalleOk `
            "Recepcion consulta la factura con datos para imprimir" `
            "HTTP $($detalle.Status), $(@($detalle.Json.DETALLES).Count) detalle(s)"

        $duplicado = Invoke-Api -Method Post -Path "/api/Factura" -Token $tokens["recepcion"] -Body $facturaBody
        Test-Check ($duplicado.Status -eq 409) "Doble facturacion bloqueada (409)" "HTTP $($duplicado.Status)"

        $historial = Invoke-Api -Method Get -Path "/api/Factura" -Token $tokens["recepcion"]
        $facturaEnHistorial = @($historial.Json) | Where-Object {
            [int]$_.ID_FACTURA -eq $facturaId
        } | Select-Object -First 1
        Test-Check `
            ($historial.Status -eq 200 -and $null -ne $facturaEnHistorial) `
            "Historial de facturas incluye la factura emitida" `
            "Factura $facturaId"
    }
}
else {
    Write-Fail "Emitir factura de una cita" "No hay citas disponibles sin factura"
}

# ------------------------------------------------------------------
# 8. Expediente inmutable y enmiendas
# ------------------------------------------------------------------
$expedientesResponse = Invoke-Api -Method Get -Path "/api/Expediente" -Token $tokens["admin"]
$expedientes = @($expedientesResponse.Json)
$citasConExpediente = @($expedientes | ForEach-Object { [int]$_.ID_CITAS })

$citaClinica = $citas | Where-Object {
    [int]$_.ID_VETERINARIO -eq [int]$vetIds["maria"] -and
    $_.ESTADO_CITA -ne "Cancelada" -and
    $citasConExpediente -notcontains [int]$_.ID_CITAS
} | Select-Object -First 1

if ($null -eq $citaClinica) {
    $citaClinica = $citas | Where-Object {
        $_.ESTADO_CITA -ne "Cancelada" -and
        $citasConExpediente -notcontains [int]$_.ID_CITAS
    } | Select-Object -First 1
}

if ($null -ne $citaClinica) {
    $diagnosticoOriginal = "Paciente sano - diagnostico QA"
    $expedienteBody = @{
        ID_PACIENTE    = [int]$citaClinica.ID_PACIENTE
        ID_CITAS       = [int]$citaClinica.ID_CITAS
        MOTIVO_VISITA  = "Control general QA"
        SINTOMAS       = "Sin sintomas relevantes"
        DIAGNOSTICO    = $diagnosticoOriginal
        TRATAMIENTOS   = "Observacion y control en 6 meses"
        RECETA_MEDICA  = "Sin medicamentos"
        FECHA_REGISTRO = Format-ApiDate (Get-Date)
    }

    $creacion = Invoke-Api -Method Post -Path "/api/Expediente" -Token $tokens["maria"] -Body $expedienteBody
    Test-Check ($creacion.Status -eq 201) "Veterinario crea expediente clinico" "HTTP $($creacion.Status)"

    $expedientes2 = @((Invoke-Api -Method Get -Path "/api/Expediente" -Token $tokens["admin"]).Json)
    $expedienteCreado = $expedientes2 | Where-Object {
        [int]$_.ID_CITAS -eq [int]$citaClinica.ID_CITAS
    } | Select-Object -First 1

    Test-Check `
        ($null -ne $expedienteCreado -and $expedienteCreado.DIAGNOSTICO -eq $diagnosticoOriginal) `
        "Expediente consultable por cita" `
        "Expediente $($expedienteCreado.ID_EXPEDIENTE)"

    if ($null -ne $expedienteCreado) {
        $expedienteId = [int]$expedienteCreado.ID_EXPEDIENTE

        $putExpediente = Invoke-Api -Method Put -Path "/api/Expediente" -Token $tokens["admin"] -Body $expedienteBody
        $deleteExpediente = Invoke-Api -Method Delete -Path "/api/Expediente" -Token $tokens["admin"]
        Test-Check `
            ($putExpediente.Status -eq 405 -and $deleteExpediente.Status -eq 405) `
            "Expediente rechaza UPDATE y DELETE (405)" `
            "PUT $($putExpediente.Status) / DELETE $($deleteExpediente.Status)"

        $notaEnmienda = "Enmienda QA: se confirma el control"
        $enmiendaBody = @{
            ID_EXPEDIENTE  = $expedienteId
            ID_VETERINARIO = [int]$vetIds["maria"]
            NOTA_ADICIONAL = $notaEnmienda
            FECHA_ENMIENDA = Format-ApiDate (Get-Date)
        }

        $enmienda = Invoke-Api -Method Post -Path "/api/Enmienda" -Token $tokens["maria"] -Body $enmiendaBody
        Test-Check ($enmienda.Status -eq 201) "Veterinario agrega enmienda" "HTTP $($enmienda.Status)"

        $enmiendas = Invoke-Api -Method Get -Path "/api/Enmienda/expediente/$expedienteId" -Token $tokens["maria"]
        $enmiendaCreada = @($enmiendas.Json) | Where-Object {
            $_.NOTA_ADICIONAL -eq $notaEnmienda
        } | Select-Object -First 1
        Test-Check `
            ($enmiendas.Status -eq 200 -and $null -ne $enmiendaCreada) `
            "Enmienda consultable y anexa al expediente" `
            "HTTP $($enmiendas.Status)"

        $putEnmienda = Invoke-Api -Method Put -Path "/api/Enmienda" -Token $tokens["admin"] -Body $enmiendaBody
        $deleteEnmienda = Invoke-Api -Method Delete -Path "/api/Enmienda" -Token $tokens["admin"]
        Test-Check `
            ($putEnmienda.Status -eq 405 -and $deleteEnmienda.Status -eq 405) `
            "Enmienda rechaza UPDATE y DELETE (405)" `
            "PUT $($putEnmienda.Status) / DELETE $($deleteEnmienda.Status)"

        $expedienteFinal = @((Invoke-Api -Method Get -Path "/api/Expediente/paciente/$($citaClinica.ID_PACIENTE)" -Token $tokens["admin"]).Json) |
            Where-Object { [int]$_.ID_EXPEDIENTE -eq $expedienteId } |
            Select-Object -First 1
        Test-Check `
            ($null -ne $expedienteFinal -and $expedienteFinal.DIAGNOSTICO -eq $diagnosticoOriginal) `
            "Expediente original intacto despues de la enmienda" `
            "Diagnostico sin cambios"
    }
}
else {
    Write-Fail "Veterinario crea expediente clinico" "No hay citas disponibles sin expediente"
}

# ------------------------------------------------------------------
# 9. Webhook de WhatsApp: ayuda y agendamiento real
# ------------------------------------------------------------------
$ayuda = Invoke-Api -Method Post -Path "/api/MensajeSocial/webhooks/whatsapp" -Body @{
    from = "50588880001"
    text = "Hola, necesito informacion"
}
$ayudaOk = $ayuda.Status -eq 200 -and
    $ayuda.Json.OK -eq $false -and
    ([string]$ayuda.Json.RESPUESTA).Contains("AGENDAR")
Test-Check `
    $ayudaOk `
    "Webhook WhatsApp responde con el menu AGENDAR" `
    "HTTP $($ayuda.Status)"

if ($null -ne $sucursalCentral -and $null -ne $servicioConsulta -and $vetIds["maria"] -gt 0) {
    $slotWhatsApp = (Get-Date).Date.AddDays((Get-Random -Minimum 60 -Maximum 90)).
        AddHours((Get-Random -Minimum 1 -Maximum 6)).
        AddMinutes((Get-Random -Minimum 0 -Maximum 60))
    $fechaWhatsApp = $slotWhatsApp.ToString("yyyy-MM-dd HH:mm")
    $comando = "AGENDAR|QA WhatsApp|8888-7700|Toby|Perro|Mestizo|$($sucursalCentral.ID_SUCURSAL)|$($vetIds['maria'])|$($servicioConsulta.ID_SERVICIO)|$fechaWhatsApp"

    $whatsApp = Invoke-Api -Method Post -Path "/api/MensajeSocial/webhooks/whatsapp" -Body @{
        from = "50588880001"
        text = $comando
    }
    $whatsAppOk = $whatsApp.Status -eq 200 -and
        $whatsApp.Json.OK -eq $true -and
        [int]$whatsApp.Json.ID_CITA -gt 0 -and
        $whatsApp.Json.ESTADO_CITA -eq "Programada"
    Test-Check `
        $whatsAppOk `
        "Webhook WhatsApp agenda una cita real" `
        "Cita $($whatsApp.Json.ID_CITA), $($whatsApp.Json.NOMBRE_SUCURSAL)"

    if ($whatsAppOk) {
        $citasWhatsApp = @((Invoke-Api -Method Get -Path "/api/Citas" -Token $tokens["admin"]).Json)
        $citaWhatsApp = $citasWhatsApp | Where-Object {
            [int]$_.ID_CITAS -eq [int]$whatsApp.Json.ID_CITA
        } | Select-Object -First 1
        Test-Check `
            ($null -ne $citaWhatsApp -and
             [int]$citaWhatsApp.ID_VETERINARIO -eq [int]$vetIds["maria"] -and
             $citaWhatsApp.ORIGEN_CONTACTO -eq "WhatsApp") `
            "Cita de WhatsApp visible en la agenda del veterinario" `
            "Cita $($whatsApp.Json.ID_CITA)"
    }
}
else {
    Write-Fail "Webhook WhatsApp agenda una cita real" "Faltan sucursal, servicio o veterinario"
}

# ------------------------------------------------------------------
# 10. Reserva publica: cliente + mascota + cita en una transaccion
# ------------------------------------------------------------------
if ($null -ne $sucursalCentral -and $null -ne $servicioConsulta -and $vetIds["maria"] -gt 0) {
    $slotPublico = (Get-Date).Date.AddDays((Get-Random -Minimum 100 -Maximum 130)).
        AddHours((Get-Random -Minimum 1 -Maximum 6)).
        AddMinutes((Get-Random -Minimum 0 -Maximum 60))

    $reservaBody = @{
        NOMBRE_COMPLETO = "QA Reserva Publica"
        TELEFONO        = "8888-6600"
        WHATSAPP        = "8888-6600"
        EMAIL           = "qa.publico@example.com"
        DIRECCION       = "Managua"
        NOMBRE_MASCOTA  = "Nube"
        ESPECIE         = "Gato"
        RAZA            = "Mestizo"
        SEXO            = "Hembra"
        FECHA_NACIMIENTO = "2024-01-15T00:00:00"
        PESO_ACTUAL     = 3.2
        ID_SUCURSAL     = [int]$sucursalCentral.ID_SUCURSAL
        ID_VETERINARIO  = [int]$vetIds["maria"]
        ID_SERVICIO     = [int]$servicioConsulta.ID_SERVICIO
        FECHA_HORA      = Format-ApiDate $slotPublico
        ORIGEN_CONTACTO = "Web"
    }

    $reserva = Invoke-Api -Method Post -Path "/api/Citas/ReservaPublica" -Body $reservaBody
    Test-Check `
        ($reserva.Status -eq 201 -and [int]$reserva.Json.idCita -gt 0) `
        "Reserva publica crea cliente, mascota y cita" `
        "Cita $($reserva.Json.idCita), HTTP $($reserva.Status)"

    if ($reserva.Status -eq 201) {
        $citasPublicas = @((Invoke-Api -Method Get -Path "/api/Citas" -Token $tokens["admin"]).Json)
        $citaPublica = $citasPublicas | Where-Object {
            [int]$_.ID_CITAS -eq [int]$reserva.Json.idCita
        } | Select-Object -First 1
        Test-Check `
            ($null -ne $citaPublica -and $citaPublica.ORIGEN_CONTACTO -eq "Web") `
            "Reserva publica visible en la agenda con origen Web" `
            "Cita $($reserva.Json.idCita)"
    }

    $veterinarioOtraClinica = $veterinarios | Where-Object {
        [int]$_.ID_SUCURSAL -ne [int]$sucursalCentral.ID_SUCURSAL
    } | Select-Object -First 1

    if ($null -ne $veterinarioOtraClinica) {
        $reservaBody.ID_VETERINARIO = [int]$veterinarioOtraClinica.ID_VETERINARIO
        $reservaInvalida = Invoke-Api -Method Post -Path "/api/Citas/ReservaPublica" -Body $reservaBody
        Test-Check `
            ($reservaInvalida.Status -eq 400) `
            "Reserva publica rechaza veterinario de otra clinica" `
            "HTTP $($reservaInvalida.Status)"
    }
}
else {
    Write-Fail "Reserva publica crea cliente, mascota y cita" "Faltan sucursal, servicio o veterinario"
}

# ------------------------------------------------------------------
# Resumen
# ------------------------------------------------------------------
Write-Host ""
Write-Host "----------------------------------------" -ForegroundColor DarkGray
Write-Host "Verificaciones aprobadas: $script:passed" -ForegroundColor Green
Write-Host "Verificaciones fallidas:  $script:failed" -ForegroundColor $(if ($script:failed -gt 0) { "Red" } else { "Green" })
Write-Host "----------------------------------------" -ForegroundColor DarkGray

if ($script:failed -gt 0) {
    Write-Host ""
    Write-Host "$script:failed verificacion(es) fallaron." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Todo responde correctamente." -ForegroundColor Green
exit 0
