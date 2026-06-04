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

const tributoIdSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("El tributo es inválido");
    }
    return parsed;
  }),
);

export const tipoConceptoSchema = v.picklist(
  ["DEBITO", "CREDITO"],
  "El tipo de concepto es inválido",
);

const tributoFormSchema = v.object({
  nombre: v.string(),
  abreviatura: v.string(),
  activo: v.boolean(),
  pagoElectronicoLink: v.boolean(),
  pagoElectronicoBanelco: v.boolean(),
});

const createTributoInputSchema = v.object({
  nombre: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "El nombre es obligatorio"),
    v.maxLength(100, "El nombre no puede superar 100 caracteres"),
  ),
  abreviatura: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "La abreviatura es obligatoria"),
    v.maxLength(15, "La abreviatura no puede superar 15 caracteres"),
  ),
  activo: v.optional(v.boolean(), true),
  pagoElectronicoLink: v.optional(v.boolean(), false),
  pagoElectronicoBanelco: v.optional(v.boolean(), false),
});

const updateTributoInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idTributo: tributoIdSchema,
    nombre: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "El nombre es obligatorio"),
      v.maxLength(100, "El nombre no puede superar 100 caracteres"),
    ),
    abreviatura: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "La abreviatura es obligatoria"),
      v.maxLength(15, "La abreviatura no puede superar 15 caracteres"),
    ),
    activo: v.boolean(),
    pagoElectronicoLink: v.boolean(),
    pagoElectronicoBanelco: v.boolean(),
  }),
);

export const getTributoInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idTributo: tributoIdSchema,
  }),
);

const conceptoFormSchema = v.object({
  nombre: v.string(),
  abreviatura: v.string(),
  tipoConcepto: v.union([tipoConceptoSchema, v.literal("")]),
  obligatorioEmision: v.boolean(),
  codigoLink: v.string(),
  cuentaContable: v.string(),
  baja: v.boolean(),
});

const createConceptoInputSchema = v.object({
  tributoId: tributoIdSchema,
  nombre: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "El nombre es obligatorio"),
    v.maxLength(150, "El nombre no puede superar 150 caracteres"),
  ),
  abreviatura: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(50, "La abreviatura no puede superar 50 caracteres")),
  ),
  tipoConcepto: tipoConceptoSchema,
  obligatorioEmision: v.optional(v.boolean(), true),
  codigoLink: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(10, "El código Link no puede superar 10 caracteres")),
  ),
  cuentaContable: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(50, "La cuenta contable no puede superar 50 caracteres"),
    ),
  ),
});

const updateConceptoInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idConcepto: tributoIdSchema,
    tributoId: tributoIdSchema,
    nombre: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "El nombre es obligatorio"),
      v.maxLength(150, "El nombre no puede superar 150 caracteres"),
    ),
    abreviatura: v.optional(
      v.pipe(
        v.string(),
        v.trim(),
        v.maxLength(50, "La abreviatura no puede superar 50 caracteres"),
      ),
    ),
    tipoConcepto: tipoConceptoSchema,
    obligatorioEmision: v.boolean(),
    codigoLink: v.optional(
      v.pipe(
        v.string(),
        v.trim(),
        v.maxLength(10, "El código Link no puede superar 10 caracteres"),
      ),
    ),
    cuentaContable: v.optional(
      v.pipe(
        v.string(),
        v.trim(),
        v.maxLength(50, "La cuenta contable no puede superar 50 caracteres"),
      ),
    ),
    baja: v.boolean(),
  }),
);

export type TributoFormData = v.InferOutput<typeof tributoFormSchema>;
export type ConceptoFormData = v.InferOutput<typeof conceptoFormSchema>;
export type CreateTributoInput = v.InferOutput<typeof createTributoInputSchema>;
export type UpdateTributoInput = v.InferOutput<typeof updateTributoInputSchema>;
export type CreateConceptoInput = v.InferOutput<typeof createConceptoInputSchema>;
export type UpdateConceptoInput = v.InferOutput<typeof updateConceptoInputSchema>;

export const emptyTributoForm = (): TributoFormData => ({
  nombre: "",
  abreviatura: "",
  activo: true,
  pagoElectronicoLink: false,
  pagoElectronicoBanelco: false,
});

export const emptyConceptoForm = (): ConceptoFormData => ({
  nombre: "",
  abreviatura: "",
  tipoConcepto: "DEBITO",
  obligatorioEmision: true,
  codigoLink: "",
  cuentaContable: "",
  baja: false,
});

export function parseCreateTributoForm(data: unknown): CreateTributoInput {
  const form = parseInput(tributoFormSchema, data);
  return parseCreateTributoInput(form);
}

export function parseUpdateTributoForm(data: unknown): UpdateTributoInput {
  const form = parseInput(
    v.object({
      idTributo: tributoIdSchema,
      nombre: v.string(),
      abreviatura: v.string(),
      activo: v.boolean(),
      pagoElectronicoLink: v.boolean(),
      pagoElectronicoBanelco: v.boolean(),
    }),
    data,
  );

  return parseUpdateTributoInput(form);
}

export function parseCreateConceptoForm(data: unknown): CreateConceptoInput {
  const form = parseInput(
    v.object({
      tributoId: tributoIdSchema,
      nombre: v.string(),
      abreviatura: v.string(),
      tipoConcepto: v.union([tipoConceptoSchema, v.literal("")]),
      obligatorioEmision: v.boolean(),
      codigoLink: v.string(),
      cuentaContable: v.string(),
    }),
    data,
  );

  if (!form.tipoConcepto) {
    throw new Error("El tipo de concepto es obligatorio");
  }

  return parseCreateConceptoInput({
    tributoId: form.tributoId,
    nombre: form.nombre,
    abreviatura: form.abreviatura.trim() || undefined,
    tipoConcepto: form.tipoConcepto,
    obligatorioEmision: form.obligatorioEmision,
    codigoLink: form.codigoLink.trim() || undefined,
    cuentaContable: form.cuentaContable.trim() || undefined,
  });
}

export function parseCreateConceptoInput(data: unknown): CreateConceptoInput {
  return parseInput(createConceptoInputSchema, data);
}

export function parseUpdateConceptoForm(data: unknown): UpdateConceptoInput {
  const form = parseInput(
    v.object({
      idConcepto: tributoIdSchema,
      tributoId: tributoIdSchema,
      nombre: v.string(),
      abreviatura: v.string(),
      tipoConcepto: v.union([tipoConceptoSchema, v.literal("")]),
      obligatorioEmision: v.boolean(),
      codigoLink: v.string(),
      cuentaContable: v.string(),
      baja: v.boolean(),
    }),
    data,
  );

  if (!form.tipoConcepto) {
    throw new Error("El tipo de concepto es obligatorio");
  }

  return parseUpdateConceptoInput({
    idConcepto: form.idConcepto,
    tributoId: form.tributoId,
    nombre: form.nombre,
    abreviatura: form.abreviatura.trim() || undefined,
    tipoConcepto: form.tipoConcepto,
    obligatorioEmision: form.obligatorioEmision,
    codigoLink: form.codigoLink.trim() || undefined,
    cuentaContable: form.cuentaContable.trim() || undefined,
    baja: form.baja,
  });
}

export function parseUpdateConceptoInput(data: unknown): UpdateConceptoInput {
  return parseInput(updateConceptoInputSchema, data);
}

export function parseCreateTributoInput(data: unknown): CreateTributoInput {
  return parseInput(createTributoInputSchema, data);
}

export function parseUpdateTributoInput(data: unknown): UpdateTributoInput {
  return parseInput(updateTributoInputSchema, data);
}

export function parseGetTributoInput(data: unknown) {
  return parseInput(getTributoInputSchema, data);
}
