import * as v from "valibot";

const recordFromUnknown = v.pipe(
  v.unknown(),
  v.transform((data) => (data && typeof data === "object" && !Array.isArray(data) ? data : {})),
);

const trimmedString = v.pipe(
  v.string(),
  v.transform((value) => value.trim()),
);

export const searchDomiciliosInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    q: v.pipe(
      trimmedString,
      v.minLength(2, "Escribí al menos 2 caracteres para buscar"),
      v.maxLength(100, "La búsqueda no puede superar 100 caracteres"),
    ),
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
