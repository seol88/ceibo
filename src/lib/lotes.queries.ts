import { queryClient } from "./query-client";

export const lotesQueryKeys = {
  all: ["lotes"] as const,
  list: () => [...lotesQueryKeys.all, "list"] as const,
  search: (q: string) => [...lotesQueryKeys.all, "search", q] as const,
  detail: (idLote: number) => [...lotesQueryKeys.all, "detail", idLote] as const,
  catalogos: () => [...lotesQueryKeys.all, "catalogos"] as const,
};

export async function invalidateLotesList() {
  await queryClient.invalidateQueries({
    queryKey: lotesQueryKeys.list(),
    refetchType: "all",
  });
}

export async function invalidateLotesSearch() {
  await queryClient.invalidateQueries({
    queryKey: lotesQueryKeys.all,
    predicate: (query) => query.queryKey[1] === "search",
    refetchType: "all",
  });
}

export async function invalidateLoteDetail(idLote: number) {
  await queryClient.invalidateQueries({
    queryKey: lotesQueryKeys.detail(idLote),
    refetchType: "all",
  });
}

export async function invalidateLotesQueries(idLote?: number) {
  await invalidateLotesList();
  await invalidateLotesSearch();
  if (idLote) {
    await invalidateLoteDetail(idLote);
  }
}
