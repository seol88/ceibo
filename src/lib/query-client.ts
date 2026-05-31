import { QueryClient } from "@tanstack/solid-query";

const SESSION_STALE_TIME_MS = 1000 * 60 * 60 * 5;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: SESSION_STALE_TIME_MS,
    },
  },
});
