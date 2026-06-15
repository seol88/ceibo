export const TRIBUTO_AGUA = {
  nombre: "Agua",
  abreviatura: "AGUA",
} as const;

export const CONCEPTOS_AGUA = [
  {
    nombre: "Cargo fijo mensual",
    abreviatura: "CGF",
    tipoConcepto: "DEBITO" as const,
    obligatorioEmision: true,
  },
  {
    nombre: "Consumo de agua",
    abreviatura: "CONS",
    tipoConcepto: "DEBITO" as const,
    obligatorioEmision: true,
  },
] as const;
