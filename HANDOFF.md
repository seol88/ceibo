# Handoff — Fase 2: Medidores y vínculo con lotes

Documento para que un agente retome el módulo de facturación de agua **sin contexto previo del chat**.

## Tarea actual

Implementar **Fase 2 — Medidores y vínculo con lotes** según `REQUIREMENTS.md`. Las fases 0–8 están definidas ahí; solo corresponde la Fase 2 en este handoff.

---

## Estado del proyecto

### Completado (Fase 0) ✓

| Item            | Detalle                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Alcance         | Decisiones cerradas (ver tabla abajo)                                                                       |
| Esquema Drizzle | `src/db/agua.ts` — 8 tablas del módulo agua                                                                 |
| Migración       | `drizzle/0004_dear_daredevil.sql` — aplicada en dev                                                         |
| Seed tributo    | `scripts/seed-agua.ts` → tributo **Agua** + conceptos _Cargo fijo mensual_ (CGF) y _Consumo de agua_ (CONS) |
| Script npm      | `npm run db:seed-agua`                                                                                      |

### Completado (Fase 1) ✓

| Item             | Detalle                                                                          |
| ---------------- | -------------------------------------------------------------------------------- |
| Schemas          | `src/lib/lotes.schemas.ts` — validación Valibot                                  |
| Server functions | `src/lib/lotes.functions.ts` — listar, buscar, detalle, catálogos, crear, editar |
| Queries          | `src/lib/lotes.queries.ts` — query keys + invalidación                           |
| Rutas            | `/app/lotes` — layout, listado, nuevo, edición (`$loteId`)                       |
| Componentes      | `src/components/lotes/LoteSidebar.tsx`, `LoteFormSection.tsx`                    |
| Navegación       | Entrada "Lotes" en `src/routes/app.tsx`                                         |

### Pendiente (Fase 2) — lo que hay que hacer

- [ ] `src/lib/medidores.schemas.ts` — validación Valibot
- [ ] `src/lib/medidores.functions.ts` — server functions (ABM medidores + asociar/desasociar lote ↔ medidor)
- [ ] `src/lib/medidores.queries.ts` — query keys + helpers de invalidación
- [ ] Rutas bajo `/app/agua/medidores` (módulo agua; entrada "Agua" en el menú principal)
- [ ] UI: listado medidores; pantalla de asociación por lote
- [ ] Historial visible de `lotes_medidores` (fechas desde/hasta)
- [ ] Ejecutar `vp check` y `vp test` al finalizar

**No implementar en Fase 2:** solicitudes, tarifas, lecturas, facturación (fases 3–7).

---

## Decisiones de dominio (referencia rápida)

| Tema                   | Decisión                                                                      |
| ---------------------- | ----------------------------------------------------------------------------- |
| Lote                   | Tabla `lotes` propia; `codigo` = identificador de padrón del servicio de agua |
| Integración tributaria | Comprobantes del tributo **Agua** (Fase 6+)                                   |
| Baja de lote           | Lógica: `estado = INACTIVO`, sin DELETE                                       |
| Medidor                | `numeroSerie` único; marca y modelo opcionales                                |
| Relación N:N           | `lotes_medidores` con vigencia (`fechaDesde`, `fechaHasta`)                   |
| Retiro de medidor      | Cerrar vigencia y actualizar `estado` del medidor                             |

---

## Fase 2 — Especificación

Ver `REQUIREMENTS.md` sección **Fase 2 — Medidores y vínculo con lotes** para entregables, alcance funcional y criterios de aceptación completos.

### Tablas relevantes (ya migradas en `src/db/agua.ts`)

- `medidores` — `numeroSerie` UNIQUE, `marca`, `modelo`, `diametro`, fechas, `estado`
- `lotes_medidores` — N:N con `fechaDesde`, `fechaHasta` nullable

### Rutas sugeridas

Los **lotes** viven en `/app/lotes` (vista propia, Fase 1). Los **medidores** pertenecen al módulo agua:

```
src/routes/app/agua/
  route.tsx              # layout del módulo agua (sidebar medidores + outlet)
  medidores/
    index.tsx            # placeholder o redirect
    nuevo.tsx            # alta de medidor
    $medidorId.tsx       # edición + asociaciones con lotes
```

Navegación en `src/routes/app.tsx`: `{ to: "/app/agua/medidores", label: "Agua" }`.

La asociación lote ↔ medidor puede exponerse en la ficha del medidor y/o desde el detalle de un lote (sin mover lotes bajo `/app/agua`).

### Patrones de código a copiar

| Qué                       | Archivo referencia                                                        |
| ------------------------- | ------------------------------------------------------------------------- |
| Server functions + UNIQUE | `src/lib/lotes.functions.ts`, `src/lib/tributos.functions.ts`             |
| Schemas Valibot           | `src/lib/lotes.schemas.ts`                                                |
| Query keys                | `src/lib/lotes.queries.ts`                                                |
| Layout sidebar            | `src/routes/app/agua/route.tsx` (nuevo) o patrón en `src/routes/app/lotes/route.tsx` |
| Formulario alta/edición   | `src/routes/app/agua/medidores/nuevo.tsx`, `$medidorId.tsx`                          |

---

## Comandos útiles

```bash
# Setup (otro entorno)
vp install
bun run db:migrate
bun run db:seed-agua

# Desarrollo
vp dev --port 3000

# Validación antes de cerrar Fase 2
vp check
vp test
```

---

## Archivos clave del módulo agua

```
src/db/agua.ts                    # esquema lotes, medidores, lotes_medidores + resto
src/lib/lotes.*                   # Fase 1 (completada)
src/routes/app/lotes/             # layout + rutas lotes (independiente del módulo agua)
src/routes/app/agua/medidores/    # Fase 2 (pendiente)
REQUIREMENTS.md                   # plan completo fases 0–8
```

---

## Roadmap posterior (no implementar ahora)

| Fase | Contenido                                                       |
| ---- | --------------------------------------------------------------- |
| 3    | Solicitudes de servicio + `lotes_titulares` + cuenta tributaria |
| 4    | Tarifas fija/escalonada                                         |
| 5    | Lecturas (`mediciones_agua`, `lecturaAnterior` persistida)      |
| 6    | Facturación masiva → comprobantes                               |
| 7    | Cambio de titular (hereda deuda)                                |
| 8    | Verificar cobro en caja (sin código nuevo)                      |

---

## Checklist de cierre para el agente

Al terminar Fase 2, actualizar:

1. Marcar entregables Fase 2 en `REQUIREMENTS.md` (checkboxes).
2. Regenerar este `HANDOFF.md` apuntando a **Fase 3** (mismo formato).
3. Confirmar que `routeTree.gen.ts` se regeneró (ocurre al correr dev/build).
