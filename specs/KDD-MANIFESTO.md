# Manifiesto KDD (Knowledge-Driven Development)

Este repositorio actúa como la fuente de verdad del proyecto **Lectura de Correos** para el equipo de mantenimiento de **MAPFRE - TRAMES**.

Seguimos la metodología KDD (Knowledge-Driven Development):

1. **La Verdad Vive en las Specs**: El objetivo principal no es generar código rápido de forma no trazable (*vibe coding*). Todo código generado debe estar respaldado y restringido por una especificación previa.
2. **Activación Contextual**: Al ejecutar una tarea de código (`WRK-TASK`), el agente nunca debe asumir las reglas de negocio o la arquitectura. Debe leer el campo `activates` de las Specs de trabajo para inyectar en su contexto los persistentes más relevantes (ej. `DOM-EMAIL-001`, `ARCH-EMAIL-001`). *Nota: Limítate a 3-5 specs simultáneas para no saturar la ventana de memoria.*
3. **Ciclo de Consolidación**: Después de completar el código ("Work Artifacts"), ejecuta un ciclo de consolidación.
   - Si descubrimos nuevos patrones técnicos → **Actualizar ARCH**
   - Si se clarificaron reglas de negocio → **Actualizar DOM**
   - Si se tomaron decisiones técnicas importantes → **Crear un ADR** en `specs/governance/adrs/`

---

## Estructura del Repositorio de Specs

```
specs/
├── KDD-MANIFESTO.md              # Este documento
│
├── architecture/                  # ARCH — Mapa del sistema
│   └── ARCH-EMAIL-001-TechStack.md
│
├── domain/                        # DOM — Reglas de negocio
│   └── DOM-EMAIL-001-ProcesamientoCorreos.md
│
├── known-errors/                  # OPS-KE — Patrones de fallo conocidos
│   ├── OPS-KE-EMAIL-001-FalsoPositivoClasificacion.md
│   ├── OPS-KE-EMAIL-002-CorreoNoCatalogado.md
│   ├── OPS-KE-EMAIL-003-IncidenciaPerdida.md
│   ├── OPS-KE-EMAIL-004-EstadoInconsistenteCadena.md
│   └── OPS-KE-GMAIL-001-PerdidaAccesoGmail.md
│
├── runbooks/                      # OPS-RUN — Procedimientos operativos
│   ├── OPS-RUN-EMAIL-001-IngestaDiaria.md
│   ├── OPS-RUN-EMAIL-002-ClasificacionReglas.md
│   ├── OPS-RUN-EMAIL-003-AltaNuevaRegla.md
│   ├── OPS-RUN-EMAIL-004-InformeDiario.md
│   └── OPS-RUN-GMAIL-001-CredencialesOAuth2.md
│
├── features/                      # FEAT — Casos de uso (por crear)
│
├── work/                          # Trabajo efímero
│   ├── wrk-spec/                  # WRK-SPEC — Alcance funcional
│   ├── wrk-plan/                  # WRK-PLAN — Plan técnico
│   └── wrk-task/                  # WRK-TASK — Unidad atómica de trabajo
│
└── governance/                    # Gobernanza
    ├── adrs/                      # ADR — Decisiones de arquitectura
    └── rules/                     # RULE — Reglas permanentes
```

---

## Taxonomía de Specs

| Tipo      | ID Prefix   | Eje         | Qué captura                  | Cuándo crear                          |
|-----------|-------------|-------------|------------------------------|---------------------------------------|
| **Known Error** | OPS-KE | Conocimiento | Patrón de fallo: síntomas, causa, resolución | Cuando un fallo se repite o es de alto impacto |
| **Runbook**     | OPS-RUN | Conocimiento | Procedimiento: trigger, pasos, validación, rollback | Cuando un procedimiento se ejecuta más de una vez |
| **Architecture** | ARCH   | Conocimiento | Mapa del sistema: componentes, dependencias | Al documentar o cambiar un sistema |
| **Domain**       | DOM    | Conocimiento | Reglas de negocio, restricciones | Al establecer o clarificar reglas |
| **Feature**      | FEAT   | Conocimiento | Comportamiento de usuario | Al definir funcionalidades |
| **Incident**     | WRK-INC | Trabajo    | Incidente concreto: qué pasó, resolución | Al resolver un P1/P2 |
| **Decision**     | ADR    | Gobernanza  | Decisión con contexto y razonamiento | Tras un post-mortem o cambio relevante |
| **Rule**         | RULE   | Gobernanza  | Restricción permanente | Cuando una práctica se convierte en norma |

---

## Anatomía de una Spec

Cada spec tiene: **YAML frontmatter** (metadata legible por máquina) + **Markdown body** (contenido legible por humano).

### Frontmatter obligatorio

```yaml
---
id: OPS-KE-EMAIL-001              # Identificador único: TYPE-AREA-NNN
type: knowledge                    # knowledge | work | governance
layer: operations                  # operations | architecture | domain
title: Descripción corta
status: draft                      # draft → active → deprecated
confidence: medium                 # low | medium | high
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [tag1, tag2]
dependencies:
  - id: ARCH-EMAIL-001
    type: constrained-by           # constrained-by | resolves-with | activates | extends
---
```

### Relaciones entre specs

| Relación         | Significado                                    |
|------------------|------------------------------------------------|
| `constrained-by` | Debe respetar restricciones de otra spec       |
| `resolves-with`  | Se resuelve ejecutando otro artefacto          |
| `activates`      | Activa conocimiento para una tarea             |
| `mitigated-by`   | Mitigado por un procedimiento                  |
| `extends`        | Añade detalle a otra spec del mismo nivel      |
