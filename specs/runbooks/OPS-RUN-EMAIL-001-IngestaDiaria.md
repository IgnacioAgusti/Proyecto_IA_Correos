---
id: OPS-RUN-EMAIL-001
type: knowledge
layer: operations
title: Procedimiento de ingesta diaria de correos desde Gmail
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [ingesta, gmail, diario, procedimiento]
dependencies:
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-KE-GMAIL-001
    type: resolves-with
---

# OPS-RUN-EMAIL-001: Ingesta Diaria de Correos desde Gmail

## Trigger

- **Automático**: Se ejecuta al inicio de cada jornada laboral (o de forma periódica cada N minutos durante el día).
- **Manual**: Cuando se necesita recoger correos pendientes tras un fallo de conectividad.

## Prerequisites

- Credenciales OAuth2 de Gmail configuradas y vigentes (ver OPS-RUN-GMAIL-001).
- Acceso a la cuenta de Gmail centralizada.
- Módulo de ingesta desplegado y funcional.
- Base de datos de persistencia accesible.

## Steps

### 1. Validar conectividad a Gmail
```bash
# Health check: verificar que el token es válido
python -m ingesta.health_check
```
- Resultado esperado: `Gmail API: OK — Profile: <email>@gmail.com`
- Si falla → ejecutar OPS-RUN-GMAIL-001.

### 2. Determinar rango temporal
- Para ejecución diaria: `after:YYYY/MM/DD before:YYYY/MM/DD` (correos del día anterior o del día actual).
- Para recuperación tras fallo: usar la fecha del último correo procesado exitosamente como punto de inicio.

### 3. Ejecutar ingesta
```bash
# Obtener correos nuevos desde la última ejecución
python -m ingesta.run --since <last_processed_date>
```

### 4. Verificar resultados
- Confirmar en la base de datos que los correos se han persistido.
- Verificar que la cantidad de correos extraídos es coherente con el volumen esperado (atípico si es 0 en un día laboral).

### 5. Registrar ejecución
- Loguear: fecha/hora de ejecución, cantidad de correos extraídos, errores encontrados.

## Validation

- [ ] La cantidad de correos extraídos es > 0 en un día laboral normal.
- [ ] Todos los correos extraídos tienen campos mínimos: `id`, `subject`, `from`, `date`, `body` (o `snippet`).
- [ ] No hay correos duplicados en la base de datos (mismo `message_id` de Gmail).
- [ ] El log de ejecución registra la hora y el count.

## Rollback

- Si la ingesta introdujo correos corruptos o duplicados:
  1. Identificar los correos del batch por timestamp de inserción.
  2. Eliminar el batch de la base de datos.
  3. Corregir el problema de origen.
  4. Re-ejecutar la ingesta.
