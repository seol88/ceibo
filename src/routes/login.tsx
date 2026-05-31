import { createFileRoute, redirect } from "@tanstack/solid-router";
import { createSignal, Show } from "solid-js";

import Button from "../components/ui/Button";
import { authClient } from "../lib/auth-client";
import { getSession } from "../lib/auth.functions";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const session = await getSession();

    if (session) {
      throw redirect({ to: "/app" });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [rememberMe, setRememberMe] = createSignal(true);
  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);

    await authClient.signIn.email(
      {
        email: email(),
        password: password(),
        rememberMe: rememberMe(),
        callbackURL: "/app",
      },
      {
        onRequest: () => {
          setIsSubmitting(true);
        },
        onError: (ctx) => {
          setError(ctx.error.message);
        },
        onSettled: () => {
          setIsSubmitting(false);
        },
      },
    );
  };

  return (
    <div class="hero min-h-screen bg-base-200">
      <div class="hero-content w-full max-w-md">
        <div class="card bg-base-100 w-full shadow-xl">
          <div class="card-body">
            <h1 class="card-title text-2xl">Iniciar sesión</h1>

            <Show when={error()}>
              {(message) => (
                <div role="alert" class="alert alert-error">
                  <span>{message()}</span>
                </div>
              )}
            </Show>

            <form class="flex flex-col gap-4" onSubmit={handleSubmit}>
              <fieldset class="fieldset">
                <legend class="fieldset-legend">Email</legend>
                <input
                  type="email"
                  class="input input-bordered w-full"
                  placeholder="john.doe@example.com"
                  required
                  value={email()}
                  onInput={(e) => setEmail(e.currentTarget.value)}
                />
              </fieldset>

              <fieldset class="fieldset">
                <legend class="fieldset-legend">Contraseña</legend>
                <input
                  type="password"
                  class="input input-bordered w-full"
                  placeholder="password1234"
                  required
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                />
              </fieldset>

              <label class="label cursor-pointer justify-start gap-3">
                <input
                  type="checkbox"
                  class="checkbox checkbox-primary"
                  checked={rememberMe()}
                  onChange={(e) => setRememberMe(e.currentTarget.checked)}
                />
                <span class="label-text">Recordarme</span>
              </label>

              <Button
                type="submit"
                class="w-full"
                loading={isSubmitting()}
                disabled={isSubmitting()}
              >
                Iniciar sesión
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
