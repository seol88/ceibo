import { createServerFn } from "@tanstack/solid-start";
import { count, desc } from "drizzle-orm";

import { db } from "../db";
import { user } from "../db/schema";
import { auth } from "./auth";
import {
  getUsuariosPaginatedInputSchema,
  parseCreateUsuarioInput,
  parseGetUsuarioInput,
  parseInput,
  parseUpdateUsuarioInput,
} from "./usuarios.schemas";

function authErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const getUsuariosPaginated = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseInput(getUsuariosPaginatedInputSchema, data))
  .handler(async ({ data }) => {
    const { requireAdminSession } = await import("./auth.server");
    await requireAdminSession();

    const { page, pageSize } = data;
    const offset = (page - 1) * pageSize;

    const [{ total }] = await db.select({ total: count() }).from(user);

    const items = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        role: user.role,
        banned: user.banned,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt))
      .limit(pageSize)
      .offset(offset);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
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
