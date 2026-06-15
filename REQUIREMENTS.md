# Requerimientos - Facturación del servicio de agua

## Panorama actual de la aplicación

La aplicación es un sistema de gestión tributaria/facturación construido con TanStack Start, SolidJS, Drizzle ORM y PostgreSQL. Los conceptos del dominio relevantes para este feature son:

- **Personas**: titulares físicos o jurídicos. Cada persona tiene documento, condición ante el IVA, domicilios y contactos.
- **Domicilios**: dirección completa. Incluye campos `manzana` y `lote`, pero actualmente el lote es solo un texto dentro del domicilio, sin historial ni relaciones propias.
- **Tributos / Conceptos**: definen los conceptos que se facturan (`DEBITO`/`CREDITO`).
- **Cuentas tributarias**: vinculan una persona + un tributo + un `identificadorPadron`. Son la base sobre la que se emiten comprobantes.
- **Comprobantes**: emisión periódica con período (año/cuota), vencimientos, detalles por concepto y movimiento automático en cuenta corriente.
- **Cobros**: se realizan desde cajas/sesiones de pago. Un comprobante pendiente puede pagarse mediante el flujo de pagos existente.

## Propuesta de entidades para el módulo de agua

Para soportar el flujo de solicitud, instalación, medición y facturación, se propone agregar las siguientes entidades:

### 1. `lotes`
Representa un lote como entidad propia del sistema, independiente del domicilio.

- `idLote` (PK)
- `codigo` / `numero` único
- `domicilioId` (FK opcional a `domicilios`)
- `barrioId`, `manzana`, `lote` (desnormalizado para búsqueda rápida)
- `estado`: `ACTIVO` | `INACTIVO`
- `observaciones`

### 2. `medidores`
Representa el medidor físico de agua.

- `idMedidor` (PK)
- `numeroSerie` único
- `marca`, `modelo`, `diametro`
- `fechaInstalacion`, `fechaRetiro`
- `estado`: `INSTALADO` | `RETIRADO` | `EN_REPARACION`

### 3. `lotesMedidores`
Relación N:N con vigencia entre lote y medidor. Permite mantener historial de cambios.

- `loteId` (FK)
- `medidorId` (FK)
- `fechaDesde`
- `fechaHasta` (nullable mientras esté vigente)

### 4. `medicionAgua`
Registra cada lectura mensual.

- `idMedicion` (PK)
- `loteMedidorId` (FK al medidor activo en el lote)
- `periodoAnio`, `periodoCuota` (o `fechaLectura`)
- `lecturaActual`
- `lecturaAnterior`
- `consumoCalculado`
- `fechaToma`
- `usuarioId` (quién cargó la lectura)
- `observaciones`
- `facturado`: boolean

### 5. `tarifasAgua`
Define el precio del consumo. Puede ser tarifa simple o escalonada.

- `idTarifa` (PK)
- `nombre`
- `vigenciaDesde`, `vigenciaHasta`
- `tipoTarifa`: `FIJA` | `ESCALONADA`
- Relación con tabla de escalas si aplica.

### 6. `escalasTarifaAgua` (si se usa tarifa escalonada)

- `escalaId` (PK)
- `tarifaId` (FK)
- `desde`, `hasta`
- `precioPorLitro` / `precioPorM3`

### 7. Integración con comprobantes
La facturación de agua genera un comprobante en la cuenta tributaria del titular del servicio, usando un concepto del tributo "Agua".

## Flujo funcional propuesto

### 1. Alta y gestión de lotes
- Crear y editar lotes con código único, ubicación y estado.
- Asociar un domicilio existente o crearlo desde el lote.

### 2. Solicitud de servicio de agua
- Una persona solicita el servicio para un lote.
- Se registra: persona solicitante, lote, fecha de solicitud, tipo de solicitud (`NUEVA`, `RECONEXION`, etc.) y estado.
- El sistema crea una cuenta tributaria del tributo "Agua" para esa persona, vinculada al lote.

### 3. Instalación de medidor
- Registrar medidor (número de serie, marca, modelo).
- Asociar medidor al lote con fecha de inicio de vigencia.
- Permitir retirar o reemplazar medidor manteniendo historial.

### 4. Toma de lecturas
- Pantalla mensual de carga masiva o unitaria de lecturas por lote/medidor.
- Al guardar, el sistema trae la lectura anterior del mismo medidor/lote y calcula el consumo.
- Validaciones: lectura actual mayor o igual a la anterior; alerta si el consumo supera umbrales configurados.

### 5. Facturación mensual
- Generar comprobantes de agua para un período (año/mes).
- Calcular importe según tarifa configurada y consumo registrado.
- Crear comprobante en la cuenta tributaria del titular del servicio.
- Marcar lecturas como facturadas.

### 6. Cobro
- Reutilizar el flujo de caja/pagos existente.
- El comprobante generado queda como deuda pendiente y se paga mediante las sesiones de caja.
