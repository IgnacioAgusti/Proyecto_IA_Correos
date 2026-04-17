---
id: OPS-KE-EMAIL-002
type: knowledge
layer: operations
title: Correo de cadena JCL no catalogada — asunto sin regla de matching
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [clasificacion, cadena-nueva, regla-faltante]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: OPS-RUN-EMAIL-003
    type: resolves-with
---

# OPS-KE-EMAIL-002: Correo de Cadena No Catalogada

## Symptoms

- Llega un correo a la bandeja cuyo asunto no coincide con ninguna regla de la tabla de clasificación (DOM-EMAIL-001).
- El correo puede provenir de:
  - Una cadena JCL nueva que se desplegó sin notificar al equipo de mantenimiento.
  - Una cadena existente cuyo asunto cambió (por ejemplo, se añadió un prefijo o se modificó el formato).
  - Un sistema externo que comenzó a enviar correos a la cuenta compartida.
- Consecuencia: el correo se ignora silenciosamente, posiblemente ocultando un fallo real.

## Root Cause

La tabla de reglas de clasificación es estática y solo cubre las cadenas conocidas en el momento de su creación. Cuando se despliegan nuevas cadenas o se modifican asuntos existentes, la tabla queda desactualizada.

No existe un mecanismo de detección proactiva de correos sin regla de matching.

## Diagnosis

1. Revisar la bandeja de correos procesados buscando aquellos marcados como "NO CATALOGADO" o sin estado asignado.
2. Verificar que el remitente sea legítimo (parte de los sistemas TRAMES).
3. Consultar al equipo de operaciones si se ha desplegado una nueva cadena o modificado un asunto de cadena existente.
4. Analizar el contenido del correo para determinar si es informativo (OK) o requiere acción (NOTOK/INC).

## Resolution

### Immediate
- Clasificar manualmente el correo no catalogado examinando su contenido.
- Si es un fallo real, escalar como incidencia.

### Definitive
- Añadir la nueva regla a la tabla de clasificación → ejecutar OPS-RUN-EMAIL-003.
- Implementar alerta automática cuando se detecte un correo sin regla de matching.

## Prevention

- Establecer un proceso con los equipos de desarrollo de cadenas JCL para que notifiquen al equipo de mantenimiento antes de desplegar nuevas cadenas o modificar asuntos.
- Implementar una revisión semanal de correos "NO CATALOGADOS".
- Añadir un RULE: toda nueva cadena JCL debe tener su regla de clasificación creada antes de pasar a producción.

## Occurrence Count

Estimación: 1-2 veces al mes.
