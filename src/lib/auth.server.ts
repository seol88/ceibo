import { getRequestHeaders } from "@tanstack/solid-start/server";

import { auth } from "./auth";

export async function getSessionFromRequest() {
  const headers = getRequestHeaders();
  return auth.api.getSession({ headers });
}

export async function requireAdminSession() {
  const session = await getSessionFromRequest();

  if (!session?.user) {
    throw new Error("No autenticado");
  }

  if (session.user.role !== "admin") {
    throw new Error("No autorizado");
  }

  return session;
}

export function getAuthRequestHeaders() {
  return getRequestHeaders();
}
