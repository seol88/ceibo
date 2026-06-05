import { createServerFn } from "@tanstack/solid-start";
import { asc, ne } from "drizzle-orm";

import { db } from "../db";
import { user } from "../db/schema";
import { auth } from "./auth";
import {
  parseBanUsuarioInput,
  parseCreateUsuarioInput,
  parseGetUsuarioInput,
  parseUnbanUsuarioInput,
  parseUpdateUsuarioInput,
} from "./usuarios.schemas";

function authErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const getUsuariosList = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdminSession } = await import("./auth.server");
  const session = await requireAdminSession();

  return db
    .select({
      id: user.id,
      name: user.name,
      role: user.role,
      banned: user.banned,
    })
    .from(user)
    .where(ne(user.id, session.user.id))
    .orderBy(asc(user.name));
});

export const getUsuario = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetUsuarioInput(data))
  .handler(async ({ data }) => {
    const { requireAdminSession, getAuthRequestHeaders } = await import("./auth.server");
    await requireAdminSession();
    const headers = getAuthRequestHeaders();

    try {
      const result = await auth.api.getUser({
        query: { id: data.userId },
        headers,
      });

      if (!result) {
        throw new Error("Usuario no encontrado");
      }

      return {
        id: result.id,
        name: result.name,
        email: result.email,
        emailVerified: result.emailVerified,
        role: result.role ?? "user",
        banned: result.banned ?? false,
        createdAt: result.createdAt,
      };
    } catch (error) {
      throw new Error(authErrorMessage(error, "No se pudo cargar el usuario"));
    }
  });

export const createUsuario = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseCreateUsuarioInput(data))
  .handler(async ({ data }) => {
    const { requireAdminSession, getAuthRequestHeaders } = await import("./auth.server");
    await requireAdminSession();
    const headers = getAuthRequestHeaders();

    try {
      const result = await auth.api.createUser({
        body: {
          email: data.email,
          password: data.password,
          name: data.name,
          role: data.role,
          data: { emailVerified: true },
        },
        headers,
      });

      return {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role ?? "user",
      };
    } catch (error) {
      throw new Error(authErrorMessage(error, "No se pudo crear el usuario"));
    }
  });

export const updateUsuario = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUpdateUsuarioInput(data))
  .handler(async ({ data }) => {
    const { requireAdminSession, getAuthRequestHeaders } = await import("./auth.server");
    await requireAdminSession();
    const headers = getAuthRequestHeaders();

    try {
      await auth.api.adminUpdateUser({
        body: {
          userId: data.userId,
          data: {
            name: data.name,
            email: data.email,
            role: data.role,
          },
        },
        headers,
      });

      if (data.password) {
        await auth.api.setUserPassword({
          body: {
            userId: data.userId,
            newPassword: data.password,
          },
          headers,
        });
      }

      return { success: true };
    } catch (error) {
      throw new Error(authErrorMessage(error, "No se pudo actualizar el usuario"));
    }
  });

export const banUsuario = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseBanUsuarioInput(data))
  .handler(async ({ data }) => {
    const { requireAdminSession, getAuthRequestHeaders } = await import("./auth.server");
    const session = await requireAdminSession();

    if (session.user.id === data.userId) {
      throw new Error("No podés suspender tu propia cuenta");
    }

    const headers = getAuthRequestHeaders();

    try {
      await auth.api.banUser({
        body: {
          userId: data.userId,
          banReason: data.banReason,
        },
        headers,
      });

      return { success: true };
    } catch (error) {
      throw new Error(authErrorMessage(error, "No se pudo suspender el usuario"));
    }
  });

export const unbanUsuario = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUnbanUsuarioInput(data))
  .handler(async ({ data }) => {
    const { requireAdminSession, getAuthRequestHeaders } = await import("./auth.server");
    await requireAdminSession();
    const headers = getAuthRequestHeaders();

    try {
      await auth.api.unbanUser({
        body: { userId: data.userId },
        headers,
      });

      return { success: true };
    } catch (error) {
      throw new Error(authErrorMessage(error, "No se pudo reactivar el usuario"));
    }
  });
