---
id: OPS-KE-GMAIL-001
type: knowledge
layer: operations
title: Pérdida de acceso a Gmail API — token OAuth2 expirado o revocado
status: draft
confidence: low
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [gmail, oauth2, token, autenticacion, api]
dependencies:
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-RUN-GMAIL-001
    type: resolves-with
---

# OPS-KE-GMAIL-001: Pérdida de Acceso a Gmail API

## Symptoms

- El módulo de ingesta falla al intentar conectarse a Gmail.
- Error típico: `google.auth.exceptions.RefreshError: ('invalid_grant: Token has been expired or revoked')`
- Alternativa: `HttpError 401: Request had invalid authentication credentials`
- La ingesta de correos se detiene completamente.
- No se reciben correos nuevos para procesar hasta que se restaure el acceso.

## Root Cause

- Los tokens de acceso OAuth2 tienen una vida útil limitada (1 hora para access tokens).
- Los refresh tokens pueden ser revocados si:
  - El usuario cambia la contraseña de la cuenta de Gmail.
  - La app pierde el estado de "confiable" en la consola de Google Cloud.
  - Se excede el límite de refresh tokens activos (máximo 50 por cuenta).
  - El proyecto de Google Cloud está en modo "Testing" y el token expira a los 7 días.
- Si no se implementa refresh automático, el token expira silenciosamente.

## Diagnosis

1. Verificar los logs del módulo de ingesta buscando errores de autenticación.
2. Intentar ejecutar manualmente una llamada a la API: `gmail.users().getProfile(userId='me').execute()`.
3. Si falla con 401/403 → el token está expirado o revocado.
4. Verificar en la consola de Google Cloud que la app sigue activa y con los permisos necesarios.
5. Verificar si el proyecto está en modo "Testing" (tokens de 7 días) o "Production".

## Resolution

### Immediate
- Ejecutar OPS-RUN-GMAIL-001 para regenerar las credenciales y obtener un nuevo token.
- Continuar la ingesta una vez restaurado el acceso (procesar correos perdidos por el gap temporal).

### Definitive
- Asegurar que la app esté publicada en modo "Production" en Google Cloud (no testing).
- Implementar refresh automático de tokens con manejo de errores y reintentos.
- Configurar alerta de monitoreo que detecte fallos de autenticación antes de que impacten la ingesta completa.

## Prevention

- Almacenar el refresh_token de forma segura y persistente.
- Implementar health checks periódicos (ej: cada 15 min) que validen la conectividad a Gmail.
- Documentar el procedimiento de renovación como OPS-RUN-GMAIL-001.
- Configurar alertas cuando el health check falle 2 veces consecutivas.

## Occurrence Count

Estimación: puede ocurrir al iniciar el proyecto (setup) y luego 1-2 veces al año si se configura correctamente.
