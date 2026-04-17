---
id: ARCH-EMAIL-001
type: knowledge
layer: architecture
title: Pila Tecnológica y Arquitectura del Sistema de Lectura de Correos
status: draft
confidence: medium
version: "0.1.0"
owner: equipo-mantenimiento
domain: email-processing
tags: [gmail, python, pipeline, arquitectura]
dependencies: []
---

# ARCH-EMAIL-001: Pila Tecnológica y Arquitectura del Sistema

## Overview

Sistema de procesamiento automatizado de correos electrónicos para el equipo de mantenimiento de MAPFRE - TRAMES. Las cadenas JCL de múltiples sistemas de negocio (CAS, SIP, CICOS, GESCOL, TVP, entre otros) envían correos de estado a una cuenta centralizada de Gmail. Actualmente este procesamiento se realiza de forma manual.

## Components

### 1. Módulo de Ingesta (`ingesta/`)
- **Tecnología**: Python + Gmail API (google-api-python-client)
- **Responsabilidad**: Conectarse a Gmail vía OAuth2, extraer correos del día, persistirlos en crudo para procesamiento posterior.
- **Patrón**: Adaptador (Puerto/Adaptador) — la fuente de datos (Gmail) se abstrae detrás de una interfaz para facilitar testing y posibles fuentes alternativas.

### 2. Módulo de Clasificación (`clasificacion/`)
- **Tecnología**: Python (motor de reglas basado en la tabla de mapeo Asunto → Cadena → Estado)
- **Responsabilidad**: Aplicar reglas de matching sobre el campo `subject` de cada correo para determinar la cadena JCL de origen y su estado (OK / NOTOK / INC).
- **Patrón**: Strategy — las reglas de clasificación se cargan desde una fuente configurable (inicialmente archivo, potencialmente BD).

### 3. Módulo de Generación de Correos (`generacion/`)
- **Tecnología**: Python + LLM (por definir framework: LangChain / API directa de Gemini/Claude)
- **Responsabilidad**: Redactar correos de respuesta o resumen basándose en los Correos Clave identificados y los estados extraídos.
- **Patrón**: Template + IA — los prompts del agente IA siempre se inyectan desde las specs de dominio (DOM).

### 4. Módulo de Informe Diario (`informe/`)
- **Tecnología**: Python + LLM
- **Responsabilidad**: Consolidar todos los estados del día y generar un informe ejecutivo para el equipo.

### 5. Persistencia (`persistencia/`)
- **Tecnología**: Base de datos relacional (SQLite para desarrollo, PostgreSQL para producción — pendiente ADR)
- **Responsabilidad**: Almacenar correos procesados, estados, reglas de clasificación, historial de informes.

## Dependencies

```
Gmail (cuenta centralizada)
    │
    ▼
[1. Ingesta] ──OAuth2──▶ Gmail API
    │
    ▼
[5. Persistencia] ◄── almacena correos en crudo
    │
    ▼
[2. Clasificación] ──lee reglas──▶ Tabla de Mapeo (Asunto→Cadena→Estado)
    │
    ├── OK ──────▶ registro silencioso
    ├── NOTOK ───▶ [3. Generación de Correos]
    └── INC ─────▶ [3. Generación de Correos] (prioridad alta)
                        │
                        ▼
                  [4. Informe Diario] ──▶ Equipo
```

## Integration Points

| Sistema externo       | Protocolo     | Credenciales         | Rate Limits conocidos       |
|-----------------------|---------------|----------------------|-----------------------------|
| Gmail API             | REST / OAuth2 | Service Account o App credentials | 250 quota units/seg, 1.5M/día |
| LLM (por definir)    | REST API      | API Key              | Depende del proveedor       |
| Cadenas JCL (TRAMES) | Email (pasivo) | N/A — solo recibimos | N/A                         |

## Acceptance Criteria

- [ ] Todo nuevo componente tecnológico se justifica mediante un ADR en `specs/governance/adrs/`.
- [ ] La conexión con Gmail se abstrae detrás de un puerto (interface), sin estar hardcodeada en el dominio.
- [ ] Las reglas de clasificación son configurables y versionadas, no hardcodeadas en código.
- [ ] Las invocaciones a LLM respetan rate limits e implementan retry con backoff exponencial.
- [ ] El pipeline soporta ejecución en seco (dry-run) para testing sin enviar correos reales.
