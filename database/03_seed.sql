/*
    Datos iniciales de la Fase 4 para desarrollo y QA.
    - 3 clinicas/sucursales interconectadas.
    - 12 veterinarios (4 por sede) con perfil completo, area, especialidad,
      CV, foto, telefono y cuenta individual.
    - Guardias que cubren las 24 horas en las 3 sedes (7 dias), con rotacion
      de los 4 veterinarios de cada sede.
    - Citas de ejemplo repartidas entre las 3 sedes y los 12 veterinarios.
    - Admin y recepcion para pruebas de RBAC.

    Es idempotente: si los datos ya existen no los duplica.
    Todos los textos van sin acentos para que el script funcione con
    cualquier configuracion regional de sqlcmd.
*/
USE Veterinaria_SaludAnimal;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

/* ---------------- Roles ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.ROL WHERE NOMBRE_ROL = N'Administrador')
    INSERT INTO dbo.ROL (NOMBRE_ROL) VALUES (N'Administrador');
IF NOT EXISTS (SELECT 1 FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario')
    INSERT INTO dbo.ROL (NOMBRE_ROL) VALUES (N'Veterinario');
IF NOT EXISTS (SELECT 1 FROM dbo.ROL WHERE NOMBRE_ROL = N'Recepcion')
    INSERT INTO dbo.ROL (NOMBRE_ROL) VALUES (N'Recepcion');
IF NOT EXISTS (SELECT 1 FROM dbo.ROL WHERE NOMBRE_ROL = N'Cliente')
    INSERT INTO dbo.ROL (NOMBRE_ROL) VALUES (N'Cliente');
GO

/* ---------------- 3 clinicas 24/7 ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central')
BEGIN
    INSERT INTO dbo.SUCURSAL (NOMBRE_SUCURSAL, DIRECCION, CIUDAD, TELEFONO, ESTADO)
    VALUES (N'Clinica Veterinaria Central', N'Km 5 Carretera Norte', N'Managua', N'2255-1001', N'Activa');
END

IF NOT EXISTS (SELECT 1 FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur')
BEGIN
    INSERT INTO dbo.SUCURSAL (NOMBRE_SUCURSAL, DIRECCION, CIUDAD, TELEFONO, ESTADO)
    VALUES (N'Clinica Veterinaria Carretera Sur', N'Km 9 Carretera Sur', N'Managua', N'2255-2002', N'Activa');
END

IF NOT EXISTS (SELECT 1 FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte')
BEGIN
    INSERT INTO dbo.SUCURSAL (NOMBRE_SUCURSAL, DIRECCION, CIUDAD, TELEFONO, ESTADO)
    VALUES (N'Clinica Veterinaria Norte', N'Km 12 Carretera Norte', N'Managua', N'2255-3003', N'Activa');
END
GO

/* ---------------- Servicios ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Consulta general')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Consulta general', N'Consulta', N'Evaluacion clinica general de la mascota', 350.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Vacunacion')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Vacunacion', N'Preventivo', N'Aplicacion de vacuna segun calendario', 500.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Desparasitacion')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Desparasitacion', N'Preventivo', N'Tratamiento antiparasitario', 250.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Baño y corte')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Baño y corte', N'Estetica', N'Baño, secado y corte de pelo', 300.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Cirugia menor')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Cirugia menor', N'Cirugia', N'Procedimiento quirurgico ambulatorio', 2500.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Rayos X')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Rayos X', N'Diagnostico', N'Estudio radiografico simple', 1200.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Ultrasonido')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Ultrasonido', N'Diagnostico', N'Estudio ecografico abdominal', 1800.00);

IF NOT EXISTS (SELECT 1 FROM dbo.SERVICIO WHERE NOMBRE_SERVICIO = N'Consulta de emergencia 24/7')
    INSERT INTO dbo.SERVICIO (NOMBRE_SERVICIO, CATEGORIA, DESCRIPCION_DE_SERVICIO, PRECIO)
    VALUES (N'Consulta de emergencia 24/7', N'Emergencia', N'Atencion prioritaria fuera de horario', 600.00);
GO

/* ---------------- Cuentas individuales ----------------
   Contrasenas de prueba (bcrypt, factor 11):
   admin / Admin123!
   recepcion / Recep123!
   vet.maria / Maria2026!
   vet.carlos / Carlos2026!
   vet.ana / Ana2026!
   vet.luis / Luis2026!
   vet.sofia / Sofia2026!
   vet.jorge / Jorge2026!
   vet.elena / Elena2026!
   vet.roberto / Roberto2026!
   vet.pablo / Pablo2026!
   vet.valentina / Valentina2026!
   vet.andres / Andres2026!
   vet.lucia / Lucia2026!
-------------------------------------------------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'admin')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Administrador'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'admin', N'$2a$11$U/WMV0ri.AuhD0q4MqL2auqlSWIk1EVIsoA6mgQIierRIP8V6n2Ha', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'recepcion')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Recepcion'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'recepcion', N'$2a$11$3uYwMe.yp2BZXYa/TO/EU.Mb6Y918oDxuCziH98Rc1Neb5NeT2oeC', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.maria')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'vet.maria', N'$2a$11$uSHOAZR0P5WPFaukGUdzi.yAnMfYvjHM1jvra3QjSIgm3bd60EWGW', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.carlos')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'vet.carlos', N'$2a$11$wL40NU/RMjQMzgLvX95yFOodxYVNz3swjz2lXeTAL9SsYHbxKtVUO', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.ana')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'vet.ana', N'$2a$11$m7oFNyhTZrCOIWUw24vileLrS9DiFPLpJ9IcJA74skmkMp.N1advS', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.luis')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        N'vet.luis', N'$2a$11$Cc6N1xOBOSGcTlWZVY2jnufB9zF7nYJheOhrFI.5uKLH5hIFxP/A.', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.sofia')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        N'vet.sofia', N'$2a$11$jxCYlfvdR3OkycMaLzgn0ujf0uwQTn7sOpPSopLjqopxT2TMSzR1y', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.jorge')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        N'vet.jorge', N'$2a$11$f186MqdsqoTFbagpOXz0uOlkKATnZG0Wg8e8FnYTgwHZMcot.Otnu', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.elena')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        N'vet.elena', N'$2a$11$tYtStQJKO5HnuH5dsxijVu2BHuac9AAM2h7Gm8lEE5UxlyIUoaFh.', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.roberto')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        N'vet.roberto', N'$2a$11$lkW3VTu1uxgnQVkC.Hggf.eg5TmWsCXegajHLREbWVBTuCouFBe12', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.pablo')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        N'vet.pablo', N'$2a$11$841NHjRfufQ8pZn/DBM6fuNHaGn6.gaJxD86HKe6UYJJw1XoiM6O6', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.valentina')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        N'vet.valentina', N'$2a$11$HdkUus1t1iVcjg.jusJ35uhmRyDwoVw/Ec99lVN4cs2w3cUUA2MES', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.andres')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        N'vet.andres', N'$2a$11$EhwcV5DrIzhU8cP265Q8neyMmKpXxmGNghXKyDEQiS7Enrz1v1nFa', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.lucia')
BEGIN
    INSERT INTO dbo.USUARIO (ID_ROL, ID_SUCURSAL, NOMBRE_USUARIO, PASSWORD_HASH, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_ROL FROM dbo.ROL WHERE NOMBRE_ROL = N'Veterinario'),
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        N'vet.lucia', N'$2a$11$ix0fbB6Xp8lockhWxYDFc.s.e4GMQuh9UQqzfxaGs7TQGQPAkI2XO', N'Activo');
END
GO

/* ---------------- 8 veterinarios con perfil y cuenta ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Maria Lopez')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.maria'),
        N'Dra. Maria Lopez', N'Medicina general',
        N'Egresada de la UNAM, 8 años de experiencia en clinica de pequeños animales. Diplomado en medicina preventiva.',
        N'https://placehold.co/300x300?text=Dra+Maria+Lopez', N'8888-1101', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Carlos Ruiz')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.carlos'),
        N'Dr. Carlos Ruiz', N'Cirugia de tejidos blandos',
        N'Especialista en cirugia de tejidos blandos. Miembro de la Asociacion Veterinaria de Nicaragua.',
        N'https://placehold.co/300x300?text=Dr+Carlos+Ruiz', N'8888-1102', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Ana Torres')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.ana'),
        N'Dra. Ana Torres', N'Dermatologia veterinaria',
        N'Dermatologa con 6 años de experiencia en enfermedades de la piel y alergias en perros y gatos.',
        N'https://placehold.co/300x300?text=Dra+Ana+Torres', N'8888-1103', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Luis Mendoza')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.luis'),
        N'Dr. Luis Mendoza', N'Cardiologia veterinaria',
        N'Cardiologo con formacion en ecocardiografia. Atiende perros y gatos con enfermedades cardiacas.',
        N'https://placehold.co/300x300?text=Dr+Luis+Mendoza', N'8888-2201', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Sofia Ramirez')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.sofia'),
        N'Dra. Sofia Ramirez', N'Oftalmologia veterinaria',
        N'Oftalmologa con experiencia en cirugia de cornea y tratamiento de glaucoma en mascotas.',
        N'https://placehold.co/300x300?text=Dra+Sofia+Ramirez', N'8888-2202', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Jorge Castillo')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.jorge'),
        N'Dr. Jorge Castillo', N'Traumatologia y ortopedia',
        N'Especialista en fracturas, displasia de cadera y rehabilitacion fisica de mascotas.',
        N'https://placehold.co/300x300?text=Dr+Jorge+Castillo', N'8888-2203', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Elena Vargas')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.elena'),
        N'Dra. Elena Vargas', N'Medicina felina',
        N'Especialista en medicina de gatos, manejo del estres felino y enfermedades cronicas.',
        N'https://placehold.co/300x300?text=Dra+Elena+Vargas', N'8888-3301', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Roberto Silva')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.roberto'),
        N'Dr. Roberto Silva', N'Medicina interna',
        N'Internista con 10 años de experiencia en diagnostico y manejo de enfermedades complejas.',
        N'https://placehold.co/300x300?text=Dr+Roberto+Silva', N'8888-3302', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Pablo Herrera')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, AREA, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Central'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.pablo'),
        N'Dr. Pablo Herrera', N'Medicina interna', N'Medicina interna y endocrinologia',
        N'Internista con 9 años de experiencia en endocrinologia y manejo de pacientes cronicos.',
        N'https://placehold.co/300x300?text=Dr+Pablo+Herrera', N'8888-1104', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Valentina Cruz')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, AREA, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Carretera Sur'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.valentina'),
        N'Dra. Valentina Cruz', N'Diagnostico por imagen', N'Radiologia y ultrasonido',
        N'Radiologa veterinaria certificada en ultrasonido abdominal y ecocardiografia basica.',
        N'https://placehold.co/300x300?text=Dra+Valentina+Cruz', N'8888-2204', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dr. Andres Molina')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, AREA, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.andres'),
        N'Dr. Andres Molina', N'Emergencias', N'Medicina de urgencias',
        N'Urgenciologo con experiencia en trauma, intoxicaciones y estabilizacion de pacientes criticos.',
        N'https://placehold.co/300x300?text=Dr+Andres+Molina', N'8888-3303', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.VETERINARIO WHERE NOMBRE_COMPLETO = N'Dra. Lucia Rios')
BEGIN
    INSERT INTO dbo.VETERINARIO (ID_SUCURSAL, ID_USUARIO, NOMBRE_COMPLETO, AREA, ESPECIALIDAD, CV_DESCRIPCION, FOTO_URL, TELEFONO, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_SUCURSAL FROM dbo.SUCURSAL WHERE NOMBRE_SUCURSAL = N'Clinica Veterinaria Norte'),
        (SELECT TOP 1 ID_USUARIO FROM dbo.USUARIO WHERE NOMBRE_USUARIO = N'vet.lucia'),
        N'Dra. Lucia Rios', N'Odontologia', N'Odontologia veterinaria',
        N'Odontologa con formacion en endodoncia, limpieza dental y cirugia oral en pequeños animales.',
        N'https://placehold.co/300x300?text=Dra+Lucia+Rios', N'8888-3304', N'Activo');
END
GO

/* Vincular veterinarios existentes que aun no tengan cuenta. */
;WITH Mapeo (NOMBRE_VETERINARIO, NOMBRE_USUARIO) AS
(
    SELECT * FROM (VALUES
        (N'Dra. Maria Lopez',   N'vet.maria'),
        (N'Dr. Carlos Ruiz',    N'vet.carlos'),
        (N'Dra. Ana Torres',    N'vet.ana'),
        (N'Dr. Luis Mendoza',   N'vet.luis'),
        (N'Dra. Sofia Ramirez', N'vet.sofia'),
        (N'Dr. Jorge Castillo', N'vet.jorge'),
        (N'Dra. Elena Vargas',  N'vet.elena'),
        (N'Dr. Roberto Silva',  N'vet.roberto'),
        (N'Dr. Pablo Herrera',  N'vet.pablo'),
        (N'Dra. Valentina Cruz', N'vet.valentina'),
        (N'Dr. Andres Molina',  N'vet.andres'),
        (N'Dra. Lucia Rios',    N'vet.lucia')
    ) AS x (NOMBRE_VETERINARIO, NOMBRE_USUARIO)
)
UPDATE v
SET ID_USUARIO = u.ID_USUARIO
FROM dbo.VETERINARIO v
INNER JOIN Mapeo m ON m.NOMBRE_VETERINARIO = v.NOMBRE_COMPLETO
INNER JOIN dbo.USUARIO u ON u.NOMBRE_USUARIO = m.NOMBRE_USUARIO
WHERE v.ID_USUARIO IS NULL;
GO

/* ---------------- Area profesional de los 12 veterinarios ---------------- */
;WITH Areas (NOMBRE_VETERINARIO, AREA) AS
(
    SELECT * FROM (VALUES
        (N'Dra. Maria Lopez',   N'Medicina preventiva'),
        (N'Dr. Carlos Ruiz',    N'Cirugia'),
        (N'Dra. Ana Torres',    N'Dermatologia'),
        (N'Dr. Pablo Herrera',  N'Medicina interna'),
        (N'Dr. Luis Mendoza',   N'Cardiologia'),
        (N'Dra. Sofia Ramirez', N'Oftalmologia'),
        (N'Dr. Jorge Castillo', N'Ortopedia'),
        (N'Dra. Valentina Cruz', N'Diagnostico por imagen'),
        (N'Dra. Elena Vargas',  N'Medicina felina'),
        (N'Dr. Roberto Silva',  N'Medicina interna'),
        (N'Dr. Andres Molina',  N'Emergencias'),
        (N'Dra. Lucia Rios',    N'Odontologia')
    ) AS x (NOMBRE_VETERINARIO, AREA)
)
UPDATE v
SET AREA = a.AREA
FROM dbo.VETERINARIO v
INNER JOIN Areas a ON a.NOMBRE_VETERINARIO = v.NOMBRE_COMPLETO;
GO

/* ---------------- Clientes ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.CLIENTE WHERE EMAIL = N'juan.perez@example.com')
BEGIN
    INSERT INTO dbo.CLIENTE (NOMBRE_COMPLETO, TELEFONO, WHATSAPP, EMAIL, DIRECCION, ESTADO)
    VALUES (N'Juan Perez', N'7777-1001', N'7777-1001', N'juan.perez@example.com', N'Barrio Los Robles', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.CLIENTE WHERE EMAIL = N'ana.martinez@example.com')
BEGIN
    INSERT INTO dbo.CLIENTE (NOMBRE_COMPLETO, TELEFONO, WHATSAPP, EMAIL, DIRECCION, ESTADO)
    VALUES (N'Ana Martinez', N'7777-1002', N'7777-1002', N'ana.martinez@example.com', N'Colonia Centroamericana', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.CLIENTE WHERE EMAIL = N'luis.gomez@example.com')
BEGIN
    INSERT INTO dbo.CLIENTE (NOMBRE_COMPLETO, TELEFONO, WHATSAPP, EMAIL, DIRECCION, ESTADO)
    VALUES (N'Luis Gomez', N'7777-1003', N'7777-1003', N'luis.gomez@example.com', N'Reparto San Juan', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.CLIENTE WHERE EMAIL = N'carla.mendez@example.com')
BEGIN
    INSERT INTO dbo.CLIENTE (NOMBRE_COMPLETO, TELEFONO, WHATSAPP, EMAIL, DIRECCION, ESTADO)
    VALUES (N'Carla Mendez', N'7777-1004', N'7777-1004', N'carla.mendez@example.com', N'Villa Fontana', N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.CLIENTE WHERE EMAIL = N'pedro.rojas@example.com')
BEGIN
    INSERT INTO dbo.CLIENTE (NOMBRE_COMPLETO, TELEFONO, WHATSAPP, EMAIL, DIRECCION, ESTADO)
    VALUES (N'Pedro Rojas', N'7777-1005', N'7777-1005', N'pedro.rojas@example.com', N'Las Colinas', N'Activo');
END
GO

/* ---------------- Pacientes (mascotas) ---------------- */
IF NOT EXISTS (SELECT 1 FROM dbo.PACIENTE
               WHERE NOMBRE = N'Firulais'
                 AND ID_CLIENTE = (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'juan.perez@example.com'))
BEGIN
    INSERT INTO dbo.PACIENTE (ID_CLIENTE, NOMBRE, ESPECIE, RAZA, SEXO, FECHA_NACIMIENTO, PESO_ACTUAL, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'juan.perez@example.com'),
        N'Firulais', N'Perro', N'Labrador', N'Macho', '2021-05-14', 28.50, N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.PACIENTE
               WHERE NOMBRE = N'Michi'
                 AND ID_CLIENTE = (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'ana.martinez@example.com'))
BEGIN
    INSERT INTO dbo.PACIENTE (ID_CLIENTE, NOMBRE, ESPECIE, RAZA, SEXO, FECHA_NACIMIENTO, PESO_ACTUAL, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'ana.martinez@example.com'),
        N'Michi', N'Gato', N'Siames', N'Hembra', '2022-11-02', 4.20, N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.PACIENTE
               WHERE NOMBRE = N'Luna'
                 AND ID_CLIENTE = (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'luis.gomez@example.com'))
BEGIN
    INSERT INTO dbo.PACIENTE (ID_CLIENTE, NOMBRE, ESPECIE, RAZA, SEXO, FECHA_NACIMIENTO, PESO_ACTUAL, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'luis.gomez@example.com'),
        N'Luna', N'Perro', N'Criollo', N'Hembra', '2020-08-21', 16.00, N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.PACIENTE
               WHERE NOMBRE = N'Rocky'
                 AND ID_CLIENTE = (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'carla.mendez@example.com'))
BEGIN
    INSERT INTO dbo.PACIENTE (ID_CLIENTE, NOMBRE, ESPECIE, RAZA, SEXO, FECHA_NACIMIENTO, PESO_ACTUAL, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'carla.mendez@example.com'),
        N'Rocky', N'Perro', N'Bulldog', N'Macho', '2019-03-10', 24.00, N'Activo');
END

IF NOT EXISTS (SELECT 1 FROM dbo.PACIENTE
               WHERE NOMBRE = N'Canela'
                 AND ID_CLIENTE = (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'pedro.rojas@example.com'))
BEGIN
    INSERT INTO dbo.PACIENTE (ID_CLIENTE, NOMBRE, ESPECIE, RAZA, SEXO, FECHA_NACIMIENTO, PESO_ACTUAL, ESTADO)
    VALUES (
        (SELECT TOP 1 ID_CLIENTE FROM dbo.CLIENTE WHERE EMAIL = N'pedro.rojas@example.com'),
        N'Canela', N'Gato', N'Persa', N'Hembra', '2023-01-15', 3.50, N'Activo');
END
GO

/* ---------------- Guardias 24/7 en las 3 sedes ----------------
   7 dias x 3 sedes x 3 turnos: 00:00-08:00, 08:00-16:00, 16:00-23:59:59.
   Cada turno tiene un titular por sede. Los 4 veterinarios de cada sede
   rotan sobre los 21 bloques semanales, de modo que el cuarto queda como
   relevo y cubre los descansos/fines de semana sin dejar huecos.
--------------------------------------------------------------- */
DECLARE @Hoy DATE = CAST(SYSDATETIME() AS DATE);

;WITH Dias AS
(
    SELECT 0 AS D
    UNION ALL
    SELECT D + 1 FROM Dias WHERE D < 6
),
Turnos (ORD, HORA_INICIO, HORA_FIN) AS
(
    SELECT * FROM (VALUES
        (0, CAST('00:00' AS TIME(0)), CAST('08:00' AS TIME(0))),
        (1, CAST('08:00' AS TIME(0)), CAST('16:00' AS TIME(0))),
        (2, CAST('16:00' AS TIME(0)), CAST('23:59:59' AS TIME(0)))
    ) AS x (ORD, HORA_INICIO, HORA_FIN)
),
Vets AS
(
    SELECT v.ID_VETERINARIO,
           v.ID_SUCURSAL,
           ROW_NUMBER() OVER (PARTITION BY v.ID_SUCURSAL ORDER BY v.ID_VETERINARIO) AS RN,
           COUNT(*) OVER (PARTITION BY v.ID_SUCURSAL) AS CNT
    FROM dbo.VETERINARIO v
    WHERE v.ESTADO = N'Activo'
)
INSERT INTO dbo.TURNO_GUARDIA (ID_VETERINARIO, FECHA, HORA_INICIO, HORA_FIN, ESTADO)
SELECT vt.ID_VETERINARIO,
       DATEADD(DAY, d.D, @Hoy),
       t.HORA_INICIO,
       t.HORA_FIN,
       N'Activo'
FROM Dias d
CROSS JOIN Turnos t
CROSS JOIN Vets vt
WHERE vt.RN = ((d.D + t.ORD) % vt.CNT) + 1
  AND NOT EXISTS (
      SELECT 1
      FROM dbo.TURNO_GUARDIA tg
      WHERE tg.ID_VETERINARIO = vt.ID_VETERINARIO
        AND tg.FECHA = DATEADD(DAY, d.D, @Hoy)
        AND tg.HORA_INICIO = t.HORA_INICIO
  )
OPTION (MAXRECURSION 7);
GO

/* ---------------- Citas de ejemplo repartidas ----------------
   Se crean a partir de manana para que las agendas sean visibles y
   se puedan probar facturacion y WhatsApp.
------------------------------------------------------------- */
IF OBJECT_ID(N'tempdb..#CitasDemo') IS NOT NULL
    DROP TABLE #CitasDemo;

CREATE TABLE #CitasDemo
(
    NOMBRE_USUARIO NVARCHAR(80) NOT NULL,
    NOMBRE_MASCOTA NVARCHAR(100) NOT NULL,
    NOMBRE_SERVICIO NVARCHAR(100) NOT NULL,
    FECHA_HORA DATETIME2(0) NOT NULL,
    ORIGEN_CONTACTO NVARCHAR(80) NOT NULL,
    ESTADO_CITA NVARCHAR(20) NOT NULL
);

DECLARE @Hoy DATE = CAST(SYSDATETIME() AS DATE);
DECLARE @Manana DATETIME2(0) = CAST(DATEADD(DAY, 1, @Hoy) AS DATETIME2(0));
DECLARE @Pasado DATETIME2(0) = CAST(DATEADD(DAY, 2, @Hoy) AS DATETIME2(0));
DECLARE @TresDias DATETIME2(0) = CAST(DATEADD(DAY, 3, @Hoy) AS DATETIME2(0));

INSERT INTO #CitasDemo (NOMBRE_USUARIO, NOMBRE_MASCOTA, NOMBRE_SERVICIO, FECHA_HORA, ORIGEN_CONTACTO, ESTADO_CITA)
VALUES
    (N'vet.maria',   N'Firulais', N'Consulta general',           DATEADD(HOUR, 9,  @Manana), N'WhatsApp',   N'Programada'),
    (N'vet.carlos',  N'Michi',    N'Cirugia menor',              DATEADD(HOUR, 10, @Manana), N'Presencial', N'Programada'),
    (N'vet.ana',     N'Luna',     N'Desparasitacion',            DATEADD(HOUR, 11, @Manana), N'Telefono',   N'Programada'),
    (N'vet.maria',   N'Rocky',    N'Vacunacion',                 DATEADD(MINUTE, 570, @Pasado), N'Web',    N'Programada'),
    (N'vet.luis',    N'Canela',   N'Consulta general',           DATEADD(HOUR, 9,  @Manana), N'WhatsApp',   N'Programada'),
    (N'vet.sofia',   N'Firulais', N'Rayos X',                    DATEADD(HOUR, 14, @Manana), N'Presencial', N'Programada'),
    (N'vet.jorge',   N'Luna',     N'Cirugia menor',              DATEADD(HOUR, 16, @Pasado), N'Web',        N'Programada'),
    (N'vet.elena',   N'Michi',    N'Baño y corte',               DATEADD(MINUTE, 630, @Manana), N'WhatsApp', N'Programada'),
    (N'vet.roberto', N'Rocky',    N'Consulta general',           DATEADD(HOUR, 12, @Pasado), N'Telefono',   N'Programada'),
    (N'vet.ana',     N'Canela',   N'Consulta de emergencia 24/7', DATEADD(HOUR, 20, @TresDias), N'WhatsApp', N'Programada'),
    (N'vet.pablo',   N'Rocky',    N'Rayos X',                    DATEADD(HOUR, 13, @Manana), N'Presencial', N'Programada'),
    (N'vet.valentina', N'Luna',   N'Vacunacion',                 DATEADD(HOUR, 11, @Manana), N'Web',        N'Programada'),
    (N'vet.andres',  N'Canela',   N'Consulta general',           DATEADD(HOUR, 15, @Manana), N'WhatsApp',   N'Programada'),
    (N'vet.lucia',   N'Firulais', N'Ultrasonido',                DATEADD(HOUR, 10, @Pasado), N'Telefono',   N'Programada');

INSERT INTO dbo.CITA (ID_PACIENTE, ID_SUCURSAL, ID_VETERINARIO, ID_SERVICIO, FECHA_HORA, ORIGEN_CONTACTO, ESTADO_CITA)
SELECT p.ID_PACIENTE,
       v.ID_SUCURSAL,
       v.ID_VETERINARIO,
       s.ID_SERVICIO,
       d.FECHA_HORA,
       d.ORIGEN_CONTACTO,
       d.ESTADO_CITA
FROM #CitasDemo d
INNER JOIN dbo.USUARIO u ON u.NOMBRE_USUARIO = d.NOMBRE_USUARIO
INNER JOIN dbo.VETERINARIO v ON v.ID_USUARIO = u.ID_USUARIO
INNER JOIN dbo.PACIENTE p ON p.NOMBRE = d.NOMBRE_MASCOTA
INNER JOIN dbo.SERVICIO s ON s.NOMBRE_SERVICIO = d.NOMBRE_SERVICIO
WHERE NOT EXISTS (
    SELECT 1
    FROM dbo.CITA c
    WHERE c.ID_VETERINARIO = v.ID_VETERINARIO
      AND c.FECHA_HORA = d.FECHA_HORA
      AND c.ESTADO_CITA <> N'Cancelada'
);

DROP TABLE #CitasDemo;
GO

PRINT N'Datos de ejemplo de la Fase 4 aplicados correctamente.';
GO
