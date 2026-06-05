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

const userIdSchema = v.pipe(v.string(), v.minLength(1, "El usuario es obligatorio"));

export const getUsuarioInputSchema = v.pipe(
  recordFromUnknown,
  v.object({
    userId: userIdSchema,
  }),
);

const banUsuarioInputSchema = v.object({
  userId: userIdSchema,
  banReason: v.optional(v.pipe(v.string(), v.trim())),
});

const unbanUsuarioInputSchema = v.object({
  userId: userIdSchema,
});

const usuarioRoleSchema = v.picklist(["user", "admin"], "El rol es inválido");

const createUsuarioInputSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1, "El nombre es obligatorio")),
  email: v.pipe(v.string(), v.trim(), v.email("El email es inválido")),
  password: v.pipe(v.string(), v.minLength(8, "La contraseña debe tener al menos 8 caracteres")),
  role: v.optional(usuarioRoleSchema, "user"),
});

const updateUsuarioInputSchema = v.object({
  userId: v.pipe(v.string(), v.minLength(1, "El usuario es obligatorio")),
  name: v.pipe(v.string(), v.trim(), v.minLength(1, "El nombre es obligatorio")),
  email: v.pipe(v.string(), v.trim(), v.email("El email es inválido")),
  password: v.optional(v.string()),
  role: v.optional(usuarioRoleSchema, "user"),
});

const usuarioFormSchema = v.object({
  name: v.string(),
  email: v.string(),
  password: v.string(),
  role: v.union([usuarioRoleSchema, v.literal("")]),
});

export type UsuarioFormData = v.InferOutput<typeof usuarioFormSchema>;

export type CreateUsuarioInput = v.InferOutput<typeof createUsuarioInputSchema>;
export type UpdateUsuarioInput = v.InferOutput<typeof updateUsuarioInputSchema>;

export function parseCreateUsuarioForm(data: unknown): CreateUsuarioInput {
  const form = parseInput(usuarioFormSchema, data);
  return parseInput(createUsuarioInputSchema, {
    name: form.name,
    email: form.email,
    password: form.password,
    role: form.role || "user",
  });
}

export function parseUpdateUsuarioForm(data: unknown): UpdateUsuarioInput {
  const form = parseInput(
    v.object({
      userId: v.pipe(v.string(), v.minLength(1, "El usuario es obligatorio")),
      name: v.string(),
      email: v.string(),
      password: v.string(),
      role: v.union([usuarioRoleSchema, v.literal("")]),
    }),
    data,
  );

  const input: UpdateUsuarioInput = {
    userId: form.userId,
    name: form.name.trim(),
    email: form.email.trim(),
    role: form.role || "user",
  };

  if (form.password.trim()) {
    input.password = form.password;
  }

  return parseUpdateUsuarioInput(input);
}

export function parseCreateUsuarioInput(data: unknown): CreateUsuarioInput {
  return parseInput(createUsuarioInputSchema, data);
}

export function parseUpdateUsuarioInput(data: unknown): UpdateUsuarioInput & { userId: string } {
  const parsed = parseInput(updateUsuarioInputSchema, data);

  if (parsed.password && parsed.password.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres");
  }

  return parsed;
}

export function parseGetUsuarioInput(data: unknown) {
  return parseInput(getUsuarioInputSchema, data);
}

export function parseBanUsuarioInput(data: unknown) {
  return parseInput(banUsuarioInputSchema, data);
}

export function parseUnbanUsuarioInput(data: unknown) {
  return parseInput(unbanUsuarioInputSchema, data);
}
