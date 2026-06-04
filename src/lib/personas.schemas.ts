import * as v from "valibot";

export const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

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

const pageSchema = v.optional(
  v.pipe(
    v.union([v.number(), v.string(), v.undefined_()]),
    v.transform((value) => Math.max(1, Math.trunc(Number(value)) || 1)),
  ),
  1,
);

export const personasListSearchSchema = v.pipe(
  recordFromUnknown,
  v.object({
    page: pageSchema,
  }),
);

export type PersonasListSearch = v.InferOutput<typeof personasListSearchSchema>;

export const getPersonasPaginatedInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    page: pageSchema,
    pageSize: v.optional(
      v.pipe(
        v.union([v.number(), v.string(), v.undefined_()]),
        v.transform((value) => {
          const parsed = Math.trunc(Number(value)) || DEFAULT_PAGE_SIZE;
          return Math.min(MAX_PAGE_SIZE, Math.max(1, parsed));
        }),
      ),
      DEFAULT_PAGE_SIZE,
    ),
  }),
);

const optionalCoercedInt = v.pipe(
  v.optional(v.union([v.number(), v.string(), v.null_(), v.undefined_()])),
  v.transform((value) => {
    if (value == null || value === "") return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.trunc(parsed) : undefined;
  }),
);

const emptyToUndefined = v.pipe(
  v.optional(v.union([v.string(), v.null_(), v.undefined_()])),
  v.transform((value) => {
    if (value == null) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }),
);

const personaInputSchema = v.pipe(
  v.object({
    tipoPersona: v.picklist(["F", "J"], "El tipo de persona es inválido"),
    cuitCuil: v.optional(emptyToUndefined),
    condicionIvaId: v.pipe(v.number(), v.minValue(1, "La condición frente al IVA es obligatoria")),
    tipoDocumentoId: v.optional(v.pipe(v.number(), v.minValue(1))),
    numeroDocumento: v.optional(emptyToUndefined),
    apellido: v.optional(emptyToUndefined),
    nombre: v.optional(emptyToUndefined),
    razonSocial: v.optional(emptyToUndefined),
    nombreFantasia: v.optional(emptyToUndefined),
    sexo: v.optional(v.picklist(["M", "F", "X", "I"])),
    fechaNacimientoConstitucion: v.optional(emptyToUndefined),
    jubilado: v.optional(v.boolean(), false),
  }),
  v.check(
    (input) => input.tipoPersona !== "F" || (Boolean(input.apellido) && Boolean(input.nombre)),
    "Apellido y nombre son obligatorios para personas físicas",
  ),
  v.check(
    (input) => input.tipoPersona !== "J" || Boolean(input.razonSocial),
    "La razón social es obligatoria para personas jurídicas",
  ),
);

const domicilioInputSchema = v.object({
  calleNombreAlternativo: v.optional(emptyToUndefined),
  altura: optionalCoercedInt,
  piso: v.optional(emptyToUndefined),
  depto: v.optional(emptyToUndefined),
  bloque: v.optional(emptyToUndefined),
  manzana: v.optional(emptyToUndefined),
  lote: v.optional(emptyToUndefined),
  localidadId: v.pipe(v.number(), v.minValue(1, "La localidad es obligatoria")),
  barrioId: v.optional(v.pipe(v.number(), v.minValue(1))),
  codigoPostal: v.pipe(v.string(), v.trim(), v.minLength(1, "El código postal es obligatorio")),
  latitud: v.optional(emptyToUndefined),
  longitud: v.optional(emptyToUndefined),
  tipoDomicilio: v.picklist(
    ["REAL", "FISCAL", "POSTAL", "LEGAL", "COMERCIAL"],
    "El tipo de domicilio es inválido",
  ),
  principal: v.optional(v.boolean(), true),
  observaciones: v.optional(emptyToUndefined),
});

const contactoInputSchema = v.optional(
  v.object({
    tipoContactoId: v.pipe(v.number(), v.minValue(1, "El tipo de contacto es obligatorio")),
    valor: v.pipe(v.string(), v.trim(), v.minLength(1, "El valor del contacto es obligatorio")),
    esPrincipal: v.optional(v.boolean(), false),
    recibeNotificaciones: v.optional(v.boolean(), false),
    observaciones: v.optional(emptyToUndefined),
  }),
);

export const createPersonaCompletaInputSchema = v.object({
  persona: personaInputSchema,
  domicilio: v.optional(domicilioInputSchema),
  contacto: contactoInputSchema,
});

export type CreatePersonaCompletaInput = v.InferOutput<typeof createPersonaCompletaInputSchema>;

const personaFormSchema = v.object({
  tipoPersona: v.picklist(["F", "J"]),
  cuitCuil: v.string(),
  condicionIvaId: v.union([v.number(), v.string(), v.literal("")]),
  tipoDocumentoId: v.union([v.number(), v.string(), v.literal("")]),
  numeroDocumento: v.string(),
  apellido: v.string(),
  nombre: v.string(),
  razonSocial: v.string(),
  nombreFantasia: v.string(),
  sexo: v.union([v.picklist(["M", "F", "X", "I"]), v.literal("")]),
  fechaNacimientoConstitucion: v.string(),
  jubilado: v.boolean(),
});

const domicilioFormSchema = v.object({
  calleNombreAlternativo: v.string(),
  altura: v.string(),
  piso: v.string(),
  depto: v.string(),
  bloque: v.string(),
  manzana: v.string(),
  lote: v.string(),
  localidadId: v.union([v.number(), v.string(), v.literal("")]),
  codigoPostal: v.string(),
  tipoDomicilio: v.picklist(["REAL", "FISCAL", "POSTAL", "LEGAL", "COMERCIAL"]),
  principal: v.boolean(),
  observaciones: v.string(),
});

const contactoFormSchema = v.object({
  tipoContactoId: v.union([v.number(), v.string(), v.literal("")]),
  valor: v.string(),
  esPrincipal: v.boolean(),
  recibeNotificaciones: v.boolean(),
  observaciones: v.string(),
});

const createPersonaCompletaFormRawSchema = v.object({
  persona: personaFormSchema,
  domicilio: domicilioFormSchema,
  contacto: contactoFormSchema,
});

function toCreatePersonaCompletaInput(
  input: v.InferOutput<typeof createPersonaCompletaFormRawSchema>,
) {
  return {
    persona: {
      tipoPersona: input.persona.tipoPersona,
      cuitCuil: input.persona.cuitCuil || undefined,
      condicionIvaId: Number(input.persona.condicionIvaId),
      tipoDocumentoId:
        input.persona.tipoDocumentoId !== "" ? Number(input.persona.tipoDocumentoId) : undefined,
      numeroDocumento: input.persona.numeroDocumento || undefined,
      apellido: input.persona.apellido || undefined,
      nombre: input.persona.nombre || undefined,
      razonSocial: input.persona.razonSocial || undefined,
      nombreFantasia: input.persona.nombreFantasia || undefined,
      sexo: input.persona.sexo || undefined,
      fechaNacimientoConstitucion: input.persona.fechaNacimientoConstitucion || undefined,
      jubilado: input.persona.jubilado,
    },
    domicilio: {
      calleNombreAlternativo: input.domicilio.calleNombreAlternativo || undefined,
      altura: input.domicilio.altura || undefined,
      piso: input.domicilio.piso || undefined,
      depto: input.domicilio.depto || undefined,
      bloque: input.domicilio.bloque || undefined,
      manzana: input.domicilio.manzana || undefined,
      lote: input.domicilio.lote || undefined,
      localidadId: Number(input.domicilio.localidadId),
      codigoPostal: input.domicilio.codigoPostal,
      tipoDomicilio: input.domicilio.tipoDomicilio,
      principal: input.domicilio.principal,
      observaciones: input.domicilio.observaciones || undefined,
    },
    contacto: input.contacto.valor.trim()
      ? {
          tipoContactoId: Number(input.contacto.tipoContactoId),
          valor: input.contacto.valor.trim(),
          esPrincipal: input.contacto.esPrincipal,
          recibeNotificaciones: input.contacto.recibeNotificaciones,
          observaciones: input.contacto.observaciones || undefined,
        }
      : undefined,
  };
}

export function parseCreatePersonaCompletaForm(data: unknown): CreatePersonaCompletaInput {
  const raw = parseInput(createPersonaCompletaFormRawSchema, data);
  return parseInput(createPersonaCompletaInputSchema, toCreatePersonaCompletaInput(raw));
}

const trimmedString = v.pipe(
  v.string(),
  v.transform((value) => value.trim()),
);

export const searchPersonasInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    q: trimmedString,
    limit: v.optional(
      v.pipe(
        v.union([v.number(), v.string(), v.undefined_()]),
        v.transform((value) => {
          const parsed = Math.trunc(Number(value)) || 30;
          return Math.min(50, Math.max(1, parsed));
        }),
      ),
      30,
    ),
  }),
);

export const getPersonaInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    idPersona: v.pipe(
      v.union([v.number(), v.string()]),
      v.transform((value) => Math.trunc(Number(value))),
      v.minValue(1, "Persona inválida"),
    ),
  }),
);

export const updatePersonaCompletaInputSchema = v.object({
  idPersona: v.pipe(v.number(), v.minValue(1, "Persona inválida")),
  persona: personaInputSchema,
  domicilio: v.optional(domicilioInputSchema),
  contacto: contactoInputSchema,
});

export type UpdatePersonaCompletaInput = v.InferOutput<typeof updatePersonaCompletaInputSchema>;

const updatePersonaCompletaFormRawSchema = v.object({
  idPersona: v.union([v.number(), v.string()]),
  persona: personaFormSchema,
  domicilio: domicilioFormSchema,
  contacto: contactoFormSchema,
});

function toUpdatePersonaCompletaInput(
  input: v.InferOutput<typeof updatePersonaCompletaFormRawSchema>,
): UpdatePersonaCompletaInput {
  const createInput = toCreatePersonaCompletaInput({
    persona: input.persona,
    domicilio: input.domicilio,
    contacto: input.contacto,
  });

  return {
    idPersona: Number(input.idPersona),
    ...createInput,
  };
}

export function parseUpdatePersonaCompletaForm(data: unknown): UpdatePersonaCompletaInput {
  const raw = parseInput(updatePersonaCompletaFormRawSchema, data);
  return parseInput(updatePersonaCompletaInputSchema, toUpdatePersonaCompletaInput(raw));
}
