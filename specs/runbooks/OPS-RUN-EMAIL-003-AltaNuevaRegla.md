---
id: OPS-RUN-EMAIL-003
type: knowledge
layer: operations
title: Alta de nueva regla de clasificación para cadena JCL
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [regla-nueva, alta, clasificacion, cadena-jcl]
dependencies:
  - id: DOM-EMAIL-001
    type: constrained-by
  - id: OPS-KE-EMAIL-002
    type: resolves-with
---

# OPS-RUN-EMAIL-003: Alta de Nueva Regla de Clasificación

## Trigger

- Se detecta un correo marcado como `NO CATALOGADO` durante la clasificación (OPS-RUN-EMAIL-002).
- El equipo de desarrollo informa el despliegue de una nueva cadena JCL.
- Se modifica el formato del asunto de una cadena existente.

## Prerequisites

- Al menos un correo de ejemplo de la cadena nueva/modificada.
- Confirmación del equipo de operaciones sobre qué estado corresponde (OK / NOTOK / INC).
- Acceso a la tabla de reglas de clasificación.

## Steps

### 1. Recopilar información de la nueva cadena

| Campo          | Valor                        |
|----------------|------------------------------|
| Asunto (patrón de matching) | Texto exacto o substring que identifica la cadena |
| Cadena         | Nombre del sistema/cadena    |
| Estado         | OK / NOTOK / INC             |
| ¿Es "Error" informativo? | Sí / No              |
| Fuente de confirmación | Persona/equipo que validó el estado |

### 2. Verificar que no existe conflicto con reglas existentes
- Buscar en la tabla de reglas si el patrón del nuevo asunto podría matchear con una regla preexistente.
- Si hay conflicto, el patrón más específico (más largo) debe tener prioridad.

### 3. Añadir la regla a la fuente de configuración
```bash
# Editar la fuente de reglas (archivo de configuración o BD)
# Formato: patrón_asunto | cadena | estado
```
- Añadir una línea con el nuevo patrón.
- Si la regla proviene de una modificación de asunto, marcar la regla anterior como deprecada (no eliminarla inmediatamente por si quedan correos antiguos en cola).

### 4. Actualizar DOM-EMAIL-001
- Añadir la nueva regla a la sección "Tabla de Reglas Vigente" de la spec de dominio.
- Incrementar la versión de DOM-EMAIL-001.

### 5. Re-clasificar correos pendientes
```bash
python -m clasificacion.run --status NO_CATALOGADO --reclassify
```

### 6. Verificar resultado
- Confirmar que los correos previamente NO_CATALOGADO ahora tienen el estado correcto.

## Validation

- [ ] La nueva regla no genera conflictos con reglas existentes.
- [ ] Los correos previamente NO_CATALOGADO ahora se clasifican correctamente.
- [ ] DOM-EMAIL-001 está actualizado con la nueva regla.
- [ ] Al menos un correo de ejemplo valida que la regla funciona.

## Rollback

- Eliminar la regla recién añadida de la configuración.
- Re-ejecutar clasificación para revertir los correos afectados a `NO_CATALOGADO`.
- Restaurar la versión anterior de DOM-EMAIL-001.
