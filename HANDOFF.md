# Handoff - Facturación del servicio de agua

## Contexto

Se está definiendo un nuevo feature para facturar el servicio de agua. El usuario describió el flujo operativo en lenguaje natural y se hizo una primera propuesta técnica. Los archivos de trabajo son:

- `REQUIREMENTS.md`: panorama actual, propuesta de entidades y flujo funcional.
- `HANDOFF.md`: este archivo, con preguntas pendientes y decisiones asumidas.

## Preguntas pendientes para cerrar el alcance

1. **Lote como entidad**
   - ¿El "lote" ya existe como entidad aparte o es solo el campo `lote` del domicilio?
   - Recomendación técnica: crear una tabla `lotes` propia para permitir historial y relaciones.

2. **Relación con el sistema de tributos**
   - ¿El servicio de agua se maneja como un tributo más dentro del sistema actual o necesita un módulo separado?
   - Es decir: ¿la factura de agua es un comprobante más del tributo "Agua" o requiere su propio tipo de documento/cobro?

3. **Tarifa**
   - ¿Cómo se define el precio?
     - Precio fijo por litro/m³.
     - Escalas progresivas (ej. 0-10 m³ a $X, 11-20 a $Y).
     - Cargo fijo mensual + variable por consumo.

4. **Faltante de lectura**
   - ¿Qué pasa si no se toma lectura en un mes?
     - Se factura consumo estimado/promedio.
     - Se bloquea la facturación hasta cargar la lectura.
     - Se factura mes vencido con ajuste posterior.

5. **Cambio de titular**
   - ¿Un lote puede cambiar de titular?
   - Si sí, ¿el nuevo titular hereda la deuda pendiente o arranca de cero?

6. **Múltiples medidores**
   - ¿Un lote puede tener más de un medidor activo al mismo tiempo?
   - Ejemplo: medidor principal + medidor de jardín/pileta.

7. **Solicitante del servicio**
   - ¿Quién puede solicitar el servicio?
   - Solo el propietario del lote, o también inquilinos/arrendatarios?
   - ¿Hay que registrar la relación "titular del lote" vs. "solicitante"?

8. **Facturación masiva**
   - ¿Se necesita generación masiva de comprobantes de agua (todos los lotes de un mes) o uno por uno?

9. **Identificación del medidor**
   - ¿El medidor se identifica por número de serie único?
   - ¿Hay medidores con códigos de barra/QR?

## Decisiones asumidas provisionalmente

- Se creará una tabla `lotes` propia.
- Se mantendrá historial de medidores por lote (`lotesMedidores`).
- Las lecturas se registrarán mensualmente y se calculará el consumo por diferencia.
- La facturación generará comprobantes dentro del flujo existente de cuentas tributarias.
- El cobro se hará reutilizando el sistema de cajas/pagos actual.

## Próximos pasos sugeridos

1. Responder las preguntas pendientes para cerrar el alcance.
2. Definir el diseño de la tarifa (simple, escalonada o fija + variable).
3. Aprobar el modelo de datos propuesto.
4. Crear migraciones de Drizzle para las nuevas tablas.
5. Implementar server functions y rutas de UI siguiendo el patrón de `tributos`, `personas` y `comprobantes`.
6. Agregar tests para la lógica de cálculo de consumo y facturación.

## Referencias del código existente

- Esquema de base de datos: `src/db/schema.ts`, `src/db/personas-domicilios.ts`, `src/db/facturacion-cuenta-corriente-cajas.ts`.
- Patrón de funciones server: `src/lib/comprobantes.functions.ts`, `src/lib/tributos.functions.ts`.
- Patrón de UI con formularios: `src/routes/app/comprobantes/nuevo.tsx`, componentes en `src/components/comprobantes/`.
- Navegación principal: `src/routes/app.tsx`.
