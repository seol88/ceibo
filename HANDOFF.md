# Handoff — Fase 3: Solicitud de servicio y titularidad

Documento para que un agente retome el módulo de facturación de agua **sin contexto previo del chat**.

## Tarea actual

Implementar **Fase 3 — Solicitud de servicio y titularidad** según `REQUIREMENTS.md`. Las fases 0–8 están definidas ahí; solo corresponde la Fase 3 en este handoff.

---

## Estado del proyecto

### Completado (Fase 0) ✓

| Item            | Detalle                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Alcance         | Decisiones cerradas (ver tabla abajo)                                                                       |
| Esquema Drizzle | `src/db/agua.ts` — 8 tablas del módulo agua                                                                 |
| Migraciones     | `drizzle/0004_dear_daredevil.sql` (tablas agua), `drizzle/0005_fair_switch.sql` (medidores: `EN_STOCK`, sin `diametro`) |
| Seed tributo    | `scripts/seed-agua.ts` → tributo **Agua** + conceptos _Cargo fijo mensual_ (CGF) y _Consumo de agua_ (CONS) |
| Script npm      | `bun run db:seed-agua`                                                                                      |

### Completado (Fase 1) ✓

| Item             | Detalle                                                                          |
| ---------------- | -------------------------------------------------------------------------------- |
| Schemas          | `src/lib/lotes.schemas.ts` — validación Valibot                                  |
| Server functions | `src/lib/lotes.functions.ts` — listar, buscar, detalle, catálogos, crear, editar |
| Queries          | `src/lib/lotes.queries.ts` — query keys + invalidación                           |
| Rutas            | `/app/lotes` — layout, listado, nuevo, edición (`$loteId`)                       |
| Componentes      | `src/components/lotes/LoteSidebar.tsx`, `LoteFormSection.tsx`, `LoteMedidoresSection.tsx` |
| Navegación       | Entrada "Lotes" en `src/routes/app.tsx`                                          |

### Completado (Fase 2) ✓

| Item             | Detalle                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| Schemas          | `src/lib/medidores.schemas.ts` — alta mínima, edición, asociación lote ↔ medidor                 |
| Server functions | `src/lib/medidores.functions.ts` — ABM medidores, asociar/desasociar lote ↔ medidor              |
| Queries          | `src/lib/medidores.queries.ts` — query keys + invalidación                                       |
| Rutas            | `/app/agua/medidores` — listado, nuevo, edición (`$medidorId`)                                   |
| Componentes      | `MedidorSidebar`, `MedidorFormSection`, `MedidorLotesSection`, `LoteMedidoresSection`, selectors |
| Navegación       | Entrada "Agua" en `src/routes/app.tsx` → `/app/agua/medidores`                                   |

**Decisiones Fase 2 (ya implementadas):**

- Alta de medidor: solo serie, marca, modelo, observaciones → estado `EN_STOCK`.
- `fechaInstalacion` / `fechaRetiro` se asignan al asociar o retirar en un lote (no en el alta).
- Estados: `EN_STOCK`, `INSTALADO`, `RETIRADO`, `EN_REPARACION`.
- Sin campo `diametro` (eliminado en migración 0005).

### Pendiente (Fase 3) — lo que hay que hacer

- [ ] `src/lib/solicitudes-agua.schemas.ts` — validación Valibot (crear solicitud, resolver, filtros bandeja)
- [ ] `src/lib/solicitudes-agua.functions.ts` — crear, aprobar, rechazar, cancelar; consultas listado/detalle
- [ ] `src/lib/solicitudes-agua.queries.ts` — query keys + invalidación
- [ ] Rutas bajo `/app/agua/solicitudes` (bandeja pendientes + formulario nueva solicitud + detalle/resolución)
- [ ] UI: selector de lote, solicitante y titular (personas distintas permitidas)
- [ ] Al **aprobar** `NUEVA` o `RECONEXION` (en transacción):
  - Crear `cuentas_tributarias` tributo Agua (`identificadorPadron` = `lotes.codigo`, `personaId` = titular).
  - Crear registro vigente en `lotes_titulares` (`fechaHasta` nula).
  - Actualizar solicitud: `estado = APROBADA`, `fechaResolucion`, `cuentaTributariaId`.
- [ ] Validación: no aprobar segunda solicitud `NUEVA` si el lote ya tiene titular vigente.
- [ ] Refactor menor del layout `/app/agua`: hoy el sidebar es solo de medidores (`MedidorSidebar`); conviene navegación interna medidores + solicitudes.
- [ ] Ejecutar `vp check` y `vp test` al finalizar

**No implementar en Fase 3:** tarifas, lecturas, facturación masiva, `CAMBIO_TITULAR` (Fase 7).

---

## Decisiones de dominio (referencia rápida)

| Tema                   | Decisión                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| Lote                   | Tabla `lotes` propia; `codigo` = identificador de padrón del servicio de agua                 |
| Integración tributaria | Comprobantes del tributo **Agua** (Fase 6+); cuenta tributaria se crea en Fase 3              |
| Baja de lote           | Lógica: `estado = INACTIVO`, sin DELETE                                                       |
| Medidor                | Alta en `EN_STOCK`; fechas al vincular/retirar en lote (ver `REQUIREMENTS.md` ciclo de vida) |
| Solicitante            | Cualquier persona; solicitante ≠ titular                                                        |
| Titular                | `personaTitularId` → titular de la cuenta tributaria y de `lotes_titulares`                   |
| Cuenta tributaria      | `identificadorPadron` = `lotes.codigo`; tributo **Agua** (`scripts/data/tributo-agua.ts`)     |
| Servicio activo        | Existe titular vigente en `lotes_titulares` (`fechaHasta` nula) para el lote                   |
| Unique cuenta          | `(tributoId, identificadorPadron)` — reutilizar cuenta existente en `RECONEXION` si aplica    |

---

## Fase 3 — Especificación

Ver `REQUIREMENTS.md` sección **Fase 3 — Solicitud de servicio y titularidad** para el detalle completo.

### Objetivo

Tramitar el alta (o reconexión) del servicio de agua en un lote y vincular titular con cuenta tributaria.

### Tablas relevantes (ya migradas en `src/db/agua.ts`)

**`solicitudes_servicio_agua`**

| Campo                  | Uso                                                                 |
| ---------------------- | ------------------------------------------------------------------- |
| `loteId`               | Lote del trámite                                                    |
| `personaSolicitanteId` | Quien inicia (cualquier persona)                                    |
| `personaTitularId`     | Titular de la cuenta                                                |
| `tipoSolicitud`        | `NUEVA`, `RECONEXION`, `BAJA` (`CAMBIO_TITULAR` reservado Fase 7)   |
| `estado`               | `PENDIENTE`, `APROBADA`, `RECHAZADA`, `CANCELADA`                   |
| `cuentaTributariaId`   | Se completa al aprobar (nullable hasta entonces)                    |
| `fechaSolicitud`       | Default now                                                         |
| `fechaResolucion`      | Al aprobar/rechazar                                                 |

**`lotes_titulares`**

| Campo                 | Uso                                                        |
| --------------------- | ---------------------------------------------------------- |
| `loteId`, `personaId` | Titular del servicio en el lote                            |
| `cuentaTributariaId`  | Cuenta Agua del titular para ese padrón                    |
| `fechaDesde` / `fechaHasta` | Vigencia; activo = `fechaHasta` nula                 |

**`cuentas_tributarias`** (`src/db/facturacion-cuenta-corriente-cajas.ts`)

- `personaId`, `tributoId`, `identificadorPadron`, `estado` (`ACTIVO` al crear).
- Unique: `(tributoId, identificadorPadron)`.

### Flujos a implementar

1. **Crear solicitud** — tipo, lote, solicitante, titular, observaciones → `PENDIENTE`.
2. **Bandeja** — listar pendientes (filtro por estado, opcional por lote/tipo).
3. **Aprobar `NUEVA` / `RECONEXION`** — transacción:
   - Verificar lote existe y no hay titular vigente (solo para `NUEVA`).
   - Resolver tributo Agua por nombre (`"Agua"`, ver seed).
   - Insertar o reutilizar cuenta tributaria (`identificadorPadron` = código del lote).
   - Insertar `lotes_titulares` vigente (`fechaDesde` = fecha resolución).
   - Actualizar solicitud a `APROBADA`.
4. **Rechazar / Cancelar** — actualizar estado y `fechaResolucion` (sin tocar titular/cuenta).
5. **Tipo `BAJA`** — crear solicitud permitido; efectos al aprobar: cerrar titular vigente (definir si también inactiva cuenta). `CAMBIO_TITULAR`: solo crear solicitud rechazada o no exponer en UI hasta Fase 7.

### Criterios de aceptación (de REQUIREMENTS)

- Una persona distinta al titular puede solicitar el servicio.
- Al aprobar, el lote queda con titular vigente y cuenta tributaria activa.
- No se aprueba una segunda solicitud `NUEVA` para el mismo lote si ya hay servicio activo.

### Rutas sugeridas

```
src/routes/app/agua/
  route.tsx                    # layout — agregar nav medidores | solicitudes
  medidores/                   # Fase 2 (existente)
  solicitudes/
    index.tsx                  # bandeja (pendientes por defecto)
    nuevo.tsx                  # formulario alta solicitud
    $solicitudId.tsx           # detalle + acciones aprobar/rechazar/cancelar
```

### Patrones de código a copiar

| Qué                         | Archivo referencia                                                          |
| --------------------------- | --------------------------------------------------------------------------- |
| Server functions + UNIQUE   | `src/lib/lotes.functions.ts`, `src/lib/medidores.functions.ts`              |
| Crear cuenta tributaria     | `resolveCuentaTributaria` en `src/lib/comprobantes.functions.ts` (reutilizar lógica o extraer helper compartido) |
| Schemas Valibot             | `src/lib/lotes.schemas.ts`, `src/lib/medidores.schemas.ts`                  |
| Query keys                  | `src/lib/lotes.queries.ts`, `src/lib/medidores.queries.ts`                  |
| Buscar persona              | `searchPersonas` + `PersonaSearchSelector` (`src/components/comprobantes/`) |
| Buscar lote                 | `searchLotes` + `LoteSearchSelector` (`src/components/medidores/`)          |
| Layout módulo agua          | `src/routes/app/agua/route.tsx`                                             |
| Tributo Agua (seed)         | `scripts/data/tributo-agua.ts`, `scripts/seed-agua.ts`                      |

---

## Comandos útiles

```bash
# Setup (otro entorno)
vp install
bun run db:migrate
bun run db:seed-agua

# Desarrollo
vp dev --port 3000

# Validación antes de cerrar Fase 3
vp check
vp test
```

---

## Archivos clave del módulo agua

```
src/db/agua.ts                              # solicitudes_servicio_agua, lotes_titulares
src/db/facturacion-cuenta-corriente-cajas.ts # cuentas_tributarias
src/lib/lotes.*                             # Fase 1
src/lib/medidores.*                         # Fase 2
src/lib/solicitudes-agua.*                  # Fase 3 (crear)
src/routes/app/lotes/                       # lotes (independiente)
src/routes/app/agua/                        # módulo agua
REQUIREMENTS.md                             # plan completo fases 0–8
```

---

## Roadmap posterior (no implementar ahora)

| Fase | Contenido                                                  |
| ---- | ---------------------------------------------------------- |
| 4    | Tarifas fija/escalonada                                    |
| 5    | Lecturas (`mediciones_agua`, `lecturaAnterior` persistida) |
| 6    | Facturación masiva → comprobantes                          |
| 7    | Cambio de titular (`CAMBIO_TITULAR`, hereda deuda)         |
| 8    | Verificar cobro en caja (sin código nuevo)                 |

---

## Checklist de cierre para el agente

Al terminar Fase 3, actualizar:

1. Marcar entregables Fase 3 en `REQUIREMENTS.md` (checkboxes).
2. Regenerar este `HANDOFF.md` apuntando a **Fase 4** (mismo formato).
3. Confirmar que `routeTree.gen.ts` se regeneró (ocurre al correr dev/build).
