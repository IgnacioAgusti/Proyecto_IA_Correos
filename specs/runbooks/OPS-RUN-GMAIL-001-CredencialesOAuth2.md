---
id: OPS-RUN-GMAIL-001
type: knowledge
layer: operations
title: Configuración y renovación de credenciales OAuth2 de Gmail API
status: draft
confidence: low
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [gmail, oauth2, credenciales, configuracion, setup]
dependencies:
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-KE-GMAIL-001
    type: resolves-with
---

# OPS-RUN-GMAIL-001: Configuración y Renovación de Credenciales Gmail OAuth2

## Trigger

- **Setup inicial**: Primera vez que se configura la conexión a Gmail API para el proyecto.
- **Renovación**: Cuando el token de acceso ha expirado o sido revocado (ver OPS-KE-GMAIL-001).
- **Rotación preventiva**: Cada 6 meses como política de seguridad (si se establece como RULE).

## Prerequisites

- Cuenta de Google con acceso a la cuenta de Gmail centralizada.
- Proyecto creado en Google Cloud Console con la API de Gmail habilitada.
- Python 3.x + paquetes: `google-auth-oauthlib`, `google-api-python-client`.
- Acceso a la máquina donde se ejecutará el módulo de ingesta.

## Steps

### 1. Verificar/Crear el proyecto en Google Cloud Console

1. Ir a [Google Cloud Console](https://console.cloud.google.com/).
2. Verificar que existe un proyecto para "Lectura de Correos".
3. Habilitar la API de Gmail: `APIs & Services → Library → Gmail API → Enable`.

### 2. Crear credenciales OAuth2

1. Ir a `APIs & Services → Credentials → Create Credentials → OAuth Client ID`.
2. Tipo de aplicación: **Desktop app** (para desarrollo) o **Web application** (para producción).
3. Descargar el archivo `credentials.json`.
4. Almacenar `credentials.json` en la ubicación segura configurada (NO en el repositorio git).

### 3. Obtener el token inicial

```bash
# Ejecutar el script de autenticación
python -m ingesta.auth_setup

# Esto abrirá un navegador para autorizar la aplicación.
# Seleccionar la cuenta de Gmail centralizada.
# Conceder permisos: gmail.readonly (lectura), gmail.send (si se necesita enviar).
# El script genera token.json con el refresh_token.
```

### 4. Verificar la conexión

```bash
python -m ingesta.health_check
# Resultado esperado: Gmail API: OK — Profile: <email>@gmail.com
```

### 5. Configurar almacenamiento seguro del token

- Almacenar `token.json` en una ubicación segura fuera del repositorio.
- Configurar la variable de entorno `GMAIL_TOKEN_PATH` apuntando al archivo.
- Asegurar que el archivo tiene permisos restrictivos (solo lectura para el usuario de servicio).

### 6. (Solo si está en modo Testing) Publicar la app

1. En Google Cloud Console: `APIs & Services → OAuth consent screen`.
2. Verificar el `Publishing status`.
3. Si está en "Testing" → los tokens expiran a los 7 días.
4. Cambiar a "In Production" para tokens de larga duración.
5. **NOTA**: Puede requerir verificación de Google si se usan scopes sensibles.

### 7. Documentar la configuración

- Registrar en la base de datos o log interno:
  - Fecha de configuración/renovación.
  - Quién ejecutó el procedimiento.
  - Estado del proyecto (Testing/Production).
  - Fecha estimada de próxima renovación.

## Validation

- [ ] `python -m ingesta.health_check` retorna OK.
- [ ] Se puede listar al menos 1 correo de la bandeja con `python -m ingesta.test_list`.
- [ ] `credentials.json` y `token.json` NO están en el repositorio git (verificar `.gitignore`).
- [ ] Las variables de entorno necesarias están documentadas en el README y/o en un `.env.example`.

## Rollback

- Si la nueva configuración no funciona:
  1. Restaurar el `token.json` anterior (si se conservó backup).
  2. Si el token anterior también está expirado, repetir desde el paso 3 con la autorización manual.
  3. En caso extremo (cuenta bloqueada), contactar al administrador de Google Workspace.
