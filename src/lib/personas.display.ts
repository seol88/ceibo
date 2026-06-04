export type PersonaListItemLike = {
  tipoPersona: string;
  apellido: string | null;
  nombre: string | null;
  razonSocial: string | null;
  nombreFantasia?: string | null;
  numeroDocumento: string | null;
  tipoDocumento?: string | null;
};

export function formatDenominacion(persona: PersonaListItemLike) {
  if (persona.tipoPersona === "J") {
    return persona.razonSocial ?? "—";
  }

  const partes = [persona.apellido, persona.nombre].filter(Boolean);
  return partes.length > 0 ? partes.join(", ") : "—";
}

export function formatDocumento(persona: PersonaListItemLike) {
  if (!persona.numeroDocumento) {
    return null;
  }

  return persona.tipoDocumento
    ? `${persona.tipoDocumento} ${persona.numeroDocumento}`
    : persona.numeroDocumento;
}
