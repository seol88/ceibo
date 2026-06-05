export function formatRol(role: string | null | undefined) {
  if (!role) return "Usuario";
  return role === "admin" ? "Administrador" : "Usuario";
}

export function formatFechaUsuario(fecha: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(fecha);
}
