import * as v from "valibot";

import { parseInput } from "./tributos.schemas";

const recordFromUnknown = v.pipe(
  v.unknown(),
  v.transform((data) => (data && typeof data === "object" && !Array.isArray(data) ? data : {})),
);

const loteIdSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("El lote es inválido");
    }
    return parsed;
  }),
);

const optionalFkIdSchema = v.pipe(
  v.union([v.number(), v.string(), v.null(), v.undefined(), v.literal("")]),
  v.transform((value) => {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("El identificador es inválido");
    }
    return parsed;
  }),
);

export const estadoLoteSchema = v.picklist(
  ["ACTIVO", "INACTIVO"],
  "El estado del lote es inválido",
);

const loteFormSchema = v.object({
  codigo: v.string(),
  barrioId: v.string(),
  manzana: v.string(),
  lote: v.string(),
  domicilioId: v.string(),
  domicilioLabel: v.string(),
  estado: estadoLoteSchema,
  observaciones: v.string(),
});

const createLoteInputSchema = v.object({
  codigo: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "El código es obligatorio"),
    v.maxLength(50, "El código no puede superar 50 caracteres"),
  ),
  barrioId: v.optional(v.nullable(optionalFkIdSchema), null),
  manzana: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(20, "La manzana no puede superar 20 caracteres")),
    "",
  ),
  lote: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(20, "El lote no puede superar 20 caracteres")),
    "",
  ),
  domicilioId: v.optional(v.nullable(optionalFkIdSchema), null),
  estado: v.optional(estadoLoteSchema, "ACTIVO"),
  observaciones: v.optional(v.pipe(v.string(), v.trim()), ""),
});

const updateLoteInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idLote: loteIdSchema,
    codigo: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "El código es obligatorio"),
      v.maxLength(50, "El código no puede superar 50 caracteres"),
    ),
    barrioId: v.nullable(optionalFkIdSchema),
    manzana: v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(20, "La manzana no puede superar 20 caracteres"),
    ),
    lote: v.pipe(v.string(), v.trim(), v.maxLength(20, "El lote no puede superar 20 caracteres")),
    domicilioId: v.nullable(optionalFkIdSchema),
    estado: estadoLoteSchema,
    observaciones: v.pipe(v.string(), v.trim()),
  }),
);

export const getLoteInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idLote: loteIdSchema,
  }),
);

export const searchLotesInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    q: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "La búsqueda es obligatoria"),
      v.maxLength(100, "La búsqueda no puede superar 100 caracteres"),
    ),
    limit: v.optional(
      v.pipe(
        v.union([v.number(), v.string()]),
        v.transform((value) => {
          const parsed = Math.trunc(Number(value));
          if (!Number.isFinite(parsed) || parsed <= 0) {
            return 50;
          }
          return Math.min(parsed, 100);
        }),
      ),
      50,
    ),
  }),
);

export type LoteFormData = v.InferOutput<typeof loteFormSchema>;
export type CreateLoteInput = v.InferOutput<typeof createLoteInputSchema>;
export type UpdateLoteInput = v.InferOutput<typeof updateLoteInputSchema>;

export const emptyLoteForm = (): LoteFormData => ({
  codigo: "",
  barrioId: "",
  manzana: "",
  lote: "",
  domicilioId: "",
  domicilioLabel: "",
  estado: "ACTIVO",
  observaciones: "",
});

function normalizeLoteFields(form: LoteFormData) {
  return {
    codigo: form.codigo,
    barrioId: form.barrioId.trim() ? form.barrioId : null,
    manzana: form.manzana.trim() || undefined,
    lote: form.lote.trim() || undefined,
    domicilioId: form.domicilioId.trim() ? form.domicilioId : null,
    estado: form.estado,
    observaciones: form.observaciones.trim() || undefined,
  };
}

export function parseCreateLoteForm(data: unknown): CreateLoteInput {
  const form = parseInput(loteFormSchema, data);
  return parseCreateLoteInput(normalizeLoteFields(form));
}

export function parseCreateLoteInput(data: unknown): CreateLoteInput {
  return parseInput(createLoteInputSchema, data);
}

export function parseUpdateLoteForm(data: unknown): UpdateLoteInput {
  const form = parseInput(
    v.object({
      idLote: loteIdSchema,
      codigo: v.string(),
      barrioId: v.string(),
      manzana: v.string(),
      lote: v.string(),
      domicilioId: v.string(),
      domicilioLabel: v.string(),
      estado: estadoLoteSchema,
      observaciones: v.string(),
    }),
    data,
  );

  return parseUpdateLoteInput({
    idLote: form.idLote,
    ...normalizeLoteFields(form),
    manzana: form.manzana.trim(),
    lote: form.lote.trim(),
    observaciones: form.observaciones.trim(),
  });
}

export function parseUpdateLoteInput(data: unknown): UpdateLoteInput {
  return parseInput(updateLoteInputSchema, data);
}

export function parseGetLoteInput(data: unknown) {
  return parseInput(getLoteInputSchema, data);
}

export function parseSearchLotesInput(data: unknown) {
  return parseInput(searchLotesInputSchema, data);
}
