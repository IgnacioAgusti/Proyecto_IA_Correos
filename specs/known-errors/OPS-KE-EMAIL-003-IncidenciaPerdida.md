---
id: OPS-KE-EMAIL-003
type: knowledge
layer: operations
title: Incidencia (INC) perdida entre el ruido de correos OK
status: draft
confidence: high
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [incidencia, prioridad, ruido, deteccion]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-RUN-EMAIL-002
    type: resolves-with
---

# OPS-KE-EMAIL-003: Incidencia (INC) Perdida Entre Correos OK

## Symptoms

- Un correo con estado **INC** (ej: asunto contiene `"has been assigned to your group"`) llega a la bandeja mezclado entre decenas de correos informativos con estado OK.
- El operador, al procesar manualmente la bandeja, no detecta el correo INC a tiempo.
- La incidencia no se atiende dentro del SLA.
- Consecuencia: escalamiento por incumplimiento de SLA, pérdida de confianza del cliente/usuario.

## Root Cause

- El volumen de correos OK es muy superior al de correos INC/NOTOK (ratio estimado 20:1 o más).
- El proceso manual de lectura secuencial no prioriza correos por estado.
- No existe alerta inmediata cuando llega un correo INC.
- El asunto `"has been assigned to your group"` no es visualmente llamativo comparado con los correos que contienen "Error" o "REAL:".

## Diagnosis

1. Revisar si hay correos INC sin procesar en el día.
2. Verificar la hora de llegada del correo INC vs la hora en que fue detectado.
3. Calcular el gap de detección (tiempo entre llegada e identificación).

## Resolution

### Immediate
- Buscar inmediatamente en la bandeja todos los correos con `"has been assigned to your group"` del día.
- Procesar los INC pendientes con máxima prioridad.

### Definitive
- Implementar clasificación automática que separe correos INC/NOTOK del flujo OK → los estados NOTOK e INC deben procesarse en una cola de prioridad alta.
- Configurar alertas en tiempo real (notificación push, Slack, Teams) cuando un correo INC es detectado.

## Prevention

- Eliminar el procesamiento 100% secuencial manual: los correos INC/NOTOK deben estar siempre visibles antes que los OK.
- Implementar un dashboard o vista filtrada que muestre solo correos accionables.

## Occurrence Count

Estimación: 1-2 veces por semana (cuando la carga de correos es alta).
