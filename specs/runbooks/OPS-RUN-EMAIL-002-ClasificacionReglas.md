---
id: OPS-RUN-EMAIL-002
type: knowledge
layer: operations
title: Procedimiento de clasificación de correos por reglas de asunto
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [clasificacion, reglas, asunto, estado, cadena]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-KE-EMAIL-001
    type: resolves-with
  - id: OPS-KE-EMAIL-003
    type: resolves-with
---

# OPS-RUN-EMAIL-002: Clasificación de Correos por Reglas de Asunto

## Trigger

- **Automático**: Se ejecuta inmediatamente después de cada ronda de ingesta (OPS-RUN-EMAIL-001).
- **Manual**: Cuando se necesita reclasificar correos tras actualizar la tabla de reglas.

## Prerequisites

- Correos del día ingestados y persistidos en la base de datos (OPS-RUN-EMAIL-001 completado).
- Tabla de reglas de clasificación actualizada (DOM-EMAIL-001, sección "Tabla de Reglas Vigente").
- **IMPORTANTE**: Leer OPS-KE-EMAIL-001 — la presencia de "Error" en el asunto NO determina el estado. Solo la tabla de reglas es fuente de verdad.

## Steps

### 1. Cargar la tabla de reglas
```bash
# Cargar las reglas desde la fuente configurada (archivo/BD)
python -m clasificacion.load_rules
```
- Confirmar que la tabla tiene al menos las reglas documentadas en DOM-EMAIL-001.

### 2. Ejecutar clasificación sobre correos pendientes
```bash
python -m clasificacion.run --date <YYYY-MM-DD>
```
- Para cada correo sin clasificar:
  1. Extraer el campo `subject`.
  2. Buscar coincidencia (contains) contra cada patrón de la tabla de reglas, **en orden de especificidad** (patrones más largos/específicos primero).
  3. Asignar `cadena` y `estado` según la regla que matchea.
  4. Si ninguna regla matchea → marcar como `"NO CATALOGADO"`.

### 3. Separar por prioridad
- **Cola de prioridad ALTA**: correos con estado `NOTOK` o `INC`.
- **Cola estándar**: correos con estado `OK`.
- **Cola de revisión**: correos `NO CATALOGADO`.

### 4. Generar alertas inmediatas
- Si hay correos NOTOK o INC → enviar notificación inmediata al equipo (email, Slack, Teams).
- Incluir: asunto del correo, cadena detectada, hora de recepción.

### 5. Registrar resultados
- Actualizar cada correo en la base de datos con: `cadena`, `estado`, `hora_clasificacion`, `regla_aplicada`.

## Validation

- [ ] Todo correo procesado tiene un estado asignado (OK, NOTOK, INC, o NO_CATALOGADO).
- [ ] Los correos clasificados como NOTOK/INC coinciden con los que la tabla de reglas define como tal (verificar contra DOM-EMAIL-001).
- [ ] No hay correos con "Error" en el asunto clasificados como NOTOK si la regla los define como OK (prevención de OPS-KE-EMAIL-001).
- [ ] Los correos NO_CATALOGADO se listan para revisión.

## Rollback

- Si la clasificación se ejecutó con una tabla de reglas incorrecta:
  1. Marcar todos los correos del batch como `pendiente_reclasificacion`.
  2. Corregir la tabla de reglas.
  3. Re-ejecutar: `python -m clasificacion.run --date <YYYY-MM-DD> --reclassify`
