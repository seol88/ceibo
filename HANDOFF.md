# Handoff — Fase 1: Gestión de lotes (Agua)

Documento para que un agente retome el módulo de facturación de agua **sin contexto previo del chat**.

## Tarea actual

Implementar **Fase 1 — ABM de lotes** según `REQUIREMENTS.md`. Las fases 0–8 están definidas ahí; solo corresponde la Fase 1 en este handoff.

---

## Estado del proyecto

### Completado (Fase 0) ✓


| Item            | Detalle                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Alcance         | Decisiones cerradas (ver tabla abajo)                                                                       |
| Esquema Drizzle | `src/db/agua.ts` — 8 tablas del módulo agua                                                                 |
| Migración       | `drizzle/0004_dear_daredevil.sql` — aplicada en dev                                                         |
| Seed tributo    | `scripts/seed-agua.ts` → tributo **Agua** + conceptos *Cargo fijo mensual* (CGF) y *Consumo de agua* (CONS) |
| Script npm      | `npm run db:seed-agua`                                                                                      |


### Pendiente (Fase 1) — lo que hay que hacer

- [ ] `src/lib/lotes.schemas.ts` — validación Valibot
- [ ] `src/lib/lotes.functions.ts` — server functions
- [ ] `src/lib/lotes.queries.ts` — query keys + helpers de invalidación
- [ ] Rutas bajo `/app/agua/lotes` (layout + listado + nuevo + edición)
- [ ] Componentes en `src/components/lotes/` (sidebar, formulario)
- [ ] Entrada en navegación (`src/routes/app.tsx`)
- [ ] Ejecutar `vp check` y `vp test` al finalizar

**No implementar en Fase 1:** medidores, solicitudes, tarifas, lecturas, facturación (fases 2–7).

---

## Decisiones de dominio (referencia rápida)


| Tema                   | Decisión                                                                      |
| ---------------------- | ----------------------------------------------------------------------------- |
| Lote                   | Tabla `lotes` propia; `codigo` = identificador de padrón del servicio de agua |
| Integración tributaria | Comprobantes del tributo **Agua** (Fase 6+)                                   |
| Baja de lote           | Lógica: `estado = INACTIVO`, sin DELETE                                       |
| `domicilios.lote`      | Campo legacy en domicilio; **no** reemplaza la entidad `lotes`                |
| `identificadorPadron`  | En fases posteriores será `lotes.codigo` para cuentas tributarias Agua        |


---

## Fase 1 — Especificación

### Objetivo

ABM de lotes como entidad operativa del servicio de agua.

### Tabla `lotes` (ya migrada)

```typescript
// src/db/agua.ts
idLote          serial PK
codigo          varchar(50) UNIQUE NOT NULL   // padrón del servicio
domicilioId     FK domicilios (nullable)
barrioId        FK barrios (nullable)
manzana         varchar(20) nullable
lote            varchar(20) nullable          // número de lote urbanístico
estado          'ACTIVO' | 'INACTIVO'         // default ACTIVO
observaciones   text nullable
creadoEn, actualizadoEn
```

Índice útil existente: `idx_lotes_ubicacion` en `(barrioId, manzana, lote)`.

### Server functions sugeridas


| Función             | Método | Descripción                                                                       |
| ------------------- | ------ | --------------------------------------------------------------------------------- |
| `getLotesList`      | GET    | Listado ordenado por `codigo`; join opcional a `barrios.nombre`                   |
| `searchLotes`       | GET    | Filtro por `q` sobre `codigo`, `manzana`, `lote` (`ilike`)                        |
| `getLote`           | GET    | Detalle por `idLote` con barrio y datos básicos de domicilio si hay `domicilioId` |
| `getLotesCatalogos` | GET    | Barrios activos (`baja = false`) para selects del formulario                      |
| `createLote`        | POST   | Alta; capturar violación UNIQUE en `codigo`                                       |
| `updateLote`        | POST   | Edición; permitir pasar a `INACTIVO`                                              |


Patrón de errores UNIQUE: copiar `isUniqueViolation` de `src/lib/tributos.functions.ts` → mensaje *"Ya existe un lote con ese código"*.

### Validación (Valibot)

- `codigo`: obligatorio, trim, max 50
- `estado`: picklist `ACTIVO` | `INACTIVO`
- `barrioId`, `domicilioId`: opcionales, enteros > 0
- `manzana`, `lote`: opcionales, max 20
- `observaciones`: opcional

Reutilizar `parseInput` de `src/lib/tributos.schemas.ts` o el mismo patrón en `lotes.schemas.ts`.

### UI sugerida

Seguir el layout **sidebar + outlet** de personas/tributos:

```
src/routes/app/agua/
  route.tsx          # layout "Agua" o "Lotes de agua"
  lotes/
    route.tsx        # sub-layout lotes (opcional, puede ser flat)
    index.tsx        # placeholder o redirect
    nuevo.tsx        # formulario alta
    $loteId.tsx      # formulario edición
```

Alternativa aceptable: rutas planas `/app/agua/lotes`, `/app/agua/lotes/nuevo`, `/app/agua/lotes/$loteId`.

**Sidebar** (`LoteSidebar.tsx`):

- Botón "+ Nuevo lote"
- Lista desde `getLotesList` / búsqueda con debounce vía `searchLotes`
- Badge "Inactivo" si `estado !== ACTIVO`

**Formulario** (`LoteFormSection.tsx`):

- `codigo` (text, required)
- `barrioId` (select desde `getLotesCatalogos`)
- `manzana`, `lote` (text)
- `domicilioId` (number opcional o lookup mínimo — ver nota abajo)
- `estado` (select)
- `observaciones` (textarea)

**Navegación:** agregar en `src/routes/app.tsx` → `{ to: "/app/agua/lotes", label: "Agua", adminOnly: false }` (o "Lotes").

### Domicilio opcional — decisión de implementación

No existe hoy un `searchDomicilios` genérico. Opciones válidas para Fase 1:

1. **Mínima (recomendada):** campo numérico `domicilioId` opcional + validar que exista en BD al guardar.
2. **Mejor UX (opcional):** reutilizar búsqueda de persona/domicilio si se extrae lógica; no bloqueante para cerrar Fase 1.

### Barrios

La tabla `barrios` existe pero **no hay API** de barrios todavía. `getLotesCatalogos` debe listar barrios (`where baja = false`). Si la BD no tiene barrios, el select queda vacío — OK para dev (se pueden cargar manualmente o en seed futuro).

### Criterios de aceptación

- [ ] Crear lote con código único
- [ ] Editar lote existente
- [ ] Buscar/listar lotes por código o ubicación
- [ ] Segundo lote con mismo `codigo` → error claro
- [ ] Desactivar lote (`INACTIVO`) sin borrar registro
- [ ] Rutas accesibles desde menú lateral

---

## Patrones de código a copiar


| Qué                       | Archivo referencia                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------- |
| Server functions + UNIQUE | `src/lib/tributos.functions.ts`                                                    |
| Schemas Valibot           | `src/lib/tributos.schemas.ts`                                                      |
| Query keys                | `src/lib/tributos.queries.ts`                                                      |
| Layout sidebar            | `src/routes/app/tributos/route.tsx` + `src/components/tributos/TributoSidebar.tsx` |
| Formulario alta           | `src/routes/app/personas/nuevo.tsx`                                                |
| Aliases TS                | `@lib/`*, `@cmp/*` en `tsconfig.json`                                              |
| Stack UI                  | SolidJS + Tailwind + DaisyUI (`btn`, `card`, `menu`, etc.)                         |


Convenciones del repo:

- Componentes funcionales, `createSignal`, TanStack Router file-based routes
- Server functions: `createServerFn` de `@tanstack/solid-start`
- Datos: TanStack Query (`createQuery`) + invalidación post-mutación

---

## Comandos útiles

```bash
# Setup (otro entorno)
vp install
bun run db:migrate
bun run db:seed-agua

# Desarrollo
vp dev --port 3000

# Validación antes de cerrar Fase 1
vp check
vp test
```

---

## Archivos clave del módulo agua

```
src/db/agua.ts                    # esquema lotes + resto del módulo (solo usar lotes en Fase 1)
src/db/schema.ts                  # re-exporta agua.ts
drizzle/0004_dear_daredevil.sql   # migración lotes
scripts/seed-agua.ts              # tributo Agua (Fase 0)
REQUIREMENTS.md                   # plan completo fases 0–8
```

---

## Roadmap posterior (no implementar ahora)


| Fase | Contenido                                                       |
| ---- | --------------------------------------------------------------- |
| 2    | Medidores + `lotes_medidores` N:N                               |
| 3    | Solicitudes de servicio + `lotes_titulares` + cuenta tributaria |
| 4    | Tarifas fija/escalonada                                         |
| 5    | Lecturas (`mediciones_agua`, `lecturaAnterior` persistida)      |
| 6    | Facturación masiva → comprobantes                               |
| 7    | Cambio de titular (hereda deuda)                                |
| 8    | Verificar cobro en caja (sin código nuevo)                      |


---

## Checklist de cierre para el agente

Al terminar Fase 1, actualizar:

1. Marcar entregables Fase 1 en `REQUIREMENTS.md` (checkboxes).
2. Regenerar este `HANDOFF.md` apuntando a **Fase 2** (mismo formato).
3. Confirmar que `routeTree.gen.ts` se regeneró (ocurre al correr dev/build).

