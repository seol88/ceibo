import { queryClient } from "./query-client";

export const comprobantesQueryKeys = {
  all: ["comprobantes"] as const,
  conceptos: (tributoId?: number) =>
    [...comprobantesQueryKeys.all, "conceptos", tributoId ?? "all"] as const,
  cuentasTributarias: (personaId: number, tributoId?: number) =>
    [...comprobantesQueryKeys.all, "cuentas", personaId, tributoId ?? "all"] as const,
};

export async function invalidateComprobantesQueries() {
  await queryClient.invalidateQueries({
    queryKey: comprobantesQueryKeys.all,
    refetchType: "all",
  });
}
