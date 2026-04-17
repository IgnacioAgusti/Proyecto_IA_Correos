# Manifiesto KDD (Knowledge-Driven Development)

Este repositorio actúa como la fuente de verdad del proyecto **Lectura de Correos**. Seguimos la metodología KDD (Knowledge-Driven Development):

1. **La Verdad Vive en las Specs**: El objetivo principal no es generar código rápido de forma no trazable (*vibe coding*). Todo código generado debe estar respaldado y restringido por una especificación previa.
2. **Activación Contextual**: Al ejecutar una tarea de código (`WRK-TASK`), el agente nunca debe asumir las reglas de negocio o la arquitectura. Debe leer el campo `activates` de las Specs de trabajo para inyectar en su contexto los persistentes más relevantes (ej. `DOM-001`, `ARCH-001`). *Nota: Limítate a 3-5 specs simultáneas para no saturar la ventana de memoria.*
3. **Ciclo de Consolidación**: Después de completar el código ("Work Artifacts"), ejecuta un ciclo de consolidación.
   - Si descubrimos nuevos patrones técnicos -> **Actualizar ARCH**
   - Si se clarificaron reglas de negocio -> **Actualizar DOM**
   - Si se tomaron decisiones técnicas importantes -> **Crear un ADR** en `governance/adrs/`

## Estructura de Ejes del Conocimiento

- **Conocimiento Persistente** (`architecture/`, `domain/`, `features/`)
- **Trabajo Efímero** (`work/wrk-spec/`, `work/wrk-plan/`, `work/wrk-task/`)
- **Gobernanza** (`governance/adrs/`, `governance/rules/`)
