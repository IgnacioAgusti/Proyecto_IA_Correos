---
id: OPS-KE-EMAIL-004
type: knowledge
layer: operations
title: Estado inconsistente de cadena CAS — múltiples correos con estados contradictorios en el mismo día
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [cas, estado-inconsistente, consolidacion, multiples-correos]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: OPS-RUN-EMAIL-004
    type: resolves-with
---

# OPS-KE-EMAIL-004: Estado Inconsistente de Cadena — Múltiples Correos Contradictorios

## Symptoms

- La cadena **CAS** (y potencialmente otras) envía múltiples correos al día, cada uno reportando el estado de un paso diferente del proceso:
  - `"REAL: Error en APERTURA CAS"` → OK
  - `"REAL: Liquidacion Diaria de expedientes CAS"` → OK
  - `"REAL: Error en CAS"` → **NOTOK**
  - `"REAL: CAS: Enviado Asiento a Tron"` → OK
- El operador recibe 10+ correos de CAS, donde 9 son OK y 1 es NOTOK.
- **Confusion**: ¿cuál es el estado "final" de CAS hoy? ¿Está bien o no?
- El operador puede reportar "CAS OK" al equipo sin haber detectado el único NOTOK.

## Root Cause

- Las cadenas JCL están compuestas por múltiples pasos/jobs que se ejecutan de forma independiente.
- Cada paso envía su propio correo de estado.
- No existe un mecanismo de consolidación que determine el estado global de la cadena.
- La regla implícita de negocio es: **si al menos un correo de la cadena es NOTOK, la cadena completa es NOTOK** (lógica worst-case). Pero esto no está formalizado.

## Diagnosis

1. Filtrar todos los correos del día que pertenecen a la cadena en cuestión.
2. Si alguno tiene estado NOTOK → el estado consolidado de la cadena es NOTOK.
3. Si alguno tiene estado INC → el estado consolidado es INC.
4. Solo si todos son OK → el estado consolidado es OK.

## Resolution

### Immediate
- Revisar manualmente TODOS los correos de la cadena afectada, no solo el último recibido.
- Aplicar la regla worst-case: un solo NOTOK marca toda la cadena como NOTOK.

### Definitive
- Implementar consolidación automática a nivel de cadena en el Módulo de Informe Diario: agrupar por cadena, aplicar worst-case, y mostrar el estado consolidado.
- Incluir en el informe diario la lista completa de ejecuciones con sus estados individuales bajo cada cadena.

## Prevention

- Formalizar la regla de consolidación worst-case en DOM-EMAIL-001.
- El informe diario debe siempre mostrar el estado **consolidado** de la cadena, no los estados individuales de cada paso sin contexto.
- Considerar implementar un resumen visual (tabla cadena × estado) como primera vista del informe.

## Occurrence Count

Frecuente — ocurre cualquier día en que una cadena multi-paso tiene un fallo parcial. Estimación: 3-5 veces al mes para CAS.
