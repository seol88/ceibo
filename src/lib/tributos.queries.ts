import { queryClient } from "./query-client";

export const tributosQueryKeys = {
  all: ["tributos"] as const,
  list: () => [...tributosQueryKeys.all, "list"] as const,
  detail: (idTributo: number) => [...tributosQueryKeys.all, "detail", idTributo] as const,
};

export async function invalidateTributosList() {
  await queryClient.invalidateQueries({
    queryKey: tributosQueryKeys.list(),
    refetchType: "all",
  });
}

export async function invalidateTributoDetail(idTributo: number) {
  await queryClient.invalidateQueries({
    queryKey: tributosQueryKeys.detail(idTributo),
    refetchType: "all",
  });
}

export async function invalidateTributosQueries(idTributo?: number) {
  await invalidateTributosList();
  if (idTributo) {
    await invalidateTributoDetail(idTributo);
  }
}
