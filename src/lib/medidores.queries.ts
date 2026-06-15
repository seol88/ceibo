import { queryClient } from "./query-client";

export const medidoresQueryKeys = {
  all: ["medidores"] as const,
  list: () => [...medidoresQueryKeys.all, "list"] as const,
  search: (q: string) => [...medidoresQueryKeys.all, "search", q] as const,
  detail: (idMedidor: number) => [...medidoresQueryKeys.all, "detail", idMedidor] as const,
  loteHistorial: (idLote: number) => [...medidoresQueryKeys.all, "lote", idLote] as const,
};

export async function invalidateMedidoresList() {
  await queryClient.invalidateQueries({
    queryKey: medidoresQueryKeys.list(),
    refetchType: "all",
  });
}

export async function invalidateMedidoresSearch() {
  await queryClient.invalidateQueries({
    queryKey: medidoresQueryKeys.all,
    predicate: (query) => query.queryKey[1] === "search",
    refetchType: "all",
  });
}

export async function invalidateMedidorDetail(idMedidor: number) {
  await queryClient.invalidateQueries({
    queryKey: medidoresQueryKeys.detail(idMedidor),
    refetchType: "all",
  });
}

export async function invalidateLoteMedidoresHistorial(idLote: number) {
  await queryClient.invalidateQueries({
    queryKey: medidoresQueryKeys.loteHistorial(idLote),
    refetchType: "all",
  });
}

export async function invalidateMedidoresQueries(options?: {
  idMedidor?: number;
  idLote?: number;
}) {
  await invalidateMedidoresList();
  await invalidateMedidoresSearch();
  if (options?.idMedidor) {
    await invalidateMedidorDetail(options.idMedidor);
  }
  if (options?.idLote) {
    await invalidateLoteMedidoresHistorial(options.idLote);
  }
}
