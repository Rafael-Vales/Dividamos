"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { supabaseClient } from "../lib/supabaseClient";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<"create" | "instructions">(
    "create",
  );

  const isDisabled = useMemo(() => !name.trim(), [name]);

  useEffect(() => {
    const client = supabaseClient;
    if (!client) return;
    let isMounted = true;

    client.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      setAccessToken(data.session?.access_token ?? null);
    });

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setAccessToken(session?.access_token ?? null);
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    const trimmed = name.trim();
    if (!trimmed) return;

    if (!accessToken) {
      router.push("/auth");
      return;
    }

    setCreating(true);
    const eventId = crypto.randomUUID();

    try {
      await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ id: eventId, name: trimmed }),
      });
    } catch (error) {
      console.error("Failed to create event", error);
      setCreating(false);
    }

    router.push(`/event/${eventId}/participants`);
  };

  const isCreateTab = activeTab === "create";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md bg-gradient-to-b from-white to-[var(--surface)]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-8 p-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] shadow-inner">
              <span className="text-2xl font-semibold">↗</span>
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-[var(--foreground)]">
                Dividamos
              </h1>
              <p className="text-sm text-[var(--muted)]">
                Divide gastos, no amistades.
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Inicio"
            className="flex rounded-full bg-[var(--surface)] p-1 text-xs font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isCreateTab}
              aria-controls="panel-create"
              onClick={() => setActiveTab("create")}
              className={`flex-1 rounded-full px-3 py-2 transition ${
                isCreateTab
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Crear evento
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isCreateTab}
              aria-controls="panel-instructions"
              onClick={() => setActiveTab("instructions")}
              className={`flex-1 rounded-full px-3 py-2 transition ${
                !isCreateTab
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              Instrucciones
            </button>
          </div>

          {isCreateTab ? (
            <div
              id="panel-create"
              role="tabpanel"
              aria-labelledby="tab-create"
              className="flex flex-col gap-6"
            >
              <div className="flex flex-col gap-3">
                <Input
                  label="Nombre del evento"
                  placeholder="Ej: Asado del domingo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <Button type="submit" fullWidth disabled={isDisabled || creating}>
                {creating ? "Creando..." : "Crear evento ↗"}
              </Button>
            </div>
          ) : (
            <div
              id="panel-instructions"
              role="tabpanel"
              aria-labelledby="tab-instructions"
              className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-white p-4 text-sm text-[var(--foreground)]"
            >
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Pasos rápidos
              </p>
              <ol className="flex list-inside list-decimal flex-col gap-2 text-[var(--muted)]">
                <li>Creá el evento con un nombre.</li>
                <li>Compartí el link con tu grupo.</li>
                <li>Agregá participantes y gastos.</li>
                <li>Revisá el resumen y quién le debe a quién.</li>
              </ol>
              <p className="text-xs text-[var(--muted)]">
                Todo se actualiza en tiempo real mientras el evento está
                abierto.
              </p>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
            <a className="hover:text-[var(--foreground)]" href="/auth">
              Ingresar
            </a>
            <span>•</span>
            <a className="hover:text-[var(--foreground)]" href="#">
              Terminos
            </a>
            {accessToken && (
              <>
                <span>•</span>
                <a className="hover:text-[var(--foreground)]" href="/events">
                  Mis eventos
                </a>
              </>
            )}
          </div>
        </form>
      </Card>
    </main>
  );
}
