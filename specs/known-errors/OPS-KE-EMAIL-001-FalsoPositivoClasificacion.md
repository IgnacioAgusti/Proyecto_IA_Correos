---
id: OPS-KE-EMAIL-001
type: knowledge
layer: operations
title: Falso positivo en clasificación — correo con "Error" en asunto clasificado incorrectamente
status: draft
confidence: high
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [clasificacion, falso-positivo, reglas-asunto]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: ARCH-EMAIL-001
    type: constrained-by
  - id: OPS-RUN-EMAIL-002
    type: resolves-with
---

# OPS-KE-EMAIL-001: Falso Positivo en Clasificación de Estado

## Symptoms

- Un correo cuyo asunto contiene "Error" se interpreta manualmente (o por el sistema) como un fallo real (NOTOK), cuando la tabla de reglas lo define como **OK**.
- Ejemplo: `"Error: APLICACION GESCOL"` → el operador asume fallo, pero el estado correcto es OK (error informativo).
- Ejemplo inverso: `"REAL: Error en CAS"` → parece informativo como los demás, pero su estado real es **NOTOK** (fallo real).
- Consecuencia: se escalan incidencias falsas o se ignoran fallos reales.

## Root Cause

La palabra "Error" en el asunto de las cadenas JCL es ambigua. Muchas cadenas envían correos informativos con "Error" en el asunto como parte de su flujo normal. La única fuente de verdad es la **tabla de reglas de clasificación** (DOM-EMAIL-001), no el texto del asunto.

Adicionalmente, los asuntos de jobs como `U0101043-NOTOK` contienen literalmente "NOTOK" pero su estado real mapeado es **OK**, lo cual es contraintuitivo.

## Diagnosis

1. Identificar el correo mal clasificado.
2. Buscar el asunto exacto en la tabla de reglas de DOM-EMAIL-001.
3. Si el asunto aparece en la tabla → el estado correcto es el que define la tabla.
4. Si el asunto NO aparece en la tabla → ver OPS-KE-EMAIL-002 (correo no catalogado).

## Resolution

### Immediate
- Verificar el estado correcto en la tabla de reglas (DOM-EMAIL-001).
- Corregir la clasificación manual del correo afectado.
- Si se escaló una incidencia falsa, cerrarla con nota explicativa.

### Definitive
- Implementar el motor de clasificación automática que aplica la tabla de reglas sin intervención humana → ejecutar OPS-RUN-EMAIL-002.
- Eliminar la interpretación manual del asunto como fuente de clasificación.

## Prevention

- Todo operador nuevo debe ser instruido sobre la diferencia entre "Error" informativo y "Error" real.
- La tabla de reglas (DOM-EMAIL-001) debe estar siempre accesible y actualizada.
- Incluir validación cruzada: si un operador marca un correo OK como NOTOK, el sistema debe advertir que contradice la regla.

## Occurrence Count

Frecuente (estimación: 2-3 veces por semana en proceso manual).
