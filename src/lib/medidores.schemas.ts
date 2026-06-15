import * as v from "valibot";

import { parseInput } from "./tributos.schemas";

const recordFromUnknown = v.pipe(
  v.unknown(),
  v.transform((data) => (data && typeof data === "object" && !Array.isArray(data) ? data : {})),
);

const medidorIdSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("El medidor es inválido");
    }
    return parsed;
  }),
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

const loteMedidorIdSchema = v.pipe(
  v.union([v.number(), v.string()]),
  v.transform((value) => {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error("La asociación es inválida");
    }
    return parsed;
  }),
);

const optionalDateSchema = v.pipe(
  v.union([v.string(), v.null(), v.undefined(), v.literal("")]),
  v.transform((value) => {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    const trimmed = String(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      throw new Error("La fecha debe tener formato AAAA-MM-DD");
    }
    return trimmed;
  }),
);

const requiredDateSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, "La fecha es obligatoria"),
  v.check((value) => /^\d{4}-\d{2}-\d{2}$/.test(value), "La fecha debe tener formato AAAA-MM-DD"),
);

export const estadoMedidorSchema = v.picklist(
  ["EN_STOCK", "INSTALADO", "RETIRADO", "EN_REPARACION"],
  "El estado del medidor es inválido",
);

const createMedidorFormSchema = v.object({
  numeroSerie: v.string(),
  marca: v.string(),
  modelo: v.string(),
  observaciones: v.string(),
});

const medidorFormSchema = v.object({
  numeroSerie: v.string(),
  marca: v.string(),
  modelo: v.string(),
  estado: estadoMedidorSchema,
  observaciones: v.string(),
});

const createMedidorInputSchema = v.object({
  numeroSerie: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "El número de serie es obligatorio"),
    v.maxLength(50, "El número de serie no puede superar 50 caracteres"),
  ),
  marca: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(100, "La marca no puede superar 100 caracteres")),
    "",
  ),
  modelo: v.optional(
    v.pipe(v.string(), v.trim(), v.maxLength(100, "El modelo no puede superar 100 caracteres")),
    "",
  ),
  observaciones: v.optional(v.pipe(v.string(), v.trim()), ""),
});

const updateMedidorInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idMedidor: medidorIdSchema,
    numeroSerie: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "El número de serie es obligatorio"),
      v.maxLength(50, "El número de serie no puede superar 50 caracteres"),
    ),
    marca: v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(100, "La marca no puede superar 100 caracteres"),
    ),
    modelo: v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(100, "El modelo no puede superar 100 caracteres"),
    ),
    estado: estadoMedidorSchema,
    observaciones: v.pipe(v.string(), v.trim()),
  }),
);

export const getMedidorInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idMedidor: medidorIdSchema,
  }),
);

export const getLoteMedidoresInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idLote: loteIdSchema,
  }),
);

export const searchMedidoresInputSchema = v.pipe(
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

const asociarMedidorLoteInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    medidorId: medidorIdSchema,
    loteId: loteIdSchema,
    fechaDesde: requiredDateSchema,
    observaciones: v.optional(
      v.pipe(
        v.string(),
        v.trim(),
        v.maxLength(250, "Las observaciones no pueden superar 250 caracteres"),
      ),
      "",
    ),
  }),
);

const desasociarMedidorLoteInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idLoteMedidor: loteMedidorIdSchema,
    fechaHasta: v.optional(optionalDateSchema, null),
    retirarMedidor: v.optional(v.boolean(), false),
  }),
);

export type CreateMedidorFormData = v.InferOutput<typeof createMedidorFormSchema>;
export type MedidorFormData = v.InferOutput<typeof medidorFormSchema>;
export type CreateMedidorInput = v.InferOutput<typeof createMedidorInputSchema>;
export type UpdateMedidorInput = v.InferOutput<typeof updateMedidorInputSchema>;
export type AsociarMedidorLoteInput = v.InferOutput<typeof asociarMedidorLoteInputSchema>;
export type DesasociarMedidorLoteInput = v.InferOutput<typeof desasociarMedidorLoteInputSchema>;

export const emptyCreateMedidorForm = (): CreateMedidorFormData => ({
  numeroSerie: "",
  marca: "",
  modelo: "",
  observaciones: "",
});

function normalizeCreateMedidorFields(form: CreateMedidorFormData) {
  return {
    numeroSerie: form.numeroSerie,
    marca: form.marca.trim() || undefined,
    modelo: form.modelo.trim() || undefined,
    observaciones: form.observaciones.trim() || undefined,
  };
}

function normalizeUpdateMedidorFields(form: MedidorFormData) {
  return {
    numeroSerie: form.numeroSerie,
    marca: form.marca.trim(),
    modelo: form.modelo.trim(),
    estado: form.estado,
    observaciones: form.observaciones.trim(),
  };
}

export function parseCreateMedidorForm(data: unknown): CreateMedidorInput {
  const form = parseInput(createMedidorFormSchema, data);
  return parseCreateMedidorInput(normalizeCreateMedidorFields(form));
}

export function parseCreateMedidorInput(data: unknown): CreateMedidorInput {
  return parseInput(createMedidorInputSchema, data);
}

export function parseUpdateMedidorForm(data: unknown): UpdateMedidorInput {
  const form = parseInput(
    v.object({
      idMedidor: medidorIdSchema,
      numeroSerie: v.string(),
      marca: v.string(),
      modelo: v.string(),
      estado: estadoMedidorSchema,
      observaciones: v.string(),
    }),
    data,
  );

  return parseUpdateMedidorInput({
    idMedidor: form.idMedidor,
    ...normalizeUpdateMedidorFields(form),
  });
}

export function parseUpdateMedidorInput(data: unknown): UpdateMedidorInput {
  return parseInput(updateMedidorInputSchema, data);
}

export function parseGetMedidorInput(data: unknown) {
  return parseInput(getMedidorInputSchema, data);
}

export function parseGetLoteMedidoresInput(data: unknown) {
  return parseInput(getLoteMedidoresInputSchema, data);
}

export function parseSearchMedidoresInput(data: unknown) {
  return parseInput(searchMedidoresInputSchema, data);
}

export function parseAsociarMedidorLoteInput(data: unknown): AsociarMedidorLoteInput {
  return parseInput(asociarMedidorLoteInputSchema, data);
}

export function parseDesasociarMedidorLoteInput(data: unknown): DesasociarMedidorLoteInput {
  return parseInput(desasociarMedidorLoteInputSchema, data);
}

export const asociarLoteFormSchema = v.object({
  loteId: v.string(),
  loteLabel: v.string(),
  fechaDesde: v.string(),
  observaciones: v.string(),
});

export type AsociarLoteFormData = v.InferOutput<typeof asociarLoteFormSchema>;

export const emptyAsociarLoteForm = (): AsociarLoteFormData => ({
  loteId: "",
  loteLabel: "",
  fechaDesde: new Date().toISOString().slice(0, 10),
  observaciones: "",
});

export function parseAsociarLoteForm(medidorId: number, data: unknown): AsociarMedidorLoteInput {
  const form = parseInput(asociarLoteFormSchema, data);

  if (!form.loteId.trim()) {
    throw new Error("Debe seleccionar un lote");
  }

  return parseAsociarMedidorLoteInput({
    medidorId,
    loteId: form.loteId,
    fechaDesde: form.fechaDesde,
    observaciones: form.observaciones.trim() || undefined,
  });
}

export const asociarMedidorFormSchema = v.object({
  medidorId: v.string(),
  medidorLabel: v.string(),
  fechaDesde: v.string(),
  observaciones: v.string(),
});

export type AsociarMedidorFormData = v.InferOutput<typeof asociarMedidorFormSchema>;

export const emptyAsociarMedidorForm = (): AsociarMedidorFormData => ({
  medidorId: "",
  medidorLabel: "",
  fechaDesde: new Date().toISOString().slice(0, 10),
  observaciones: "",
});

export function parseAsociarMedidorForm(loteId: number, data: unknown): AsociarMedidorLoteInput {
  const form = parseInput(asociarMedidorFormSchema, data);

  if (!form.medidorId.trim()) {
    throw new Error("Debe seleccionar un medidor");
  }

  return parseAsociarMedidorLoteInput({
    medidorId: form.medidorId,
    loteId,
    fechaDesde: form.fechaDesde,
    observaciones: form.observaciones.trim() || undefined,
  });
}

export const ESTADO_MEDIDOR_LABELS: Record<MedidorFormData["estado"], string> = {
  EN_STOCK: "En stock",
  INSTALADO: "Instalado",
  EN_REPARACION: "En reparación",
  RETIRADO: "Retirado",
};
