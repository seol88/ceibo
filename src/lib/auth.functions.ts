import { createServerFn } from "@tanstack/solid-start";

export const getSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getSessionFromRequest } = await import("./auth.server");
  return getSessionFromRequest();
});
