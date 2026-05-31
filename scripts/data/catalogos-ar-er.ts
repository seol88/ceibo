/** Catálogos base: Argentina, provincia Entre Ríos y localidades principales. */

export const ARGENTINA = {
  nombre: "Argentina",
  codigoIso: "AR",
  codigoAfip: "200",
} as const;

export const ENTRE_RIOS = {
  nombre: "Entre Ríos",
  codigoAfip: "05",
} as const;

/** Cabeceras departamentales y ciudades más usadas en gestión municipal. */
export const LOCALIDADES_ENTRE_RIOS: ReadonlyArray<{
  nombre: string;
  codigoPostalPredeterminado: string;
}> = [
  { nombre: "Paraná", codigoPostalPredeterminado: "3100" },
  { nombre: "Concordia", codigoPostalPredeterminado: "3200" },
  { nombre: "Gualeguaychú", codigoPostalPredeterminado: "2820" },
  { nombre: "Concepción del Uruguay", codigoPostalPredeterminado: "3260" },
  { nombre: "Gualeguay", codigoPostalPredeterminado: "2840" },
  { nombre: "Villaguay", codigoPostalPredeterminado: "3240" },
  { nombre: "Colón", codigoPostalPredeterminado: "3280" },
  { nombre: "Federación", codigoPostalPredeterminado: "3206" },
  { nombre: "Chajarí", codigoPostalPredeterminado: "3228" },
  { nombre: "La Paz", codigoPostalPredeterminado: "3190" },
  { nombre: "Nogoyá", codigoPostalPredeterminado: "3150" },
  { nombre: "Victoria", codigoPostalPredeterminado: "3153" },
  { nombre: "Diamante", codigoPostalPredeterminado: "3105" },
  { nombre: "Rosario del Tala", codigoPostalPredeterminado: "3174" },
  { nombre: "Federal", codigoPostalPredeterminado: "3180" },
  { nombre: "San Salvador", codigoPostalPredeterminado: "3212" },
  { nombre: "Libertador General San Martín", codigoPostalPredeterminado: "3112" },
  { nombre: "Bovril", codigoPostalPredeterminado: "3142" },
  { nombre: "Crespo", codigoPostalPredeterminado: "3116" },
  { nombre: "Viale", codigoPostalPredeterminado: "3109" },
  { nombre: "María Grande", codigoPostalPredeterminado: "3133" },
  { nombre: "San Benito", codigoPostalPredeterminado: "3107" },
  { nombre: "Lucas González", codigoPostalPredeterminado: "3156" },
  { nombre: "Ibicuy", codigoPostalPredeterminado: "3176" },
  { nombre: "Villa Elisa", codigoPostalPredeterminado: "3265" },
  { nombre: "Basavilbaso", codigoPostalPredeterminado: "3177" },
  { nombre: "Urdinarrain", codigoPostalPredeterminado: "2826" },
  { nombre: "Larroque", codigoPostalPredeterminado: "2854" },
  { nombre: "Gobernador Mansilla", codigoPostalPredeterminado: "3172" },
  { nombre: "Hernández", codigoPostalPredeterminado: "3159" },
  { nombre: "Pueblo Liebig", codigoPostalPredeterminado: "3237" },
  { nombre: "Seguí", codigoPostalPredeterminado: "3101" },
  { nombre: "Oro Verde", codigoPostalPredeterminado: "3109" },
  { nombre: "Hasenkamp", codigoPostalPredeterminado: "3144" },
  { nombre: "Santa Anita", codigoPostalPredeterminado: "3127" },
  { nombre: "San José de Feliciano", codigoPostalPredeterminado: "3180" },
  { nombre: "Villa Paranacito", codigoPostalPredeterminado: "2823" },
  { nombre: "Maciá", codigoPostalPredeterminado: "3177" },
  { nombre: "Ceibas", codigoPostalPredeterminado: "2823" },
  { nombre: "Aldea Brasilera", codigoPostalPredeterminado: "3107" },
];

export const TIPOS_DOCUMENTO = [
  "DNI",
  "LC",
  "LE",
  "Pasaporte",
  "CUIT",
  "CUIL",
  "CI Extranjera",
] as const;

/** Códigos de condición frente al IVA según tabla AFIP (RG 1415 / comprobantes). */
export const CONDICIONES_IVA: ReadonlyArray<{
  descripcion: string;
  codigoAfip: string;
}> = [
  { descripcion: "IVA Responsable Inscripto", codigoAfip: "01" },
  { descripcion: "IVA Responsable no Inscripto", codigoAfip: "02" },
  { descripcion: "IVA no Responsable", codigoAfip: "03" },
  { descripcion: "IVA Sujeto Exento", codigoAfip: "04" },
  { descripcion: "Consumidor Final", codigoAfip: "05" },
  { descripcion: "Responsable Monotributo", codigoAfip: "06" },
  { descripcion: "Sujeto no Categorizado", codigoAfip: "07" },
  { descripcion: "Proveedor del Exterior", codigoAfip: "08" },
  { descripcion: "Cliente del Exterior", codigoAfip: "09" },
  { descripcion: "IVA Liberado", codigoAfip: "10" },
  { descripcion: "Monotributista Social", codigoAfip: "13" },
  { descripcion: "IVA No Alcanzado", codigoAfip: "15" },
];

export const TIPOS_CONTACTO = [
  "Email",
  "Celular",
  "Teléfono Fijo",
  "WhatsApp",
  "Telegram",
] as const;
