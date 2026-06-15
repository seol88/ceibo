import * as v from "valibot";

export function parseInput<T>(schema: v.GenericSchema<unknown, T>, data: unknown): T {
  const result = v.safeParse(schema, data);
  if (!result.success) {
    throw new Error(result.issues[0]?.message ?? "Datos inválidos");
  }
  return result.output;
}

const recordFromUnknown = v.pipe(
  v.unknown(),
  v.transform((data) => (data && typeof data === "object" && !Array.isArray(data) ? data : {})),
);

const positiveIntSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("El valor es inválido");
    }
    return parsed;
  }),
);

const optionalPositiveIntSchema = v.optional(
  v.pipe(
    v.union([v.number(), v.string(), v.null_(), v.undefined_()]),
    v.transform((value) => {
      if (value == null || value === "") return undefined;
      const parsed = Math.trunc(Number(value));
      if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
      return parsed;
    }),
  ),
);

const dateStringSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener formato AAAA-MM-DD"),
);

const importeSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new Error("El importe debe ser un número mayor o igual a 0");
    }
    return parsed;
  }),
);

export function computeFechaVencimientoDefault(anio: number, cuota: string): string {
  const month = parseInt(cuota.trim(), 10);
  if (Number.isFinite(month) && month >= 1 && month <= 12) {
    const d = new Date(anio, month, 0);
    return d.toISOString().slice(0, 10);
  }
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

const comprobanteLineaFormSchema = v.object({
  conceptoId: v.number(),
  importeNominal: v.union([v.number(), v.string()]),
  tributoId: v.number(),
  tributoNombre: v.string(),
  conceptoNombre: v.string(),
});

const cuentaTributariaFormSchema = v.object({
  tributoId: v.number(),
  tributoNombre: v.string(),
  modo: v.picklist(["existente", "nueva"]),
  cuentaTributariaId: v.optional(v.union([v.number(), v.null_()])),
  identificadorPadron: v.string(),
});

const generarComprobanteFormSchema = v.object({
  personaId: v.optional(v.union([v.number(), v.null_()])),
  personaLabel: v.string(),
  periodoAnio: v.union([v.number(), v.string()]),
  periodoCuota: v.string(),
  fechaVencimiento1: v.string(),
  fechaVencimiento2: v.string(),
  usarMismaFechaVencimiento2: v.boolean(),
  fechaVencimiento1EditadaManualmente: v.boolean(),
  lineas: v.array(comprobanteLineaFormSchema),
  cuentasTributarias: v.array(cuentaTributariaFormSchema),
});

const lineaInputSchema = v.object({
  conceptoId: positiveIntSchema,
  importeNominal: importeSchema,
});

const cuentaTributariaInputSchema = v.object({
  tributoId: positiveIntSchema,
  cuentaTributariaId: optionalPositiveIntSchema,
  nuevaCuenta: v.optional(
    v.object({
      identificadorPadron: v.pipe(
        v.string(),
        v.trim(),
        v.minLength(1, "El identificador de padrón es obligatorio"),
        v.maxLength(50, "El identificador de padrón no puede superar 50 caracteres"),
      ),
    }),
  ),
});

export const generarComprobantesInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    personaId: positiveIntSchema,
    periodoAnio: v.pipe(
      v.union([v.number(), v.string()]),
      v.transform((value) => {
        const parsed = Math.trunc(Number(value));
        if (!Number.isFinite(parsed) || parsed < 1900 || parsed > 2100) {
          throw new Error("El año del periodo es inválido");
        }
        return parsed;
      }),
    ),
    periodoCuota: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "La cuota es obligatoria"),
      v.maxLength(10, "La cuota no puede superar 10 caracteres"),
    ),
    fechaVencimiento1: dateStringSchema,
    fechaVencimiento2: v.optional(v.union([dateStringSchema, v.null_()])),
    lineas: v.pipe(v.array(lineaInputSchema), v.minLength(1, "Debe agregar al menos un concepto")),
    cuentasTributarias: v.pipe(
      v.array(cuentaTributariaInputSchema),
      v.minLength(1, "Debe configurar al menos una cuenta tributaria"),
    ),
  }),
);

export const getConceptosParaEmisionInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    tributoId: optionalPositiveIntSchema,
  }),
);

export const getCuentasTributariasByPersonaInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    personaId: positiveIntSchema,
    tributoId: optionalPositiveIntSchema,
  }),
);

export type ComprobanteLineaFormData = v.InferOutput<typeof comprobanteLineaFormSchema>;
export type CuentaTributariaFormData = v.InferOutput<typeof cuentaTributariaFormSchema>;
export type GenerarComprobanteFormData = v.InferOutput<typeof generarComprobanteFormSchema>;
export type GenerarComprobantesInput = v.InferOutput<typeof generarComprobantesInputSchema>;

export function emptyGenerarComprobanteForm(): GenerarComprobanteFormData {
  const anio = new Date().getFullYear();
  const cuota = String(new Date().getMonth() + 1).padStart(2, "0");
  const fechaVencimiento1 = computeFechaVencimientoDefault(anio, cuota);

  return {
    personaId: null,
    personaLabel: "",
    periodoAnio: anio,
    periodoCuota: cuota,
    fechaVencimiento1,
    fechaVencimiento2: fechaVencimiento1,
    usarMismaFechaVencimiento2: true,
    fechaVencimiento1EditadaManualmente: false,
    lineas: [],
    cuentasTributarias: [],
  };
}

export function parseGenerarComprobantesInput(data: unknown): GenerarComprobantesInput {
  return parseInput(generarComprobantesInputSchema, data);
}

export function parseGenerarComprobanteForm(data: unknown): GenerarComprobantesInput {
  const form = parseInput(generarComprobanteFormSchema, data);

  if (!form.personaId) {
    throw new Error("Debe seleccionar una persona");
  }

  const fechaVencimiento1 = form.fechaVencimiento1.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaVencimiento1)) {
    throw new Error("La fecha de vencimiento 1 es inválida");
  }

  const fechaVencimiento2 = form.usarMismaFechaVencimiento2
    ? fechaVencimiento1
    : form.fechaVencimiento2.trim() || null;

  if (fechaVencimiento2 && !/^\d{4}-\d{2}-\d{2}$/.test(fechaVencimiento2)) {
    throw new Error("La fecha de vencimiento 2 es inválida");
  }

  const tributoIds = new Set(form.lineas.map((l) => l.tributoId));
  const cuentasFiltradas = form.cuentasTributarias.filter((c) => tributoIds.has(c.tributoId));

  if (cuentasFiltradas.length !== tributoIds.size) {
    throw new Error("Falta configurar la cuenta tributaria para algún tributo");
  }

  for (const cuenta of cuentasFiltradas) {
    if (cuenta.modo === "existente" && !cuenta.cuentaTributariaId) {
      throw new Error(`Debe seleccionar una cuenta tributaria para ${cuenta.tributoNombre}`);
    }
    if (cuenta.modo === "nueva" && !cuenta.identificadorPadron.trim()) {
      throw new Error(`Debe ingresar el padrón para ${cuenta.tributoNombre}`);
    }
  }

  const conceptoIds = form.lineas.map((l) => l.conceptoId);
  if (new Set(conceptoIds).size !== conceptoIds.length) {
    throw new Error("No puede repetir el mismo concepto");
  }

  return parseGenerarComprobantesInput({
    personaId: form.personaId,
    periodoAnio: form.periodoAnio,
    periodoCuota: form.periodoCuota.trim(),
    fechaVencimiento1,
    fechaVencimiento2,
    lineas: form.lineas.map((l) => ({
      conceptoId: l.conceptoId,
      importeNominal: l.importeNominal,
    })),
    cuentasTributarias: cuentasFiltradas.map((c) =>
      c.modo === "existente"
        ? {
            tributoId: c.tributoId,
            cuentaTributariaId: c.cuentaTributariaId ?? undefined,
          }
        : {
            tributoId: c.tributoId,
            nuevaCuenta: { identificadorPadron: c.identificadorPadron.trim() },
          },
    ),
  });
}

export function parseGetConceptosParaEmisionInput(data: unknown) {
  return parseInput(getConceptosParaEmisionInputSchema, data);
}

export function parseGetCuentasTributariasByPersonaInput(data: unknown) {
  return parseInput(getCuentasTributariasByPersonaInputSchema, data);
}
