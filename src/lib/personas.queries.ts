import { queryClient } from "./query-client";

export const personasQueryKeys = {
  all: ["personas"] as const,
  search: (q: string) => [...personasQueryKeys.all, "search", q] as const,
  detail: (idPersona: number) => [...personasQueryKeys.all, "detail", idPersona] as const,
  catalogos: () => ["catalogos"] as const,
};

export async function invalidatePersonasSearch() {
  await queryClient.invalidateQueries({
    queryKey: personasQueryKeys.all,
    predicate: (query) => query.queryKey[1] === "search",
    refetchType: "all",
  });
}

export async function invalidatePersonaDetail(idPersona: number) {
  await queryClient.invalidateQueries({
    queryKey: personasQueryKeys.detail(idPersona),
    refetchType: "all",
  });
}

export async function invalidatePersonasQueries(idPersona?: number) {
  await invalidatePersonasSearch();
  if (idPersona) {
    await invalidatePersonaDetail(idPersona);
  }
}
