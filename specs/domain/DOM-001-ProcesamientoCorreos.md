---
id: DOM-EMAIL-001
type: knowledge
layer: domain
title: Reglas de Negocio para Clasificación y Procesamiento de Correos TRAMES
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [clasificacion, cadenas-jcl, estados, reglas-negocio, trames]
dependencies:
  - id: ARCH-EMAIL-001
    type: constrained-by
---

# DOM-EMAIL-001: Reglas de Negocio — Clasificación y Procesamiento de Correos

## Intent

Establecer las reglas de negocio que determinan cómo se clasifican los correos enviados por las cadenas JCL de los sistemas de MAPFRE - TRAMES, qué correos son accionables, y qué eventos disparan la generación de informes o respuestas.

## Definition

### 1. Origen de los Correos

Los correos provienen de cadenas JCL que ejecutan procesos batch múltiples veces al día para los siguientes sistemas de negocio:

| Sistema | Descripción |
|---------|-------------|
| **CAS** | Sistema de gestión de casos |
| **SIP** | Sistema de información de pólizas |
| **CICOS** | Sistema de apertura/gestión CICOS |
| **GESCOL** | Gestión de cobros/cobranzas |
| **TVP** | Sistema TVP (autogestión de errores) |
| **U01xxxxx** | Jobs específicos con códigos numéricos |

### 2. Regla de Clasificación: Asunto → Cadena → Estado

El estado de un correo se determina por **matching del asunto** contra una tabla de reglas. **IMPORTANTE**: El hecho de que un asunto contenga la palabra "Error" NO implica que el estado sea NOTOK. Muchos correos con "Error" en el asunto son informativos y su estado real es **OK**.

**Estados posibles**:
- **OK**: La cadena ejecutó correctamente o el error es informativo/esperado.
- **NOTOK**: La cadena falló de forma real y requiere atención.
- **INC**: Se ha generado una incidencia que requiere seguimiento.

### 3. Tabla de Reglas Vigente

| Asunto (contiene)                                              | Cadena     | Estado |
|---------------------------------------------------------------|------------|--------|
| Error: APLICACION GESCOL                                       | GESCOL     | OK     |
| REAL: Error en Envios de Mensajes del SIP                      | SIP        | OK     |
| REAL: Error en APERTURA CICOS                                  | CICOS      | OK     |
| has been assigned to your group                                | INCIDENCIA | INC    |
| REAL: Error en APERTURA CAS                                    | CAS        | OK     |
| REAL: Error en PK_Mantenimiento_CAS                            | CAS        | OK     |
| REAL: Error en CAS                                             | CAS        | NOTOK  |
| REAL: Resumen diario de recepcion CAS del dia                  | CAS        | OK     |
| REAL: Liquidacion Diaria de expedientes CAS                    | CAS        | OK     |
| REAL: Recepcion fichero de cas                                 | CAS        | OK     |
| REAL: Tratamiento de documentos CAS (PR_J_TRATA_DOC_CAS)      | CAS        | OK     |
| U0101043-NOTOK                                                 | U0101043   | OK     |
| U0101013-NOTOK                                                 | U0101013   | OK     |
| U0101036-NOTOK                                                 | U0101036   | OK     |
| Error ORA-01422 en job U0101013                                | U0101013   | OK     |
| Carga del fichero SEMANAL de SALDOS CAS en TRAMES              | CAS        | OK     |
| R01T02EY: Fichero CAS Semanal.                                | CAS        | OK     |
| R01T02EX: Fichero CAS Semanal.                                | CAS        | OK     |
| REAL: CAS: Enviado Asiento a Tron                              | CAS        | OK     |
| REAL: pr_t_liq_diaria_cas                                      | CAS        | OK     |
| REAL: Error en pk_correo_cicos.pr_list_envio                   | CICOS      | OK     |
| Autogestion Errores                                            | TVP        | OK     |
| REAL: Error en Envios de encargos del SIP                      | SIP        | OK     |
| RETORNO DE APERTURA NO CORRECTO TSA ATENAUS-PRODUC             | APERTURA   | NOTOK  |

### 4. Correos Clave (Accionables)

Un correo se considera **Clave** cuando:
- Su estado es **NOTOK** (fallo real de cadena)
- Su estado es **INC** (incidencia asignada)
- Contiene información que contradice un estado previo del mismo día

### 5. Correos Descartables (Ruido)

- Correos con estado **OK** que no aportan información nueva → se registran pero no generan acción.
- Publicidades, newsletters, notificaciones genéricas de Google.
- Correos duplicados exactos (mismo asunto, mismo remitente, mismo día).

### 6. Informe de Fin de Día

Al cierre de la jornada, se consolidan todos los estados del día agrupados por cadena/sistema, priorizando:
1. Cadenas con estado **NOTOK** o **INC** (resumen de qué falló)
2. Cadenas con estado **OK** (confirmación de ejecución correcta)
3. Correos no catalogados (sin regla de matching)

## Acceptance Criteria

- [ ] Un correo cuyo asunto contiene "Error" pero está mapeado como OK **nunca** se clasifica como NOTOK.
- [ ] Un correo con estado NOTOK o INC siempre genera una alerta visible en el informe diario.
- [ ] Si llega un correo cuyo asunto no matchea con ninguna regla, se marca como "NO CATALOGADO" y se incluye en el informe para revisión humana.
- [ ] El informe diario agrupa correctamente por cadena y muestra el estado final consolidado del día.
- [ ] Las reglas de clasificación son actualizables sin modificar código fuente.
