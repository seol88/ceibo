export function formatDomicilioLabel(domicilio: {
  calleNombreAlternativo: string | null;
  calleOficial?: string | null;
  altura: number | null;
  piso?: string | null;
  depto?: string | null;
  manzana?: string | null;
  lote?: string | null;
  codigoPostal?: string | null;
  localidadNombre?: string | null;
}) {
  const calle = domicilio.calleNombreAlternativo || domicilio.calleOficial;
  const parts: string[] = [];

  if (calle) {
    let linea = calle;
    if (domicilio.altura) linea += ` ${domicilio.altura}`;
    if (domicilio.piso) linea += ` Piso ${domicilio.piso}`;
    if (domicilio.depto) linea += ` Dto ${domicilio.depto}`;
    parts.push(linea);
  }

  if (domicilio.manzana || domicilio.lote) {
    const ubicacion: string[] = [];
    if (domicilio.manzana) ubicacion.push(`Mz. ${domicilio.manzana}`);
    if (domicilio.lote) ubicacion.push(`Lt. ${domicilio.lote}`);
    parts.push(ubicacion.join(" "));
  }

  if (domicilio.localidadNombre) parts.push(domicilio.localidadNombre);
  if (domicilio.codigoPostal) parts.push(`CP ${domicilio.codigoPostal}`);

  return parts.length > 0 ? parts.join(" · ") : "Domicilio sin dirección";
}
