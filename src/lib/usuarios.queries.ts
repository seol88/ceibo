import { queryClient } from "./query-client";

export const usuariosQueryKeys = {
  all: ["usuarios"] as const,
  list: (page: number) => [...usuariosQueryKeys.all, page] as const,
  detail: (userId: string) => ["usuario", userId] as const,
};

export async function invalidateUsuariosQueries() {
  await queryClient.invalidateQueries({
    queryKey: usuariosQueryKeys.all,
    refetchType: "all",
  });
}

export async function invalidateUsuarioDetail(userId: string) {
  await queryClient.invalidateQueries({
    queryKey: usuariosQueryKeys.detail(userId),
    refetchType: "all",
  });
}
