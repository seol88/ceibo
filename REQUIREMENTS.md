# Requerimientos - Facturación del servicio de agua

## Panorama actual

Sistema de gestión tributaria/facturación (TanStack Start, SolidJS, Drizzle, PostgreSQL). Conceptos reutilizados:

- **Personas** y **domicilios** — titulares y ubicación.
- **Tributos / conceptos** — qué se factura (`DEBITO` / `CREDITO`).
- **Cuentas tributarias** — persona + tributo + `identificadorPadron`.
- **Comprobantes** — emisión periódica, detalle por concepto, cuenta corriente.
- **Cajas / pagos** — cobro de comprobantes pendientes (sin cambios en este módulo).

Referencia de esquema: `src/db/agua.ts`.

## Decisiones de alcance

| Tema                   | Decisión                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| Lote                   | Tabla `lotes` propia                                                  |
| Integración tributaria | Comprobante del tributo **Agua**                                      |
| Tarifa                 | Cargo fijo mensual (≥ 0) + variable (precio fijo o escala progresiva) |
| Sin lectura            | Consumo estimado/promedio ingresado manualmente                       |
| Cambio de titular      | Nuevo titular hereda deuda pendiente                                  |
| Medidores              | N:N lote ↔ medidor con historial de vigencia                          |
| Solicitante            | Cualquier persona; solicitante ≠ titular                              |
| Facturación            | Masiva por período                                                    |
| Medidor — alta         | `numeroSerie` único; `marca` y `modelo` opcionales; estado inicial `EN_STOCK` |
| Medidor — fechas       | `fechaInstalacion` / `fechaRetiro` no se cargan en el alta; se asignan al vincular o retirar en un lote |
| Medidor — estados      | `EN_STOCK`, `INSTALADO`, `RETIRADO`, `EN_REPARACION`                 |

## Plan por fases

Cada fase es entregable por sí sola. Las fases posteriores dependen de las anteriores indicadas.

---

### Fase 0 — Fundamentos de datos

**Objetivo:** Tener el esquema en base de datos y el catálogo tributario mínimo para operar agua.

**Entregables**

- [x] Migración Drizzle aplicada (tablas de `src/db/agua.ts`) — `drizzle/0004_dear_daredevil.sql`.
- [x] Seed del tributo **Agua** con conceptos:
  - Cargo fijo mensual.
  - Consumo variable.
  - Script: `bun run db:seed-agua`.

**Criterios de aceptación**

- `vp run db:migrate` corre sin errores en entorno local.
- Existe tributo Agua activo con al menos dos conceptos débito configurados.

**Dependencias:** ninguna.

---

### Fase 1 — Gestión de lotes

**Objetivo:** ABM de lotes como entidad operativa del servicio.

**Entregables**

- [x] Server functions: listar, crear, editar, buscar por código/ubicación.
- [x] UI: listado + formulario alta/edición.
- [x] Enlace opcional a domicilio existente.
- [x] Entrada en navegación (`/app/lotes`).

**Alcance funcional**

- Campos: `codigo` único, `barrioId`, `manzana`, `lote`, `domicilioId`, `estado`, `observaciones`.
- Validación de código único.
- Baja lógica vía `estado = INACTIVO` (no borrado físico).

**Criterios de aceptación**

- Se puede crear un lote, buscarlo y editarlo.
- No se permiten dos lotes con el mismo `codigo`.

**Dependencias:** Fase 0.

---

### Fase 2 — Medidores y vínculo con lotes

**Objetivo:** Registrar medidores físicos y asociarlos a uno o más lotes con vigencia.

**Entregables**

- [x] Server functions: ABM medidores; asociar / desasociar lote ↔ medidor.
- [x] UI: listado medidores; pantalla de asociación por lote.
- [x] Historial visible de `lotes_medidores` (fechas desde/hasta).
- [x] Rutas bajo `/app/agua/medidores` y entrada "Agua" en el menú principal (`src/routes/app.tsx`).
- [x] Migración de ajustes de medidor — `drizzle/0005_fair_switch.sql` (`EN_STOCK`, sin `diametro`).

**Alcance funcional**

- **Alta de medidor:** solo `numeroSerie` (obligatorio), `marca`, `modelo` y `observaciones`. Estado inicial `EN_STOCK` (no editable en el formulario de alta).
- **Edición:** datos del medidor + estado manual (`EN_STOCK`, `INSTALADO`, `RETIRADO`, `EN_REPARACION`). Las fechas `fechaInstalacion` y `fechaRetiro` son solo lectura cuando existen (no se editan a mano).
- **Relación N:N** (`lotes_medidores`): un lote puede tener varios medidores vigentes; un medidor puede servir a varios lotes con vigencias distintas. Historial con `fechaDesde` / `fechaHasta` (vigente = `fechaHasta` nula).
- **Asociar medidor ↔ lote:** fecha de instalación obligatoria (= `fechaDesde` del vínculo). Actualiza medidor: `estado = INSTALADO`, `fechaInstalacion = fecha de instalación`, `fechaRetiro = null`.
- **Cerrar vínculo** (sin retiro físico): cierra vigencia (`fechaHasta`). Si el medidor no queda en ningún lote vigente → `estado = EN_STOCK`.
- **Retirar medidor** de un lote: cierra vigencia + `estado = RETIRADO` + `fechaRetiro = fecha de cierre`.
- **Rutas:** medidores en `/app/agua/medidores` (módulo agua). Los lotes siguen en `/app/lotes` (Fase 1). Asociación disponible en ficha del medidor y en detalle del lote.
- **Migración:** `drizzle/0005_fair_switch.sql` — estado default `EN_STOCK`, check ampliado, eliminación de columna `diametro` (no usada).

**Criterios de aceptación**

- Se registra un medidor en stock (sin fechas) y se asocia a un lote indicando fecha de instalación.
- Un mismo medidor puede vincularse a dos lotes con vigencias distintas.
- Al cerrar o retirar, la asociación vigente queda cerrada y el historial permanece.
- Al retirar, el medidor queda `RETIRADO` con `fechaRetiro`; al cerrar el último vínculo vigente, vuelve a `EN_STOCK`.

**Dependencias:** Fase 1.

---

### Fase 3 — Solicitud de servicio y titularidad

**Objetivo:** Tramitar el alta del servicio de agua en un lote y vincular titular con cuenta tributaria.

**Entregables**

- [ ] Server functions: crear solicitud, aprobar, rechazar, cancelar.
- [ ] UI: formulario de solicitud; bandeja de solicitudes pendientes.
- [ ] Al aprobar solicitud `NUEVA` o `RECONEXION`:
  - Crear cuenta tributaria tributo Agua (`identificadorPadron` = código del lote).
  - Crear registro vigente en `lotes_titulares`.

**Alcance funcional**

- `personaSolicitanteId`: quien inicia el trámite (cualquier persona).
- `personaTitularId`: titular de la cuenta tributaria.
- Tipos: `NUEVA`, `RECONEXION`, `BAJA` (`CAMBIO_TITULAR` → Fase 7).
- Estados: `PENDIENTE`, `APROBADA`, `RECHAZADA`, `CANCELADA`.

**Criterios de aceptación**

- Una persona distinta al titular puede solicitar el servicio.
- Al aprobar, el lote queda con titular vigente y cuenta tributaria activa.
- No se aprueba una segunda solicitud `NUEVA` para el mismo lote si ya hay servicio activo.

**Dependencias:** Fase 1. Requiere tributo Agua (Fase 0).

---

### Fase 4 — Tarifas de agua

**Objetivo:** Configurar precios: cargo fijo + variable fijo o escalonado.

**Entregables**

- [ ] Server functions: ABM tarifas y escalas.
- [ ] UI: formulario tarifa con tramos escalonados.
- [ ] Función pura de cálculo: dado consumo + tarifa vigente en fecha → importe cargo fijo + importe variable.

**Alcance funcional**

- `cargoFijoMensual` (puede ser 0).
- Variable `FIJA`: `precioUnitario` por m³ o litro.
- Variable `ESCALONADA`: tramos en `escalas_tarifa_agua`.
- Vigencia por fechas (`vigenciaDesde`, `vigenciaHasta`).
- Una sola tarifa activa por rango de fechas (validar solapamientos).

**Criterios de aceptación**

- Se crea tarifa fija y tarifa escalonada de ejemplo.
- El cálculo devuelve importes correctos para consumos dentro y entre tramos.
- Tests unitarios del cálculo de tarifa.

**Dependencias:** Fase 0.

---

### Fase 5 — Lecturas y mediciones

**Objetivo:** Registrar consumo mensual por medidor/lote, con lectura real o estimada manual.

**Entregables**

- [ ] Server functions: alta/edición de medición; consulta por período y lote.
- [ ] UI: carga unitaria y carga masiva por período (grilla editable).
- [ ] Al guardar, completar `lecturaAnterior` desde la última medición del mismo `loteMedidorId` y persistirla en la fila.

**Alcance funcional**

- Por `loteMedidorId` + `periodoAnio` + `periodoCuota` (único).
- Con lectura real: guardar `lecturaActual` y `lecturaAnterior` (calculada al insertar); `consumoCalculado = lecturaActual − lecturaAnterior`.
- Sin lectura: `esEstimado = true`, operador ingresa `consumoFacturado` manual.
- Validación: lectura actual ≥ anterior cuando no es estimado.
- Alertas opcionales si consumo supera umbral (configurable en fase posterior).

**Criterios de aceptación**

- Carga masiva de un mes para N medidores activos.
- Mes sin lectura se factura con consumo estimado manual.
- No se duplica medición para mismo medidor/período.

**Dependencias:** Fase 2 (medidores asociados), Fase 3 (lotes con servicio activo).

---

### Fase 6 — Facturación masiva

**Objetivo:** Emitir comprobantes del tributo Agua para un período completo.

**Entregables**

- [ ] Server function: facturación masiva por `periodoAnio` + `periodoCuota`.
- [ ] UI: pantalla de ejecución con resumen previo (cantidad, importes totales) y resultado.
- [ ] Integración con flujo existente de comprobantes y cuenta corriente.

**Alcance funcional**

- Procesar lotes con titular vigente y mediciones no facturadas del período.
- Agrupar por cuenta tributaria (un comprobante por titular/lote).
- Detalle: línea cargo fijo + línea consumo (según tarifa vigente).
- Marcar mediciones `facturado = true` y guardar `comprobanteId`.
- Idempotencia: no re-facturar período ya facturado para el mismo medidor.

**Criterios de aceptación**

- Facturación masiva de un mes genera comprobantes pendientes visibles en módulo comprobantes.
- Las mediciones quedan vinculadas al comprobante emitido.
- Segunda ejecución del mismo período no duplica comprobantes.

**Dependencias:** Fase 3, Fase 4, Fase 5.

---

### Fase 7 — Cambio de titular

**Objetivo:** Transferir titularidad del servicio manteniendo la deuda.

**Entregables**

- [ ] Flujo de solicitud tipo `CAMBIO_TITULAR`.
- [ ] Al aprobar:
  - Actualizar `personaId` en cuenta tributaria existente (misma cuenta, hereda deuda).
  - Cerrar registro vigente en `lotes_titulares` y abrir uno nuevo.

**Alcance funcional**

- Solicitante puede ser cualquier persona; nuevo titular distinto al anterior.
- Comprobantes pendientes siguen asociados a la misma cuenta tributaria.
- Historial de titulares consultable por lote.

**Criterios de aceptación**

- Tras cambio de titular, comprobantes pendientes aparecen a nombre del nuevo titular.
- Quedan dos registros en `lotes_titulares` con fechas de vigencia contiguas.

**Dependencias:** Fase 3, Fase 6 (idealmente probado con deuda pendiente).

---

### Fase 8 — Cobro (sin desarrollo nuevo)

**Objetivo:** Verificar que los comprobantes de agua se cobran con el flujo existente.

**Entregables**

- [ ] Documentar en UI o manual operativo que el cobro es el mismo que otros tributos.
- [ ] Prueba end-to-end: factura agua → pago en caja → comprobante `PAGADO`.

**Criterios de aceptación**

- Un comprobante de agua pendiente se paga desde caja sin cambios de código en módulo cajas.

**Dependencias:** Fase 6.

---

## Resumen de dependencias

```
Fase 0 (datos + seed)
  ├── Fase 1 (lotes)
  │     ├── Fase 2 (medidores)
  │     │     └── Fase 5 (lecturas)
  │     └── Fase 3 (solicitudes / titular)
  │           ├── Fase 5
  │           ├── Fase 6 (facturación masiva) ← también Fase 4 (tarifas)
  │           └── Fase 7 (cambio titular)
  └── Fase 4 (tarifas)

Fase 8 (cobro) ← Fase 6
```

## Modelo de datos (referencia)

| Tabla                                          | Fase |
| ---------------------------------------------- | ---- |
| `lotes`                                        | 1    |
| `medidores`, `lotes_medidores`                 | 2    |
| `solicitudes_servicio_agua`, `lotes_titulares` | 3, 7 |
| `tarifas_agua`, `escalas_tarifa_agua`          | 4    |
| `mediciones_agua`                              | 5, 6 |

## Notas de diseño

### Lectura anterior y consumo

Se persiste `lecturaAnterior` en `mediciones_agua` como snapshot de la base usada al cargar/facturar (huecos entre períodos, cambio de medidor, correcciones retroactivas). Al guardar:

1. Buscar última medición del mismo `loteMedidorId` (período anterior).
2. Asignar y guardar `lecturaAnterior` (= `lecturaActual` de esa fila, o 0 / lectura inicial si es medidor nuevo).
3. Calcular y guardar `consumoCalculado = lecturaActual − lecturaAnterior`, o usar `consumoFacturado` manual si `esEstimado`.

### Identificador de padrón

`cuentas_tributarias.identificadorPadron` = `lotes.codigo` para el tributo Agua.

### Ciclo de vida del medidor

Estados y transiciones acordadas en Fase 2:

| Estado           | Significado                                      |
| ---------------- | ------------------------------------------------ |
| `EN_STOCK`       | Medidor registrado, sin instalación vigente      |
| `INSTALADO`      | Al menos un vínculo vigente con un lote          |
| `EN_REPARACION`  | Fuera de servicio temporal; se asigna manualmente en edición |
| `RETIRADO`       | Medidor dado de baja física en un lote           |

**Alta:** formulario mínimo (serie, marca, modelo, observaciones) → `EN_STOCK`. No se solicitan fechas ni estado.

**Instalación:** al asociar a un lote, el operador ingresa _fecha de instalación_ (persistida en `lotes_medidores.fechaDesde` y en `medidores.fechaInstalacion`).

**Cierre de vínculo:** acción _Cerrar_ en UI — solo cierra `lotes_medidores.fechaHasta`. Si no quedan vínculos vigentes, el medidor vuelve a `EN_STOCK`.

**Retiro:** acción _Retirar_ en UI — cierra el vínculo y marca `RETIRADO` + `fechaRetiro`.

Las fechas del medidor reflejan la última operación de instalación/retiro; el historial detallado por lote vive en `lotes_medidores`.

## Referencias de código

- Esquema: `src/db/agua.ts`, `src/db/facturacion-cuenta-corriente-cajas.ts`
- Patrón server: `src/lib/comprobantes.functions.ts`, `src/lib/tributos.functions.ts`, `src/lib/lotes.functions.ts`, `src/lib/medidores.functions.ts`
- Patrón UI: `src/routes/app/comprobantes/nuevo.tsx`, `src/routes/app/agua/medidores/`
- Navegación: `src/routes/app.tsx`
