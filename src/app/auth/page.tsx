"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { supabaseClient } from "../../lib/supabaseClient";

type Mode = "login" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit = useMemo(() => {
    if (!email.trim() || !password.trim()) return false;
    if (mode === "signup" && !name.trim()) return false;
    return true;
  }, [email, password, name, mode]);

  const getAuthErrorMessage = (authError: unknown) => {
    if (authError && typeof authError === "object" && "message" in authError) {
      const message = String(authError.message ?? "");
      const lower = message.toLowerCase();

      if (lower.includes("invalid login credentials")) {
        return "Email o contraseña incorrectos.";
      }
      if (lower.includes("email not confirmed")) {
        return "Tu email no esta confirmado. Revisa tu correo.";
      }
      if (lower.includes("user already registered")) {
        return "Este email ya esta registrado. Ingresá en lugar de crear cuenta.";
      }
      if (lower.includes("password") && lower.includes("least")) {
        return "La contraseña debe tener al menos 6 caracteres.";
      }
      if (lower.includes("email address") && lower.includes("invalid")) {
        return "Email invalido. Revisa el formato.";
      }
      if (lower.includes("provider not enabled")) {
        return "Proveedor no habilitado. Activalo en Supabase.";
      }
      if (message) return message;
    }
    return "No pudimos iniciar sesion. Revisa tus datos.";
  };

  useEffect(() => {
    const client = supabaseClient;
    if (!client) return;
    let isMounted = true;

    client.auth.getSession().then(async ({ data }) => {
      if (!isMounted) return;
      if (data.session?.access_token) {
        await upsertProfile(data.session.access_token);
        router.replace("/events");
      }
    });

    const { data } = client.auth.onAuthStateChange(async (_event, session) => {
      if (session?.access_token) {
        await upsertProfile(session.access_token);
        router.replace("/events");
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, [router]);

  const upsertProfile = async (token: string) => {
    try {
      await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim() || undefined }),
      });
    } catch (profileError) {
      console.error("Failed to sync profile", profileError);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = supabaseClient;
    if (!client) {
      setError("Faltan credenciales de Supabase.");
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Email invalido. Revisa el formato.");
      return;
    }
    const normalizedPassword = password.trim();
    if (mode === "signup" && normalizedPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await client.auth.signUp({
          email: normalizedEmail,
          password: normalizedPassword,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session?.access_token) {
          await upsertProfile(data.session.access_token);
          router.replace("/events");
        } else {
          setError("Revisa tu email para confirmar la cuenta.");
        }
      } else {
        const { data, error: signInError } = await client.auth.signInWithPassword({
          email: normalizedEmail,
          password: normalizedPassword,
        });
        if (signInError) throw signInError;
        if (data.session?.access_token) {
          await upsertProfile(data.session.access_token);
          router.replace("/events");
        }
      }
    } catch (authError) {
      console.error("Auth error", authError);
      setError(getAuthErrorMessage(authError));
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google") => {
    const client = supabaseClient;
    if (!client) {
      setError("Faltan credenciales de Supabase.");
      return;
    }
    setError(null);
    await client.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth` },
    });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md bg-gradient-to-b from-white to-[var(--surface)]">
        <div className="flex flex-col gap-6 p-8">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-2xl font-semibold text-[var(--foreground)]">
              {mode === "signup" ? "Crear cuenta" : "Ingresar"}
            </h1>
            <p className="text-sm text-[var(--muted)]">
              {mode === "signup"
                ? "Crea tu cuenta y guarda tus eventos."
                : "Accede a tus eventos y resumenes."}
            </p>
          </div>

          <div className="flex rounded-full bg-[var(--surface)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-full px-3 py-2 transition ${
                mode === "login"
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-full px-3 py-2 transition ${
                mode === "signup"
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "signup" && (
              <Input
                label="Nombre"
                placeholder="Tu nombre"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            <Input
              label="Email"
              type="email"
              placeholder="tu@mail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Contraseña"
              type="password"
              placeholder="Minimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
            <Button type="submit" fullWidth disabled={!canSubmit || loading}>
              {loading
                ? "Procesando..."
                : mode === "signup"
                  ? "Crear cuenta"
                  : "Ingresar"}
            </Button>
          </form>

          <div className="flex flex-col gap-3">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => handleOAuth("google")}
            >
              Continuar con Google
            </Button>
          </div>
        </div>
      </Card>
    </main>
  );
}
