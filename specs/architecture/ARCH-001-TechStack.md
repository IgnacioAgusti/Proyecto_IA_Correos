---
id: ARCH-001
type: ARCH
layer: System
status: draft
confidence: high
dependencies: []
---

# ARCH-001: Pila Tecnológica y Patrones Base

## Intent
Definir las tecnologías fundamentales y las decisiones arquitectónicas clave para construir el sistema de "Lectura de Correos", estableciendo una base sólida para la integración con Gmail y la orquestación de agentes de inteligencia artificial de forma segura y mantenible.

## Definition
1. **Lenguaje Base**: El proyecto se desarrollará principalmente en Python debido a su ecosistema avanzado para Inteligencia Artificial y automatización.
2. **Integración con Fuentes de Datos**:
   - Se utilizará la API oficial de Gmail para la ingesta de correos, asegurando un uso adecuado de tokens (OAuth2).
   - Se implementarán interfaces (adaptadores) si es necesario consumir mensajes de una base de datos de negocio.
3. **Persistencia de Estados**: Se utilizará una base de datos relacional para el manejo del estado de las operaciones de negocio y la trazabilidad de qué correos ya fueron procesados o respondidos.
4. **Arquitectura de Agentes IA**:
   - Se estructurará al agente encargado de redacción y lectura en base a un framework como RAG / LangChain / LlamaIndex / AutoGen (por definirse en capa más baja) asegurando que sus *prompts* estén estrictamente inyectados desde el Domain.
5. **Separación de Responsabilidades**:
   - Un pipeline modular: `Ingesta -> Filtrado -> Generación de Correos -> Informe Diario`.

## Acceptance Criteria
- [ ] Todo nuevo componente tecnológico se justifica mediante un ADR en `specs/governance/adrs`.
- [ ] La conexión inicial con Gmail se abstrae detrás de un puerto (interface), sin estar hardcodeada en el dominio.
- [ ] Las reglas técnicas de invocación de IA siempre respetan los límites de rate (rate limits) y reintentos (retry policies).
