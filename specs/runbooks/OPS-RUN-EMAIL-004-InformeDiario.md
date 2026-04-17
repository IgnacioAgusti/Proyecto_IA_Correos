---
id: OPS-RUN-EMAIL-004
type: knowledge
layer: operations
title: Generación del informe diario de estado de cadenas JCL
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [informe, diario, consolidacion, reporte, estado]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-KE-EMAIL-004
    type: resolves-with
---

# OPS-RUN-EMAIL-004: Generación del Informe Diario de Estado

## Trigger

- **Automático**: Se ejecuta al final de la jornada laboral (ej: 17:00 o 18:00 hora local).
- **Manual**: Cuando el equipo solicita un reporte parcial durante el día (ej: mediodía).

## Prerequisites

- Todos los correos del día ingestados (OPS-RUN-EMAIL-001) y clasificados (OPS-RUN-EMAIL-002).
- Base de datos con estados actualizados.
- (Opcional) Acceso al LLM para generación de resumen en lenguaje natural.

## Steps

### 1. Extraer todos los correos clasificados del día
```bash
python -m informe.extract --date <YYYY-MM-DD>
```

### 2. Consolidar estados por cadena (regla worst-case)
Para cada cadena con correos en el día, aplicar la regla de consolidación:
- Si **algún** correo de la cadena es `NOTOK` → estado consolidado = **NOTOK**
- Si **algún** correo es `INC` → estado consolidado = **INC**
- Solo si **todos** son `OK` → estado consolidado = **OK**
- Listar por separado las cadenas con correos `NO_CATALOGADO`

> **IMPORTANTE**: ver OPS-KE-EMAIL-004 — cadenas como CAS envían 10+ correos/día. No basta con mirar el último.

### 3. Generar la tabla resumen

```
═══════════════════════════════════════════════════════
           INFORME DIARIO — <FECHA>
═══════════════════════════════════════════════════════

 CADENA       │ ESTADO │ CORREOS │ DETALLE
──────────────┼────────┼─────────┼─────────────────
 CAS          │ NOTOK  │ 12      │ 11 OK, 1 NOTOK
 GESCOL       │ OK     │ 2       │ 2 OK
 SIP          │ OK     │ 3       │ 3 OK
 CICOS        │ OK     │ 2       │ 2 OK
 INCIDENCIA   │ INC    │ 1       │ 1 INC
 APERTURA     │ NOTOK  │ 1       │ 1 NOTOK
 U0101043     │ OK     │ 1       │ 1 OK
 NO CATALOGADO│ ???    │ 2       │ Requiere revisión
═══════════════════════════════════════════════════════

 ⚠ ACCIONES REQUERIDAS:
   • CAS: "REAL: Error en CAS" — fallo real detectado
   • APERTURA: "RETORNO DE APERTURA NO CORRECTO..." — fallo
   • INCIDENCIA: ticket asignado, verificar seguimiento
   • 2 correos sin catalogar — revisar y añadir regla
```

### 4. (Opcional) Generar resumen con agente IA
```bash
python -m informe.generate_summary --date <YYYY-MM-DD> --use-llm
```
- El agente IA recibe como contexto: la tabla resumen + los correos NOTOK/INC completos.
- Genera un párrafo ejecutivo en lenguaje natural para enviar al equipo.

### 5. Enviar informe
- Distribuir al equipo por el canal acordado (email, Slack, Teams).
- Archivar en la base de datos para histórico.

## Validation

- [ ] Todas las cadenas que enviaron correos en el día aparecen en el informe.
- [ ] El estado consolidado de cada cadena refleja la regla worst-case (un NOTOK marca toda la cadena).
- [ ] Los correos NOTOK/INC tienen detalle específico (asunto y hora de recepción).
- [ ] Los correos NO_CATALOGADO están listados para revisión.
- [ ] El informe se envía antes del cierre de la jornada.

## Rollback

- El informe es un reporte de lectura; no modifica estados.
- Si se detecta un error en el informe, generar un informe corregido con nota: `"[CORRECCIÓN] Informe del <FECHA>"`.
