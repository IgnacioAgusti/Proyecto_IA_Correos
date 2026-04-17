---
id: DOM-001
type: DOM
layer: Business
status: draft
confidence: medium
dependencies: []
---

# DOM-001: Flujo y Clasificación de Correos

## Intent
Establecer las reglas de negocio base que determinan qué correos importan a la empresa, cómo descartar el ruido (correos repetitivos/automáticos) y qué eventos disparan la redacción de un nuevo correo o un informe.

## Definition
1. **Filtrado de Ruido (Correos Repetitivos)**:
   - Se debe ignorar cualquier correo que no contenga un estado explícito de la base de datos o de operaciones económicas, a menos que un humano lo marque.
   - Las reglas de filtrado se refinarán en specs derivados, pero de base: publicidades, notificaciones automatizadas del sistema (sin valor económico) son descartables.
2. **Identificación de Estados Clave**:
   - El dominio reconoce ciertos "estados" en operaciones económicas (ej. "pagado", "en revisión", "rechazado").
   - Si un correo contiene un identificador de operación y uno de estos estados, se considera **Correo Clave**.
3. **Redacción de Respuestas**:
   - Cuando llega un Correo Clave con información accionable, el sistema entra en modo "generación de respuesta", redactando un correo en base a la información extraída.
4. **Agentes de Fin de Día**:
   - Al final de la jornada laboral, un agente de IA consolidará todos los Correos Clave y los "Importantes" (no repetitivos) que han llegado, elaborando un único informe ejecutivo para el equipo.

## Acceptance Criteria
- [ ] El sistema de clasificación no genera falsos positivos sobre correos que son "repetitivos" pero incluían información de un estado económico vital.
- [ ] Un correo redactado siempre cita o hace referencia a los datos clave del correo original que activó esa respuesta.
- [ ] El resumen de update al equipo se puede generar una vez al día resumiendo correctamente los eventos y las respuestas enviadas.
