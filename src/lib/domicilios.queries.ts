export const domiciliosQueryKeys = {
  all: ["domicilios"] as const,
  search: (q: string) => [...domiciliosQueryKeys.all, "search", q] as const,
};
